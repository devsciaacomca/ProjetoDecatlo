import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    const campeonatos = await prisma.campeonato.findMany({
      include: { equipes: { orderBy: { posicao: "asc" } }, partidas: { select: { id: true, nome: true, equipe1: true, equipe2: true, status: true, data: true }, orderBy: { data: "desc" } }, _count: { select: { confrontos: true, partidas: true } } },
      orderBy: { criadoEm: "desc" },
    });
    return successResponse(campeonatos, "Campeonatos carregados.");
  } catch (error) {
    console.error("Erro ao listar campeonatos:", error);
    return commonErrors.internalServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    const body = await request.json();
    const nome = String(body.nome ?? "").trim();
    const equipes = Array.isArray(body.equipes) ? body.equipes.map((e: unknown) => String(e).trim()).filter(Boolean) : [];
    if (!nome) return errorResponse("Informe o nome do campeonato.", 400);
    if (equipes.length < 2) return errorResponse("Cadastre pelo menos duas equipes.", 400);
    if (new Set(equipes.map((e: string) => e.toLocaleLowerCase())).size !== equipes.length) return errorResponse("Não pode haver equipes com nomes repetidos.", 400);
    const campeonato = await prisma.campeonato.create({
      data: {
        nome,
        descricao: body.descricao ? String(body.descricao) : null,
        quantidadeEquipes: equipes.length,
        equipes: { create: equipes.map((nome: string, index: number) => ({ nome, posicao: index + 1 })) },
      },
      include: { equipes: true },
    });
    return successResponse(campeonato, "Campeonato criado.", 201);
  } catch (error) {
    console.error("Erro ao criar campeonato:", error);
    return commonErrors.internalServerError();
  }
}
