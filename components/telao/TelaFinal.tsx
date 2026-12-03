"use client";

import { Trophy } from "lucide-react";

type TelaFinalProps = {
  equipe1: string;
  equipe2: string;
  pontos1: number;
  pontos2: number;
  videoEquipe1: string;
  videoEquipe2: string;
};

export default function TelaFinal({
  equipe1,
  equipe2,
  pontos1,
  pontos2,
  videoEquipe1,
  videoEquipe2,
}: TelaFinalProps) {
  const vencedor = pontos1 > pontos2 ? "A" : pontos2 > pontos1 ? "B" : "EMPATE";
  const equipeVencedora = vencedor === "A" ? equipe1 : vencedor === "B" ? equipe2 : null;
  const videoVencedor = vencedor === "A" ? videoEquipe1 : vencedor === "B" ? videoEquipe2 : "";

  return (
    <main className="flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-950 px-3 py-3 text-white sm:px-6 sm:py-4">
      <header className="flex shrink-0 items-center justify-center gap-3 pb-2">
        <Trophy className="text-yellow-400" size={26}/>
        <p className="text-xs font-black uppercase tracking-[0.35em] text-yellow-400 sm:text-sm">Resultado final</p>
        <Trophy className="text-yellow-400" size={26}/>
      </header>

      <section className="flex min-h-0 flex-1 flex-col items-center justify-center">
        {vencedor === "EMPATE" ? (
          <div className="flex w-full flex-1 flex-col items-center justify-center">
            <h1 className="text-4xl font-black uppercase sm:text-6xl lg:text-7xl">Empate!</h1>
            <p className="mt-2 text-center text-sm text-slate-400 sm:text-lg">As equipes terminaram com a mesma pontuação.</p>
          </div>
        ) : (
          <>
            <h1 className="shrink-0 max-w-full truncate text-center text-3xl font-black uppercase sm:text-5xl lg:text-6xl">{equipeVencedora}</h1>
            <p className="mb-3 mt-1 shrink-0 text-sm font-bold uppercase tracking-widest text-slate-400 sm:text-lg">Venceu a partida!</p>
            <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-xl bg-black shadow-2xl">
              {videoVencedor ? (
                <video
                  key={videoVencedor}
                  src={videoVencedor}
                  autoPlay
                  playsInline
                  muted
                  controls={false}
                  className="block max-h-full max-w-full object-contain"
                  onEnded={(event) => {
                    const video = event.currentTarget;
                    video.currentTime = 0;
                    video.play().catch(() => {});
                  }}
                />
              ) : (
                <p className="px-4 text-center text-sm text-slate-400">Vídeo de vitória não configurado para esta equipe nesta partida.</p>
              )}
            </div>
          </>
        )}
      </section>

      <footer className="mx-auto mt-3 grid w-full max-w-4xl shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
        <div className={`rounded-xl border p-3 text-center sm:p-4 ${vencedor === "A" ? "border-yellow-400/60 bg-yellow-400/10" : "border-slate-800 bg-slate-900"}`}>
          <p className="truncate text-xs font-black uppercase tracking-wider text-slate-400 sm:text-sm">{equipe1}</p>
          <p className="mt-1 text-3xl font-black sm:text-5xl">{pontos1}</p>
          {vencedor === "A" && <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-yellow-400">Vencedora</p>}
        </div>
        <span className="text-lg font-black text-slate-600 sm:text-2xl">×</span>
        <div className={`rounded-xl border p-3 text-center sm:p-4 ${vencedor === "B" ? "border-yellow-400/60 bg-yellow-400/10" : "border-slate-800 bg-slate-900"}`}>
          <p className="truncate text-xs font-black uppercase tracking-wider text-slate-400 sm:text-sm">{equipe2}</p>
          <p className="mt-1 text-3xl font-black sm:text-5xl">{pontos2}</p>
          {vencedor === "B" && <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-yellow-400">Vencedora</p>}
        </div>
      </footer>
    </main>
  );
}
