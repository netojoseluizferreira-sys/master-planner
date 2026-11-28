"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Dices,
  Edit3,
  Eye,
  Flame,
  Heart,
  MapPin,
  Minus,
  Play,
  Plus,
  Radio,
  Save,
  Shield,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  UserRound,
} from "lucide-react";
import { WikiTextoConectado } from "@/components/WikiTextoConectado";
import type {
  CenaSessao,
  SegredoSessao,
  SessaoMaster,
  StatusSessao,
  WorkspacePayload,
} from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanhaId: string;
  sessaoFocoInicialId?: string | null;
  modoSeguroJogadores: boolean;
  onSalvarSessao: (
    payload: Partial<SessaoMaster> & { campanhaId: string; titulo: string }
  ) => Promise<SessaoMaster>;
  onExcluirSessao: (id: string) => Promise<void>;
  onAtualizarSubgrupo: (
    subgrupoId: string,
    patch: { desespero?: number; perigo?: number }
  ) => Promise<void>;
  onNavegarAba: (
    aba: "visao" | "worldbuilding" | "alvos" | "sessoes" | "celula",
    focoId?: string
  ) => void;
}

const CORES_TENSAO: Record<CenaSessao["tensao"], string> = {
  baixa: "border-sky-500/30 bg-sky-950/40 text-sky-300",
  media: "border-amber-500/30 bg-amber-950/40 text-amber-300",
  alta: "border-orange-500/40 bg-orange-950/50 text-orange-300",
  critica: "border-red-500/50 bg-red-950/60 text-red-300",
};

const BADGE_STATUS: Record<StatusSessao, string> = {
  rascunho: "border-zinc-700 bg-zinc-900 text-zinc-400",
  pronta: "border-sky-500/40 bg-sky-950/50 text-sky-300",
  em_andamento: "border-[#f08b21] bg-[#f08b21]/20 text-[#f08b21]",
  concluida: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
};

