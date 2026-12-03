"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import Mascote from "@/components/telao/Mascote";
import Cronometro from "@/components/telao/Cronometro";
import Question from "@/components/telao/Question";
import TelaFinal from "@/components/telao/TelaFinal";

import { GameProvider, useGame } from "@/contexts/GameContext";

function TelaoContent() {
  const {
    partida,
    pergunta,
    estado,
    configuracao,
    sincronizado,
    carregando,
    erro,
  } = useGame();

  const resultadoChave = estado.resultado
    ? `${estado.resultado}-${estado.equipeQueRespondeu}-${estado.perguntaAtual}-${estado.tentativa}`
    : null;

  const [prevResultadoChave, setPrevResultadoChave] = useState(resultadoChave);
  const [resultadoIncorretoVisivel, setResultadoIncorretoVisivel] = useState(
    estado.resultado === "incorreta",
  );

  if (resultadoChave !== prevResultadoChave) {
    setPrevResultadoChave(resultadoChave);
    setResultadoIncorretoVisivel(estado.resultado === "incorreta");
  }

  useEffect(() => {
    if (!resultadoIncorretoVisivel || estado.resultado !== "incorreta") return;

    const timer = window.setTimeout(() => {
      setResultadoIncorretoVisivel(false);
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [resultadoIncorretoVisivel, estado.resultado, resultadoChave]);

  if (carregando) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 text-white">
        {" "}
        <p className="text-sm text-slate-300">Carregando partida... </p>{" "}
      </main>
    );
  }

  if (erro) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 text-white">
        {" "}
        <p className="text-red-300">{erro}</p>{" "}
      </main>
    );
  }

  if (estado.status === "finalizada") {
    return (
      <TelaFinal
        equipe1={partida.equipe1}
        equipe2={partida.equipe2}
        pontos1={estado.pontos.equipe1}
        pontos2={estado.pontos.equipe2}
        videoEquipe1={partida.videoVitoriaEquipe1 || ""}
        videoEquipe2={partida.videoVitoriaEquipe2 || ""}
      />
    );
  }

  const equipeDaVez =
    estado.equipeDaVez === "A" || (!estado.equipeDaVez && estado.equipeQueRespondeu === "A")
      ? partida.equipe1
      : estado.equipeDaVez === "B" || (!estado.equipeDaVez && estado.equipeQueRespondeu === "B")
        ? partida.equipe2
        : "";

  if (estado.tela !== "pergunta") {
    const primeiroAguardando = estado.tela === "aguardando_inicio";
    return (
      <main className="relative flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-slate-950 px-2 pb-2 pt-2 text-white sm:px-6 sm:pb-4 sm:pt-4">
        {primeiroAguardando && (
          <header className="z-10 flex shrink-0 items-center justify-center pb-[clamp(0.5rem,2dvh,1.5rem)] pt-1">
            <h1 className="text-center text-[clamp(1.1rem,4dvh,3rem)] font-black uppercase tracking-[0.16em] text-white drop-shadow-lg">
              AGUARDANDO INÍCIO
            </h1>
          </header>
        )}
        <section className="relative flex min-h-0 flex-1 items-center justify-center gap-1 py-1 sm:gap-4 sm:py-2">
          <div className="flex h-full min-h-0 w-full min-w-0 items-center justify-center gap-[clamp(0.25rem,1vw,1rem)] overflow-hidden">
            <Mascote grande nome={partida.equipe1} video={partida.equipe1Cadastro?.videoMascote || "/videos/mascote-alfa1.mp4"} ativo={estado.equipeDaVez === "A"} pontos={estado.pontos.equipe1} />
            <div className="z-10 flex shrink-0 items-center px-0.5 text-[clamp(1rem,4dvh,2.75rem)] font-black text-yellow-400 sm:px-2">×</div>
            <Mascote grande nome={partida.equipe2} video={partida.equipe2Cadastro?.videoMascote || "/videos/mascote-alfa2.mp4"} ativo={estado.equipeDaVez === "B"} pontos={estado.pontos.equipe2} />
          </div>
        </section>
        <div className="absolute right-4 top-3 rounded-full bg-black/60 px-3 py-1 text-xs text-slate-300">{sincronizado ? "Sincronizado" : "Conectando"}</div>
      </main>
    );
  }

  if (!pergunta) {
    return (
      <main className="flex h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 text-white">
        {" "}
        <div className="text-center">
          {" "}
          <h1 className="text-2xl font-black sm:text-3xl">
            Aguardando pergunta{" "}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            O apresentador ainda não selecionou uma pergunta.
          </p>
          <p className="mt-4 text-xs text-slate-600">
            {sincronizado ? "Sincronizado" : "Aguardando controlador"}
          </p>
        </div>
      </main>
    );
  }

  const cronometroPausado =
    estado.status === "pausada" && estado.tempoRestante > 0;

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-slate-950 text-white">
      {/* HEADER */}
      <header className="flex shrink-0 items-center justify-center border-b border-slate-800 px-4 py-2 sm:px-6 lg:py-3">
        <div className="text-center leading-tight">
          <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-yellow-400 sm:text-[10px]">
            Decatlo
          </p>

          <h1 className="text-base font-black sm:text-lg lg:text-xl">
            {partida.nome}
          </h1>
        </div>
      </header>

      {/* CONTEÚDO */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-2 sm:px-5 sm:py-3 lg:px-8">
        {/* MASCOTES / CRONÔMETRO */}
        <div className="flex h-[clamp(6.5rem,24dvh,17rem)] min-h-0 shrink-0 items-center justify-center gap-[clamp(0.25rem,1.5vw,2.5rem)] overflow-visible">
          <Mascote
            nome={partida.equipe1}
            video={partida.equipe1Cadastro?.videoMascote || "/videos/mascote-alfa1.mp4"}
            ativo={estado.equipeDaVez === "A"}
            pontos={estado.pontos.equipe1}
          />

          <div className="flex shrink-0 flex-col items-center justify-center">
            <Cronometro timeLeft={estado.tempoRestante} />

            {/* Espaço permanente para evitar deslocamento */}
            <div className="flex h-3 items-center justify-center">
              <span
                className={`text-[8px] font-bold uppercase tracking-widest transition-opacity ${
                  cronometroPausado ? "opacity-60" : "opacity-0"
                }`}
              >
                Pausado
              </span>
            </div>
          </div>

          <Mascote
            nome={partida.equipe2}
            video={partida.equipe2Cadastro?.videoMascote || "/videos/mascote-alfa2.mp4"}
            ativo={estado.equipeDaVez === "B"}
            pontos={estado.pontos.equipe2}
          />
        </div>

        {/* EQUIPE DA VEZ */}
        <div className="flex h-8 shrink-0 items-center justify-center sm:h-9">
          <div className="rounded-full border border-slate-700 bg-slate-900 px-4 py-1 text-[10px] font-black uppercase tracking-widest text-yellow-400 sm:text-xs">
            {estado.cicloEncerrado ? `${equipeDaVez} respondeu` : `${equipeDaVez} responde`}
            {estado.tentativa === 2 && !estado.cicloEncerrado && <span className="ml-2 text-amber-300">• RÉPLICA — 0,5 PONTO</span>}
          </div>
        </div>

        {/* ÁREA PRINCIPAL */}
        <div className="min-h-0 flex-1 overflow-hidden px-1 py-1">
          <div className="mx-auto flex h-full w-full max-w-5xl items-stretch justify-center">
            <Question
              pergunta={pergunta}
              numero={estado.perguntaAtual}
              total={configuracao.totalPerguntas}
              respostaVisivel={estado.respostaVisivel}
              resultado={estado.resultado}
              resultadoChave={resultadoChave}
            />
          </div>
        </div>

        {/* RESULTADO — ALTURA RESERVADA */}
        <div className="flex h-12 shrink-0 items-center justify-center sm:h-14">
          <div
            className={`w-full max-w-xl rounded-lg px-4 py-2 text-center transition-opacity duration-200 ${
              estado.resultado === "correta"
                ? "bg-green-500/10 text-green-300 ring-1 ring-green-500/30 opacity-100"
                : estado.resultado === "incorreta" && resultadoIncorretoVisivel
                  ? "bg-red-500/10 text-red-300 ring-1 ring-red-500/30 opacity-100"
                  : "pointer-events-none opacity-0"
            }`}
          >
            <p className="text-[8px] font-black uppercase tracking-widest">
              Resultado
            </p>

            <p className="text-base font-black sm:text-lg">
              {estado.resultado === "correta"
                ? "Resposta correta!"
                : "Resposta incorreta"}
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="flex h-7 shrink-0 items-center justify-center border-t border-slate-800 px-4 sm:h-8">
        <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-600 sm:text-[9px]">
          {partida.nome} • {new Date(partida.data).toLocaleDateString("pt-BR")}
        </p>
      </footer>
    </main>
  );
}

export default function TelaoPage() {
  const params = useParams<{ id: string }>();

  return (
    <GameProvider partidaId={params.id} role="display">
      {" "}
      <TelaoContent />{" "}
    </GameProvider>
  );
}
