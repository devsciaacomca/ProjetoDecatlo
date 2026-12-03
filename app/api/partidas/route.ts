import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  successResponse,
  errorResponse,
  commonErrors,
} from "@/lib/api-response";
import { registrarAuditoria } from "@/lib/auditoria";

function embaralhar<T>(itens: T[]) {
  const copia = [...itens];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return commonErrors.unauthorized();
    }

    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const campeonatoId = url.searchParams.get("campeonatoId");

    const partidas = await prisma.partida.findMany({
      where: { ...(status ? { status } : {}), ...(campeonatoId ? { campeonatoId: Number(campeonatoId) } : {}) },
      include: {
        perguntasSelecionadas: {
          orderBy: { ordem: "asc" },
          select: {
            ordem: true,
            perguntaId: true,
          },
        },
      },
      orderBy: { data: "desc" },
    });

    const partidasNormalizadas = partidas.map((partida) => ({
      ...partida,
      // Uma partida pausada continua sendo uma partida ativa; o cronômetro
      // é uma informação separada do ciclo de vida da partida.
      statusLista: partida.status === "pausada" ? "em_andamento" : partida.status,
      estadoCronometro: partida.status === "pausada" ? "pausado" : partida.status === "em_andamento" ? "ativo" : "inativo",
    }));

    return successResponse(partidasNormalizadas, "Partidas carregadas com sucesso");
  } catch (error) {
    console.error("Erro ao buscar partidas:", error);
    return commonErrors.internalServerError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return commonErrors.unauthorized();
    }

    const body = await request.json();

    const nome = String(body.nome ?? "").trim();
    let equipe1 = String(body.equipe1 ?? "").trim();
    let equipe2 = String(body.equipe2 ?? "").trim();
    const tipo = String(body.tipoPergunta ?? "objetiva");
    const totalPerguntas = Number(body.totalPerguntas);
    const tempoResposta = Number(body.tempoResposta);
    const embaralharPerguntas = Boolean(body.embaralharPerguntas);
    const mostrarExplicacao = Boolean(body.mostrarExplicacao);
    const permitirPular = Boolean(body.permitirPular);
    const campeonatoId = body.campeonatoId ? Number(body.campeonatoId) : null;
    const confrontoId = body.confrontoId ? Number(body.confrontoId) : null;
    const equipe1Id = body.equipe1Id ? Number(body.equipe1Id) : null;
    const equipe2Id = body.equipe2Id ? Number(body.equipe2Id) : null;
    const perguntaIds: number[] = Array.isArray(body.perguntaIds)
      ? body.perguntaIds
          .map((valor: unknown) => Number(valor))
          .filter((valor: number) => Number.isInteger(valor))
      : [];
    const assuntos = Array.isArray(body.assuntos)
      ? body.assuntos.filter(
          (item: unknown): item is string => typeof item === "string",
        )
      : [];

    if (!nome || !equipe1 || !equipe2) {
      return errorResponse("Nome e equipes são obrigatórios.", 400);
    }

    if (equipe1 === equipe2) {
      return errorResponse("As equipes da partida devem ser diferentes.", 400);
    }

    if (!Number.isInteger(totalPerguntas) || totalPerguntas < 1) {
      return errorResponse(
        "A quantidade de perguntas deve ser maior que zero.",
        400,
      );
    }

    if (!Number.isInteger(tempoResposta) || tempoResposta < 5) {
      return errorResponse(
        "O tempo de resposta deve ser de pelo menos 5 segundos.",
        400,
      );
    }

    if (tipo !== "objetiva" && tipo !== "aberta") {
      return errorResponse("Tipo de pergunta inválido.", 400);
    }

    if (assuntos.length === 0) {
      return errorResponse("Selecione pelo menos um assunto.", 400);
    }

    if (campeonatoId) {
      const campeonato = await prisma.campeonato.findUnique({ where: { id: campeonatoId } });
      if (!campeonato) return errorResponse("Campeonato não encontrado.", 404);
    }
    if (confrontoId) {
      const confronto = await prisma.confronto.findFirst({ where: { id: confrontoId, campeonatoId: campeonatoId ?? undefined } });
      if (!confronto) return errorResponse("Confronto não encontrado neste campeonato.", 404);
      if (confronto.equipe1Id !== equipe1Id || confronto.equipe2Id !== equipe2Id) return errorResponse("As equipes informadas não correspondem ao confronto selecionado.", 400);
      if (await prisma.partida.findUnique({ where: { confrontoId } })) return errorResponse("Este confronto já possui uma partida cadastrada.", 409);
    }
    if (campeonatoId && (equipe1Id || equipe2Id)) {
      const equipesVinculadas = await prisma.equipe.findMany({ where: { campeonatoId, id: { in: [equipe1Id, equipe2Id].filter((v): v is number => v !== null) } } });
      if (equipesVinculadas.length !== 2) return errorResponse("As equipes precisam pertencer ao campeonato selecionado.", 400);
      equipe1 = equipesVinculadas.find((e) => e.id === equipe1Id)?.nome ?? equipe1;
      equipe2 = equipesVinculadas.find((e) => e.id === equipe2Id)?.nome ?? equipe2;
      if (equipe1 === equipe2) return errorResponse("As equipes da partida devem ser diferentes.", 400);
    }

    const perguntasDisponiveis = await prisma.pergunta.findMany({
      where: {
        tipo,
        assunto: {
          in: assuntos,
        },
      },
      select: {
        id: true,
      },
    });

    const idsUnicos: number[] = Array.from(new Set<number>(perguntaIds));
    const mapaDisponiveis = new Map(perguntasDisponiveis.map((pergunta) => [pergunta.id, pergunta]));
    const selecionadasBase = idsUnicos
      .map((id) => mapaDisponiveis.get(id))
      .filter((pergunta): pergunta is { id: number } => Boolean(pergunta));

    if (selecionadasBase.length < 1) {
      return errorResponse("Selecione perguntas do banco para compor a partida.", 400);
    }
    if (embaralharPerguntas && selecionadasBase.length < totalPerguntas) {
      return errorResponse(
        `A lista de candidatas precisa ter pelo menos ${totalPerguntas} perguntas. Selecionadas: ${selecionadasBase.length}.`,
        400,
      );
    }
    if (!embaralharPerguntas && selecionadasBase.length !== totalPerguntas) {
      return errorResponse(
        `A seleção manual deve conter exatamente ${totalPerguntas} perguntas. Selecionadas: ${selecionadasBase.length}.`,
        400,
      );
    }

    const selecionadas = (embaralharPerguntas
      ? embaralhar(selecionadasBase).slice(0, totalPerguntas)
      : selecionadasBase
    ).map((pergunta, index) => ({
      perguntaId: pergunta.id,
      ordem: index + 1,
    }));

    const novaPartida = await prisma.partida.create({
      data: {
        nome,
        equipe1,
        equipe2,
        status: "pronta",
        perguntas: selecionadas.length,
        perguntaAtual: 0,
        pontuacaoEquipeA: 0,
        pontuacaoEquipeB: 0,
        tempoResposta,
        embaralharPerguntas,
        mostrarExplicacao,
        permitirPular,
        equipeDaVez: "nenhuma",
        tempoRestante: tempoResposta,
        respostaVisivel: false,
        data: new Date(),
        ...(campeonatoId ? { campeonato: { connect: { id: campeonatoId } } } : {}),
        ...(confrontoId ? { confronto: { connect: { id: confrontoId } } } : {}),
        ...(equipe1Id ? { equipe1Cadastro: { connect: { id: equipe1Id } } } : {}),
        ...(equipe2Id ? { equipe2Cadastro: { connect: { id: equipe2Id } } } : {}),
        perguntasSelecionadas: {
          create: selecionadas,
        },
      },
      include: {
        perguntasSelecionadas: {
          orderBy: { ordem: "asc" },
        },
      },
    });
    if (confrontoId) {
      await prisma.confronto.update({ where: { id: confrontoId }, data: { status: "em_andamento" } });
    }
    await registrarAuditoria({
      session,
      acao: "CRIACAO_PARTIDA",
      entidade: "Partida",
      entidadeId: novaPartida.id,
      descricao: `Criou a partida "${novaPartida.nome}".`,
      detalhes: {
        nome: novaPartida.nome,
        equipe1: novaPartida.equipe1,
        equipe2: novaPartida.equipe2,
        campeonatoId: novaPartida.campeonatoId,
        confrontoId: novaPartida.confrontoId,
        perguntas: novaPartida.perguntas,
        tempoResposta: novaPartida.tempoResposta,
      },
    });
    return successResponse(
      novaPartida,
      "Partida criada com perguntas selecionadas do banco.",
      201,
    );
  } catch (error) {
    console.error("Erro ao criar partida:", error);
    return commonErrors.internalServerError();
  }
}