export function PainelSessoesECockpit({
  workspace,
  campanhaId,
  sessaoFocoInicialId,
  modoSeguroJogadores,
  onSalvarSessao,
  onExcluirSessao,
  onAtualizarSubgrupo,
  onNavegarAba,
}: Props) {
  const [selecionadaId, setSelecionadaId] = useState<string | null>(
    sessaoFocoInicialId || workspace.sessoes[0]?.id || null
  );
  const [modoCockpit, setModoCockpit] = useState(false);
  const [editando, setEditando] = useState(false);
  const [criandoNova, setCriandoNova] = useState(false);

  const [form, setForm] = useState<Partial<SessaoMaster>>({});
  const [notasLiveDraft, setNotasLiveDraft] = useState("");
  const [salvandoNotas, setSalvandoNotas] = useState(false);

  // Inputs rápidos para Cena e Segredo
  const [novaCenaTitulo, setNovaCenaTitulo] = useState("");
  const [novaCenaTensao, setNovaCenaTensao] =
    useState<CenaSessao["tensao"]>("media");
  const [novaCenaDesc, setNovaCenaDesc] = useState("");
  const [novaCenaGanchos, setNovaCenaGanchos] = useState("");

  const [novoSegredoTexto, setNovoSegredoTexto] = useState("");
  const [novoSegredoOnde, setNovoSegredoOnde] = useState("");

  const sessaoAtiva =
    workspace.sessoes.find((s) => s.id === selecionadaId) ||
    workspace.sessoes[0] ||
    null;

  useEffect(() => {
    if (sessaoFocoInicialId) {
      setSelecionadaId(sessaoFocoInicialId);
      setEditando(false);
      setCriandoNova(false);
    }
  }, [sessaoFocoInicialId]);

  useEffect(() => {
    setNotasLiveDraft(sessaoAtiva?.notasAoVivo ?? "");
  }, [sessaoAtiva?.id, sessaoAtiva?.notasAoVivo]);

  const subgrupoSessao =
    workspace.subgrupos.find((sg) => sg.id === sessaoAtiva?.subgrupoId) ||
    workspace.subgrupos[0] ||
    null;

  const fichasDaCelula = subgrupoSessao
    ? workspace.fichas.filter((f) => subgrupoSessao.ficha_ids.includes(f.id))
    : workspace.fichas;

  const alvoFoco = workspace.alvos.find(
    (a) => a.id === sessaoAtiva?.alvoFocoId
  );

  function iniciarNovaSessao() {
    const proxNum =
      workspace.sessoes.reduce((m, s) => Math.max(m, s.numero), 0) + 1;
    const anterior = workspace.sessoes[workspace.sessoes.length - 1];
    setForm({
      campanhaId,
      numero: proxNum,
      titulo: "",
      dataPrevista: "",
      status: "rascunho",
      subgrupoId: workspace.subgrupos[0]?.id || null,
      alvoFocoId: workspace.alvos[0]?.id || null,
      objetivoSessao: "",
      recapAnterior: anterior?.resumoPosSessao || "",
      aberturaForte: "",
      cenas: [],
      segredosPistas: [],
      npcsIds: [],
      locaisIds: [],
      notasAoVivo: "",
      resumoPosSessao: "",
    });
    setCriandoNova(true);
    setEditando(true);
    setModoCockpit(false);
  }

  function iniciarEdicao(ses: SessaoMaster) {
    setForm(structuredClone(ses));
    setCriandoNova(false);
    setEditando(true);
  }

  async function confirmarSalvar() {
    if (!form.titulo?.trim()) return;
    const salva = await onSalvarSessao({
      ...form,
      id: criandoNova ? undefined : sessaoAtiva?.id,
      campanhaId,
      titulo: form.titulo.trim(),
    });
    setSelecionadaId(salva.id);
    setEditando(false);
    setCriandoNova(false);
  }

  async function alternarCenaConcluida(cenaId: string) {
    if (!sessaoAtiva) return;
    const cenas = sessaoAtiva.cenas.map((c) =>
      c.id === cenaId ? { ...c, concluida: !c.concluida } : c
    );
    await onSalvarSessao({ ...sessaoAtiva, cenas });
  }

  async function adicionarCenaRapida() {
    if (!sessaoAtiva || !novaCenaTitulo.trim()) return;
    const nova: CenaSessao = {
      id: crypto.randomUUID(),
      titulo: novaCenaTitulo.trim(),
      tensao: novaCenaTensao,
      descricao: novaCenaDesc.trim(),
      ganchos: novaCenaGanchos.trim(),
      concluida: false,
    };
    await onSalvarSessao({
      ...sessaoAtiva,
      cenas: [...sessaoAtiva.cenas, nova],
    });
    setNovaCenaTitulo("");
    setNovaCenaDesc("");
    setNovaCenaGanchos("");
  }

  async function alternarSegredoRevelado(segId: string) {
    if (!sessaoAtiva) return;
    const segredosPistas = sessaoAtiva.segredosPistas.map((s) =>
      s.id === segId ? { ...s, revelado: !s.revelado } : s
    );
    await onSalvarSessao({ ...sessaoAtiva, segredosPistas });
  }

  async function adicionarSegredoRapido() {
    if (!sessaoAtiva || !novoSegredoTexto.trim()) return;
    const novo: SegredoSessao = {
      id: crypto.randomUUID(),
      texto: novoSegredoTexto.trim(),
      ondeDescobrir: novoSegredoOnde.trim(),
      revelado: false,
    };
    await onSalvarSessao({
      ...sessaoAtiva,
      segredosPistas: [...sessaoAtiva.segredosPistas, novo],
    });
    setNovoSegredoTexto("");
    setNovoSegredoOnde("");
  }

  async function salvarNotasAoVivo() {
    if (!sessaoAtiva) return;
    setSalvandoNotas(true);
    try {
      await onSalvarSessao({ ...sessaoAtiva, notasAoVivo: notasLiveDraft });
    } finally {
      setSalvandoNotas(false);
    }
  }

  function toggleIdLista(lista: string[] = [], id: string): string[] {
    return lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id];
  }

  return (
    <div className="space-y-5">
      {/* BARRA DE SESSÕES + SELETOR DE COCKPIT AO VIVO */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-[#141416] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {workspace.sessoes.map((ses) => {
            const ativa = !criandoNova && sessaoAtiva?.id === ses.id;
            return (
              <button
                key={ses.id}
                type="button"
                onClick={() => {
                  setSelecionadaId(ses.id);
                  setEditando(false);
                  setCriandoNova(false);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase transition ${
                  ativa
                    ? "border-[#f08b21] bg-[#f08b21] text-zinc-950"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                Sessão #{ses.numero}: {ses.titulo}
              </button>
            );
          })}
          {!modoSeguroJogadores && (
            <button
              type="button"
              onClick={iniciarNovaSessao}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-[#f08b21] hover:border-[#f08b21]"
            >
              <Plus className="h-3.5 w-3.5" /> Nova Sessão
            </button>
          )}
        </div>

        {sessaoAtiva && !editando && !modoSeguroJogadores && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setModoCockpit(!modoCockpit)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                modoCockpit
                  ? "border border-emerald-500 bg-emerald-500 text-zinc-950"
                  : "border border-[#f08b21]/50 bg-[#f08b21]/15 text-[#f08b21] hover:bg-[#f08b21] hover:text-zinc-950"
              }`}
            >
              {modoCockpit ? (
                <>
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  Cockpit Ao Vivo Ativo (Voltar ao Planejador)
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Abrir Cockpit de Sessão Ao Vivo
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => iniciarEdicao(sessaoAtiva)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#f08b21]"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#f08b21]" />
              Editar Estrutura
            </button>
            <button
              type="button"
              onClick={() => onExcluirSessao(sessaoAtiva.id)}
              className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-500 hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* FORMULÁRIO DE ESTRUTURA DA SESSÃO */}
      {editando ? (
        <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h3 className="font-display text-2xl font-bold uppercase text-zinc-100">
              {criandoNova
                ? `Planejar Sessão #${form.numero}`
                : `Editar Sessão #${form.numero}`}
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditando(false);
                  setCriandoNova(false);
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarSalvar}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-1.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
              >
                <Save className="h-3.5 w-3.5" />
                Salvar Planejamento
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Nº da Sessão
              </label>
              <input
                type="number"
                min={0}
                value={form.numero ?? 1}
                onChange={(e) =>
                  setForm({ ...form, numero: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Título da Sessão
              </label>
              <input
                value={form.titulo ?? ""}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ex: Vozes na Linha Morta"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Status / Data
              </label>
              <select
                value={form.status ?? "rascunho"}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as StatusSessao })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              >
                <option value="rascunho">Rascunho</option>
                <option value="pronta">Pronta para Mestrar</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="concluida">Concluída</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Data / Horário da Mesa
              </label>
              <input
                value={form.dataPrevista ?? ""}
                onChange={(e) =>
                  setForm({ ...form, dataPrevista: e.target.value })
                }
                placeholder="Ex: Sábado, 20h"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Célula em Jogo
              </label>
              <select
                value={form.subgrupoId ?? ""}
                onChange={(e) =>
                  setForm({ ...form, subgrupoId: e.target.value || null })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              >
                <option value="">Todas as fichas</option>
                {workspace.subgrupos.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    {sg.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Alvo / Presa Principal (Quarry)
              </label>
              <select
                value={form.alvoFocoId ?? ""}
                onChange={(e) =>
                  setForm({ ...form, alvoFocoId: e.target.value || null })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              >
                <option value="">Sem alvo focado</option>
                {workspace.alvos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-zinc-400">
              Objetivo Dramático da Sessão ([[Links]])
            </label>
            <input
              value={form.objetivoSessao ?? ""}
              onChange={(e) =>
                setForm({ ...form, objetivoSessao: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Recapitulação Rápida (&quot;Na última sessão...&quot;)
              </label>
              <textarea
                rows={3}
                value={form.recapAnterior ?? ""}
                onChange={(e) =>
                  setForm({ ...form, recapAnterior: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#f08b21]">
                Abertura Forte (Strong Start — Ação imediata ao começar!)
              </label>
              <textarea
                rows={3}
                value={form.aberturaForte ?? ""}
                onChange={(e) =>
                  setForm({ ...form, aberturaForte: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#f08b21]/40 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* SELEÇÃO RÁPIDA DE NPCS E LOCAIS PENDURADOS NO COCKPIT */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-2">
            <div>
              <span className="text-xs font-bold uppercase text-zinc-400">
                NPCs & Pilares em Cena (Fixados no Cockpit)
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workspace.entidades
                  .filter((e) => e.tipo === "npc" || e.tipo === "pilar")
                  .map((npc) => {
                    const marcado = (form.npcsIds || []).includes(npc.id);
                    return (
                      <button
                        key={npc.id}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            npcsIds: toggleIdLista(form.npcsIds, npc.id),
                          })
                        }
                        className={`rounded border px-2.5 py-1 text-xs transition ${
                          marcado
                            ? "border-[#f08b21] bg-[#f08b21]/20 text-[#f08b21]"
                            : "border-zinc-800 bg-zinc-900 text-zinc-400"
                        }`}
                      >
                        {marcado ? "✓ " : "+ "}
                        {npc.nome}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold uppercase text-zinc-400">
                Locais Prováveis (Fixados no Cockpit)
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workspace.entidades
                  .filter((e) => e.tipo === "local")
                  .map((loc) => {
                    const marcado = (form.locaisIds || []).includes(loc.id);
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            locaisIds: toggleIdLista(form.locaisIds, loc.id),
                          })
                        }
                        className={`rounded border px-2.5 py-1 text-xs transition ${
                          marcado
                            ? "border-sky-400 bg-sky-950/50 text-sky-300"
                            : "border-zinc-800 bg-zinc-900 text-zinc-400"
                        }`}
                      >
                        {marcado ? "✓ " : "+ "}
                        {loc.nome}
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-emerald-400">
              Resumo Pós-Sessão & Consequências no Mundo (Usado no Recap da próxima!)
            </label>
            <textarea
              rows={3}
              value={form.resumoPosSessao ?? ""}
              onChange={(e) =>
                setForm({ ...form, resumoPosSessao: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>
        </div>
      ) : sessaoAtiva ? (
        <div
          className={`grid grid-cols-1 gap-6 ${
            modoCockpit ? "xl:grid-cols-12" : "lg:grid-cols-12"
          }`}
        >
          {/* COLUNA PRINCIPAL: ROTEIRO LAZY DM (ABERTURA, CENAS, SEGREDOS, ELENCO) */}
          <div className={modoCockpit ? "xl:col-span-7 space-y-5" : "lg:col-span-8 space-y-5"}>
            <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2.5 py-0.5 text-[10px] font-bold uppercase ${BADGE_STATUS[sessaoAtiva.status]}`}
                  >
                    {sessaoAtiva.status.replace("_", " ")}
                  </span>
                  {sessaoAtiva.dataPrevista && (
                    <span className="text-xs text-zinc-400">
                      📅 {sessaoAtiva.dataPrevista}
                    </span>
                  )}
                </div>
                {alvoFoco && (
                  <button
                    type="button"
                    onClick={() => onNavegarAba("alvos", alvoFoco.id)}
                    className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-950/40 px-2.5 py-1 text-xs font-semibold text-red-300 hover:border-red-400"
                  >
                    <Target className="h-3.5 w-3.5" /> Alvo: {alvoFoco.nome}
                  </button>
                )}
              </div>

              <div>
                <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-zinc-100">
                  Sessão #{sessaoAtiva.numero} — {sessaoAtiva.titulo}
                </h2>
                {!modoSeguroJogadores && sessaoAtiva.objetivoSessao && (
                  <WikiTextoConectado
                    texto={sessaoAtiva.objetivoSessao}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    className="mt-1 text-sm text-zinc-400"
                  />
                )}
              </div>

              {sessaoAtiva.recapAnterior && (
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                    Recapitulação Anterior
                  </span>
                  <WikiTextoConectado
                    texto={sessaoAtiva.recapAnterior}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    className="mt-1 text-xs text-zinc-300"
                  />
                </div>
              )}

              {!modoSeguroJogadores && sessaoAtiva.aberturaForte && (
                <div className="rounded-lg border border-[#f08b21]/35 bg-[#f08b21]/8 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f08b21]">
                    <Sparkles className="h-3.5 w-3.5" /> Abertura Forte (Strong Start)
                  </div>
                  <WikiTextoConectado
                    texto={sessaoAtiva.aberturaForte}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    className="mt-1.5 text-sm text-zinc-100"
                  />
                </div>
              )}
            </div>

            {/* CENAS POTENCIAIS */}
            {!modoSeguroJogadores && (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 space-y-3">
                <h3 className="font-display text-xl font-bold uppercase tracking-wide text-zinc-100">
                  Cenas & Situações Potenciais (
                  {sessaoAtiva.cenas.filter((c) => c.concluida).length}/
                  {sessaoAtiva.cenas.length})
                </h3>

                <div className="space-y-2.5">
                  {sessaoAtiva.cenas.map((cena, idx) => (
                    <div
                      key={cena.id}
                      className={`rounded-lg border p-3.5 transition ${
                        cena.concluida
                          ? "border-zinc-800/50 bg-zinc-950/40 opacity-65"
                          : "border-zinc-800 bg-zinc-950/80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => alternarCenaConcluida(cena.id)}
                          className="flex items-start gap-2.5 text-left flex-1"
                        >
                          {cena.concluida ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-zinc-100">
                                {idx + 1}. {cena.titulo}
                              </span>
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${CORES_TENSAO[cena.tensao]}`}
                              >
                                Tensão {cena.tensao}
                              </span>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSalvarSessao({
                              ...sessaoAtiva,
                              cenas: sessaoAtiva.cenas.filter(
                                (c) => c.id !== cena.id
                              ),
                            })
                          }
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 pl-6 space-y-1.5">
                        <WikiTextoConectado
                          texto={cena.descricao}
                          entidades={workspace.entidades}
                          alvos={workspace.alvos}
                          onAbrirEntidade={(id) =>
                            onNavegarAba("worldbuilding", id)
                          }
                          onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                          className="text-xs text-zinc-300"
                        />
                        {cena.ganchos && (
                          <p className="text-[11px] text-[#f08b21]">
                            <strong>Testes / Ganchos:</strong> {cena.ganchos}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Adicionar cena em 5 segundos */}
                <div className="grid grid-cols-1 gap-2 border-t border-zinc-800 pt-3 sm:grid-cols-4">
                  <input
                    placeholder="Título da nova cena..."
                    value={novaCenaTitulo}
                    onChange={(e) => setNovaCenaTitulo(e.target.value)}
                    className="sm:col-span-2 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <select
                    value={novaCenaTensao}
                    onChange={(e) =>
                      setNovaCenaTensao(e.target.value as CenaSessao["tensao"])
                    }
                    className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    <option value="baixa">Tensão Baixa</option>
                    <option value="media">Tensão Média</option>
                    <option value="alta">Tensão Alta</option>
                    <option value="critica">Tensão Crítica</option>
                  </select>
                  <button
                    type="button"
                    onClick={adicionarCenaRapida}
                    className="rounded bg-[#f08b21] px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                  >
                    + Adicionar Cena
                  </button>
                  <input
                    placeholder="O que está acontecendo na cena (use [[Links]])..."
                    value={novaCenaDesc}
                    onChange={(e) => setNovaCenaDesc(e.target.value)}
                    className="sm:col-span-2 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <input
                    placeholder="Testes prováveis / Pistas na cena..."
                    value={novaCenaGanchos}
                    onChange={(e) => setNovaCenaGanchos(e.target.value)}
                    className="sm:col-span-2 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
              </div>
            )}

            {/* SEGREDOS & PISTAS FLUTUANTES (LAZY DM) */}
            <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 space-y-3">
              <div>
                <h3 className="font-display text-xl font-bold uppercase tracking-wide text-zinc-100">
                  Segredos & Pistas da Sessão
                </h3>
                <p className="text-xs text-zinc-400">
                  Pistas desacopladas de um único lugar: revele-as onde os caçadores investigarem bem!
                </p>
              </div>

              <div className="space-y-2">
                {sessaoAtiva.segredosPistas
                  .filter((s) => !modoSeguroJogadores || s.revelado)
                  .map((seg) => (
                    <div
                      key={seg.id}
                      className={`flex items-start justify-between gap-2 rounded-lg border p-3 ${
                        seg.revelado
                          ? "border-emerald-800/60 bg-emerald-950/15"
                          : "border-zinc-800 bg-zinc-950/70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => alternarSegredoRevelado(seg.id)}
                        className="flex items-start gap-2.5 text-left flex-1"
                      >
                        {seg.revelado ? (
                          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                        )}
                        <div>
                          <p className="text-xs font-medium text-zinc-100">
                            {seg.texto}
                          </p>
                          {!modoSeguroJogadores && seg.ondeDescobrir && (
                            <p className="mt-0.5 text-[11px] text-zinc-500">
                              Possíveis fontes: {seg.ondeDescobrir}
                            </p>
                          )}
                        </div>
                      </button>
                      {!modoSeguroJogadores && (
                        <button
                          type="button"
                          onClick={() =>
                            onSalvarSessao({
                              ...sessaoAtiva,
                              segredosPistas: sessaoAtiva.segredosPistas.filter(
                                (x) => x.id !== seg.id
                              ),
                            })
                          }
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>

              {!modoSeguroJogadores && (
                <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
                  <input
                    placeholder="Novo segredo ou pista revelável..."
                    value={novoSegredoTexto}
                    onChange={(e) => setNovoSegredoTexto(e.target.value)}
                    className="flex-1 min-w-[200px] rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <input
                    placeholder="Onde descobrir..."
                    value={novoSegredoOnde}
                    onChange={(e) => setNovoSegredoOnde(e.target.value)}
                    className="w-48 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={adicionarSegredoRapido}
                    className="rounded bg-[#f08b21] px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                  >
                    + Segredo
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* COLUNA LATERAL DIREITA: COCKPIT AO VIVO / REFERÊNCIA INSTANTÂNEA */}
          <div className={modoCockpit ? "xl:col-span-5 space-y-5" : "lg:col-span-4 space-y-5"}>
            {/* RASTREADOR AO VIVO DA CÉLULA (SINCRONIZADO COM CACADOR-FICHAS) */}
            {subgrupoSessao && (
              <div className="rounded-xl border border-[#f08b21]/35 bg-[#141416] p-5 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#f08b21]">
                      Sincronizado com Fichas Online
                    </span>
                    <h3 className="font-display text-xl font-bold uppercase text-zinc-100">
                      {subgrupoSessao.nome}
                    </h3>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-1 rounded border border-amber-500/30 bg-amber-950/30 px-2 py-1">
                      <Flame className="h-3.5 w-3.5 text-amber-400" />
                      <button
                        type="button"
                        onClick={() =>
                          onAtualizarSubgrupo(subgrupoSessao.id, {
                            desespero: subgrupoSessao.desespero - 1,
                          })
                        }
                        className="px-1 text-zinc-300 hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold text-amber-300">
                        D:{subgrupoSessao.desespero}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAtualizarSubgrupo(subgrupoSessao.id, {
                            desespero: subgrupoSessao.desespero + 1,
                          })
                        }
                        className="px-1 text-zinc-300 hover:text-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1 rounded border border-red-500/30 bg-red-950/30 px-2 py-1">
                      <ShieldAlert className="h-3.5 w-3.5 text-red-400" />
                      <button
                        type="button"
                        onClick={() =>
                          onAtualizarSubgrupo(subgrupoSessao.id, {
                            perigo: subgrupoSessao.perigo - 1,
                          })
                        }
                        className="px-1 text-zinc-300 hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-bold text-red-300">
                        P:{subgrupoSessao.perigo}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAtualizarSubgrupo(subgrupoSessao.id, {
                            perigo: subgrupoSessao.perigo + 1,
                          })
                        }
                        className="px-1 text-zinc-300 hover:text-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Mini-status dos Caçadores para consulta sem sair da sessão */}
                <div className="space-y-2">
                  {fichasDaCelula.map((f) => {
                    const vitMax = f.dados?.estados?.vitalidadeCaixas || 5;
                    const vitDano = (f.dados?.dano?.vitalidade || []).filter(
                      Boolean
                    ).length;
                    const vonMax = f.dados?.estados?.forcaDeVontadeCaixas || 5;
                    const vonDano = (f.dados?.dano?.vontade || []).filter(
                      Boolean
                    ).length;
                    return (
                      <div
                        key={f.id}
                        className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-zinc-100">
                            {f.dados?.identidade?.nome || f.nome}
                          </strong>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 text-red-300">
                              <Heart className="h-3 w-3" />
                              {Math.max(0, vitMax - vitDano)}/{vitMax}
                            </span>
                            <span className="inline-flex items-center gap-1 text-sky-300">
                              <Shield className="h-3 w-3" />
                              {Math.max(0, vonMax - vonDano)}/{vonMax}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          {f.dados?.cacador?.credo} · Ímpeto:{" "}
                          <span className="text-[#f08b21]">
                            {f.dados?.cacador?.impeto}
                          </span>
                        </p>
                        {f.dados?.identidade?.desejo && (
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            Desejo: {f.dados.identidade.desejo}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* COLA RÁPIDA DE ELENCO, LOCAIS & FRAQUEZA DO ALVO EM CENA */}
            {!modoSeguroJogadores && (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 space-y-3">
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                  Consulta Rápida de Cena (Sem Trocar de Aba)
                </h3>

                {alvoFoco && (
                  <div className="rounded-lg border border-red-500/30 bg-red-950/15 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-red-300">
                      <span>Presa: {alvoFoco.nome}</span>
                      <span>
                        Dif {alvoFoco.statsCombate.dificuldadePadrao} · Vit{" "}
                        {alvoFoco.statsCombate.vitalidadeMax}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-300">
                      <strong>Ponto Fraco:</strong>{" "}
                      {alvoFoco.fraquezasVulnerabilidades}
                    </p>
                  </div>
                )}

                {sessaoAtiva.npcsIds.map((id) => {
                  const npc = workspace.entidades.find((e) => e.id === id);
                  if (!npc) return null;
                  return (
                    <div
                      key={npc.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() =>
                            onNavegarAba("worldbuilding", npc.id)
                          }
                          className="inline-flex items-center gap-1 font-bold text-amber-300 hover:underline"
                        >
                          <UserRound className="h-3.5 w-3.5" />
                          {npc.nome}
                        </button>
                        <span className="text-[10px] uppercase text-zinc-500">
                          {npc.tipo}
                        </span>
                      </div>
                      <p className="mt-1 text-zinc-300">{npc.resumo}</p>
                      {npc.metadados.motivacaoNpc && (
                        <p className="mt-1 text-[11px] text-zinc-400">
                          🎭 {npc.metadados.motivacaoNpc}
                        </p>
                      )}
                    </div>
                  );
                })}

                {sessaoAtiva.locaisIds.map((id) => {
                  const loc = workspace.entidades.find((e) => e.id === id);
                  if (!loc) return null;
                  return (
                    <div
                      key={loc.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onNavegarAba("worldbuilding", loc.id)}
                        className="inline-flex items-center gap-1 font-bold text-sky-300 hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        {loc.nome}
                      </button>
                      <p className="mt-1 text-zinc-300">
                        {loc.metadados.atmosfera || loc.resumo}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ANOTAÇÕES AO VIVO DA SESSÃO + FEED DE ROLAGENS DO FICHAS ONLINE */}
            {!modoSeguroJogadores && (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                    Diário Ao Vivo da Mesa
                  </h3>
                  <button
                    type="button"
                    disabled={salvandoNotas}
                    onClick={salvarNotasAoVivo}
                    className="inline-flex items-center gap-1 rounded bg-[#f08b21] px-3 py-1 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                  >
                    <Save className="h-3 w-3" />
                    {salvandoNotas ? "Salvando..." : "Salvar Notas"}
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={notasLiveDraft}
                  onChange={(e) => setNotasLiveDraft(e.target.value)}
                  placeholder="Anote improvisos, nomes criados na hora, promessas feitas pelos caçadores ou consequências de falhas de Ímpeto..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />

                {workspace.rolagensRecentes.length > 0 && (
                  <div className="border-t border-zinc-800 pt-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-zinc-400">
                      <Dices className="h-3.5 w-3.5 text-[#f08b21]" />
                      Últimas Rolagens no Fichas Online
                    </div>
                    <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto">
                      {workspace.rolagensRecentes.slice(0, 8).map((rol) => (
                        <div
                          key={rol.id}
                          className="flex items-center justify-between rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="text-zinc-300">
                            <strong>{rol.personagem}</strong>: {rol.descricao}
                          </span>
                          <span className="font-bold text-[#f08b21]">
                            {rol.resultado.sucessos} suc.
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-[#141416] p-8 text-center text-sm text-zinc-500">
          Nenhuma sessão criada ainda. Clique em &quot;+ Nova Sessão&quot; para montar seu primeiro roteiro!
        </div>
      )}
    </div>
  );
}
