import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
type Ctx = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params; const campeonatoId = Number(id); const body = await request.json();
    const nome = String(body.nome ?? "").trim(); if (!nome) return errorResponse("Informe o nome da equipe.", 400);
    const campeonato = await prisma.campeonato.findUnique({ where: { id: campeonatoId } }); if (!campeonato) return errorResponse("Campeonato não encontrado.", 404);
    const equipe = await prisma.equipe.create({ data: { campeonatoId, nome, sigla: body.sigla ? String(body.sigla) : null, cor: body.cor ? String(body.cor) : null, posicao: Number(body.posicao) || undefined } });
    await prisma.campeonato.update({ where: { id: campeonatoId }, data: { quantidadeEquipes: { increment: 1 } } });
    return successResponse(equipe, "Equipe cadastrada.", 201);
  } catch (error) { console.error(error); return commonErrors.internalServerError(); }
}
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params; const campeonatoId = Number(id); const body = await request.json(); const equipeId = Number(body.id);
    const atual = await prisma.equipe.findFirst({ where: { id: equipeId, campeonatoId } }); if (!atual) return errorResponse("Equipe não encontrada.", 404);
    const novoNome = body.nome !== undefined ? String(body.nome).trim() : atual.nome;
    if (!novoNome) return errorResponse("O nome da equipe não pode ficar vazio.", 400);
    const equipe = await prisma.equipe.update({ where: { id: equipeId }, data: {
      ...(body.nome !== undefined ? { nome: novoNome } : {}),
      ...(body.sigla !== undefined ? { sigla: body.sigla ? String(body.sigla) : null } : {}),
      ...(body.cor !== undefined ? { cor: body.cor ? String(body.cor) : null } : {}),
      ...(body.posicao !== undefined ? { posicao: Number(body.posicao) } : {}),
    } });
    if (novoNome !== atual.nome) {
      await prisma.$transaction([
        prisma.partida.updateMany({ where: { equipe1Id: equipeId }, data: { equipe1: novoNome } }),
        prisma.partida.updateMany({ where: { equipe2Id: equipeId }, data: { equipe2: novoNome } }),
      ]);
    }
    return successResponse(equipe, "Equipe atualizada.");
  } catch (error) { console.error(error); return commonErrors.internalServerError(); }
}
