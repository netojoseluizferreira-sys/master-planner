"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  Building2,
  Compass,
  DownloadCloud,
  Edit3,
  Eye,
  HeartHandshake,
  Link2,
  Lock,
  MapPin,
  Network,
  Package,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserRound,
} from "lucide-react";
import {
  GrafoInterativoCanvas,
  type GrafoArestaVisual,
  type GrafoNodoVisual,
} from "@/components/GrafoInterativoCanvas";
import {
  extrairBacklinksParaNome,
  WikiTextoConectado,
} from "@/components/WikiTextoConectado";
import type {
  EntidadeMaster,
  MetadadosEntidade,
  NaturezaRelacao,
  RelacaoEntidade,
  TipoEntidade,
  WorkspacePayload,
} from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanhaId: string;
  entidadeFocoInicialId?: string | null;
  modoSeguroJogadores: boolean;
  onSalvarEntidade: (
    payload: Partial<EntidadeMaster> & {
      campanhaId: string;
      nome: string;
      tipo: TipoEntidade;
    }
  ) => Promise<EntidadeMaster>;
  onExcluirEntidade: (id: string) => Promise<void>;
  onSalvarRelacao: (
    payload: Partial<RelacaoEntidade> & {
      campanhaId: string;
      origemId: string;
      destinoId: string;
      rotulo: string;
    }
  ) => Promise<void>;
  onExcluirRelacao: (id: string) => Promise<void>;
  onImportarPilaresFichas: () => Promise<void>;
  onNavegarAba: (
    aba: "visao" | "worldbuilding" | "alvos" | "sessoes" | "celula",
    focoId?: string
  ) => void;
}

const META_TIPOS: Record<
  TipoEntidade,
  { label: string; plural: string; badge: string }
> = {
  local: {
    label: "Local",
    plural: "Locais",
    badge: "border-sky-500/30 bg-sky-950/50 text-sky-300",
  },
  faccao: {
    label: "Facção / Org",
    plural: "Facções",
    badge: "border-purple-500/30 bg-purple-950/50 text-purple-300",
  },
  npc: {
    label: "NPC",
    plural: "NPCs",
    badge: "border-emerald-500/30 bg-emerald-950/50 text-emerald-300",
  },
  pilar: {
    label: "Pilar (Touchstone)",
    plural: "Pilares",
    badge: "border-amber-500/40 bg-amber-950/50 text-amber-300",
  },
  conceito: {
    label: "Lei / Conceito",
    plural: "Leis & Conceitos",
    badge: "border-fuchsia-500/30 bg-fuchsia-950/50 text-fuchsia-300",
  },
  item: {
    label: "Artefato / Item",
    plural: "Artefatos",
    badge: "border-zinc-600 bg-zinc-900 text-zinc-200",
  },
};

const CORES_NATUREZA: Record<NaturezaRelacao, string> = {
  alianca: "#34d399",
  conflito: "#f87171",
  controle: "#c084fc",
  localizacao: "#38bdf8",
  pilar: "#f08b21",
  segredo: "#a1a1aa",
};

const COR_HEX_TIPO: Record<TipoEntidade, string> = {
  local: "#38bdf8",
  faccao: "#c084fc",
  npc: "#34d399",
  pilar: "#f08b21",
  conceito: "#e879f9",
  item: "#a1a1aa",
};

function IconeTipo({
  tipo,
  className = "h-4 w-4",
}: {
  tipo: TipoEntidade;
  className?: string;
}) {
  switch (tipo) {
    case "local":
      return <MapPin className={className} />;
    case "faccao":
      return <Building2 className={className} />;
    case "npc":
      return <UserRound className={className} />;
    case "pilar":
      return <HeartHandshake className={className} />;
    case "conceito":
      return <Sparkles className={className} />;
    case "item":
      return <Package className={className} />;
  }
}

