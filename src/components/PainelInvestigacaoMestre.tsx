"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DownloadCloud,
  Eye,
  EyeOff,
  FolderPlus,
  Lock,
  Network,
  Plus,
  Save,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import {
  GrafoInterativoCanvas,
  type GrafoArestaVisual,
  type GrafoNodoVisual,
} from "@/components/GrafoInterativoCanvas";
import type {
  CategoriaNodoInvestigacao,
  ConexaoInvestigacao,
  CorFioInvestigacao,
  NodoInvestigacao,
  QuadroInvestigacao,
  StatusNodoInvestigacao,
  WorkspacePayload,
} from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanhaId: string;
  modoSeguroJogadores: boolean;
  onSalvarQuadro: (
    payload: Partial<QuadroInvestigacao> & { titulo: string }
  ) => Promise<QuadroInvestigacao>;
  onExcluirQuadro: (id: string) => Promise<void>;
}

const COR_CATEGORIA: Record<CategoriaNodoInvestigacao, string> = {
  pista: "#f08b21",
  evidencia: "#eab308",
  suspeito: "#34d399",
  local: "#38bdf8",
  faccao: "#c084fc",
  alvo: "#ef4444",
  hipotese: "#a78bfa",
  pilar: "#fb923c",
};

const LABEL_CATEGORIA: Record<CategoriaNodoInvestigacao, string> = {
  pista: "Pista",
  evidencia: "Evidência / Doc",
  suspeito: "Suspeito / NPC",
  local: "Local",
  faccao: "Facção / Org",
  alvo: "Alvo / Anomalia",
  hipotese: "Hipótese",
  pilar: "Pilar",
};

const HEX_FIO: Record<CorFioInvestigacao, string> = {
  vermelho: "#ef4444",
  ambar: "#f08b21",
  azul: "#38bdf8",
  verde: "#34d399",
  roxo: "#c084fc",
  cinza: "#71717a",
};

