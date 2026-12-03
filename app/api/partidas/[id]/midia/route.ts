import { NextRequest } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";

export const runtime = "nodejs";
const MAX_BYTES = 500 * 1024 * 1024;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    const permissions = session.user.permissions ?? [];
    if (!permissions.includes("jogo.gerenciar") && !permissions.includes("administrador")) {
      return errorResponse("Você não possui permissão para configurar vídeos desta partida.", 403);
    }

    const { id } = await params;
    const partida = await prisma.partida.findUnique({ where: { id } });
    if (!partida) return errorResponse("Partida não encontrada.", 404);

    const form = await request.formData();
    const tipo = String(form.get("tipo") ?? "");
    const arquivo = form.get("arquivo");

    if (tipo !== "vitoriaEquipe1" && tipo !== "vitoriaEquipe2") {
      return errorResponse("Tipo de vídeo inválido.", 400);
    }
    if (!(arquivo instanceof File) || !arquivo.size) {
      return errorResponse("Selecione um vídeo.", 400);
    }
    if (arquivo.size > MAX_BYTES) return errorResponse("O vídeo deve ter até 500 MB.", 400);

    const ext = path.extname(arquivo.name).toLowerCase();
    if (![".mp4", ".webm", ".mov", ".m4v"].includes(ext)) {
      return errorResponse("Formato inválido. Envie MP4, WebM ou MOV.", 400);
    }

    const dir = path.join(process.cwd(), "public", "media", "partidas", id);
    await mkdir(dir, { recursive: true });
    const filename = `${tipo}-${randomUUID()}${ext}`;
    await writeFile(path.join(dir, filename), Buffer.from(await arquivo.arrayBuffer()));
    const publicPath = `/api/media/partidas/${id}/${filename}`;

    const atualizado = await prisma.partida.update({
      where: { id },
      data: tipo === "vitoriaEquipe1"
        ? { videoVitoriaEquipe1: publicPath }
        : { videoVitoriaEquipe2: publicPath },
      select: { id: true, videoVitoriaEquipe1: true, videoVitoriaEquipe2: true },
    });

    return successResponse({ path: publicPath, partida: atualizado }, "Vídeo de vitória salvo na partida.");
  } catch (error) {
    console.error("Erro ao enviar vídeo de vitória da partida:", error);
    return commonErrors.internalServerError();
  }
}
