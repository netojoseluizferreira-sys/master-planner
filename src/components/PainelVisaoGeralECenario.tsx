"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Lock,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
  Users,
} from "lucide-react";
import { WikiTextoConectado } from "@/components/WikiTextoConectado";
import type {
  CampanhaMaster,
  EraLinhaTempo,
  MarcoLinhaTempo,
  VerdadeMundo,
  WorkspacePayload,
} from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanha: CampanhaMaster;
  modoSeguroJogadores: boolean;
  onSalvarCampanha: (patch: Partial<CampanhaMaster>) => Promise<void>;
  onSalvarMarco: (
    marco: Partial<MarcoLinhaTempo> & { campanhaId: string; titulo: string }
  ) => Promise<void>;
  onExcluirMarco: (id: string) => Promise<void>;
  onNavegarAba: (
    aba: "visao" | "worldbuilding" | "alvos" | "sessoes" | "celula",
    focoId?: string
  ) => void;
}

const LABELS_ERA: Record<EraLinhaTempo, string> = {
  origem_mundo: "Mito / Origem do Cenário",
  pre_campanha: "Pré-Campanha",
  campanha_atual: "Crônica Atual",
};

export function PainelVisaoGeralECenario({
  workspace,
  campanha,
  modoSeguroJogadores,
  onSalvarCampanha,
  onSalvarMarco,
  onExcluirMarco,
  onNavegarAba,
}: Props) {
  const [editandoBiblia, setEditandoBiblia] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [titulo, setTitulo] = useState(campanha.titulo);
  const [subtitulo, setSubtitulo] = useState(campanha.subtitulo);
  const [sinopse, setSinopse] = useState(campanha.sinopse);
  const [tomTemas, setTomTemas] = useState(campanha.tomTemas);
  const [cenario, setCenario] = useState(campanha.cenarioAutoral);

  // Nova verdade do mundo
  const [novaVerdadeTitulo, setNovaVerdadeTitulo] = useState("");
  const [novaVerdadePublica, setNovaVerdadePublica] = useState("");
  const [novaVerdadeOculta, setNovaVerdadeOculta] = useState("");
  const [mostrandoFormVerdade, setMostrandoFormVerdade] = useState(false);

  // Novo marco da linha do tempo
  const [mostrandoFormMarco, setMostrandoFormMarco] = useState(false);
  const [marcoData, setMarcoData] = useState("");
  const [marcoEra, setMarcoEra] = useState<EraLinhaTempo>("campanha_atual");
  const [marcoTitulo, setMarcoTitulo] = useState("");
  const [marcoDesc, setMarcoDesc] = useState("");
  const [marcoSegredo, setMarcoSegredo] = useState(false);

  const celulaAtiva =
    workspace.subgrupos.find((s) => s.id === campanha.subgrupoPadraoId) ||
    workspace.subgrupos[0];

  const alvosAtivos = workspace.alvos.filter(
    (a) => a.status !== "neutralizado" && a.status !== "escapou"
  );
  const proxSessao =
    workspace.sessoes.find((s) => s.status !== "concluida") ||
    workspace.sessoes[workspace.sessoes.length - 1];
  const pilaresAmeacados = workspace.entidades.filter(
    (e) =>
      e.tipo === "pilar" &&
      (e.metadados.statusVital === "ameacado" ||
        e.metadados.statusVital === "desaparecido")
  );

  async function salvarBibliaCompleta() {
    setSalvando(true);
    try {
      await onSalvarCampanha({
        titulo,
        subtitulo,
        sinopse,
        tomTemas,
        cenarioAutoral: cenario,
      });
      setEditandoBiblia(false);
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarVerdade() {
    if (!novaVerdadeTitulo.trim()) return;
    const nova: VerdadeMundo = {
      id: crypto.randomUUID(),
      titulo: novaVerdadeTitulo.trim(),
      descricaoPublica: novaVerdadePublica.trim(),
      verdadeOculta: novaVerdadeOculta.trim(),
      conhecidaPelosJogadores: false,
    };
    await onSalvarCampanha({
      verdadesMundo: [...campanha.verdadesMundo, nova],
    });
    setNovaVerdadeTitulo("");
    setNovaVerdadePublica("");
    setNovaVerdadeOculta("");
    setMostrandoFormVerdade(false);
  }

  async function alternarVerdadeRevelada(id: string) {
    const lista = campanha.verdadesMundo.map((v) =>
      v.id === id
        ? { ...v, conhecidaPelosJogadores: !v.conhecidaPelosJogadores }
        : v
    );
    await onSalvarCampanha({ verdadesMundo: lista });
  }

  async function removerVerdade(id: string) {
    const lista = campanha.verdadesMundo.filter((v) => v.id !== id);
    await onSalvarCampanha({ verdadesMundo: lista });
  }

  async function criarMarco() {
    if (!marcoTitulo.trim()) return;
    await onSalvarMarco({
      campanhaId: campanha.id,
      dataFiccional: marcoData.trim() || "Data incerta",
      era: marcoEra,
      titulo: marcoTitulo.trim(),
      descricao: marcoDesc.trim(),
      segredoMestre: marcoSegredo,
    });
    setMarcoData("");
    setMarcoTitulo("");
    setMarcoDesc("");
    setMarcoSegredo(false);
    setMostrandoFormMarco(false);
  }

  return (
    <div className="space-y-6">
      {/* PULSO DA CRÔNICA — CARDS TÁTICOS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavegarAba("celula")}
          className="group rounded-xl border border-zinc-800/90 bg-[#141416] p-4 text-left transition hover:border-[#f08b21]/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Célula & Tensão H5
            </span>
            <Users className="h-4 w-4 text-[#f08b21]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
            {celulaAtiva ? celulaAtiva.nome : "Nenhuma Célula"}
          </p>
          <div className="mt-3 flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-950/40 px-2 py-0.5 font-semibold text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              Desespero: {celulaAtiva?.desespero ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-950/40 px-2 py-0.5 font-semibold text-red-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Perigo: {celulaAtiva?.perigo ?? 0}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavegarAba("alvos")}
          className="group rounded-xl border border-zinc-800/90 bg-[#141416] p-4 text-left transition hover:border-[#f08b21]/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Caçada Ativa (Quarry)
            </span>
            <Target className="h-4 w-4 text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
            {alvosAtivos[0]?.nome || "Sem Alvo Ativo"}
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            {alvosAtivos[0]
              ? `${alvosAtivos[0].pistas.filter((p) => p.descoberta).length}/${alvosAtivos[0].pistas.length} pistas reveladas · Relógio ${alvosAtivos[0].relogioAmeaca.atual}/${alvosAtivos[0].relogioAmeaca.total}`
              : `${workspace.alvos.length} dossiês registrados`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavegarAba("sessoes")}
          className="group rounded-xl border border-zinc-800/90 bg-[#141416] p-4 text-left transition hover:border-[#f08b21]/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Próxima Sessão
            </span>
            <CalendarClock className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
            {proxSessao
              ? `#${proxSessao.numero} — ${proxSessao.titulo}`
              : "Planejar Sessão #1"}
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            {proxSessao
              ? `${proxSessao.cenas.length} cenas · ${proxSessao.segredosPistas.filter((s) => !s.revelado).length} segredos pendentes`
              : "Clique para preparar roteiro Lazy DM"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavegarAba("worldbuilding")}
          className="group rounded-xl border border-zinc-800/90 bg-[#141416] p-4 text-left transition hover:border-[#f08b21]/60"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
              Atlas do Cenário
            </span>
            <Globe className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
            {workspace.entidades.length} Entidades · {workspace.relacoes.length} Elos
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            {pilaresAmeacados.length > 0 ? (
              <span className="text-amber-300">
                ⚠ {pilaresAmeacados.length} Pilar(es) sob risco na crônica
              </span>
            ) : (
              `${workspace.fichas.length} fichas disponíveis no banco`
            )}
          </p>
        </button>
      </div>

      {/* BÍBLIA DO CENÁRIO AUTORAL (FORA DO WORLD OF DARKNESS) */}
      <section className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#f08b21]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#f08b21]">
                Bíblia do Cenário Autoral · Universo Próprio
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
              {campanha.titulo}
            </h2>
            <p className="text-sm text-zinc-400">{campanha.subtitulo}</p>
          </div>

          <div className="flex items-center gap-2">
            {!editandoBiblia ? (
              <button
                type="button"
                onClick={() => {
                  setTitulo(campanha.titulo);
                  setSubtitulo(campanha.subtitulo);
                  setSinopse(campanha.sinopse);
                  setTomTemas(campanha.tomTemas);
                  setCenario(campanha.cenarioAutoral);
                  setEditandoBiblia(true);
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-100 transition hover:border-[#f08b21]/50 hover:bg-zinc-800"
              >
                Editar Fundamentos do Cenário
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setEditandoBiblia(false)}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={salvando}
                  onClick={salvarBibliaCompleta}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:bg-[#ff9c33] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {salvando ? "Salvando..." : "Salvar Cenário"}
                </button>
              </>
            )}
          </div>
        </div>

        {editandoBiblia ? (
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Título da Campanha
              </label>
              <input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Subtítulo / Premissa Curta
              </label>
              <input
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Sinopse Geral da Crônica (Use [[Nome]] para criar links automáticos com a Wiki)
              </label>
              <textarea
                rows={3}
                value={sinopse}
                onChange={(e) => setSinopse(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Tom, Temas & Pacto de Mesa
              </label>
              <textarea
                rows={3}
                value={tomTemas}
                onChange={(e) => setTomTemas(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Estética, Clima & Atmosfera Sensorial
              </label>
              <textarea
                rows={3}
                value={cenario.esteticaAtmosfera}
                onChange={(e) =>
                  setCenario({ ...cenario, esteticaAtmosfera: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-amber-400">
                Origem do Sobrenatural (Cosmologia Própria — Sem WoD)
              </label>
              <textarea
                rows={4}
                value={cenario.origemSobrenatural}
                onChange={(e) =>
                  setCenario({ ...cenario, origemSobrenatural: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-amber-400">
                Leis Imutáveis do Mundo & Regras do Sobrenatural
              </label>
              <textarea
                rows={4}
                value={cenario.leisDoMundo}
                onChange={(e) =>
                  setCenario({ ...cenario, leisDoMundo: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Panorama de Facções, Agências & Sociedade
              </label>
              <textarea
                rows={3}
                value={cenario.organizacoesVisaoGeral}
                onChange={(e) =>
                  setCenario({
                    ...cenario,
                    organizacoesVisaoGeral: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Adaptações de Regras (Caçador: A Revanche 5ª Ed.)
              </label>
              <textarea
                rows={3}
                value={cenario.diferencasRegras}
                onChange={(e) =>
                  setCenario({ ...cenario, diferencasRegras: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-4">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
                Premissa Central
              </span>
              <WikiTextoConectado
                texto={campanha.sinopse}
                entidades={workspace.entidades}
                alvos={workspace.alvos}
                onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                className="mt-1.5 text-sm text-zinc-200"
              />
              {campanha.tomTemas && (
                <p className="mt-3 border-t border-zinc-800/70 pt-2.5 text-xs text-zinc-400">
                  <strong className="uppercase tracking-wider text-zinc-300">
                    Tom & Temas:
                  </strong>{" "}
                  {campanha.tomTemas}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {!modoSeguroJogadores && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-950/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Origem do Sobrenatural (Visão do Mestre)
                  </div>
                  <WikiTextoConectado
                    texto={campanha.cenarioAutoral.origemSobrenatural}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    className="mt-2 text-sm text-zinc-300"
                  />
                </div>
              )}

              {!modoSeguroJogadores && (
                <div className="rounded-lg border border-amber-500/20 bg-amber-950/10 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    Leis Imutáveis do Universo
                  </div>
                  <WikiTextoConectado
                    texto={campanha.cenarioAutoral.leisDoMundo}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    className="mt-2 text-sm text-zinc-300"
                  />
                </div>
              )}

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Estética & Atmosfera Sensorial
                </div>
                <WikiTextoConectado
                  texto={campanha.cenarioAutoral.esteticaAtmosfera}
                  entidades={workspace.entidades}
                  alvos={workspace.alvos}
                  onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                  onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                  className="mt-2 text-sm text-zinc-300"
                />
              </div>

              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Forças Humanas & Adaptação H5
                </div>
                <WikiTextoConectado
                  texto={`${campanha.cenarioAutoral.organizacoesVisaoGeral}\n\n${campanha.cenarioAutoral.diferencasRegras}`.trim()}
                  entidades={workspace.entidades}
                  alvos={workspace.alvos}
                  onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                  onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                  className="mt-2 text-sm text-zinc-300"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* VERDADES DO MUNDO & LINHA DO TEMPO LADO A LADO */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* VERDADES E MISTÉRIOS CENTRAIS */}
        <section className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#f08b21]">
                Camadas de Revelação
              </span>
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-zinc-100">
                Verdades & Mistérios do Mundo
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setMostrandoFormVerdade(!mostrandoFormVerdade)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#f08b21]/50"
            >
              <Plus className="h-3.5 w-3.5 text-[#f08b21]" />
              Nova Verdade
            </button>
          </div>

          {mostrandoFormVerdade && (
            <div className="mt-4 space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
              <input
                placeholder="Título do Fato / Mistério (ex: O Apagão de 2019)"
                value={novaVerdadeTitulo}
                onChange={(e) => setNovaVerdadeTitulo(e.target.value)}
                className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Versão Pública / Rumor que todos na cidade conhecem..."
                value={novaVerdadePublica}
                onChange={(e) => setNovaVerdadePublica(e.target.value)}
                className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Verdade Oculta do Mestre (suporta [[Links]])..."
                value={novaVerdadeOculta}
                onChange={(e) => setNovaVerdadeOculta(e.target.value)}
                className="w-full rounded border border-amber-500/30 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrandoFormVerdade(false)}
                  className="rounded px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={adicionarVerdade}
                  className="rounded bg-[#f08b21] px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                >
                  Adicionar
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {campanha.verdadesMundo.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-500">
                Nenhuma verdade cadastrada ainda. Registre os grandes mistérios do seu cenário!
              </p>
            )}
            {campanha.verdadesMundo.map((v) => (
              <div
                key={v.id}
                className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-zinc-100">{v.titulo}</h4>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => alternarVerdadeRevelada(v.id)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                        v.conhecidaPelosJogadores
                          ? "border border-emerald-700/60 bg-emerald-950/60 text-emerald-300"
                          : "border border-zinc-700 bg-zinc-900 text-zinc-400"
                      }`}
                      title="Alternar se a célula já descobriu a verdade oculta"
                    >
                      {v.conhecidaPelosJogadores ? (
                        <>
                          <Eye className="h-3 w-3" /> Descoberta
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" /> Oculta
                        </>
                      )}
                    </button>
                    {!modoSeguroJogadores && (
                      <button
                        type="button"
                        onClick={() => removerVerdade(v.id)}
                        className="rounded p-1 text-zinc-500 hover:bg-red-950/50 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-xs text-zinc-300">
                  <span className="font-semibold uppercase text-zinc-500">
                    Fachada Pública:{" "}
                  </span>
                  {v.descricaoPublica}
                </p>
                {(!modoSeguroJogadores || v.conhecidaPelosJogadores) &&
                  v.verdadeOculta && (
                    <div className="mt-2.5 rounded border border-amber-500/20 bg-amber-950/15 p-2.5 text-xs text-amber-100/90">
                      <span className="mr-1 inline-flex items-center gap-1 font-semibold uppercase text-amber-400">
                        <Lock className="h-3 w-3" /> Realidade:
                      </span>
                      <WikiTextoConectado
                        texto={v.verdadeOculta}
                        entidades={workspace.entidades}
                        alvos={workspace.alvos}
                        onAbrirEntidade={(id) =>
                          onNavegarAba("worldbuilding", id)
                        }
                        onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                        className="inline"
                      />
                    </div>
                  )}
              </div>
            ))}
          </div>
        </section>

        {/* LINHA DO TEMPO DA CRÔNICA & CENÁRIO */}
        <section className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#f08b21]">
                Cronologia Conectada
              </span>
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-zinc-100">
                Linha do Tempo do Mundo
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setMostrandoFormMarco(!mostrandoFormMarco)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-[#f08b21]/50"
            >
              <Plus className="h-3.5 w-3.5 text-[#f08b21]" />
              Novo Evento
            </button>
          </div>

          {mostrandoFormMarco && (
            <div className="mt-4 space-y-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  placeholder="Data Ficcional (ex: Inverno de 2018)"
                  value={marcoData}
                  onChange={(e) => setMarcoData(e.target.value)}
                  className="rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />
                <select
                  value={marcoEra}
                  onChange={(e) =>
                    setMarcoEra(e.target.value as EraLinhaTempo)
                  }
                  className="rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                >
                  <option value="origem_mundo">Mito / Origem do Cenário</option>
                  <option value="pre_campanha">Pré-Campanha</option>
                  <option value="campanha_atual">Crônica Atual</option>
                </select>
              </div>
              <input
                placeholder="Título do Marco Histórico / Evento"
                value={marcoTitulo}
                onChange={(e) => setMarcoTitulo(e.target.value)}
                className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
              <textarea
                rows={2}
                placeholder="Consequências e envolvidos (use [[Nome]] para linkar entidades)..."
                value={marcoDesc}
                onChange={(e) => setMarcoDesc(e.target.value)}
                className="w-full rounded border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={marcoSegredo}
                    onChange={(e) => setMarcoSegredo(e.target.checked)}
                    className="accent-[#f08b21]"
                  />
                  Evento secreto (apenas Mestre)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMostrandoFormMarco(false)}
                    className="rounded px-3 py-1.5 text-xs text-zinc-400"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={criarMarco}
                    className="rounded bg-[#f08b21] px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                  >
                    Registrar Marco
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="relative mt-5 space-y-4 before:absolute before:top-2 before:bottom-2 before:left-3 before:w-px before:bg-zinc-800">
            {workspace.linhaTempo
              .filter((m) => !modoSeguroJogadores || !m.segredoMestre)
              .map((marco) => (
                <div key={marco.id} className="relative pl-8">
                  <span
                    className={`absolute top-1.5 left-1.5 h-3 w-3 rounded-full border-2 ${
                      marco.era === "campanha_atual"
                        ? "border-[#f08b21] bg-[#f08b21]/40"
                        : marco.era === "pre_campanha"
                          ? "border-sky-400 bg-sky-950"
                          : "border-purple-400 bg-purple-950"
                    }`}
                  />
                  <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/70 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#f08b21]">
                          <Clock className="h-3 w-3" />
                          {marco.dataFiccional}
                        </span>
                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] uppercase tracking-wider text-zinc-400">
                          {LABELS_ERA[marco.era]}
                        </span>
                        {marco.segredoMestre && (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-950/40 px-1.5 py-0.5 text-[10px] text-amber-300">
                            <AlertTriangle className="h-2.5 w-2.5" /> Segredo
                          </span>
                        )}
                      </div>
                      {!modoSeguroJogadores && (
                        <button
                          type="button"
                          onClick={() => onExcluirMarco(marco.id)}
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-zinc-100">
                      {marco.titulo}
                    </h4>
                    <WikiTextoConectado
                      texto={marco.descricao}
                      entidades={workspace.entidades}
                      alvos={workspace.alvos}
                      onAbrirEntidade={(id) =>
                        onNavegarAba("worldbuilding", id)
                      }
                      onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                      className="mt-1 text-xs text-zinc-400"
                    />
                  </div>
                </div>
              ))}
            {workspace.linhaTempo.length === 0 && (
              <p className="pl-8 text-sm text-zinc-500">
                Nenhum evento cronológico registrado ainda.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
