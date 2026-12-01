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
      className={`relative flex min-h-0 min-w-0 flex-1 items-center justify-center ${
        grande ? "pt-4 sm:pt-6" : ""
      }`}
    >
      {/* A moldura acompanha exatamente as dimensões do vídeo. */}
      <div
        className={`
          relative inline-flex min-h-0 min-w-0 max-h-full max-w-full
          rounded-2xl border-2 p-0 transition-[border-color,box-shadow] duration-500
          sm:rounded-3xl
          ${
            ativo
              ? "border-yellow-400 shadow-[0_0_60px_rgba(250,204,21,0.3)]"
              : "border-slate-700"
          }
        `}
      >
        <div className="relative inline-flex min-h-0 min-w-0 max-h-full max-w-full overflow-hidden rounded-[calc(1rem-2px)] sm:rounded-[calc(1.5rem-2px)]">
          <video
            src={video}
            autoPlay
            loop
            muted
            playsInline
            className={
              grande
                ? "block h-auto w-auto max-h-full max-w-full object-contain"
                : "block aspect-[9/16] h-44 w-auto max-w-full object-cover sm:h-56 lg:h-64"
            }
          />

          <div
            className={`absolute inset-x-0 bottom-0 flex flex-col items-center bg-gradient-to-t from-black via-black/80 to-transparent px-2 ${
              grande
                ? "pb-5 pt-16 sm:pb-8"
                : "pb-2.5 pt-8 sm:px-2.5 sm:pb-3 sm:pt-10"
            }`}
          >
            <p
              className={`max-w-full truncate text-center font-black uppercase tracking-wide text-white drop-shadow-md ${
                grande
                  ? "text-lg sm:text-2xl lg:text-4xl"
                  : "text-xs sm:text-sm lg:text-base"
              }`}
            >
              {nome}
            </p>
            <div className="mt-1 rounded-lg border border-white/10 bg-black/60 px-3 py-0.5 backdrop-blur-sm sm:px-3.5 sm:py-1">
              <p
                className={`text-center font-black text-yellow-400 drop-shadow-[0_2px_10px_rgba(250,204,21,0.5)] ${
                  grande
                    ? "text-3xl sm:text-5xl lg:text-7xl"
                    : "text-xl sm:text-2xl lg:text-3xl"
                }`}
              >
                {pontos}
              </p>
            </div>
          </div>
        </div>

        {ativo && (
          <div className="absolute right-3 top-0 z-20 -translate-y-1/2 rounded-sm border border-yellow-300 bg-yellow-400 px-1.5 py-0.5 text-[7px] font-black uppercase leading-none tracking-wide text-slate-950 shadow-sm sm:right-4 sm:px-2 sm:text-[8px]">
            Vez da equipe
          </div>
        )}
      </div>
    </div>
  );
}
