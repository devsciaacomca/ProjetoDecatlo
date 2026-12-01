import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
type Ctx = { params: Promise<{ id: string }> };
function nomeFase(quantidadeEquipes: number) {
  const nomes: Record<number, string> = {
    2: "final",
    4: "semifinal",
    8: "quartas",
    16: "oitavas",
    32: "dezesseisavos",
  };
  return nomes[quantidadeEquipes] ?? `fase_${quantidadeEquipes}`;
}

export async function POST(_request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params;
    const campeonatoId = Number(id);
    const equipes = await prisma.equipe.findMany({ where: { campeonatoId }, orderBy: { posicao: "asc" } });
    if (equipes.length < 2) return errorResponse("Cadastre pelo menos duas equipes.", 400);
    if (equipes.length > 32) return errorResponse("O chaveamento automático suporta até 32 equipes.", 400);
    const existente = await prisma.confronto.count({ where: { campeonatoId } });
    if (existente) return errorResponse("O chaveamento já existe. Edite os confrontos existentes em vez de gerar novamente.", 409);

    const tamanhoChave = 2 ** Math.ceil(Math.log2(equipes.length));
    const possuiPreliminar = equipes.length !== tamanhoChave;
    const quantidadeFolgas = tamanhoChave - equipes.length;
    const partidasPreliminares = possuiPreliminar ? equipes.length - tamanhoChave / 2 : 0;
    const participantesPrimeiraFase: Array<{ tipo: "equipe"; equipeId: number } | { tipo: "vencedor"; confrontoIndex: number }> = [];
    if (possuiPreliminar) {
      for (let i = 0; i < Math.max(quantidadeFolgas, partidasPreliminares); i++) {
        if (i < quantidadeFolgas) participantesPrimeiraFase.push({ tipo: "equipe", equipeId: equipes[i].id });
        if (i < partidasPreliminares) participantesPrimeiraFase.push({ tipo: "vencedor", confrontoIndex: i });
      }
    } else {
      equipes.forEach((equipe) => participantesPrimeiraFase.push({ tipo: "equipe", equipeId: equipe.id }));
    }

    const fases: Array<{ nome: string; quantidade: number }> = [];
    if (possuiPreliminar) fases.push({ nome: "preliminar", quantidade: partidasPreliminares });
    let equipesNaRodada = possuiPreliminar ? tamanhoChave / 2 : tamanhoChave;
    while (equipesNaRodada >= 2) {
      fases.push({ nome: nomeFase(equipesNaRodada), quantidade: equipesNaRodada / 2 });
      equipesNaRodada /= 2;
    }

    const idsPorFase: number[][] = [];
    await prisma.$transaction(async (tx) => {
      for (let faseIndex = 0; faseIndex < fases.length; faseIndex++) {
        const fase = fases[faseIndex];
        const criados: number[] = [];
        for (let ordem = 1; ordem <= fase.quantidade; ordem++) {
          let equipe1Id: number | undefined;
          let equipe2Id: number | undefined;
          if (!possuiPreliminar && faseIndex === 0) {
            equipe1Id = equipes[(ordem - 1) * 2]?.id;
            equipe2Id = equipes[(ordem - 1) * 2 + 1]?.id;
          } else if (possuiPreliminar && faseIndex === 0) {
            equipe1Id = equipes[quantidadeFolgas + (ordem - 1) * 2]?.id;
            equipe2Id = equipes[quantidadeFolgas + (ordem - 1) * 2 + 1]?.id;
          }
          const confronto = await tx.confronto.create({ data: { campeonatoId, fase: fase.nome, ordem, equipe1Id, equipe2Id } });
          criados.push(confronto.id);
        }
        idsPorFase.push(criados);
      }

      const indicePrimeiraFasePrincipal = possuiPreliminar ? 1 : 0;
      if (possuiPreliminar) {
        const primeiraFasePrincipal = idsPorFase[indicePrimeiraFasePrincipal];
        for (let i = 0; i < primeiraFasePrincipal.length; i++) {
          const participanteA = participantesPrimeiraFase[i * 2];
          const participanteB = participantesPrimeiraFase[i * 2 + 1];
          const dados: { equipe1Id?: number; equipe2Id?: number } = {};
          if (participanteA.tipo === "equipe") dados.equipe1Id = participanteA.equipeId;
          else await tx.confronto.update({ where: { id: idsPorFase[0][participanteA.confrontoIndex] }, data: { proximoConfrontoId: primeiraFasePrincipal[i], slotProximo: "A" } });
          if (participanteB.tipo === "equipe") dados.equipe2Id = participanteB.equipeId;
          else await tx.confronto.update({ where: { id: idsPorFase[0][participanteB.confrontoIndex] }, data: { proximoConfrontoId: primeiraFasePrincipal[i], slotProximo: "B" } });
          await tx.confronto.update({ where: { id: primeiraFasePrincipal[i] }, data: dados });
        }
      }

      for (let faseIndex = indicePrimeiraFasePrincipal; faseIndex < idsPorFase.length - 1; faseIndex++) {
        for (let j = 0; j < idsPorFase[faseIndex].length; j++) {
          await tx.confronto.update({ where: { id: idsPorFase[faseIndex][j] }, data: {
            proximoConfrontoId: idsPorFase[faseIndex + 1][Math.floor(j / 2)],
            slotProximo: j % 2 === 0 ? "A" : "B",
          } });
        }
      }
      await tx.campeonato.update({ where: { id: campeonatoId }, data: { status: "em_andamento" } });
    });

    const confrontos = await prisma.confronto.findMany({ where: { campeonatoId }, include: { equipe1: true, equipe2: true }, orderBy: { id: "asc" } });
    return successResponse(confrontos, "Chaveamento criado.", 201);
  } catch (error) {
    console.error("Erro ao gerar chaveamento:", error);
    return commonErrors.internalServerError();
  }
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const session = await auth(); if (!session?.user) return commonErrors.unauthorized();
    const { id } = await params; const body = await request.json();
    const confrontoId = Number(body.confrontoId); const campeonatoId = Number(id);
    const confronto = await prisma.confronto.findFirst({ where: { id: confrontoId, campeonatoId }, include: { partida: true } });
    if (!confronto) return errorResponse("Confronto não encontrado.", 404);
    const equipe1Id = body.equipe1Id !== undefined ? (body.equipe1Id ? Number(body.equipe1Id) : null) : confronto.equipe1Id;
    const equipe2Id = body.equipe2Id !== undefined ? (body.equipe2Id ? Number(body.equipe2Id) : null) : confronto.equipe2Id;
    const [e1, e2] = await Promise.all([
      equipe1Id ? prisma.equipe.findFirst({ where: { id: equipe1Id, campeonatoId } }) : null,
      equipe2Id ? prisma.equipe.findFirst({ where: { id: equipe2Id, campeonatoId } }) : null,
    ]);
    if (equipe1Id && !e1 || equipe2Id && !e2) return errorResponse("As equipes precisam pertencer ao campeonato.", 400);
    if (e1 && e2 && e1.id === e2.id) return errorResponse("Um confronto não pode ter a mesma equipe nos dois lados.", 400);
    const data: { equipe1Id?: number | null; equipe2Id?: number | null; vencedorId?: number | null; status?: string } = {};
    if (body.equipe1Id !== undefined) data.equipe1Id = equipe1Id;
    if (body.equipe2Id !== undefined) data.equipe2Id = equipe2Id;
    if (body.equipe1Id !== undefined || body.equipe2Id !== undefined) {
      data.vencedorId = null;
      data.status = confronto.partida ? "em_andamento" : "aguardando";
    }
    if (body.vencedorId !== undefined) {
      const vencedorId = body.vencedorId ? Number(body.vencedorId) : null;
      if (vencedorId && ![equipe1Id, equipe2Id].includes(vencedorId)) return errorResponse("O vencedor precisa ser uma das equipes do confronto.", 400);
      data.vencedorId = vencedorId;
      data.status = vencedorId ? "finalizado" : "empate";
    }
    const atualizado = await prisma.confronto.update({ where: { id: confrontoId }, data, include: { equipe1: true, equipe2: true, vencedor: true } });
    if (confronto.partida && (body.equipe1Id !== undefined || body.equipe2Id !== undefined)) {
      await prisma.partida.update({ where: { id: confronto.partida.id }, data: {
        equipe1: e1?.nome ?? "A definir",
        equipe2: e2?.nome ?? "A definir",
        equipe1Id,
        equipe2Id,
      } });
    }
    if (body.vencedorId) {
      if (confronto.proximoConfrontoId) {
        await prisma.confronto.update({ where: { id: confronto.proximoConfrontoId }, data: confronto.slotProximo === "A" ? { equipe1Id: Number(body.vencedorId) } : { equipe2Id: Number(body.vencedorId) } });
      } else {
        await prisma.campeonato.update({ where: { id: campeonatoId }, data: { status: "finalizado" } });
      }
    }
    return successResponse(atualizado, "Confronto atualizado.");
  } catch (error) { console.error(error); return commonErrors.internalServerError(); }
}
