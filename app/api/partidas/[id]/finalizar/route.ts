import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { commonErrors, errorResponse, successResponse } from "@/lib/api-response";
import { registrarAuditoria } from "@/lib/auditoria";
import { finalizarPartidaEAvancar } from "@/lib/partidas/finalizar-partida";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) return commonErrors.unauthorized();
    const permissions = session.user.permissions ?? [];
    if (!permissions.includes("jogo.gerenciar") && !permissions.includes("administrador")) {
      return errorResponse("Você não possui permissão para finalizar a partida.", 403);
    }

    const { id } = await params;
    let body: { pontuacaoEquipeA?: number; pontuacaoEquipeB?: number } = {};
    try { body = await request.json(); } catch { body = {}; }

    const a = Number(body.pontuacaoEquipeA);
    const b = Number(body.pontuacaoEquipeB);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) {
      return errorResponse("Pontuações finais válidas são obrigatórias.", 400);
    }

    const resultado = await finalizarPartidaEAvancar(id, a, b);
    if (!resultado) return errorResponse("Partida não encontrada.", 404);

    if (resultado.foiFinalizadaAgora) {
      await registrarAuditoria({
        session,
        acao: "FINALIZACAO_PARTIDA",
        entidade: "Partida",
        entidadeId: resultado.partida.id,
        descricao: `Finalizou a partida "${resultado.partida.nome}".`,
        detalhes: { pontuacaoEquipeA: a, pontuacaoEquipeB: b },
      });
    }

    return successResponse(resultado.partida, "Partida finalizada e chaveamento atualizado.");
  } catch (error) {
    console.error("Erro ao finalizar partida:", error);
    return commonErrors.internalServerError();
  }
}
