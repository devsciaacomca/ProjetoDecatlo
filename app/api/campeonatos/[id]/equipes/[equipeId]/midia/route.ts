import { NextRequest } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string; equipeId: string }> };
const MAX_BYTES = 500 * 1024 * 1024;
export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id, equipeId } = await params; const campeonatoId = Number(id); const idEquipe = Number(equipeId);
    const equipe = await prisma.equipe.findFirst({ where: { id: idEquipe, campeonatoId } });
    if (!equipe) return errorResponse("Equipe não encontrada neste campeonato.", 404);
    const form = await request.formData(); const tipo = String(form.get("tipo") ?? "mascote"); const file = form.get("arquivo");
    if (!(file instanceof File)) return errorResponse("Selecione um arquivo de vídeo.", 400);
    if (!file.size || file.size > MAX_BYTES) return errorResponse("O vídeo deve ter até 500 MB.", 400);
    const ext = path.extname(file.name).toLowerCase();
    if (![".mp4", ".webm", ".mov", ".m4v"].includes(ext)) return errorResponse("Formato inválido. Envie MP4, WebM ou MOV.", 400);
    if (tipo !== "mascote") return errorResponse("Neste cadastro só é permitido enviar o vídeo do mascote. Vídeos de vitória são configurados na partida.", 400);
    const dir = path.join(process.cwd(), "public", "media", "campeonatos", String(campeonatoId), "equipes", String(idEquipe));
    await mkdir(dir, { recursive: true });
    const filename = `${tipo}-${randomUUID()}${ext}`;
    await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
    const publicPath = `/api/media/campeonatos/${campeonatoId}/equipes/${idEquipe}/${filename}`;
    const atualizado = await prisma.equipe.update({ where: { id: idEquipe }, data: { videoMascote: publicPath } });
    return successResponse({ path: publicPath, equipe: atualizado }, "Vídeo enviado e salvo na máquina da aplicação.");
  } catch (error) { console.error("Erro no upload do vídeo da equipe:", error); return commonErrors.internalServerError(); }
}
