import { prisma } from "@/lib/prisma";

export async function finalizarPartidaEAvancar(
  partidaId: string,
  pontuacaoEquipeA: number,
  pontuacaoEquipeB: number,
) {
  return prisma.$transaction(async (tx) => {
    const existente = await tx.partida.findUnique({
      where: { id: partidaId },
      include: { confronto: true },
    });
    if (!existente) return null;

    const foiFinalizadaAgora = existente.status !== "finalizada";
    const partida = await tx.partida.update({
      where: { id: partidaId },
      data: {
        status: "finalizada",
        pontuacaoEquipeA,
        pontuacaoEquipeB,
        cronometroFimEm: null,
      },
    });

    if (existente.confrontoId && existente.confronto) {
      const confronto = existente.confronto;
      const vencedorId =
        pontuacaoEquipeA > pontuacaoEquipeB
          ? existente.equipe1Id
          : pontuacaoEquipeB > pontuacaoEquipeA
            ? existente.equipe2Id
            : null;

      if (!vencedorId) {
        if (confronto.vencedorId && confronto.proximoConfrontoId && confronto.slotProximo) {
          const proximo = await tx.confronto.findUnique({ where: { id: confronto.proximoConfrontoId } });
          const equipeNoSlot = confronto.slotProximo === "A" ? proximo?.equipe1Id : proximo?.equipe2Id;
          if (equipeNoSlot === confronto.vencedorId) {
            await tx.confronto.update({
              where: { id: confronto.proximoConfrontoId },
              data: confronto.slotProximo === "A" ? { equipe1Id: null } : { equipe2Id: null },
            });
          }
        }
        await tx.confronto.update({
          where: { id: confronto.id },
          data: { vencedorId: null, status: "empate" },
        });
        if (!confronto.proximoConfrontoId && confronto.fase !== "repescagem") {
          await tx.campeonato.update({
            where: { id: confronto.campeonatoId },
            data: { status: "em_andamento" },
          });
        }
      } else {
        await tx.confronto.update({
          where: { id: confronto.id },
          data: { vencedorId, status: "finalizado" },
        });

        if (confronto.proximoConfrontoId && confronto.slotProximo) {
          const proximo = await tx.confronto.findUnique({
            where: { id: confronto.proximoConfrontoId },
          });
          if (proximo) {
            const equipeNoSlot = confronto.slotProximo === "A"
              ? proximo.equipe1Id
              : proximo.equipe2Id;
            if (equipeNoSlot && equipeNoSlot !== vencedorId && equipeNoSlot !== confronto.vencedorId) {
              throw new Error(
                `Não foi possível avançar o vencedor: o slot ${confronto.slotProximo} do próximo confronto já está ocupado.`,
              );
            }
            await tx.confronto.update({
              where: { id: proximo.id },
              data: confronto.slotProximo === "A"
                ? { equipe1Id: vencedorId }
                : { equipe2Id: vencedorId },
            });
          }
        } else if (confronto.fase !== "repescagem") {
          await tx.campeonato.update({
            where: { id: confronto.campeonatoId },
            data: { status: "finalizado" },
          });
        }
      }
    }

    return { partida, foiFinalizadaAgora };
  });
}
