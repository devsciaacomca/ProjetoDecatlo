import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params;
    const secao = _request.nextUrl.searchParams.get("secao");
    const where = { id: Number(id) };
    const campeonato = secao === "resumo"
      ? await prisma.campeonato.findUnique({ where })
      : secao === "equipes"
        ? await prisma.campeonato.findUnique({ where, include: { equipes: { orderBy: { posicao: "asc" } } } })
        : secao === "chaveamento"
          ? await prisma.campeonato.findUnique({ where, include: {
              equipes: { orderBy: { posicao: "asc" } },
              confrontos: { include: { equipe1: true, equipe2: true, vencedor: true, partida: true }, orderBy: { id: "asc" } },
            } })
          : secao === "partidas"
            ? await prisma.campeonato.findUnique({ where, include: { partidas: { orderBy: { data: "desc" } } } })
            : await prisma.campeonato.findUnique({ where, include: {
                equipes: { orderBy: { posicao: "asc" } },
                confrontos: { include: { equipe1: true, equipe2: true, vencedor: true, partida: true }, orderBy: { id: "asc" } },
                partidas: { orderBy: { data: "desc" } },
              } });
    if (!campeonato) return errorResponse("Campeonato não encontrado.", 404);
    return successResponse(campeonato, "Campeonato carregado.");
  } catch (error) { console.error(error); return commonErrors.internalServerError(); }
}
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params; const body = await request.json();
    const campeonatoId = Number(id);
    const atual = await prisma.campeonato.findUnique({ where: { id: campeonatoId } });
    if (!atual) return errorResponse("Campeonato não encontrado.", 404);
    if (body.nome !== undefined && !String(body.nome).trim()) return errorResponse("O nome do campeonato não pode ficar vazio.", 400);
    const novoNome = body.nome !== undefined ? String(body.nome).trim() : atual.nome;
    const campeonato = await prisma.campeonato.update({ where: { id: campeonatoId }, data: {
      ...(body.nome !== undefined ? { nome: novoNome } : {}),
      ...(body.descricao !== undefined ? { descricao: body.descricao ? String(body.descricao) : null } : {}),
      ...(body.status !== undefined ? { status: String(body.status) } : {}),
    }, include: { equipes: { orderBy: { posicao: "asc" } } } });
    if (novoNome !== atual.nome) {
      const partidasVinculadas = await prisma.partida.findMany({ where: { campeonatoId }, select: { id: true, nome: true } });
      const atualizacoes = partidasVinculadas.filter((p) => p.nome.startsWith(atual.nome)).map((p) => prisma.partida.update({ where: { id: p.id }, data: { nome: `${novoNome}${p.nome.slice(atual.nome.length)}` } }));
      if (atualizacoes.length) await prisma.$transaction(atualizacoes);
    }
    return successResponse(campeonato, "Campeonato atualizado.");
  } catch (error) { console.error(error); return commonErrors.internalServerError(); }
}
