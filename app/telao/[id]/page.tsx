"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import Mascote from "@/components/telao/Mascote";
import Cronometro from "@/components/telao/Cronometro";
import Question from "@/components/telao/Question";
import TelaFinal from "@/components/telao/TelaFinal";

import { GameProvider, useGame } from "@/contexts/GameContext";

function TelaoContent() {
  const {
    partida,
    pergunta,
    estado,
    configuracao,
    sincronizado,
    carregando,
    erro,
    resetarPartida,
  } = useGame();

  const resultadoChave = estado.resultado
    ? `${estado.resultado}-${estado.equipeDaVez}-${estado.perguntaAtual}`
    : null;

  const [prevResultadoChave, setPrevResultadoChave] = useState(resultadoChave);
  const [resultadoIncorretoVisivel, setResultadoIncorretoVisivel] = useState(
    estado.resultado === "incorreta",
  );

  if (resultadoChave !== prevResultadoChave) {
    setPrevResultadoChave(resultadoChave);
    setResultadoIncorretoVisivel(estado.resultado === "incorreta");
  }

  useEffect(() => {
    if (!resultadoIncorretoVisivel || estado.resultado !== "incorreta") return;

    const timer = window.setTimeout(() => {
      setResultadoIncorretoVisivel(false);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [resultadoIncorretoVisivel, estado.resultado, resultadoChave]);

  if (carregando) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 text-white">
        {" "}
        <p className="text-sm text-slate-300">Carregando partida... </p>{" "}
      </main>
    );
  }

  if (erro) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 text-white">
        {" "}
        <p className="text-red-300">{erro}</p>{" "}
      </main>
    );
  }

  if (estado.status === "finalizada") {
    return (
      <TelaFinal
        equipe1={partida.equipe1}
        equipe2={partida.equipe2}
        pontos1={estado.pontos.equipe1}
        pontos2={estado.pontos.equipe2}
        videoEquipe1={partida.equipe1Cadastro?.videoVitoria || "/videos/mascote-alfa1-vitoria.mp4"}
        videoEquipe2={partida.equipe2Cadastro?.videoVitoria || "/videos/mascote-alfa2-vitoria.mp4"}
        videoEmpate={partida.campeonato?.videoEmpate || undefined}
        onJogarNovamente={partida.confrontoId ? undefined : resetarPartida}
      />
    );
  }

  const equipeDaVez =
    estado.equipeDaVez === "A" || (!estado.equipeDaVez && estado.equipeQueRespondeu === "A")
      ? partida.equipe1
      : estado.equipeDaVez === "B" || (!estado.equipeDaVez && estado.equipeQueRespondeu === "B")
        ? partida.equipe2
        : "";

  if (estado.tela !== "pergunta") {
    const videoConfronto = partida.campeonato?.videoConfronto;
    const primeiroAguardando = estado.tela === "aguardando_inicio";
    return (
      <main className="relative flex h-screen flex-col overflow-hidden bg-slate-950 px-3 pb-4 pt-4 text-white sm:px-6 sm:pb-6 sm:pt-6">
        {primeiroAguardando && (
          <header className="z-10 flex shrink-0 items-center justify-center pb-4 pt-2 sm:pb-6 sm:pt-3">
            <h1 className="text-center text-2xl font-black uppercase tracking-[0.16em] text-white drop-shadow-lg sm:text-4xl lg:text-5xl">
              AGUARDANDO INÍCIO
            </h1>
          </header>
        )}
        <section className="relative flex min-h-0 flex-1 items-center justify-center gap-2 pt-2 sm:gap-4 sm:pt-3">
          {videoConfronto ? (
            <video key={videoConfronto} src={videoConfronto} autoPlay loop muted playsInline className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full min-h-0 w-full items-stretch justify-center gap-1 sm:gap-3">
              <Mascote grande nome={partida.equipe1} video={partida.equipe1Cadastro?.videoMascote || "/videos/mascote-alfa1.mp4"} ativo={estado.equipeDaVez === "A"} pontos={estado.pontos.equipe1} />
              <div className="z-10 flex shrink-0 items-center px-1 text-2xl font-black text-yellow-400 sm:px-3 sm:text-5xl">×</div>
              <Mascote grande nome={partida.equipe2} video={partida.equipe2Cadastro?.videoMascote || "/videos/mascote-alfa2.mp4"} ativo={estado.equipeDaVez === "B"} pontos={estado.pontos.equipe2} />
            </div>
          )}
        </section>
        {videoConfronto && <div className="flex shrink-0 items-center justify-center gap-3 px-2 pt-3 sm:gap-8 sm:pt-5">
          <div className={`max-w-[42%] rounded-xl border-2 px-4 py-3 text-center text-sm font-black uppercase shadow-xl sm:px-8 sm:py-4 sm:text-xl ${estado.equipeDaVez === "A" ? "border-yellow-300 bg-yellow-300 text-slate-950 scale-105" : "border-white/30 bg-black/75 text-white"}`}>{partida.equipe1}</div>
          <span className="text-xl font-black text-white drop-shadow">×</span>
          <div className={`max-w-[42%] rounded-xl border-2 px-4 py-3 text-center text-sm font-black uppercase shadow-xl sm:px-8 sm:py-4 sm:text-xl ${estado.equipeDaVez === "B" ? "border-yellow-300 bg-yellow-300 text-slate-950 scale-105" : "border-white/30 bg-black/75 text-white"}`}>{partida.equipe2}</div>
        </div>}
        <div className="absolute right-4 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-slate-300">{sincronizado ? "Sincronizado" : "Conectando"}</div>
      </main>
    );
  }

  if (!pergunta) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 text-white">
        {" "}
        <div className="text-center">
          {" "}
          <h1 className="text-2xl font-black sm:text-3xl">
            Aguardando pergunta{" "}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            O apresentador ainda não selecionou uma pergunta.
          </p>
          <p className="mt-4 text-xs text-slate-600">
            {sincronizado ? "Sincronizado" : "Aguardando controlador"}
          </p>
        </div>
      </main>
    );
  }

  const cronometroPausado =
    estado.status === "pausada" && estado.tempoRestante > 0;

  return (
    <main className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-950 text-white">
      {/* HEADER */}
      <header className="flex shrink-0 items-center justify-center border-b border-slate-800 px-4 py-2 sm:px-6 lg:py-3">
        <div className="text-center leading-tight">
          <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-yellow-400 sm:text-[10px]">
            Decatlo
          </p>

          <h1 className="text-base font-black sm:text-lg lg:text-xl">
            {partida.nome}
          </h1>
        </div>
      </header>

      {/* CONTEÚDO */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-2 sm:px-5 sm:py-3 lg:px-8">
        {/* MASCOTES / CRONÔMETRO */}
        <div className="flex shrink-0 items-center justify-center gap-2 sm:gap-5 lg:gap-10">
          <Mascote
            nome={partida.equipe1}
            video={partida.equipe1Cadastro?.videoMascote || "/videos/mascote-alfa1.mp4"}
            ativo={estado.equipeDaVez === "A"}
            pontos={estado.pontos.equipe1}
          />

          <div className="flex shrink-0 flex-col items-center justify-center">
            <Cronometro timeLeft={estado.tempoRestante} />

            {/* Espaço permanente para evitar deslocamento */}
            <div className="flex h-3 items-center justify-center">
              <span
                className={`text-[8px] font-bold uppercase tracking-widest transition-opacity ${
                  cronometroPausado ? "opacity-60" : "opacity-0"
                }`}
              >
                Pausado
              </span>
            </div>
          </div>

          <Mascote
            nome={partida.equipe2}
            video={partida.equipe2Cadastro?.videoMascote || "/videos/mascote-alfa2.mp4"}
            ativo={estado.equipeDaVez === "B"}
            pontos={estado.pontos.equipe2}
          />
        </div>

        {/* EQUIPE DA VEZ */}
        <div className="flex h-8 shrink-0 items-center justify-center sm:h-9">
          <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-1 text-[10px] font-black uppercase tracking-widest text-yellow-400 sm:text-xs">
            {estado.cicloEncerrado ? `${equipeDaVez} respondeu` : `${equipeDaVez} responde`}
            {estado.tentativa === 2 && !estado.cicloEncerrado && <span className="ml-2 text-amber-300">• RÉPLICA — 0,5 PONTO</span>}
          </div>
        </div>

        {/* ÁREA PRINCIPAL */}
        <div className="min-h-0 flex-1 overflow-hidden px-1 py-1">
          <div className="mx-auto flex h-full w-full max-w-5xl items-stretch justify-center">
            <Question
              pergunta={pergunta}
              numero={estado.perguntaAtual}
              total={configuracao.totalPerguntas}
              respostaVisivel={estado.respostaVisivel}
              resultado={estado.resultado}
              resultadoChave={resultadoChave}
            />
          </div>
        </div>

        {/* RESULTADO — ALTURA RESERVADA */}
        <div className="flex h-12 shrink-0 items-center justify-center sm:h-14">
          <div
            className={`w-full max-w-xl rounded-lg px-4 py-2 text-center transition-opacity duration-200 ${
              estado.resultado === "correta"
                ? "bg-green-500/10 text-green-300 ring-1 ring-green-500/30 opacity-100"
                : estado.resultado === "incorreta" && resultadoIncorretoVisivel
                  ? "bg-red-500/10 text-red-300 ring-1 ring-red-500/30 opacity-100"
                  : "pointer-events-none opacity-0"
            }`}
          >
            <p className="text-[8px] font-black uppercase tracking-widest">
              Resultado
            </p>

            <p className="text-base font-black sm:text-lg">
              {estado.resultado === "correta"
                ? "Resposta correta!"
                : "Resposta incorreta"}
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex h-7 shrink-0 items-center justify-center border-t border-slate-800 px-4 sm:h-8">
        <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-600 sm:text-[9px]">
          {partida.nome} • {new Date(partida.data).toLocaleDateString("pt-BR")}
        </p>
      </footer>
    </main>
  );
}

export default function TelaoPage() {
  const params = useParams<{ id: string }>();

  return (
    <GameProvider partidaId={params.id} role="display">
      {" "}
      <TelaoContent />{" "}
    </GameProvider>
  );
}
