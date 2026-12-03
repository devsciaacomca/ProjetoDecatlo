import { errorResponse } from "@/lib/api-response";

/**
 * Endpoint descontinuado.
 * Os vídeos gerais de confronto e empate foram removidos do modelo de campeonato.
 * Os vídeos de vitória agora são enviados diretamente na configuração da partida.
 */
export async function POST() {
  return errorResponse(
    "O envio de vídeos gerais do campeonato foi descontinuado. Configure os vídeos de vitória na própria partida.",
    410,
  );
}
