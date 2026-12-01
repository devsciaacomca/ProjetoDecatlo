/* eslint-disable @typescript-eslint/no-require-imports -- Arquivo CommonJS executado diretamente pelo Node/PM2. */
// Permite iniciar em modo produção de forma multiplataforma (Windows/Linux)
// com `node server.js --production`, sem depender de `NODE_ENV=production`.
// Precisa ser definido antes de carregar o Next.js.
if (process.argv.includes("--production")) {
  process.env.NODE_ENV = "production";
}

require("dotenv").config();

const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production" && !process.argv.includes("--production");
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });


   const buttonRoundLocked = new Map();
  const buttonDevices = new Map();

  io.on("connection", (socket) => {
    console.log("Novo cliente conectado:", socket.id);
    // Cliente (Controle ou Telão) entra na sala específica daquela partida
    socket.on("join-game", (partidaId) => {
      socket.join(`game-${partidaId}`);
      const dispositivoAtivo = [...buttonDevices.values()].includes(partidaId);
      socket.emit("button-device-status", { connected: dispositivoAtivo });
      console.log(`Cliente ${socket.id} entrou na partida: ${partidaId}`);
    });
    // Quando o controle ou telão envia ação ou solicitação de estado
    socket.on("sync-game-state", ({ partidaId, message }) => {
      // Envia somente para os outros clientes daquela mesma partida
      if (message?.type === "ACTION" && ["PROXIMA_PERGUNTA", "PERGUNTA_ANTERIOR", "RESETAR_PARTIDA", "INICIAR_PARTIDA"].includes(message.action?.type)) {
        buttonRoundLocked.delete(partidaId);
      }
      socket.to(`game-${partidaId}`).emit("game-state-updated", message);
    });
    // Registro da ponte física (ESP32/Raspberry Pi/USB-serial).
    socket.on("register-button-device", (payload = {}) => {
      const { partidaId, token } = payload || {};
      const expected = process.env.BUTTON_DEVICE_TOKEN;
      if (typeof partidaId !== "string" || !expected || token !== expected) {
        socket.emit("button-device-rejected", { reason: "invalid_device_token" });
        return;
      }
      socket.join(`game-${partidaId}`);
      buttonDevices.set(socket.id, partidaId);
      io.to(`game-${partidaId}`).emit("button-device-status", { connected: true });
    });

    // O primeiro evento válido da rodada é aceito; os seguintes são ignorados.
    socket.on("button-press", (payload = {}) => {
      const { partidaId, equipe, token } = payload || {};
      if (typeof partidaId !== "string" || !["A", "B"].includes(equipe)) return;
      const expected = process.env.BUTTON_DEVICE_TOKEN;
      if (!expected || token !== expected || buttonDevices.get(socket.id) !== partidaId) {
        socket.emit("button-press-rejected", { reason: "invalid_device_token_or_unregistered" });
        return;
      }
      if (buttonRoundLocked.has(partidaId)) {
        socket.emit("button-press-rejected", { reason: "round_already_claimed" });
        return;
      }
      buttonRoundLocked.set(partidaId, { equipe, at: Date.now() });
      io.to(`game-${partidaId}`).emit("button-press-accepted", { equipe, at: Date.now() });
    });
    socket.on("disconnect", () => {
      const partidaDispositivo = buttonDevices.get(socket.id);
      if (partidaDispositivo) {
        buttonDevices.delete(socket.id);
        const aindaConectado = [...buttonDevices.values()].includes(partidaDispositivo);
        io.to(`game-${partidaDispositivo}`).emit("button-device-status", { connected: aindaConectado });
      }
      console.log("Cliente desconectado:", socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, (err) => {
    if (err) throw err;
    console.log(
      `> Servidor pronto em http://localhost:${PORT} (${dev ? "desenvolvimento" : "produção"})`
    );
  });
});
