"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Search, ListChecks } from "lucide-react";

type TipoPergunta = "objetiva" | "aberta";
type PerguntaLista = { id: number; assunto: string; enunciado: string };
type Paginacao = { pagina: number; total: number; totalPaginas: number };

function NovaPartidaForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const campeonatoId = searchParams.get("campeonatoId");
  const confrontoId = searchParams.get("confrontoId");
  const equipe1Id = searchParams.get("equipe1Id");
  const equipe2Id = searchParams.get("equipe2Id");

  const [etapa, setEtapa] = useState(0);
  const [nomeJogo, setNomeJogo] = useState("Decatlo");
  const [equipe1, setEquipe1] = useState("");
  const [equipe2, setEquipe2] = useState("");
  const [tipoPergunta, setTipoPergunta] = useState<TipoPergunta>("objetiva");
  const [tempoResposta, setTempoResposta] = useState(30);
  const [totalPerguntas, setTotalPerguntas] = useState(20);
  const [embaralharPerguntas, setEmbaralharPerguntas] = useState(false);
  const [mostrarExplicacao, setMostrarExplicacao] = useState(true);
  const [permitirPular, setPermitirPular] = useState(true);

  const [assuntos, setAssuntos] = useState<string[]>([]);
  const [assuntosSelecionados, setAssuntosSelecionados] = useState<string[]>([]);
  const [carregandoAssuntos, setCarregandoAssuntos] = useState(true);
  const [perguntasDisponiveis, setPerguntasDisponiveis] = useState<PerguntaLista[]>([]);
  const [perguntasSelecionadas, setPerguntasSelecionadas] = useState<number[]>([]);
  const [termoBusca, setTermoBusca] = useState("");
  const [assuntoFiltro, setAssuntoFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  const [paginacao, setPaginacao] = useState<Paginacao>({ pagina: 1, total: 0, totalPaginas: 1 });
  const [carregandoPerguntas, setCarregandoPerguntas] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    fetch("/api/perguntas?assuntos=true")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok || !j.success) throw new Error(j.error || "Erro ao carregar assuntos.");
        setAssuntos(j.data ?? []);
      })
      .catch((e) => setErro(e instanceof Error ? e.message : "Erro ao carregar assuntos."))
      .finally(() => setCarregandoAssuntos(false));
  }, []);

  useEffect(() => {
    if (!campeonatoId || !confrontoId) return;
    fetch(`/api/campeonatos/${campeonatoId}?secao=chaveamento`)
      .then((r) => r.json())
      .then((r) => {
        const confronto = r.data?.confrontos?.find((c: { id: number }) => c.id === Number(confrontoId));
        if (confronto) {
          setEquipe1(confronto.equipe1?.nome ?? "");
          setEquipe2(confronto.equipe2?.nome ?? "");
          setNomeJogo(`${r.data.nome} - ${confronto.fase} ${confronto.ordem}`);
        }
      })
      .catch(() => undefined);
  }, [campeonatoId, confrontoId]);

  const carregarPerguntas = useCallback(async (paginaSolicitada = 1) => {
    if (!assuntosSelecionados.length) {
      setPerguntasDisponiveis([]);
      setPaginacao({ pagina: 1, total: 0, totalPaginas: 1 });
      return;
    }
    setCarregandoPerguntas(true);
    try {
      const params = new URLSearchParams({
        tipo: tipoPergunta,
        assuntosFiltro: (assuntoFiltro ? [assuntoFiltro] : assuntosSelecionados).join(","),
        termo: termoBusca,
        porPagina: "12",
        pagina: String(paginaSolicitada),
        ordenarPor: "id",
        ordem: "asc",
      });
      const response = await fetch(`/api/perguntas?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Falha ao carregar perguntas.");
      setPerguntasDisponiveis(result.data.registros ?? []);
      setPaginacao(result.data.paginacao ?? { pagina: 1, total: 0, totalPaginas: 1 });
      setPagina(paginaSolicitada);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao carregar perguntas.");
    } finally {
      setCarregandoPerguntas(false);
    }
  }, [assuntosSelecionados, assuntoFiltro, termoBusca, tipoPergunta]);

  useEffect(() => {
    if (etapa !== 1) return;
    const timer = window.setTimeout(() => void carregarPerguntas(1), 250);
    return () => window.clearTimeout(timer);
  }, [etapa, carregarPerguntas]);

  function alternarAssunto(assunto: string) {
    setAssuntosSelecionados((old) => old.includes(assunto) ? old.filter((x) => x !== assunto) : [...old, assunto]);
    setPerguntasSelecionadas([]);
    setAssuntoFiltro("");
    setPagina(1);
  }

  function alternarPergunta(id: number, checked: boolean) {
    setPerguntasSelecionadas((old) => {
      if (checked) {
        if (!embaralharPerguntas && old.length >= totalPerguntas) return old;
        return old.includes(id) ? old : [...old, id];
      }
      return old.filter((item) => item !== id);
    });
  }

  async function selecionarTodosResultados() {
    if (!assuntosSelecionados.length) return;
    setCarregandoPerguntas(true);
    try {
      const params = new URLSearchParams({
        tipo: tipoPergunta,
        assuntosFiltro: (assuntoFiltro ? [assuntoFiltro] : assuntosSelecionados).join(","),
        termo: termoBusca,
        porPagina: "5000",
        pagina: "1",
        ordenarPor: "id",
        ordem: "asc",
      });
      const response = await fetch(`/api/perguntas?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Falha ao selecionar perguntas.");
      const ids = (result.data.registros ?? []).map((q: PerguntaLista) => q.id);
      setPerguntasSelecionadas((old) => embaralharPerguntas ? Array.from(new Set([...old, ...ids])) : ids.slice(0, totalPerguntas));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao selecionar perguntas.");
    } finally {
      setCarregandoPerguntas(false);
    }
  }

  function desmarcarTodas() {
    setPerguntasSelecionadas([]);
  }

  function desmarcarPagina() {
    const idsVisiveis = new Set(perguntasDisponiveis.map((q) => q.id));
    setPerguntasSelecionadas((old) => old.filter((id) => !idsVisiveis.has(id)));
  }

  const quantidadeCandidatas = perguntasSelecionadas.length;
  const validacaoPerguntas = embaralharPerguntas
    ? quantidadeCandidatas >= totalPerguntas
    : quantidadeCandidatas === totalPerguntas;

  const podeAvancarGeral = Boolean(nomeJogo.trim() && equipe1.trim() && equipe2.trim() && equipe1.trim() !== equipe2.trim());
  const podeAvancarPerguntas = assuntosSelecionados.length > 0 && validacaoPerguntas && tempoResposta >= 5 && totalPerguntas >= 1;

  async function criarPartida() {
    setErro("");
    setSalvando(true);
    try {
      const response = await fetch("/api/partidas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nomeJogo.trim(),
          equipe1: equipe1.trim(),
          equipe2: equipe2.trim(),
          tipoPergunta,
          totalPerguntas,
          tempoResposta,
          embaralharPerguntas,
          mostrarExplicacao,
          permitirPular,
          assuntos: assuntosSelecionados,
          perguntaIds: perguntasSelecionadas,
          campeonatoId: campeonatoId ? Number(campeonatoId) : null,
          confrontoId: confrontoId ? Number(confrontoId) : null,
          equipe1Id: equipe1Id ? Number(equipe1Id) : null,
          equipe2Id: equipe2Id ? Number(equipe2Id) : null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Não foi possível criar a partida.");
      router.push(campeonatoId ? `/dashboard/campeonatos/${campeonatoId}` : "/dashboard/partidas");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível criar a partida.");
    } finally {
      setSalvando(false);
    }
  }

  const etapas = ["Informações gerais", "Banco de perguntas", "Revisão e criação"];
  const assuntosDaLista = useMemo(() => assuntosSelecionados, [assuntosSelecionados]);

  return (
    <main className="flex-1 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <Link href="/dashboard/partidas" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Partidas</Link>
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Nova partida</h1>
          <p className="mt-1 text-sm text-slate-500">Siga as etapas para configurar e criar a partida.</p>
        </header>

        <nav className="mb-6 grid grid-cols-3 gap-2">
          {etapas.map((nome, index) => (
            <button key={nome} type="button" onClick={() => index <= etapa && setEtapa(index)} className={`rounded-xl border p-3 text-left text-xs font-bold sm:text-sm ${etapa === index ? "border-slate-900 bg-slate-900 text-white" : index < etapa ? "border-green-200 bg-green-50 text-green-800" : "border-slate-200 bg-white text-slate-400"}`}>
              <span className="mb-1 block text-[10px] uppercase tracking-widest">Etapa {index + 1}</span>{nome}
            </button>
          ))}
        </nav>

        {erro && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{erro}</div>}

        {etapa === 0 && (
          <section className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-bold">Informações gerais</h2>
            {campeonatoId && <p className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">Esta partida ficará vinculada ao campeonato e ao confronto selecionado.</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="mb-1 block text-sm font-medium">Nome da partida</span><input value={nomeJogo} onChange={(e) => setNomeJogo(e.target.value)} className="w-full rounded-lg border px-3 py-3"/></label>
              <label><span className="mb-1 block text-sm font-medium">Equipe 1</span><input value={equipe1} disabled={Boolean(confrontoId)} onChange={(e) => setEquipe1(e.target.value)} className="w-full rounded-lg border px-3 py-3 disabled:bg-slate-100"/></label>
              <label><span className="mb-1 block text-sm font-medium">Equipe 2</span><input value={equipe2} disabled={Boolean(confrontoId)} onChange={(e) => setEquipe2(e.target.value)} className="w-full rounded-lg border px-3 py-3 disabled:bg-slate-100"/></label>
            </div>
            {!podeAvancarGeral && <p className="mt-3 text-xs text-amber-700">Informe nome e duas equipes diferentes para avançar.</p>}
          </section>
        )}

        {etapa === 1 && (
          <section className="space-y-5 rounded-xl border bg-white p-5 shadow-sm">
            <div><h2 className="text-lg font-bold">Banco de perguntas</h2><p className="text-sm text-slate-500">Escolha os assuntos e monte a lista de perguntas candidatas para esta partida.</p></div>
            <div>
              <label className="mb-2 block text-sm font-semibold">Tipo de pergunta</label>
              <div className="flex flex-wrap gap-3">
                {(["objetiva", "aberta"] as TipoPergunta[]).map((tipo) => <label key={tipo} className={`cursor-pointer rounded-lg border px-4 py-3 text-sm font-semibold ${tipoPergunta === tipo ? "border-slate-900 bg-slate-50" : "border-slate-200"}`}><input type="radio" className="mr-2 accent-slate-900" checked={tipoPergunta === tipo} onChange={() => { setTipoPergunta(tipo); setPerguntasSelecionadas([]); }} />{tipo === "objetiva" ? "Objetiva" : "Direta / aberta"}</label>)}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span className="mb-1 block text-sm font-semibold">Quantidade de perguntas no jogo</span><input type="number" min={1} value={totalPerguntas} onChange={(e) => setTotalPerguntas(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border px-3 py-3"/></label>
              <label><span className="mb-1 block text-sm font-semibold">Tempo por pergunta (segundos)</span><input type="number" min={5} value={tempoResposta} onChange={(e) => setTempoResposta(Number(e.target.value))} className="w-full rounded-lg border px-3 py-3"/></label>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">Assuntos disponíveis</h3><span className="text-xs text-slate-500">{assuntosSelecionados.length} selecionados</span></div>
              {carregandoAssuntos ? <p className="text-sm text-slate-500">Carregando assuntos...</p> : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{assuntos.map((assunto) => <label key={assunto} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${assuntosSelecionados.includes(assunto) ? "border-slate-900 bg-slate-50" : "border-slate-200"}`}><input type="checkbox" checked={assuntosSelecionados.includes(assunto)} onChange={() => alternarAssunto(assunto)} className="accent-slate-900"/>{assunto}</label>)}</div>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div><p className="font-semibold">Embaralhar perguntas</p><p className="text-xs text-slate-500">Sorteia a quantidade definida entre todas as perguntas marcadas abaixo.</p></div>
              <input type="checkbox" checked={embaralharPerguntas} onChange={(e) => setEmbaralharPerguntas(e.target.checked)} className="h-5 w-5 accent-slate-900"/>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h3 className="font-semibold">Seleção de perguntas</h3><p className="text-xs text-slate-500">{embaralharPerguntas ? `Selecione pelo menos ${totalPerguntas} candidatas; o sistema sorteará ${totalPerguntas}.` : `Marque exatamente ${totalPerguntas} perguntas, na ordem desejada.`}</p></div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${validacaoPerguntas ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{quantidadeCandidatas} selecionadas</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
              <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={termoBusca} onChange={(e) => setTermoBusca(e.target.value)} placeholder="Pesquisar enunciado ou assunto..." className="w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm"/></label>
              <select value={assuntoFiltro} onChange={(e) => {setAssuntoFiltro(e.target.value);setPagina(1);}} className="rounded-lg border px-3 py-2.5 text-sm"><option value="">Todos os assuntos selecionados</option>{assuntosDaLista.map((assunto) => <option key={assunto} value={assunto}>{assunto}</option>)}</select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={selecionarTodosResultados} disabled={!assuntosSelecionados.length || carregandoPerguntas} className="rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"><ListChecks size={14} className="mr-1 inline"/>{embaralharPerguntas ? "Selecionar todas as candidatas filtradas" : "Preencher seleção com resultados filtrados"}</button>
              <button type="button" onClick={desmarcarTodas} className="rounded-lg border px-3 py-2 text-xs font-semibold">Desmarcar todas selecionadas</button>
              <button type="button" onClick={desmarcarPagina} className="rounded-lg border px-3 py-2 text-xs font-semibold">Desmarcar esta página</button>
            </div>
            <div className="overflow-hidden rounded-lg border">
              {carregandoPerguntas ? <p className="p-6 text-center text-sm text-slate-500">Carregando perguntas...</p> : perguntasDisponiveis.length ? <div className="divide-y">{perguntasDisponiveis.map((q) => {
                const checked = perguntasSelecionadas.includes(q.id);
                const bloqueada = !embaralharPerguntas && !checked && perguntasSelecionadas.length >= totalPerguntas;
                return <label key={q.id} className={`flex cursor-pointer gap-3 p-3 text-sm hover:bg-slate-50 ${bloqueada ? "opacity-50" : ""}`}><input type="checkbox" checked={checked} disabled={bloqueada} onChange={(e) => alternarPergunta(q.id, e.target.checked)} className="mt-1 accent-slate-900"/><span className="min-w-0"><span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">{q.assunto} · #{q.id}</span>{q.enunciado}</span></label>;
              })}</div> : <p className="p-6 text-center text-sm text-slate-500">{assuntosSelecionados.length ? "Nenhuma pergunta encontrada com esses filtros." : "Selecione pelo menos um assunto para carregar o banco."}</p>}
              <div className="flex items-center justify-between border-t bg-slate-50 px-3 py-2 text-xs"><span>{paginacao.total} perguntas encontradas · Página {pagina} de {paginacao.totalPaginas}</span><div className="flex gap-2"><button type="button" disabled={pagina <= 1 || carregandoPerguntas} onClick={() => void carregarPerguntas(pagina - 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Anterior</button><button type="button" disabled={pagina >= paginacao.totalPaginas || carregandoPerguntas} onClick={() => void carregarPerguntas(pagina + 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Próxima</button></div></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm font-medium">Permitir pular perguntas</span><input type="checkbox" checked={permitirPular} onChange={(e) => setPermitirPular(e.target.checked)} className="h-4 w-4 accent-slate-900"/></label>
              <label className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm font-medium">Mostrar explicação após resposta</span><input type="checkbox" checked={mostrarExplicacao} onChange={(e) => setMostrarExplicacao(e.target.checked)} className="h-4 w-4 accent-slate-900"/></label>
            </div>
            {!validacaoPerguntas && assuntosSelecionados.length > 0 && <p className="text-xs text-amber-700">{embaralharPerguntas ? `Selecione pelo menos ${totalPerguntas} perguntas candidatas.` : `Selecione exatamente ${totalPerguntas} perguntas. Atualmente: ${quantidadeCandidatas}.`}</p>}
          </section>
        )}

        {etapa === 2 && (
          <section className="space-y-4 rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Revise a configuração</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Partida</p><p className="font-bold">{nomeJogo}</p><p className="text-sm">{equipe1} × {equipe2}</p></div>
              <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Perguntas no jogo</p><p className="text-2xl font-black">{totalPerguntas}</p><p className="text-xs text-slate-500">{embaralharPerguntas ? `${quantidadeCandidatas} candidatas · sorteio automático` : "Seleção manual na ordem escolhida"}</p></div>
              <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Assuntos</p><p className="font-semibold">{assuntosSelecionados.join(", ")}</p></div>
              <div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Configurações</p><p className="text-sm">{tipoPergunta} · {tempoResposta}s · {mostrarExplicacao ? "com explicação" : "sem explicação"} · {permitirPular ? "pode pular" : "não pode pular"}</p></div>
            </div>
          </section>
        )}

        <footer className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button type="button" onClick={() => setEtapa((old) => Math.max(0, old - 1))} disabled={etapa === 0 || salvando} className="rounded-lg border px-5 py-3 text-sm font-semibold disabled:opacity-40">Voltar</button>
          {etapa < 2 ? <button type="button" onClick={() => {setErro("");setEtapa((old) => old + 1);}} disabled={etapa === 0 ? !podeAvancarGeral : !podeAvancarPerguntas} className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">Avançar <ArrowRight size={16}/></button> : <button type="button" onClick={criarPartida} disabled={salvando} className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{salvando ? "Criando..." : "Criar partida"} <Check size={16}/></button>}
        </footer>
      </div>
    </main>
  );
}

export default function NovaPartidaPage() {
  return <Suspense fallback={<main className="flex-1 p-8 text-sm text-slate-500">Carregando configuração da partida...</main>}><NovaPartidaForm /></Suspense>;
}
