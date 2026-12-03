import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEDIA_ROOT = path.resolve(process.cwd(), "public", "media");

function tipoConteudo(extensao: string): string {
  switch (extensao.toLowerCase()) {
    case ".mp4":
    case ".m4v":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".mov":
      return "video/quicktime";
    default:
      return "application/octet-stream";
  }
}

function respostaSemArquivo(status: number): Response {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function servirVideo(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  try {
    const { path: segmentos } = await context.params;
    if (
      !segmentos?.length ||
      segmentos.some((segmento) =>
        !segmento || segmento === "." || segmento === ".." || !/^[a-zA-Z0-9._-]+$/.test(segmento),
      )
    ) {
      return respostaSemArquivo(400);
    }

    const arquivo = path.resolve(MEDIA_ROOT, ...segmentos);
    if (!arquivo.startsWith(`${MEDIA_ROOT}${path.sep}`)) {
      return respostaSemArquivo(400);
    }

    const info = await stat(arquivo);
    if (!info.isFile() || info.size <= 0) return respostaSemArquivo(404);

    const tamanho = info.size;
    const range = request.headers.get("range");
    let inicio = 0;
    let fim = tamanho - 1;
    let status = 200;

    if (range) {
      const correspondencia = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!correspondencia || (!correspondencia[1] && !correspondencia[2])) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${tamanho}`, "Accept-Ranges": "bytes" },
        });
      }

      if (!correspondencia[1]) {
        const sufixo = Number(correspondencia[2]);
        if (!Number.isSafeInteger(sufixo) || sufixo <= 0) {
          return new Response(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${tamanho}`, "Accept-Ranges": "bytes" },
          });
        }
        inicio = Math.max(tamanho - sufixo, 0);
      } else {
        inicio = Number(correspondencia[1]);
        if (correspondencia[2]) fim = Number(correspondencia[2]);
      }

      if (!Number.isSafeInteger(inicio) || !Number.isSafeInteger(fim) || inicio >= tamanho || fim < inicio) {
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${tamanho}`, "Accept-Ranges": "bytes" },
        });
      }

      fim = Math.min(fim, tamanho - 1);
      status = 206;
    }

    const cabecalhos = new Headers({
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "Content-Length": String(fim - inicio + 1),
      "Content-Type": tipoConteudo(path.extname(arquivo)),
      "X-Content-Type-Options": "nosniff",
    });

    if (status === 206) {
      cabecalhos.set("Content-Range", `bytes ${inicio}-${fim}/${tamanho}`);
    }

    if (request.method === "HEAD") {
      return new Response(null, { status, headers: cabecalhos });
    }

    const arquivoStream = createReadStream(arquivo, { start: inicio, end: fim });
    const body = Readable.toWeb(arquivoStream) as ReadableStream<Uint8Array>;
    return new Response(body, { status, headers: cabecalhos });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return respostaSemArquivo(404);
    }
    console.error("Erro ao servir vídeo local:", error);
    return respostaSemArquivo(500);
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return servirVideo(request, context);
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return servirVideo(request, context);
}
