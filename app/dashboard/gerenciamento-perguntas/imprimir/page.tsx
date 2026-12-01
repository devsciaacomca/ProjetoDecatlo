import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function ImprimirPerguntasPage() {
  const session = await auth();

  if (!session?.user) redirect("/login");
  if (!session.user.permissions?.includes("perguntas.gerenciar")) redirect("/logout");

  const perguntas = await prisma.pergunta.findMany({
    orderBy: [{ assunto: "asc" }, { id: "asc" }],
    include: { alternativas: { orderBy: { id: "asc" } } },
  });

  return (
    <main className="print-document mx-auto min-h-screen max-w-4xl bg-white p-8 text-black print:p-0" style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
      <p className="no-print mb-6 text-right text-sm text-slate-500">Impressão do banco completo: {perguntas.length} perguntas.</p>
      <header className="mb-8 mt-4 border-b-2 border-black pb-4 text-center">
        <h1 className="text-3xl font-black uppercase tracking-widest">Decatlo</h1>
        <p className="mt-2 text-lg font-bold">Banco de Perguntas — Com Gabarito e Explicação</p>
        <p className="mt-1 text-xs text-slate-600">Total: {perguntas.length} perguntas</p>
      </header>

      <div className="space-y-8">
        {perguntas.map((pergunta, index) => (
          <article key={pergunta.id} className="print-question border-b border-slate-200 pb-6">
            <div className="print-question-heading mb-2 flex flex-wrap gap-2 border-b border-slate-200 pb-1 text-xs font-bold uppercase text-slate-500">
              <span>#{pergunta.id}</span><span>•</span><span>{pergunta.assunto}</span><span>•</span><span>{pergunta.tipo === "objetiva" ? "Objetiva" : "Aberta"}</span>
            </div>
            <p className="mb-3 text-base font-semibold leading-relaxed">{index + 1}. {pergunta.enunciado}</p>

            {pergunta.tipo === "objetiva" && pergunta.alternativas.length > 0 && (
              <ol className="print-question-alternatives mb-3 ml-6 list-[upper-alpha] space-y-1">
                {pergunta.alternativas.map((alternativa) => <li key={alternativa.id}>{alternativa.texto}</li>)}
              </ol>
            )}

            <div className="print-question-answer rounded-lg border border-slate-300 bg-slate-100 p-3">
              <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-700">Resposta correta</p>
              <p className="font-bold text-slate-900">{pergunta.respostaCorreta}</p>
              <p className="mb-1 mt-3 text-xs font-bold uppercase tracking-widest text-slate-700">Explicação</p>
              <p className="text-sm text-slate-800">{pergunta.explicacao || "Sem explicação registrada."}</p>
            </div>
          </article>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('load', () => window.setTimeout(() => window.print(), 250));" }} />
    </main>
  );
}
