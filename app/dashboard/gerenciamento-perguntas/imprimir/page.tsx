import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

type SearchParams = Promise<{ assunto?: string | string[]; imprimir?: string }>;

export default async function ImprimirPerguntasPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!session.user.permissions?.includes("perguntas.gerenciar")) redirect("/logout");

  const params = await searchParams;
  const selecionados = params.assunto ? (Array.isArray(params.assunto) ? params.assunto : [params.assunto]) : [];
  const imprimir = params.imprimir === "1";
  const assuntos = await prisma.pergunta.findMany({
    where: { assunto: { not: "" } },
    select: { assunto: true },
    distinct: ["assunto"],
    orderBy: { assunto: "asc" },
  });

  const perguntas = selecionados.length
    ? await prisma.pergunta.findMany({
        where: { assunto: { in: selecionados } },
        orderBy: [{ assunto: "asc" }, { id: "asc" }],
        include: { alternativas: { orderBy: { id: "asc" } } },
      })
    : [];

  return (
    <main className="print-document mx-auto min-h-screen max-w-4xl bg-white p-8 text-black print:p-0" style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
      <section className="no-print mb-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
        <h1 className="text-xl font-bold">Imprimir banco de perguntas</h1>
        <p className="mt-1 text-sm text-slate-600">Selecione um ou mais assuntos para gerar a impressão somente das perguntas correspondentes.</p>
        <form method="GET" className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <strong className="text-sm">Assuntos</strong>
            <span className="text-xs text-slate-500">{assuntos.length} assuntos cadastrados</span>
          </div>
          <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto rounded-lg border bg-white p-3 sm:grid-cols-2">
            {assuntos.map((item) => (
              <label key={item.assunto} className="flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm hover:bg-slate-50">
                <input type="checkbox" name="assunto" value={item.assunto} defaultChecked={selecionados.includes(item.assunto)} className="h-4 w-4 accent-slate-900"/>
                {item.assunto}
              </label>
            ))}
          </div>
          <input type="hidden" name="imprimir" value="1"/>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">{selecionados.length ? `${perguntas.length} perguntas correspondentes aos assuntos selecionados.` : "Nenhum assunto selecionado."}</p>
            <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">Preparar impressão</button>
          </div>
        </form>
      </section>

      {imprimir && selecionados.length > 0 ? (
        <>
          <p className="no-print mb-6 text-right text-sm text-slate-500">Impressão filtrada: {perguntas.length} perguntas.</p>
          <header className="mb-8 mt-4 border-b-2 border-black pb-4 text-center">
            <h1 className="text-3xl font-black uppercase tracking-widest">Decatlo</h1>
            <p className="mt-2 text-lg font-bold">Banco de Perguntas — Com Gabarito e Explicação</p>
            <p className="mt-1 text-xs text-slate-600">Assuntos: {selecionados.join(", ")}</p>
            <p className="mt-1 text-xs text-slate-600">Total: {perguntas.length} perguntas</p>
          </header>
          <div className="space-y-8">
            {perguntas.map((pergunta, index) => (
              <article key={pergunta.id} className="print-question border-b border-slate-200 pb-6">
                <div className="print-question-heading mb-2 flex flex-wrap gap-2 border-b border-slate-200 pb-1 text-xs font-bold uppercase text-slate-500">
                  <span>#{pergunta.id}</span><span>•</span><span>{pergunta.assunto}</span><span>•</span><span>{pergunta.tipo === "objetiva" ? "Objetiva" : "Aberta"}</span>
                </div>
                <p className="mb-3 text-base font-semibold leading-relaxed">{index + 1}. {pergunta.enunciado}</p>
                {pergunta.tipo === "objetiva" && pergunta.alternativas.length > 0 && <ol className="print-question-alternatives mb-3 ml-6 list-[upper-alpha] space-y-1">{pergunta.alternativas.map((alternativa) => <li key={alternativa.id}>{alternativa.texto}</li>)}</ol>}
                <div className="print-question-answer rounded-lg border border-slate-300 bg-slate-100 p-3">
                  <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-700">Resposta correta</p>
                  <p className="font-bold text-slate-900">{pergunta.respostaCorreta}</p>
                  <p className="mb-1 mt-3 text-xs font-bold uppercase tracking-widest text-slate-700">Explicação</p>
                  <p className="text-sm text-slate-800">{pergunta.explicacao || "Sem explicação registrada."}</p>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="no-print rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">
          Selecione os assuntos acima e clique em <strong>Preparar impressão</strong>. O documento será gerado com o gabarito e a explicação das perguntas filtradas.
        </div>
      )}
      {imprimir && selecionados.length > 0 && <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('load', () => window.setTimeout(() => window.print(), 500));" }} />}
    </main>
  );
}
