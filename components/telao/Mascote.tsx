export default function Mascote({
  nome,
  video,
  ativo,
  pontos,
  grande = false,
}: {
  nome: string;
  video: string;
  ativo: boolean;
  pontos: number;
  grande?: boolean;
}) {
  return (
    <div
      className={
        grande
          ? "relative flex h-full min-h-0 min-w-0 flex-1 basis-0 items-center justify-center"
          : "relative flex min-h-0 min-w-0 flex-none items-center justify-center"
      }
    >
      {/* A moldura acompanha o tamanho real do vídeo e não corta o selo superior. */}
      <div
        className={`relative inline-flex h-fit w-fit max-h-full max-w-full shrink-0 rounded-2xl border-2 p-0 sm:rounded-3xl ${
          ativo
            ? "border-yellow-400 shadow-[0_0_40px_rgba(250,204,21,0.25)]"
            : "border-slate-700"
        }`}
      >
        {/* Somente a área da imagem recebe overflow-hidden. */}
        <div className="relative h-fit w-fit max-h-full max-w-full overflow-hidden rounded-[0.8rem] sm:rounded-[1.3rem]">
          <video
            src={video}
            autoPlay
            loop
            muted
            playsInline
            className="block h-auto w-auto max-w-full shrink-0 object-contain"
            style={{
              // Mantém a proporção intrínseca e reduz apenas quando necessário.
              maxWidth: grande ? "min(42vw, 720px)" : "min(28vw, 320px)",
              maxHeight: grande ? "78dvh" : "22dvh",
            }}
          />

          {/* Identificação inferior permanece dentro da imagem e da moldura. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center bg-gradient-to-t from-black/95 via-black/65 to-transparent px-1 pb-1 pt-8 sm:px-2 sm:pb-2 sm:pt-12">
            <p className="max-w-full truncate text-center text-[clamp(8px,1.5dvh,16px)] font-black uppercase tracking-wide text-white drop-shadow-md">
              {nome}
            </p>
            <div className="mt-0.5 max-w-full rounded-lg border border-white/10 bg-black/60 px-2 py-0.5 backdrop-blur-sm sm:px-3">
              <p className="text-center text-[clamp(12px,2.8dvh,28px)] font-black text-yellow-400 drop-shadow-[0_2px_10px_rgba(250,204,21,0.5)]">
                {pontos}
              </p>
            </div>
          </div>
        </div>

        {/* Selo centralizado sobre a borda superior; escala com o tamanho disponível. */}
        {ativo && (
          <div className="pointer-events-none absolute left-1/2 top-0 z-20 w-max max-w-[calc(100%-0.5rem)] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-yellow-300 bg-slate-950/95 px-[clamp(4px,0.65vw,10px)] py-[clamp(1px,0.25dvh,4px)] text-center text-[clamp(6px,min(1vw,1.1dvh),11px)] font-black uppercase leading-none tracking-wide text-yellow-300 shadow-md">
            Vez da equipe
          </div>
        )}
      </div>
    </div>
  );
}