export function PainelWorldbuilding({
  workspace,
  campanhaId,
  entidadeFocoInicialId,
  modoSeguroJogadores,
  onSalvarEntidade,
  onExcluirEntidade,
  onSalvarRelacao,
  onExcluirRelacao,
  onImportarPilaresFichas,
  onNavegarAba,
}: Props) {
  const [modoVisao, setModoVisao] = useState<"atlas" | "grafo">("atlas");
  const [filtroTipo, setFiltroTipo] = useState<TipoEntidade | "todos">("todos");
  const [busca, setBusca] = useState("");
  const [selecionadaId, setSelecionadaId] = useState<string | null>(
    entidadeFocoInicialId || workspace.entidades[0]?.id || null
  );
  const [editando, setEditando] = useState(false);
  const [criandoNova, setCriandoNova] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Campos do formulário de criação / edição
  const [formTipo, setFormTipo] = useState<TipoEntidade>("npc");
  const [formNome, setFormNome] = useState("");
  const [formSubtitulo, setFormSubtitulo] = useState("");
  const [formResumo, setFormResumo] = useState("");
  const [formPublica, setFormPublica] = useState("");
  const [formSegredos, setFormSegredos] = useState("");
  const [formTags, setFormTags] = useState("");
  const [formDestaque, setFormDestaque] = useState(false);
  const [formVisivel, setFormVisivel] = useState(true);
  const [formMeta, setFormMeta] = useState<MetadadosEntidade>({});

  // Nova relação rápida
  const [relDestinoId, setRelDestinoId] = useState("");
  const [relRotulo, setRelRotulo] = useState("");
  const [relNatureza, setRelNatureza] = useState<NaturezaRelacao>("segredo");
  const [relSegredo, setRelSegredo] = useState(true);

  useEffect(() => {
    if (entidadeFocoInicialId) {
      setSelecionadaId(entidadeFocoInicialId);
      setCriandoNova(false);
      setEditando(false);
    }
  }, [entidadeFocoInicialId]);

  const entidadesVisiveis = useMemo(() => {
    return workspace.entidades.filter((e) => {
      if (modoSeguroJogadores && !e.visivelJogadores) return false;
      if (filtroTipo !== "todos" && e.tipo !== filtroTipo) return false;
      if (busca.trim()) {
        const q = busca.toLowerCase();
        const texto =
          `${e.nome} ${e.subtitulo} ${e.resumo} ${e.tags.join(" ")}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [workspace.entidades, filtroTipo, busca, modoSeguroJogadores]);

  const entidadeSelecionada = useMemo(
    () =>
      workspace.entidades.find((e) => e.id === selecionadaId) ||
      entidadesVisiveis[0] ||
      null,
    [workspace.entidades, selecionadaId, entidadesVisiveis]
  );

  const backlinks = useMemo(() => {
    if (!entidadeSelecionada) return [];
    return extrairBacklinksParaNome(
      entidadeSelecionada.nome,
      entidadeSelecionada.id,
      workspace
    );
  }, [entidadeSelecionada, workspace]);

  const relacoesDaEntidade = useMemo(() => {
    if (!entidadeSelecionada) return [];
    return workspace.relacoes.filter((r) => {
      if (modoSeguroJogadores && r.segredoMestre) return false;
      return (
        r.origemId === entidadeSelecionada.id ||
        r.destinoId === entidadeSelecionada.id
      );
    });
  }, [workspace.relacoes, entidadeSelecionada, modoSeguroJogadores]);

  function abrirCriacao(tipoInicial?: TipoEntidade) {
    setFormTipo(tipoInicial || (filtroTipo !== "todos" ? filtroTipo : "npc"));
    setFormNome("");
    setFormSubtitulo("");
    setFormResumo("");
    setFormPublica("");
    setFormSegredos("");
    setFormTags("");
    setFormDestaque(false);
    setFormVisivel(true);
    setFormMeta({ statusVital: "vivo", aliadoOuRival: "neutro", perigoLocal: 2 });
    setCriandoNova(true);
    setEditando(true);
  }

  function abrirEdicao(ent: EntidadeMaster) {
    setFormTipo(ent.tipo);
    setFormNome(ent.nome);
    setFormSubtitulo(ent.subtitulo);
    setFormResumo(ent.resumo);
    setFormPublica(ent.descricaoPublica);
    setFormSegredos(ent.segredosMestre);
    setFormTags(ent.tags.join(", "));
    setFormDestaque(ent.destaque);
    setFormVisivel(ent.visivelJogadores);
    setFormMeta(ent.metadados || {});
    setCriandoNova(false);
    setEditando(true);
  }

  async function confirmarSalvar() {
    if (!formNome.trim()) return;
    setSalvando(true);
    try {
      const tagsArray = formTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const salva = await onSalvarEntidade({
        id: criandoNova ? undefined : entidadeSelecionada?.id,
        campanhaId,
        tipo: formTipo,
        nome: formNome.trim(),
        subtitulo: formSubtitulo.trim(),
        resumo: formResumo.trim(),
        descricaoPublica: formPublica,
        segredosMestre: formSegredos,
        tags: tagsArray,
        destaque: formDestaque,
        visivelJogadores: formVisivel,
        metadados: formMeta,
      });
      setSelecionadaId(salva.id);
      setEditando(false);
      setCriandoNova(false);
    } finally {
      setSalvando(false);
    }
  }

  async function adicionarRelacao() {
    if (!entidadeSelecionada || !relDestinoId || !relRotulo.trim()) return;
    await onSalvarRelacao({
      campanhaId,
      origemId: entidadeSelecionada.id,
      destinoId: relDestinoId,
      rotulo: relRotulo.trim(),
      natureza: relNatureza,
      segredoMestre: relSegredo,
    });
    setRelRotulo("");
    setRelDestinoId("");
  }

  // Nodos visuais do Grafo Interativo (Entidades + Alvos)
  const nodosVisuaisGrafo = useMemo<GrafoNodoVisual[]>(() => {
    const lista: GrafoNodoVisual[] = entidadesVisiveis.map((ent, idx) => {
      const ang = (idx / Math.max(entidadesVisiveis.length, 1)) * Math.PI * 2;
      const rx = ent.destaque ? 170 : 310;
      const ry = ent.destaque ? 130 : 230;
      return {
        id: ent.id,
        titulo: ent.nome,
        subtitulo: ent.subtitulo || ent.resumo,
        badge: META_TIPOS[ent.tipo].label,
        corHex: COR_HEX_TIPO[ent.tipo],
        x: ent.metadados.grafoX ?? Math.round(Math.cos(ang) * rx),
        y: ent.metadados.grafoY ?? Math.round(Math.sin(ang) * ry),
        oculto: !ent.visivelJogadores,
        destaque: ent.destaque,
      };
    });

    if (!modoSeguroJogadores && filtroTipo === "todos") {
      workspace.alvos.forEach((alvo, i) => {
        lista.push({
          id: `alvo:${alvo.id}`,
          titulo: alvo.nome,
          subtitulo: alvo.natureza,
          badge: "Alvo (Quarry)",
          corHex: "#ef4444",
          x: 240 + i * 90,
          y: -220,
          oculto: true,
        });
      });
    }
    return lista;
  }, [entidadesVisiveis, modoSeguroJogadores, filtroTipo, workspace.alvos]);

  // Arestas visuais combinando Relações Explícitas + Menções [[WikiLinks]] automáticas
  const arestasVisuaisGrafo = useMemo<GrafoArestaVisual[]>(() => {
    const arestas: GrafoArestaVisual[] = [];
    const paresRegistrados = new Set<string>();

    for (const rel of workspace.relacoes) {
      if (modoSeguroJogadores && rel.segredoMestre) continue;
      paresRegistrados.add(`${rel.origemId}::${rel.destinoId}`);
      paresRegistrados.add(`${rel.destinoId}::${rel.origemId}`);
      arestas.push({
        id: rel.id,
        origemId: rel.origemId,
        destinoId: rel.destinoId,
        rotulo: rel.rotulo,
        corHex: CORES_NATUREZA[rel.natureza],
        tracejado: rel.segredoMestre,
        oculto: rel.segredoMestre,
      });
    }

    // Detecta automaticamente menções [[Nome]] entre entidades
    const porNome = new Map<string, string>();
    for (const ent of workspace.entidades) {
      porNome.set(ent.nome.trim().toLowerCase(), ent.id);
    }

    for (const ent of workspace.entidades) {
      const texto = modoSeguroJogadores
        ? `${ent.resumo} ${ent.descricaoPublica}`
        : `${ent.resumo} ${ent.descricaoPublica} ${ent.segredosMestre}`;
      const matches = texto.matchAll(/\[\[([^\]]+)\]\]/g);
      for (const m of matches) {
        const destId = porNome.get(m[1].trim().toLowerCase());
        if (
          destId &&
          destId !== ent.id &&
          !paresRegistrados.has(`${ent.id}::${destId}`)
        ) {
          paresRegistrados.add(`${ent.id}::${destId}`);
          arestas.push({
            id: `wiki-${ent.id}-${destId}`,
            origemId: ent.id,
            destinoId: destId,
            rotulo: "Mencionado",
            corHex: "#52525b",
            tracejado: true,
          });
        }
      }
    }

    // Vínculo de Alvo com Local Principal
    if (!modoSeguroJogadores && filtroTipo === "todos") {
      for (const alvo of workspace.alvos) {
        if (alvo.localPrincipalId) {
          arestas.push({
            id: `alvo-loc-${alvo.id}`,
            origemId: `alvo:${alvo.id}`,
            destinoId: alvo.localPrincipalId,
            rotulo: "Ninho / Zona",
            corHex: "#ef4444",
            tracejado: true,
          });
        }
      }
    }

    return arestas;
  }, [
    workspace.relacoes,
    workspace.entidades,
    workspace.alvos,
    modoSeguroJogadores,
    filtroTipo,
  ]);

  return (
    <div className="space-y-5">
      {/* BARRA DE COMANDO DO WORLDBUILDING */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/90 bg-[#141416] p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFiltroTipo("todos")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
              filtroTipo === "todos"
                ? "bg-[#f08b21] text-zinc-950"
                : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Todos ({workspace.entidades.length})
          </button>
          {(Object.keys(META_TIPOS) as TipoEntidade[]).map((t) => {
            const qtd = workspace.entidades.filter((e) => e.tipo === t).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setFiltroTipo(t)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
                  filtroTipo === t
                    ? "bg-[#f08b21] text-zinc-950"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <IconeTipo tipo={t} className="h-3.5 w-3.5" />
                {META_TIPOS[t].plural} ({qtd})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
            <button
              type="button"
              onClick={() => setModoVisao("atlas")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                modoVisao === "atlas"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5 text-[#f08b21]" />
              Atlas & Dossiê
            </button>
            <button
              type="button"
              onClick={() => setModoVisao("grafo")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                modoVisao === "grafo"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Network className="h-3.5 w-3.5 text-[#f08b21]" />
              Teia de Conexões
            </button>
          </div>

          <button
            type="button"
            onClick={onImportarPilaresFichas}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400"
            title="Lê os Pilares (Touchstones) das fichas online dos jogadores e cria cartões na Wiki"
          >
            <DownloadCloud className="h-3.5 w-3.5" />
            Importar Pilares das Fichas
          </button>

          <button
            type="button"
            onClick={() => abrirCriacao()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:bg-[#ff9c33]"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova Entidade
          </button>
        </div>
      </div>

      {/* GRAFO VISUAL DE RELAÇÕES (TEIA DE INVESTIGAÇÃO) */}
      {modoVisao === "grafo" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-xl border border-zinc-800/90 bg-[#141416] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                  Teia de Relações do Cenário
                </h3>
                <p className="text-xs text-zinc-400">
                  Clique em qualquer nó para inspecionar seus vínculos, Pilares e segredos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  ● Aliança
                </span>
                <span className="inline-flex items-center gap-1 text-red-400">
                  ● Conflito
                </span>
                <span className="inline-flex items-center gap-1 text-purple-300">
                  ● Controle
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300">
                  ● Local
                </span>
                <span className="inline-flex items-center gap-1 text-[#f08b21]">
                  ● Pilar
                </span>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg">
              <GrafoInterativoCanvas
                nodos={nodosVisuaisGrafo}
                arestas={arestasVisuaisGrafo}
                selecionadoId={entidadeSelecionada?.id ?? null}
                onSelecionarNodo={(id) => {
                  if (!id) return;
                  if (id.startsWith("alvo:")) {
                    onNavegarAba("alvos", id.replace("alvo:", ""));
                    return;
                  }
                  setSelecionadaId(id);
                }}
                somenteLeitura={modoSeguroJogadores}
                onMoverNodo={async (id, x, y) => {
                  if (id.startsWith("alvo:")) return;
                  const ent = workspace.entidades.find((e) => e.id === id);
                  if (!ent) return;
                  await onSalvarEntidade({
                    ...ent,
                    metadados: { ...ent.metadados, grafoX: x, grafoY: y },
                  });
                }}
                onAplicarLayoutFisica={async (mapa) => {
                  for (const ent of workspace.entidades) {
                    const pos = mapa[ent.id];
                    if (pos) {
                      await onSalvarEntidade({
                        ...ent,
                        metadados: {
                          ...ent.metadados,
                          grafoX: pos.x,
                          grafoY: pos.y,
                        },
                      });
                    }
                  }
                }}
                onCriarConexaoVisual={async (origemId, destinoId) => {
                  if (
                    origemId.startsWith("alvo:") ||
                    destinoId.startsWith("alvo:")
                  )
                    return;
                  const rotulo =
                    window.prompt(
                      "Qual é a relação entre estas duas entidades?",
                      "Conectado a"
                    ) || "Conectado a";
                  await onSalvarRelacao({
                    campanhaId,
                    origemId,
                    destinoId,
                    rotulo,
                    natureza: "segredo",
                    segredoMestre: true,
                  });
                }}
                mensagemVazia="Crie entidades na Wiki para visualizar e organizar o Grafo do Cenário."
              />
            </div>
          </div>

          {/* Resumo lateral no modo grafo */}
          <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5">
            {entidadeSelecionada ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${META_TIPOS[entidadeSelecionada.tipo].badge}`}
                    >
                      <IconeTipo
                        tipo={entidadeSelecionada.tipo}
                        className="h-3 w-3"
                      />
                      {META_TIPOS[entidadeSelecionada.tipo].label}
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-bold uppercase text-zinc-100">
                      {entidadeSelecionada.nome}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {entidadeSelecionada.subtitulo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModoVisao("atlas")}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:border-[#f08b21]"
                  >
                    Abrir Dossiê
                  </button>
                </div>

                <p className="text-sm text-zinc-300">
                  {entidadeSelecionada.resumo ||
                    entidadeSelecionada.descricaoPublica}
                </p>

                {!modoSeguroJogadores && entidadeSelecionada.segredosMestre && (
                  <div className="rounded-lg border border-amber-500/25 bg-amber-950/15 p-3 text-xs text-amber-100">
                    <div className="mb-1 flex items-center gap-1 font-bold uppercase text-amber-400">
                      <Lock className="h-3 w-3" /> Segredo do Mestre
                    </div>
                    <WikiTextoConectado
                      texto={entidadeSelecionada.segredosMestre}
                      entidades={workspace.entidades}
                      alvos={workspace.alvos}
                      onAbrirEntidade={(id) => setSelecionadaId(id)}
                      onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                    />
                  </div>
                )}

                <div className="border-t border-zinc-800 pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Vínculos Diretos ({relacoesDaEntidade.length})
                  </span>
                  <div className="mt-2 space-y-1.5">
                    {relacoesDaEntidade.map((r) => {
                      const outraId =
                        r.origemId === entidadeSelecionada.id
                          ? r.destinoId
                          : r.origemId;
                      const outra = workspace.entidades.find(
                        (e) => e.id === outraId
                      );
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelecionadaId(outraId)}
                          className="flex w-full items-center justify-between rounded border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-xs hover:border-zinc-700"
                        >
                          <span className="text-zinc-300">
                            <strong className="text-[#f08b21]">
                              {r.rotulo}
                            </strong>{" "}
                            → {outra?.nome || "Desconhecido"}
                          </span>
                          {r.segredoMestre && (
                            <Lock className="h-3 w-3 text-amber-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                Selecione ou crie uma entidade para visualizar na teia.
              </p>
            )}
          </div>
        </div>
      )}

      {/* MODO ATLAS — LISTA FILTRÁVEL + DOSSIÊ COMPLETO SEM ABAS DESNECESSÁRIAS */}
      {modoVisao === "atlas" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Coluna Esquerda: Índice Rápido */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-500" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar por nome, papel ou tag..."
                className="w-full rounded-xl border border-zinc-800 bg-[#141416] py-2 pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#f08b21] focus:outline-none"
              />
            </div>

            <div className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {entidadesVisiveis.map((ent) => {
                const ativa =
                  !criandoNova && entidadeSelecionada?.id === ent.id;
                return (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => {
                      setSelecionadaId(ent.id);
                      setCriandoNova(false);
                      setEditando(false);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      ativa
                        ? "border-[#f08b21] bg-[#1a1a1e] shadow-lg"
                        : "border-zinc-800/90 bg-[#141416] hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${META_TIPOS[ent.tipo].badge}`}
                      >
                        <IconeTipo tipo={ent.tipo} className="h-3 w-3" />
                        {META_TIPOS[ent.tipo].label}
                      </span>
                      <div className="flex items-center gap-1">
                        {ent.tipo === "pilar" &&
                          ent.metadados.statusVital === "ameacado" && (
                            <span className="rounded bg-red-950/70 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                              EM RISCO
                            </span>
                          )}
                        {ent.destaque && (
                          <Star className="h-3.5 w-3.5 fill-[#f08b21] text-[#f08b21]" />
                        )}
                      </div>
                    </div>
                    <h4 className="mt-1.5 font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                      {ent.nome}
                    </h4>
                    {ent.subtitulo && (
                      <p className="text-xs text-zinc-400">{ent.subtitulo}</p>
                    )}
                    {ent.resumo && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500">
                        {ent.resumo}
                      </p>
                    )}
                  </button>
                );
              })}

              {entidadesVisiveis.length === 0 && (
                <div className="rounded-xl border border-zinc-800 bg-[#141416] p-6 text-center text-sm text-zinc-500">
                  Nenhuma entidade encontrada para este filtro.
                </div>
              )}
            </div>
          </div>

          {/* Coluna Direita: Dossiê Completo ou Editor */}
          <div className="lg:col-span-8">
            {editando ? (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
                    {criandoNova
                      ? "Nova Entidade do Cenário"
                      : `Editando: ${formNome}`}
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
                      disabled={salvando}
                      onClick={confirmarSalvar}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-1.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {salvando ? "Salvando..." : "Salvar na Wiki"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-zinc-400">
                      Categoria
                    </label>
                    <select
                      value={formTipo}
                      onChange={(e) =>
                        setFormTipo(e.target.value as TipoEntidade)
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                    >
                      <option value="local">Local / Zona</option>
                      <option value="faccao">Facção / Organização</option>
                      <option value="npc">NPC / Contato / Rival</option>
                      <option value="pilar">Pilar (Touchstone)</option>
                      <option value="conceito">Lei / Fenômeno do Cenário</option>
                      <option value="item">Artefato / Item</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase text-zinc-400">
                      Nome exato (usado para links [[Nome]])
                    </label>
                    <input
                      value={formNome}
                      onChange={(e) => setFormNome(e.target.value)}
                      placeholder="Ex: Fundação Véspera"
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-zinc-400">
                      Subtítulo / Papel Rápido
                    </label>
                    <input
                      value={formSubtitulo}
                      onChange={(e) => setFormSubtitulo(e.target.value)}
                      placeholder="Ex: Médica clandestina do distrito portuário"
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-zinc-400">
                      Tags (separadas por vírgula)
                    </label>
                    <input
                      value={formTags}
                      onChange={(e) => setFormTags(e.target.value)}
                      placeholder="porto, aliado, hospital"
                      className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400">
                    Resumo de 1 Linha (Exibido em tooltips e consulta rápida na sessão)
                  </label>
                  <input
                    value={formResumo}
                    onChange={(e) => setFormResumo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                  />
                </div>

                {/* CAMPOS DINÂMICOS POR CATEGORIA */}
                {formTipo === "local" && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-sky-500/20 bg-sky-950/10 p-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-sky-300">
                        Perigo Local (0 a 5)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={5}
                        value={formMeta.perigoLocal ?? 2}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            perigoLocal: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-sky-300">
                        Atmosfera Sensorial (Sons, cheiros, luz)
                      </label>
                      <input
                        value={formMeta.atmosfera ?? ""}
                        onChange={(e) =>
                          setFormMeta({ ...formMeta, atmosfera: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold uppercase text-sky-300">
                        Pontos de Interesse / Acessos
                      </label>
                      <input
                        value={formMeta.pontosInteresse ?? ""}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            pontosInteresse: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}

                {formTipo === "faccao" && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-purple-500/20 bg-purple-950/10 p-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-purple-300">
                        Influência (1 a 5)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={formMeta.influencia ?? 3}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            influencia: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-purple-300">
                        Agenda / Objetivo Atual
                      </label>
                      <input
                        value={formMeta.objetivoFaccao ?? ""}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            objetivoFaccao: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase text-purple-300">
                        Relógio da Facção (Nome do Plano)
                      </label>
                      <input
                        value={formMeta.relogioTitulo ?? ""}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            relogioTitulo: e.target.value,
                          })
                        }
                        placeholder="Ex: Operação Quarentena"
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-purple-300">
                        Segmentos (Ex: 6)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={12}
                        value={formMeta.relogioMax ?? 6}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            relogioMax: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}

                {(formTipo === "npc" || formTipo === "pilar") && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-amber-500/20 bg-amber-950/10 p-3.5 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-amber-300">
                        Postura com a Célula
                      </label>
                      <select
                        value={formMeta.aliadoOuRival ?? "neutro"}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            aliadoOuRival: e.target
                              .value as MetadadosEntidade["aliadoOuRival"],
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      >
                        <option value="aliado">Aliado</option>
                        <option value="neutro">Neutro / Incerto</option>
                        <option value="rival">Rival / Hostil</option>
                        <option value="desconhecido">Desconhecido</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-amber-300">
                        Status Vital
                      </label>
                      <select
                        value={formMeta.statusVital ?? "vivo"}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            statusVital: e.target
                              .value as MetadadosEntidade["statusVital"],
                          })
                        }
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      >
                        <option value="vivo">Seguro / Vivo</option>
                        <option value="ameacado">Sob Ameaça!</option>
                        <option value="desaparecido">Desaparecido</option>
                        <option value="morto">Morto</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-amber-300">
                        Caçador Vinculado (se Pilar)
                      </label>
                      <input
                        value={formMeta.cacadorPilarNome ?? ""}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            cacadorPilarNome: e.target.value,
                          })
                        }
                        placeholder="Ex: Davi Prado"
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold uppercase text-amber-300">
                        Motivação & Trejeitos de Interpretação
                      </label>
                      <input
                        value={formMeta.motivacaoNpc ?? ""}
                        onChange={(e) =>
                          setFormMeta({
                            ...formMeta,
                            motivacaoNpc: e.target.value,
                          })
                        }
                        placeholder="O que ele quer? Como fala na mesa?"
                        className="mt-1 w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400">
                    Conhecimento Visível / Aparência (Suporta [[Links]])
                  </label>
                  <textarea
                    rows={4}
                    value={formPublica}
                    onChange={(e) => setFormPublica(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-amber-400">
                    Segredos do Mestre / Ganchos Ocultos (Suporta [[Links]])
                  </label>
                  <textarea
                    rows={4}
                    value={formSegredos}
                    onChange={(e) => setFormSegredos(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-amber-500/30 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-zinc-300">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formDestaque}
                      onChange={(e) => setFormDestaque(e.target.checked)}
                      className="accent-[#f08b21]"
                    />
                    Destacar no centro da Teia e topo da lista
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formVisivel}
                      onChange={(e) => setFormVisivel(e.target.checked)}
                      className="accent-[#f08b21]"
                    />
                    Visível no Modo Tela Compartilhada (conhecido pela célula)
                  </label>
                </div>
              </div>
            ) : entidadeSelecionada ? (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl space-y-6">
                {/* Header do Dossiê */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2.5 py-0.5 text-xs font-bold uppercase ${META_TIPOS[entidadeSelecionada.tipo].badge}`}
                      >
                        <IconeTipo
                          tipo={entidadeSelecionada.tipo}
                          className="h-3.5 w-3.5"
                        />
                        {META_TIPOS[entidadeSelecionada.tipo].label}
                      </span>
                      {entidadeSelecionada.visivelJogadores ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-950/60 px-2 py-0.5 text-[11px] text-emerald-300">
                          <Eye className="h-3 w-3" /> Conhecido pela Célula
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400">
                          <Lock className="h-3 w-3" /> Oculto dos Jogadores
                        </span>
                      )}
                      {entidadeSelecionada.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide text-zinc-100">
                      {entidadeSelecionada.nome}
                    </h2>
                    {entidadeSelecionada.subtitulo && (
                      <p className="text-sm text-zinc-400">
                        {entidadeSelecionada.subtitulo}
                      </p>
                    )}
                  </div>

                  {!modoSeguroJogadores && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => abrirEdicao(entidadeSelecionada)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:border-[#f08b21]"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#f08b21]" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onExcluirEntidade(entidadeSelecionada.id)}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                        title="Excluir entidade"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Metadados Táticos Rápidos */}
                {entidadeSelecionada.tipo === "faccao" &&
                  entidadeSelecionada.metadados.relogioTitulo && (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-purple-500/30 bg-purple-950/15 p-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300">
                          Relógio de Avanço da Facção
                        </span>
                        <h4 className="text-sm font-semibold text-zinc-100">
                          {entidadeSelecionada.metadados.relogioTitulo}
                        </h4>
                        {entidadeSelecionada.metadados.objetivoFaccao && (
                          <p className="text-xs text-zinc-400">
                            Objetivo:{" "}
                            {entidadeSelecionada.metadados.objetivoFaccao}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Array.from({
                          length: entidadeSelecionada.metadados.relogioMax || 6,
                        }).map((_, i) => {
                          const preenchido =
                            i < (entidadeSelecionada.metadados.relogioAtual || 0);
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                onSalvarEntidade({
                                  ...entidadeSelecionada,
                                  metadados: {
                                    ...entidadeSelecionada.metadados,
                                    relogioAtual:
                                      preenchido &&
                                      i + 1 ===
                                        entidadeSelecionada.metadados
                                          .relogioAtual
                                        ? i
                                        : i + 1,
                                  },
                                })
                              }
                              className={`h-6 w-5 rounded border transition ${
                                preenchido
                                  ? "border-purple-400 bg-purple-500"
                                  : "border-zinc-700 bg-zinc-950 hover:border-purple-400/50"
                              }`}
                              title="Clique para avançar/reduzir relógio"
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}

                {entidadeSelecionada.tipo === "local" &&
                  (entidadeSelecionada.metadados.atmosfera ||
                    entidadeSelecionada.metadados.pontosInteresse) && (
                    <div className="grid grid-cols-1 gap-3 rounded-lg border border-sky-500/20 bg-sky-950/10 p-4 sm:grid-cols-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          Atmosfera Sensorial (Perigo Local:{" "}
                          {entidadeSelecionada.metadados.perigoLocal ?? 0}/5)
                        </span>
                        <p className="mt-1 text-xs text-zinc-300">
                          {entidadeSelecionada.metadados.atmosfera || "—"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          Pontos de Interesse
                        </span>
                        <p className="mt-1 text-xs text-zinc-300">
                          {entidadeSelecionada.metadados.pontosInteresse || "—"}
                        </p>
                      </div>
                    </div>
                  )}

                {(entidadeSelecionada.tipo === "npc" ||
                  entidadeSelecionada.tipo === "pilar") && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-800 bg-zinc-950/70 p-4 sm:grid-cols-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-500">
                        Postura / Status
                      </span>
                      <p className="mt-0.5 text-xs font-semibold uppercase text-zinc-200">
                        {entidadeSelecionada.metadados.aliadoOuRival || "Neutro"}{" "}
                        · {entidadeSelecionada.metadados.statusVital || "Vivo"}
                      </p>
                    </div>
                    {entidadeSelecionada.metadados.cacadorPilarNome && (
                      <div>
                        <span className="text-[10px] font-bold uppercase text-amber-400">
                          Pilar (Touchstone) de
                        </span>
                        <p className="mt-0.5 text-xs font-semibold text-amber-200">
                          {entidadeSelecionada.metadados.cacadorPilarNome}
                        </p>
                      </div>
                    )}
                    {entidadeSelecionada.metadados.motivacaoNpc && (
                      <div className="sm:col-span-3 border-t border-zinc-800/80 pt-2">
                        <span className="text-[10px] font-bold uppercase text-zinc-500">
                          Motivação & Interpretação
                        </span>
                        <p className="mt-0.5 text-xs text-zinc-300">
                          {entidadeSelecionada.metadados.motivacaoNpc}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Descrição Visível & Segredos */}
                <div className="space-y-4">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                      Descrição & Informações Conhecidas
                    </span>
                    <WikiTextoConectado
                      texto={
                        entidadeSelecionada.descricaoPublica ||
                        entidadeSelecionada.resumo
                      }
                      entidades={workspace.entidades}
                      alvos={workspace.alvos}
                      onAbrirEntidade={(id) => setSelecionadaId(id)}
                      onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                      className="mt-2 text-sm text-zinc-200"
                    />
                  </div>

                  {!modoSeguroJogadores && (
                    <div className="rounded-lg border border-amber-500/25 bg-amber-950/15 p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                        <Lock className="h-3.5 w-3.5" />
                        Verdade Oculta & Ganchos do Mestre
                      </div>
                      <WikiTextoConectado
                        texto={entidadeSelecionada.segredosMestre}
                        entidades={workspace.entidades}
                        alvos={workspace.alvos}
                        onAbrirEntidade={(id) => setSelecionadaId(id)}
                        onAbrirAlvo={(id) => onNavegarAba("alvos", id)}
                        className="mt-2 text-sm text-amber-100/90"
                      />
                    </div>
                  )}
                </div>

                {/* RELAÇÕES EXPLICITAS + BACKLINKS AUTOMÁTICOS */}
                <div className="grid grid-cols-1 gap-5 border-t border-zinc-800 pt-5 md:grid-cols-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300">
                      <Network className="h-3.5 w-3.5 text-[#f08b21]" />
                      Conexões na Teia ({relacoesDaEntidade.length})
                    </h4>

                    <div className="mt-2.5 space-y-2">
                      {relacoesDaEntidade.map((r) => {
                        const ehOrigem = r.origemId === entidadeSelecionada.id;
                        const outraId = ehOrigem ? r.destinoId : r.origemId;
                        const outra = workspace.entidades.find(
                          (e) => e.id === outraId
                        );
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => setSelecionadaId(outraId)}
                              className="text-left text-zinc-300 hover:text-[#f08b21]"
                            >
                              <span className="font-semibold text-[#f08b21]">
                                {r.rotulo}
                              </span>{" "}
                              {ehOrigem ? "→" : "←"}{" "}
                              <span className="underline decoration-zinc-700">
                                {outra?.nome || "Entidade"}
                              </span>
                            </button>
                            {!modoSeguroJogadores && (
                              <button
                                type="button"
                                onClick={() => onExcluirRelacao(r.id)}
                                className="text-zinc-500 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {!modoSeguroJogadores && (
                      <div className="mt-3 space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Conectar com outra entidade
                        </span>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            value={relDestinoId}
                            onChange={(e) => setRelDestinoId(e.target.value)}
                            className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200"
                          >
                            <option value="">Escolher destino...</option>
                            {workspace.entidades
                              .filter((e) => e.id !== entidadeSelecionada.id)
                              .map((e) => (
                                <option key={e.id} value={e.id}>
                                  {e.nome} ({META_TIPOS[e.tipo].label})
                                </option>
                              ))}
                          </select>
                          <select
                            value={relNatureza}
                            onChange={(e) =>
                              setRelNatureza(e.target.value as NaturezaRelacao)
                            }
                            className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200"
                          >
                            <option value="segredo">Segredo / Vínculo</option>
                            <option value="alianca">Aliança</option>
                            <option value="conflito">Conflito / Rival</option>
                            <option value="controle">Controle / Domínio</option>
                            <option value="localizacao">Rota / Local</option>
                            <option value="pilar">Pilar Afetivo</option>
                          </select>
                        </div>
                        <div className="flex gap-2">
                          <input
                            value={relRotulo}
                            onChange={(e) => setRelRotulo(e.target.value)}
                            placeholder="Ex: Financia secretamente"
                            className="flex-1 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                          />
                          <button
                            type="button"
                            onClick={adicionarRelacao}
                            className="rounded bg-[#f08b21] px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                          >
                            Vincular
                          </button>
                        </div>
                        <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <input
                            type="checkbox"
                            checked={relSegredo}
                            onChange={(e) => setRelSegredo(e.target.checked)}
                            className="accent-[#f08b21]"
                          />
                          Vínculo oculto dos jogadores
                        </label>
                      </div>
                    )}
                  </div>

                  {/* BACKLINKS AUTOMÁTICOS */}
                  <div>
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300">
                      <Link2 className="h-3.5 w-3.5 text-[#f08b21]" />
                      Citado Automaticamente em ({backlinks.length})
                    </h4>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Qualquer sessão, alvo ou nota que mencione [[
                      {entidadeSelecionada.nome}]] aparece aqui sozinho.
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {backlinks.map((b) => (
                        <button
                          key={`${b.origemTipo}-${b.id}`}
                          type="button"
                          onClick={() => {
                            if (b.origemTipo === "entidade")
                              setSelecionadaId(b.id);
                            else if (b.origemTipo === "alvo")
                              onNavegarAba("alvos", b.id);
                            else if (b.origemTipo === "sessao")
                              onNavegarAba("sessoes", b.id);
                            else onNavegarAba("visao");
                          }}
                          className="flex w-full items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-xs transition hover:border-[#f08b21]/50"
                        >
                          <span className="font-medium text-zinc-200">
                            {b.titulo}
                          </span>
                          <span className="text-[10px] uppercase text-zinc-500">
                            {b.subtitulo}
                          </span>
                        </button>
                      ))}
                      {backlinks.length === 0 && (
                        <div className="rounded-lg border border-dashed border-zinc-800 p-4 text-xs text-zinc-500">
                          Ainda não mencionado em outras páginas. Escreva{" "}
                          <code className="text-[#f08b21]">
                            [[{entidadeSelecionada.nome}]]
                          </code>{" "}
                          em sessões ou alvos para conectar automaticamente!
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#141416] p-6 text-center">
                <Compass className="h-8 w-8 text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-400">
                  Selecione um cartão à esquerda ou crie sua primeira entidade do mundo.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
