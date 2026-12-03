"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Save, Trophy, Upload, GitBranch, Gamepad2, ChevronDown, Users, ListTree, CalendarDays } from "lucide-react";

type Equipe = { id:number; nome:string; sigla:string|null; videoMascote:string|null; cor:string|null; posicao:number|null };
type Confronto = { id:number; fase:string; ordem:number; status:string; equipe1Id:number|null; equipe2Id:number|null; vencedorId:number|null; proximoConfrontoId:number|null; slotProximo:string|null; equipe1:Equipe|null; equipe2:Equipe|null; vencedor:Equipe|null; partida:{id:string;nome:string;status:string}|null };
type Campeonato = { id:number; nome:string; descricao:string|null; status:string; quantidadeEquipes:number; equipes?:Equipe[]; confrontos?:Confronto[]; partidas?:{id:string;nome:string;status:string;equipe1:string;equipe2:string}[] };
type Secao = "dados" | "equipes" | "chaveamento" | "partidas";

export default function CampeonatoDetalhePage() {
  const { id } = useParams<{id:string}>();
  const [c,setC] = useState<Campeonato|null>(null);
  const [secaoAberta,setSecaoAberta] = useState<Secao|null>(null);
  const [carregadas,setCarregadas] = useState<Secao[]>([]);
  const [loading,setLoading] = useState(true);
  const [carregandoSecao,setCarregandoSecao] = useState(false);
  const [erro,setErro] = useState("");
  const [nome,setNome] = useState("");
  const [descricao,setDescricao] = useState("");
  const [status,setStatus] = useState("planejado");
  const [novoNome,setNovoNome] = useState("");
  const [saving,setSaving] = useState(false);
  const [repescagemA,setRepescagemA] = useState("");
  const [repescagemB,setRepescagemB] = useState("");
  const [destinoRepescagem,setDestinoRepescagem] = useState("");
  const [slotRepescagem,setSlotRepescagem] = useState("A");

  const aplicarResumo = useCallback((data:Campeonato) => {
    setC((old) => ({...(old ?? data), ...data}));
    setNome(data.nome);
    setDescricao(data.descricao ?? "");
    setStatus(data.status);
  },[]);

  const carregarResumo = useCallback(async () => {
    const r = await fetch(`/api/campeonatos/${id}?secao=resumo`,{cache:"no-store"});
    const j = await r.json();
    if(!r.ok || !j.success) throw new Error(j.error || "Falha ao carregar campeonato.");
    aplicarResumo(j.data);
  },[id,aplicarResumo]);

  useEffect(() => {
    let ativo = true;
    fetch(`/api/campeonatos/${id}?secao=resumo`,{cache:"no-store"})
      .then(async r=>{const j=await r.json();if(!r.ok||!j.success)throw new Error(j.error||"Falha ao carregar campeonato.");return j.data as Campeonato;})
      .then(data=>{if(ativo)aplicarResumo(data);})
      .catch(e=>{if(ativo)setErro(e instanceof Error?e.message:"Falha ao carregar campeonato.");})
      .finally(()=>{if(ativo)setLoading(false);});
    return ()=>{ativo=false;};
  },[id,aplicarResumo]);

  async function abrirSecao(secao:Secao, forcar=false) {
    if(!forcar && secaoAberta===secao){setSecaoAberta(null);return;}
    setSecaoAberta(secao);
    if (secao === "dados") return;
    if(!forcar && carregadas.includes(secao)) return;
    setCarregandoSecao(true);setErro("");
    try{
      const r=await fetch(`/api/campeonatos/${id}?secao=${secao}`,{cache:"no-store"});
      const j=await r.json();
      if(!r.ok||!j.success)throw new Error(j.error||"Falha ao carregar conteúdo.");
      setC(old=>old?({...old,...j.data}):j.data);
      setCarregadas(old=>[...old,secao]);
    }catch(e){setErro(e instanceof Error?e.message:"Falha ao carregar conteúdo.");}
    finally{setCarregandoSecao(false);}
  }

  async function salvarDados(){
    setSaving(true);setErro("");
    try{const r=await fetch(`/api/campeonatos/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({nome,descricao,status})});const j=await r.json();if(!r.ok||!j.success)throw new Error(j.error||"Erro ao salvar.");await carregarResumo();}
    catch(e){setErro(e instanceof Error?e.message:"Erro ao salvar.");}finally{setSaving(false);}
  }
  async function adicionarEquipe(){
    if(!novoNome.trim())return;
    const r=await fetch(`/api/campeonatos/${id}/equipes`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nome:novoNome})});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível cadastrar a equipe.");return;}
    setNovoNome("");await abrirSecao("equipes",true);
  }
  async function renomearEquipe(eq:Equipe){
    const novo=window.prompt("Nome da equipe",eq.nome);if(!novo||novo.trim()===eq.nome)return;
    const r=await fetch(`/api/campeonatos/${id}/equipes`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:eq.id,nome:novo.trim()})});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível atualizar.");return;}
    await abrirSecao("equipes",true);
  }
  async function uploadMascote(eq:Equipe,file?:File){
    if(!file)return;const form=new FormData();form.append("tipo","mascote");form.append("arquivo",file);
    const r=await fetch(`/api/campeonatos/${id}/equipes/${eq.id}/midia`,{method:"POST",body:form});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Falha no upload.");return;}
    await abrirSecao("equipes",true);
  }
  async function gerarChaveamento(){
    const r=await fetch(`/api/campeonatos/${id}/chaveamento`,{method:"POST"});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível gerar o chaveamento.");return;}
    await abrirSecao("chaveamento",true);
  }
  async function editarConfronto(confrontoId:number,campo:"equipe1Id"|"equipe2Id",valor:string){
    const cf=c?.confrontos?.find(x=>x.id===confrontoId);if(!cf)return;
    const r=await fetch(`/api/campeonatos/${id}/chaveamento`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({confrontoId,equipe1Id:campo==="equipe1Id"?(valor?Number(valor):null):cf.equipe1Id,equipe2Id:campo==="equipe2Id"?(valor?Number(valor):null):cf.equipe2Id})});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível atualizar confronto.");return;}
    await abrirSecao("chaveamento",true);
  }
  async function marcarVencedor(confrontoId:number,equipeId:number){
    const r=await fetch(`/api/campeonatos/${id}/chaveamento`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({confrontoId,vencedorId:equipeId})});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível registrar vencedor.");return;}
    await abrirSecao("chaveamento",true);
  }
  async function criarRepescagem(){
    if(!repescagemA||!repescagemB||!destinoRepescagem){setErro("Selecione as duas equipes e o confronto de destino.");return;}
    const r=await fetch(`/api/campeonatos/${id}/chaveamento`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tipo:"repescagem",equipe1Id:Number(repescagemA),equipe2Id:Number(repescagemB),proximoConfrontoId:Number(destinoRepescagem),slotProximo:slotRepescagem})});const j=await r.json();
    if(!r.ok||!j.success){setErro(j.error||"Não foi possível criar a repescagem.");return;}
    setRepescagemA("");setRepescagemB("");setDestinoRepescagem("");await abrirSecao("chaveamento",true);
  }

  const equipes = useMemo(() => c?.equipes ?? [], [c?.equipes]);
  const confrontos = useMemo(() => c?.confrontos ?? [], [c?.confrontos]);
  const partidas = useMemo(() => c?.partidas ?? [], [c?.partidas]);
  const fases = Array.from(new Set(confrontos.map(x=>x.fase)));
  const perdedores = useMemo(()=>{
    const ids=new Set<number>();
    confrontos.filter(x=>x.status==="finalizado"&&x.vencedorId).forEach(x=>{if(x.equipe1Id&&x.equipe1Id!==x.vencedorId)ids.add(x.equipe1Id);if(x.equipe2Id&&x.equipe2Id!==x.vencedorId)ids.add(x.equipe2Id);});
    return equipes.filter(eq=>ids.has(eq.id));
  },[confrontos,equipes]);
  const destinos = confrontos.filter(x=>x.fase!=="repescagem"&&x.status==="aguardando"&&(x.equipe1Id===null||x.equipe2Id===null));

  if(loading)return <main className="p-8">Carregando campeonato...</main>;
  if(!c)return <main className="p-8">{erro||"Campeonato não encontrado."}</main>;

  const secoes: {id:Secao;titulo:string;descricao:string;icone:ReactNode}[]=[
    {id:"dados",titulo:"Dados do campeonato",descricao:"Nome, descrição e situação da competição.",icone:<Trophy size={18}/>},
    {id:"equipes",titulo:`Equipes${carregadas.includes("equipes")?` (${equipes.length})`:""}`,descricao:"Cadastro das equipes e vídeo individual do mascote.",icone:<Users size={18}/>},
    {id:"chaveamento",titulo:"Chaveamento e repescagem",descricao:"Sorteio dos confrontos, avanço dos vencedores e repescagens.",icone:<ListTree size={18}/>},
    {id:"partidas",titulo:`Partidas${carregadas.includes("partidas")?` (${partidas.length})`:""}`,descricao:"Partidas criadas dentro deste campeonato.",icone:<CalendarDays size={18}/>},
  ];

  return <main className="flex-1 p-4 sm:p-6 lg:p-8"><div className="mx-auto max-w-6xl">
    <Link href="/dashboard/campeonatos" className="mb-4 inline-flex items-center gap-2 text-sm text-slate-500"><ArrowLeft size={16}/> Campeonatos</Link>
    <header className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Trophy className="text-amber-600"/><h1 className="text-2xl font-bold">{c.nome}</h1></div><p className="mt-1 text-sm text-slate-500">Abra somente a área que deseja consultar ou editar.</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize">{c.status.replaceAll("_"," ")}</span></header>
    {erro&&<div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{erro}</div>}
    <div className="space-y-3">
      {secoes.map(secao=><section key={secao.id} className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <button type="button" onClick={()=>void abrirSecao(secao.id)} className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 sm:p-5">
          <span className="flex min-w-0 items-center gap-3"><span className="rounded-lg bg-slate-100 p-2 text-slate-700">{secao.icone}</span><span className="min-w-0"><strong className="block">{secao.titulo}</strong><span className="mt-1 block text-xs text-slate-500">{secao.descricao}</span></span></span>
          <ChevronDown size={18} className={`shrink-0 transition-transform ${secaoAberta===secao.id?"rotate-180":""}`}/>
        </button>
        {secaoAberta===secao.id&&<div className="border-t p-4 sm:p-5">
          {carregandoSecao&&!carregadas.includes(secao.id)?<p className="py-6 text-center text-sm text-slate-500">Carregando esta área...</p>:null}
          {secao.id==="dados"&&<div className="max-w-2xl"><label className="mb-1 block text-sm font-medium">Nome</label><input value={nome} onChange={e=>setNome(e.target.value)} className="mb-3 w-full rounded-lg border px-3 py-2.5"/><label className="mb-1 block text-sm font-medium">Descrição</label><textarea value={descricao} onChange={e=>setDescricao(e.target.value)} rows={3} className="w-full rounded-lg border px-3 py-2.5"/><label className="mb-1 mt-3 block text-sm font-medium">Status</label><select value={status} onChange={e=>setStatus(e.target.value)} className="w-full rounded-lg border px-3 py-2.5"><option value="planejado">Planejado</option><option value="em_andamento">Em andamento</option><option value="finalizado">Finalizado</option><option value="cancelado">Cancelado</option></select><button onClick={salvarDados} disabled={saving} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"><Save size={15}/>{saving?"Salvando...":"Salvar alterações"}</button></div>}
          {secao.id==="equipes"&&<><div className="mb-4 flex gap-2"><input value={novoNome} onChange={e=>setNovoNome(e.target.value)} onKeyDown={e=>e.key==="Enter"&&void adicionarEquipe()} className="min-w-0 flex-1 rounded-lg border px-3 py-2" placeholder="Nome da nova equipe"/><button onClick={()=>void adicionarEquipe()} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white"><Plus size={15}/> Adicionar</button></div>{!equipes.length?<p className="text-sm text-slate-500">Nenhuma equipe cadastrada.</p>:<div className="grid gap-3 md:grid-cols-2">{equipes.map(eq=><div key={eq.id} className="rounded-lg border p-3"><button onClick={()=>void renomearEquipe(eq)} className="mb-3 font-semibold hover:underline">{eq.nome} <span className="text-xs font-normal text-slate-400">(editar nome)</span></button>{eq.videoMascote&&<video src={eq.videoMascote} controls className="mb-3 max-h-40 w-full rounded bg-black"/>}<label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"><Upload size={14}/> Enviar / substituir vídeo do mascote<input type="file" accept="video/mp4,video/webm,video/quicktime,.m4v" className="hidden" onChange={e=>void uploadMascote(eq,e.target.files?.[0])}/></label><p className="mt-2 text-[11px] text-slate-500">Vídeos de vitória são configurados individualmente em cada partida.</p></div>)}</div>}</>}
          {secao.id==="chaveamento"&&<><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">Chave eliminatória</p><p className="text-xs text-slate-500">Os confrontos iniciais são sorteados aleatoriamente.</p></div>{!confrontos.length&&<button onClick={()=>void gerarChaveamento()} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"><GitBranch size={15}/> Sortear chaveamento</button>}</div>
            {!confrontos.length?<p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Cadastre pelo menos duas equipes para sortear o chaveamento.</p>:<div className="space-y-5">{fases.map(fase=><div key={fase}><h3 className="mb-2 text-sm font-bold capitalize">{fase.replaceAll("_"," ")}</h3><div className="grid gap-2 md:grid-cols-2">{confrontos.filter(x=>x.fase===fase).map(cf=><div key={cf.id} className="rounded-lg border p-3"><div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">Confronto {cf.ordem}</span><span className="text-[11px] capitalize text-slate-400">{cf.status}</span></div><div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2"><select value={cf.equipe1Id??""} onChange={e=>void editarConfronto(cf.id,"equipe1Id",e.target.value)} className="min-w-0 rounded-md border px-2 py-2 text-xs"><option value="">Equipe 1 — definir</option>{equipes.map(eq=><option key={eq.id} value={eq.id}>{eq.nome}</option>)}</select><span className="text-xs text-slate-400">×</span><select value={cf.equipe2Id??""} onChange={e=>void editarConfronto(cf.id,"equipe2Id",e.target.value)} className="min-w-0 rounded-md border px-2 py-2 text-xs"><option value="">Equipe 2 — definir</option>{equipes.map(eq=><option key={eq.id} value={eq.id}>{eq.nome}</option>)}</select></div>
              {cf.vencedor&&<p className="mt-2 text-xs font-semibold text-green-700">Vencedor: {cf.vencedor.nome}</p>}
              {cf.status==="empate"&&<div className="mt-3 flex flex-wrap gap-2"><span className="w-full text-xs text-amber-700">Empate registrado. Selecione quem avança:</span>{cf.equipe1&&<button onClick={()=>void marcarVencedor(cf.id,cf.equipe1?.id ?? 0)} className="rounded-md border px-2 py-1 text-xs">Avançar {cf.equipe1?.nome ?? "Equipe 1"}</button>}{cf.equipe2&&<button onClick={()=>void marcarVencedor(cf.id,cf.equipe2?.id ?? 0)} className="rounded-md border px-2 py-1 text-xs">Avançar {cf.equipe2?.nome ?? "Equipe 2"}</button>}</div>}
              {cf.equipe1&&cf.equipe2&&!cf.partida&&<Link href={`/dashboard/partidas/nova?campeonatoId=${id}&confrontoId=${cf.id}&equipe1Id=${cf.equipe1?.id ?? ""}&equipe2Id=${cf.equipe2?.id ?? ""}`} className="mt-3 inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-2 text-xs font-semibold text-white"><Plus size={13}/> Criar partida</Link>}
              {cf.partida&&<Link href={`/dashboard/partidas/${cf.partida.id}`} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><Gamepad2 size={13}/> {cf.partida.nome} — {cf.partida.status}</Link>}
            </div>)}</div></div>)}</div>}
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/50 p-4"><h3 className="font-semibold text-amber-950">Criar confronto de repescagem</h3><p className="mb-3 mt-1 text-xs text-amber-800">Selecione duas equipes que já perderam e indique em qual confronto o vencedor deverá entrar.</p><div className="grid gap-2 sm:grid-cols-2"><select value={repescagemA} onChange={e=>setRepescagemA(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Equipe derrotada 1</option>{perdedores.map(eq=><option key={eq.id} value={eq.id}>{eq.nome}</option>)}</select><select value={repescagemB} onChange={e=>setRepescagemB(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Equipe derrotada 2</option>{perdedores.filter(eq=>String(eq.id)!==repescagemA).map(eq=><option key={eq.id} value={eq.id}>{eq.nome}</option>)}</select><select value={destinoRepescagem} onChange={e=>setDestinoRepescagem(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Confronto que receberá o vencedor</option>{destinos.map(cf=><option key={cf.id} value={cf.id}>{cf.fase} · confronto {cf.ordem}</option>)}</select><select value={slotRepescagem} onChange={e=>setSlotRepescagem(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="A">Entrar como Equipe 1</option><option value="B">Entrar como Equipe 2</option></select></div><button onClick={()=>void criarRepescagem()} disabled={perdedores.length<2||!destinos.length} className="mt-3 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Criar repescagem</button>{perdedores.length<2&&<p className="mt-2 text-xs text-amber-800">É necessário haver pelo menos duas equipes derrotadas em confrontos finalizados.</p>}</div>
          </>}
          {secao.id==="partidas"&&(!partidas.length?<p className="text-sm text-slate-500">Nenhuma partida criada neste campeonato.</p>:<div className="space-y-2">{partidas.map(p=><Link key={p.id} href={`/dashboard/partidas/${p.id}`} className="flex items-center justify-between rounded-lg border p-3 text-sm hover:bg-slate-50"><span><strong>{p.nome}</strong><span className="block text-xs text-slate-500">{p.equipe1} × {p.equipe2}</span></span><span className="text-xs capitalize text-slate-500">{p.status.replaceAll("_"," ")}</span></Link>)}</div>)}
        </div>}
      </section>)}
    </div>
  </div></main>;
}
