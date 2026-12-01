import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect, notFound } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function ImprimirPartidaPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!session.user.permissions?.includes("perguntas.gerenciar") && !session.user.permissions?.includes("jogo.gerenciar")) redirect("/logout");

  const { id } = await params;
  const partida = await prisma.partida.findUnique({
    where: { id },
    include: { perguntasSelecionadas: { orderBy: { ordem: "asc" }, include: { pergunta: { include: { alternativas: { orderBy: { id: "asc" } } } } } } },
  });
  if (!partida) notFound();

  return (
    <main className="print-document mx-auto min-h-screen max-w-4xl bg-white p-6 text-black print:p-0">
      <p className="no-print mb-6 text-right text-sm text-slate-500">Impressão das {partida.perguntasSelecionadas.length} perguntas vinculadas a esta partida.</p>
      <header className="mb-8 border-b-2 border-black pb-4 text-center">
        <h1 className="text-2xl font-black">DECATLO</h1>
        <h2 className="mt-2 text-lg font-bold">{partida.nome}</h2>
        <p>{partida.equipe1} × {partida.equipe2}</p>
        <p className="mt-1 text-sm">Perguntas da partida — com gabarito</p>
        <p className="mt-1 text-xs text-slate-600">Total: {partida.perguntasSelecionadas.length} perguntas</p>
      </header>

      <div className="space-y-7">
        {partida.perguntasSelecionadas.map(({ ordem, pergunta }) => (
          <article className="print-question border-b border-slate-200 pb-5" key={`${ordem}-${pergunta.id}`}>
            <p className="print-question-heading mb-2 text-xs font-bold uppercase text-slate-600">Pergunta {ordem} · {pergunta.assunto} · {pergunta.tipo}</p>
            <h3 className="mb-3 text-base font-semibold">{pergunta.enunciado}</h3>
            {pergunta.tipo === "objetiva" && (
              <ol className="print-question-alternatives mb-3 ml-6 list-[upper-alpha] space-y-1">
                {pergunta.alternativas.map((alternativa) => <li key={alternativa.id}>{alternativa.texto}</li>)}
              </ol>
            )}
            <div className="print-question-answer rounded border border-slate-300 bg-slate-50 p-3">
              <p><strong>Resposta:</strong> {pergunta.respostaCorreta}</p>
              {pergunta.explicacao && <p className="mt-2"><strong>Explicação:</strong> {pergunta.explicacao}</p>}
            </div>
          </article>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('load', () => window.setTimeout(() => window.print(), 250));" }} />
    </main>
  );
}