export function PainelInvestigacaoMestre({
  workspace,
  campanhaId,
  modoSeguroJogadores,
  onSalvarQuadro,
  onExcluirQuadro,
}: Props) {
  const [quadroId, setQuadroId] = useState<string | null>(
    workspace.quadrosInvestigacao[0]?.id || null
  );
  const [nodoSelecionadoId, setNodoSelecionadoId] = useState<string | null>(
    null
  );
  const [simularVisaoFicha, setSimularVisaoFicha] = useState(false);

  // Criar novo quadro
  const [novoQuadroTitulo, setNovoQuadroTitulo] = useState("");
  const [novoQuadroSubgrupoId, setNovoQuadroSubgrupoId] = useState<string>(
    workspace.subgrupos[0]?.id || ""
  );

  // Criar novo cartão de pista
  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoSubtitulo, setNovoSubtitulo] = useState("");
  const [novaDesc, setNovaDesc] = useState("");
  const [novaCat, setNovaCat] = useState<CategoriaNodoInvestigacao>("pista");
  const [novoStatus, setNovoStatus] =
    useState<StatusNodoInvestigacao>("confirmado");
  const [novoOculto, setNovoOculto] = useState(false);

  // Importação rápida da Wiki ou Alvo
  const [entidadeImportId, setEntidadeImportId] = useState("");
  const [alvoImportId, setAlvoImportId] = useState("");

  useEffect(() => {
    if (!quadroId && workspace.quadrosInvestigacao[0]) {
      setQuadroId(workspace.quadrosInvestigacao[0].id);
    }
  }, [workspace.quadrosInvestigacao, quadroId]);

  const quadroAtivo = useMemo(
    () =>
      workspace.quadrosInvestigacao.find((q) => q.id === quadroId) ||
      workspace.quadrosInvestigacao[0] ||
      null,
    [workspace.quadrosInvestigacao, quadroId]
  );

  const ocultarSegredos = modoSeguroJogadores || simularVisaoFicha;

  const nodosFiltrados = useMemo(() => {
    if (!quadroAtivo) return [];
    return quadroAtivo.nodos.filter(
      (n) => !ocultarSegredos || !n.ocultoJogadores
    );
  }, [quadroAtivo, ocultarSegredos]);

  const idsVisiveis = useMemo(
    () => new Set(nodosFiltrados.map((n) => n.id)),
    [nodosFiltrados]
  );

  const conexoesFiltradas = useMemo(() => {
    if (!quadroAtivo) return [];
    return quadroAtivo.conexoes.filter(
      (c) =>
        idsVisiveis.has(c.origemId) &&
        idsVisiveis.has(c.destinoId) &&
        (!ocultarSegredos || !c.ocultoJogadores)
    );
  }, [quadroAtivo, idsVisiveis, ocultarSegredos]);

  const nodosVisuais = useMemo<GrafoNodoVisual[]>(
    () =>
      nodosFiltrados.map((n) => ({
        id: n.id,
        titulo: n.titulo,
        subtitulo: n.subtitulo || n.descricao,
        badge: LABEL_CATEGORIA[n.categoria] || "Pista",
        corHex: COR_CATEGORIA[n.categoria] || "#f08b21",
        x: n.x,
        y: n.y,
        oculto: n.ocultoJogadores,
        statusTexto: n.status !== "confirmado" ? n.status : undefined,
      })),
    [nodosFiltrados]
  );

  const arestasVisuais = useMemo<GrafoArestaVisual[]>(
    () =>
      conexoesFiltradas.map((c) => ({
        id: c.id,
        origemId: c.origemId,
        destinoId: c.destinoId,
        rotulo: c.rotulo,
        corHex: HEX_FIO[c.cor] || "#ef4444",
        tracejado: c.tracejado,
        oculto: c.ocultoJogadores,
      })),
    [conexoesFiltradas]
  );

  const nodoSelecionado = useMemo(
    () => quadroAtivo?.nodos.find((n) => n.id === nodoSelecionadoId) || null,
    [quadroAtivo, nodoSelecionadoId]
  );

  async function criarQuadro() {
    const titulo = novoQuadroTitulo.trim() || "Mural de Investigação da Célula";
    const criado = await onSalvarQuadro({
      campanhaId,
      subgrupoId: novoQuadroSubgrupoId || null,
      titulo,
      descricao: "Quadro de pistas, suspeitos e conexões sincronizado com as fichas.",
      visivelJogadores: true,
      permitirEdicaoJogadores: true,
      nodos: [],
      conexoes: [],
    });
    setQuadroId(criado.id);
    setNovoQuadroTitulo("");
  }

  async function adicionarCartaoManual() {
    if (!quadroAtivo || !novoTitulo.trim()) return;
    const ang = Math.random() * Math.PI * 2;
    const novo: NodoInvestigacao = {
      id: crypto.randomUUID(),
      titulo: novoTitulo.trim(),
      subtitulo: novoSubtitulo.trim(),
      descricao: novaDesc.trim(),
      categoria: novaCat,
      status: novoStatus,
      x: Math.round(Math.cos(ang) * 160),
      y: Math.round(Math.sin(ang) * 140),
      ocultoJogadores: novoOculto,
      criadoPor: "Mestre",
    };
    await onSalvarQuadro({
      ...quadroAtivo,
      nodos: [...quadroAtivo.nodos, novo],
    });
    setNodoSelecionadoId(novo.id);
    setNovoTitulo("");
    setNovoSubtitulo("");
    setNovaDesc("");
  }

  async function importarEntidadeParaMural() {
    if (!quadroAtivo || !entidadeImportId) return;
    const ent = workspace.entidades.find((e) => e.id === entidadeImportId);
    if (!ent) return;

    const mapCat: Record<string, CategoriaNodoInvestigacao> = {
      local: "local",
      faccao: "faccao",
      npc: "suspeito",
      pilar: "pilar",
      conceito: "pista",
      item: "evidencia",
    };

    const novo: NodoInvestigacao = {
      id: crypto.randomUUID(),
      titulo: ent.nome,
      subtitulo: ent.subtitulo,
      descricao: ent.descricaoPublica || ent.resumo,
      categoria: mapCat[ent.tipo] || "pista",
      status: "confirmado",
      x: Math.round((Math.random() - 0.5) * 260),
      y: Math.round((Math.random() - 0.5) * 220),
      ocultoJogadores: !ent.visivelJogadores,
      criadoPor: "Mestre",
      entidadeOrigemId: ent.id,
    };

    await onSalvarQuadro({
      ...quadroAtivo,
      nodos: [...quadroAtivo.nodos, novo],
    });
    setEntidadeImportId("");
  }

  async function importarPistasDoAlvo() {
    if (!quadroAtivo || !alvoImportId) return;
    const alvo = workspace.alvos.find((a) => a.id === alvoImportId);
    if (!alvo) return;

    const nodoAlvoId = crypto.randomUUID();
    const novosNodos: NodoInvestigacao[] = [
      {
        id: nodoAlvoId,
        titulo: alvo.codinome || alvo.nome,
        subtitulo: "Alvo Principal da Caçada",
        descricao: alvo.rumoresIniciais,
        categoria: "alvo",
        status: "perigo",
        x: 0,
        y: 0,
        ocultoJogadores: false,
        criadoPor: "Mestre",
        alvoOrigemId: alvo.id,
      },
    ];
    const novasConexoes: ConexaoInvestigacao[] = [];

    alvo.pistas.forEach((p, idx) => {
      const pid = crypto.randomUUID();
      const ang = (idx / Math.max(alvo.pistas.length, 1)) * Math.PI * 2;
      novosNodos.push({
        id: pid,
        titulo: p.titulo,
        subtitulo: p.fonteLocalOuNpc,
        descricao: p.descricao,
        categoria: "pista",
        status: p.descoberta ? "confirmado" : "incognita",
        x: Math.round(Math.cos(ang) * 240),
        y: Math.round(Math.sin(ang) * 200),
        ocultoJogadores: !p.descoberta,
        criadoPor: "Mestre",
      });
      novasConexoes.push({
        id: crypto.randomUUID(),
        origemId: pid,
        destinoId: nodoAlvoId,
        rotulo: "Aponta para",
        cor: "vermelho",
        tracejado: !p.descoberta,
        ocultoJogadores: !p.descoberta,
        criadoPor: "Mestre",
      });
    });

    await onSalvarQuadro({
      ...quadroAtivo,
      nodos: [...quadroAtivo.nodos, ...novosNodos],
      conexoes: [...quadroAtivo.conexoes, ...novasConexoes],
    });
    setAlvoImportId("");
  }

  return (
    <div className="space-y-5">
      {/* CABEÇALHO DE CONTROLE DOS QUADROS COMPARTILHADOS COM AS FICHAS */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Network className="h-4 w-4 text-[#f08b21]" />
              <span className="text-xs font-bold uppercase tracking-widest text-[#f08b21]">
                Sincronizado com a Aba &quot;Investigação&quot; das Fichas Online
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
              Mural de Pistas & Grafo de Investigação
            </h2>
            <p className="text-xs text-zinc-400">
              Monte o quadro de detetive da célula. Pistas marcadas como visíveis aparecem direto dentro da ficha dos jogadores!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSimularVisaoFicha(!simularVisaoFicha)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold uppercase transition ${
                simularVisaoFicha
                  ? "border-emerald-500 bg-emerald-950/70 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-[#f08b21]"
              }`}
            >
              {simularVisaoFicha ? (
                <>
                  <Eye className="h-3.5 w-3.5" /> Prévia Exata da Ficha do Jogador
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-amber-400" /> Visão Completa do Mestre
                </>
              )}
            </button>
          </div>
        </div>

        {/* SELETOR DE QUADRO + CRIADOR DE QUADRO */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {workspace.quadrosInvestigacao.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setQuadroId(q.id);
                  setNodoSelecionadoId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold uppercase transition ${
                  quadroAtivo?.id === q.id
                    ? "border-[#f08b21] bg-[#f08b21] text-zinc-950"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                }`}
              >
                {q.titulo}
                <span className="opacity-75">
                  ({q.subgrupoNome || "Todas as Células"})
                </span>
              </button>
            ))}
          </div>

          {!ocultarSegredos && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={novoQuadroTitulo}
                onChange={(e) => setNovoQuadroTitulo(e.target.value)}
                placeholder="Título de novo quadro..."
                className="w-44 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
              <select
                value={novoQuadroSubgrupoId}
                onChange={(e) => setNovoQuadroSubgrupoId(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
              >
                <option value="">Visível a todas as fichas</option>
                {workspace.subgrupos.map((sg) => (
                  <option key={sg.id} value={sg.id}>
                    Célula: {sg.nome}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={criarQuadro}
                className="inline-flex items-center gap-1 rounded-lg bg-[#f08b21] px-3 py-1.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
              >
                <FolderPlus className="h-3.5 w-3.5" /> Criar Quadro
              </button>
            </div>
          )}
        </div>

        {/* PERMISSÕES DO QUADRO ATIVO + IMPORTAÇÃO EM 1 CLIQUE */}
        {quadroAtivo && !ocultarSegredos && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={quadroAtivo.visivelJogadores}
                  onChange={(e) =>
                    onSalvarQuadro({
                      ...quadroAtivo,
                      visivelJogadores: e.target.checked,
                    })
                  }
                  className="accent-[#f08b21]"
                />
                Liberado nas fichas dos jogadores
              </label>

              <label className="flex items-center gap-1.5 text-zinc-200">
                <input
                  type="checkbox"
                  checked={quadroAtivo.permitirEdicaoJogadores}
                  onChange={(e) =>
                    onSalvarQuadro({
                      ...quadroAtivo,
                      permitirEdicaoJogadores: e.target.checked,
                    })
                  }
                  className="accent-[#f08b21]"
                />
                Jogadores podem adicionar hipóteses e puxar fios pela ficha
              </label>

              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-zinc-400" />
                <select
                  value={quadroAtivo.subgrupoId ?? ""}
                  onChange={(e) =>
                    onSalvarQuadro({
                      ...quadroAtivo,
                      subgrupoId: e.target.value || null,
                    })
                  }
                  className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                >
                  <option value="">Todas as Células / Fichas</option>
                  {workspace.subgrupos.map((sg) => (
                    <option key={sg.id} value={sg.id}>
                      Apenas Célula: {sg.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {workspace.entidades.length > 0 && (
                <div className="flex items-center gap-1">
                  <select
                    value={entidadeImportId}
                    onChange={(e) => setEntidadeImportId(e.target.value)}
                    className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                  >
                    <option value="">Trazer da Wiki...</option>
                    {workspace.entidades.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nome} ({e.tipo})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={importarEntidadeParaMural}
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-[#f08b21] hover:border-[#f08b21]"
                  >
                    + Fixar
                  </button>
                </div>
              )}

              {workspace.alvos.length > 0 && (
                <div className="flex items-center gap-1">
                  <select
                    value={alvoImportId}
                    onChange={(e) => setAlvoImportId(e.target.value)}
                    className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                  >
                    <option value="">Importar Alvo + Pistas...</option>
                    {workspace.alvos.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nome}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={importarPistasDoAlvo}
                    className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-950/40 px-2 py-1 text-xs text-red-300 hover:border-red-400"
                  >
                    <DownloadCloud className="h-3 w-3" /> Gerar Grafo
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => onExcluirQuadro(quadroAtivo.id)}
                className="rounded p-1 text-zinc-500 hover:text-red-400"
                title="Excluir este quadro"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ÁREA PRINCIPAL: GRAFO INTERATIVO + INSPETOR/CRIADOR LATERAL */}
      {quadroAtivo ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <GrafoInterativoCanvas
              nodos={nodosVisuais}
              arestas={arestasVisuais}
              selecionadoId={nodoSelecionadoId}
              onSelecionarNodo={setNodoSelecionadoId}
              somenteLeitura={ocultarSegredos}
              onMoverNodo={async (id, x, y) => {
                const novos = quadroAtivo.nodos.map((n) =>
                  n.id === id ? { ...n, x, y } : n
                );
                await onSalvarQuadro({ ...quadroAtivo, nodos: novos });
              }}
              onAplicarLayoutFisica={async (mapa) => {
                const novos = quadroAtivo.nodos.map((n) =>
                  mapa[n.id] ? { ...n, x: mapa[n.id].x, y: mapa[n.id].y } : n
                );
                await onSalvarQuadro({ ...quadroAtivo, nodos: novos });
              }}
              onCriarConexaoVisual={async (origemId, destinoId) => {
                const rotulo =
                  window.prompt(
                    "Qual é a conexão desta pista? (Ex: Visto no local, Suspeito, Mesma assinatura)",
                    "Conectado"
                  ) || "Conectado";
                const novaConexao: ConexaoInvestigacao = {
                  id: crypto.randomUUID(),
                  origemId,
                  destinoId,
                  rotulo,
                  cor: "vermelho",
                  tracejado: false,
                  ocultoJogadores: false,
                  criadoPor: "Mestre",
                };
                await onSalvarQuadro({
                  ...quadroAtivo,
                  conexoes: [...quadroAtivo.conexoes, novaConexao],
                });
              }}
              mensagemVazia="Adicione pistas ao lado ou clique em 'Importar Alvo + Pistas' para gerar o grafo!"
            />
          </div>

          {/* PAINEL LATERAL: DETALHES DO NÓ SELECIONADO OU CRIAR NOVA PISTA */}
          <div className="lg:col-span-4 space-y-4">
            {nodoSelecionado ? (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 shadow-xl space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div>
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: `${COR_CATEGORIA[nodoSelecionado.categoria]}22`,
                        color: COR_CATEGORIA[nodoSelecionado.categoria],
                      }}
                    >
                      {LABEL_CATEGORIA[nodoSelecionado.categoria]}
                    </span>
                    <h3 className="mt-1.5 font-display text-2xl font-bold uppercase text-zinc-100">
                      {nodoSelecionado.titulo}
                    </h3>
                    {nodoSelecionado.subtitulo && (
                      <p className="text-xs text-zinc-400">
                        {nodoSelecionado.subtitulo}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setNodoSelecionadoId(null)}
                    className="text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    Fechar
                  </button>
                </div>

                <p className="whitespace-pre-wrap text-sm text-zinc-200">
                  {nodoSelecionado.descricao || "Sem detalhes adicionais."}
                </p>

                <p className="text-[11px] text-zinc-500">
                  Adicionado por: <strong>{nodoSelecionado.criadoPor}</strong>
                </p>

                {!ocultarSegredos && (
                  <div className="space-y-3 border-t border-zinc-800 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const novos = quadroAtivo.nodos.map((n) =>
                            n.id === nodoSelecionado.id
                              ? { ...n, ocultoJogadores: !n.ocultoJogadores }
                              : n
                          );
                          onSalvarQuadro({ ...quadroAtivo, nodos: novos });
                        }}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                          nodoSelecionado.ocultoJogadores
                            ? "border-amber-500/40 bg-amber-950/40 text-amber-300"
                            : "border-emerald-500/40 bg-emerald-950/40 text-emerald-300"
                        }`}
                      >
                        {nodoSelecionado.ocultoJogadores ? (
                          <>
                            <Lock className="h-3.5 w-3.5" /> Oculto (Clique para Revelar na Ficha!)
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" /> Visível nas Fichas dos Jogadores
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onSalvarQuadro({
                            ...quadroAtivo,
                            nodos: quadroAtivo.nodos.filter(
                              (n) => n.id !== nodoSelecionado.id
                            ),
                            conexoes: quadroAtivo.conexoes.filter(
                              (c) =>
                                c.origemId !== nodoSelecionado.id &&
                                c.destinoId !== nodoSelecionado.id
                            ),
                          });
                          setNodoSelecionadoId(null);
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Lista de Fios conectados a este nó */}
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-500">
                        Fios Conectados
                      </span>
                      <div className="mt-1.5 space-y-1.5">
                        {quadroAtivo.conexoes
                          .filter(
                            (c) =>
                              c.origemId === nodoSelecionado.id ||
                              c.destinoId === nodoSelecionado.id
                          )
                          .map((c) => {
                            const outroId =
                              c.origemId === nodoSelecionado.id
                                ? c.destinoId
                                : c.origemId;
                            const outro = quadroAtivo.nodos.find(
                              (n) => n.id === outroId
                            );
                            return (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs"
                              >
                                <span className="text-zinc-300">
                                  <strong>{c.rotulo}</strong> ↔{" "}
                                  {outro?.titulo || "?"}
                                </span>
                                <div className="flex items-center gap-1">
                                  {(
                                    Object.keys(HEX_FIO) as CorFioInvestigacao[]
                                  ).map((cor) => (
                                    <button
                                      key={cor}
                                      type="button"
                                      onClick={() => {
                                        const novas = quadroAtivo.conexoes.map(
                                          (x) =>
                                            x.id === c.id ? { ...x, cor } : x
                                        );
                                        onSalvarQuadro({
                                          ...quadroAtivo,
                                          conexoes: novas,
                                        });
                                      }}
                                      className="h-3 w-3 rounded-full"
                                      style={{
                                        backgroundColor: HEX_FIO[cor],
                                        outline:
                                          c.cor === cor
                                            ? "2px solid white"
                                            : "none",
                                      }}
                                    />
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSalvarQuadro({
                                        ...quadroAtivo,
                                        conexoes: quadroAtivo.conexoes.filter(
                                          (x) => x.id !== c.id
                                        ),
                                      });
                                    }}
                                    className="ml-1 text-zinc-500 hover:text-red-400"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* ADICIONAR NOVA PISTA / EVIDÊNCIA AO MURAL */}
            {!ocultarSegredos && (
              <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 shadow-xl space-y-3">
                <h3 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                  Fixar Novo Cartão no Mural
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={novaCat}
                    onChange={(e) =>
                      setNovaCat(e.target.value as CategoriaNodoInvestigacao)
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="pista">Pista</option>
                    <option value="evidencia">Evidência / Doc</option>
                    <option value="suspeito">Suspeito / NPC</option>
                    <option value="local">Local</option>
                    <option value="faccao">Facção / Org</option>
                    <option value="alvo">Alvo / Anomalia</option>
                    <option value="hipotese">Hipótese</option>
                    <option value="pilar">Pilar</option>
                  </select>

                  <select
                    value={novoStatus}
                    onChange={(e) =>
                      setNovoStatus(e.target.value as StatusNodoInvestigacao)
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-200"
                  >
                    <option value="confirmado">Confirmado</option>
                    <option value="hipotese">Hipótese</option>
                    <option value="perigo">Perigo Alto</option>
                    <option value="incognita">Incógnita</option>
                  </select>
                </div>

                <input
                  value={novoTitulo}
                  onChange={(e) => setNovoTitulo(e.target.value)}
                  placeholder="Título do cartão / pista..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />

                <input
                  value={novoSubtitulo}
                  onChange={(e) => setNovoSubtitulo(e.target.value)}
                  placeholder="Subtítulo / Onde foi encontrada..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={novaDesc}
                  onChange={(e) => setNovaDesc(e.target.value)}
                  placeholder="Descrição da pista visível aos jogadores quando revelada..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />

                <label className="flex items-center gap-2 text-xs text-amber-300">
                  <input
                    type="checkbox"
                    checked={novoOculto}
                    onChange={(e) => setNovoOculto(e.target.checked)}
                    className="accent-[#f08b21]"
                  />
                  Iniciar oculta (revelar ao vivo durante a sessão)
                </label>

                <button
                  type="button"
                  onClick={adicionarCartaoManual}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-[#ff9c33]"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar ao Grafo
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-800 bg-[#141416] p-10 text-center space-y-3">
          <Network className="mx-auto h-10 w-10 text-[#f08b21]" />
          <h3 className="font-display text-2xl font-bold uppercase text-zinc-100">
            Crie o Primeiro Quadro de Investigação da Célula
          </h3>
          <p className="mx-auto max-w-lg text-xs text-zinc-400">
            Os quadros criados aqui aparecem automaticamente na aba <strong>Investigação</strong> dentro das fichas dos jogadores no Fichas Online!
          </p>
          <button
            type="button"
            onClick={criarQuadro}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f08b21] px-5 py-2.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
          >
            <Save className="h-4 w-4" />
            Inicializar Mural de Pistas Agora
          </button>
        </div>
      )}
    </div>
  );
}
