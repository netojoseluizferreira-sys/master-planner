"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  CloudUpload,
  Edit3,
  FileCheck2,
  Flame,
  Lock,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Skull,
  Target,
  Trash2,
} from "lucide-react";
import { WikiTextoConectado } from "@/components/WikiTextoConectado";
import type {
  AlvoMaster,
  PistaAlvo,
  StatusAlvo,
  WorkspacePayload,
} from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanhaId: string;
  alvoFocoInicialId?: string | null;
  modoSeguroJogadores: boolean;
  onSalvarAlvo: (
    payload: Partial<AlvoMaster> & { campanhaId: string; nome: string }
  ) => Promise<AlvoMaster>;
  onExcluirAlvo: (id: string) => Promise<void>;
  onSincronizarEscudo: (alvoId: string) => Promise<void>;
  onPublicarPistasCelula: (alvoId: string, subgrupoId: string) => Promise<void>;
  onNavegarAba: (
    aba: "visao" | "worldbuilding" | "alvos" | "sessoes" | "celula",
    focoId?: string
  ) => void;
}

const LABELS_STATUS: Record<StatusAlvo, { texto: string; classe: string }> = {
  rumor: {
    texto: "Rumor Inicial",
    classe: "border-zinc-700 bg-zinc-900 text-zinc-300",
  },
  investigando: {
    texto: "Em Investigação",
    classe: "border-sky-500/40 bg-sky-950/50 text-sky-300",
  },
  cacada_ativa: {
    texto: "Caçada Ativa",
    classe: "border-[#f08b21]/50 bg-[#f08b21]/15 text-[#f08b21]",
  },
  confrontado: {
    texto: "Em Confronto Direto",
    classe: "border-red-500/50 bg-red-950/60 text-red-300",
  },
  neutralizado: {
    texto: "Neutralizado",
    classe: "border-emerald-500/40 bg-emerald-950/50 text-emerald-300",
  },
  escapou: {
    texto: "Escapou / Adormecido",
    classe: "border-purple-500/40 bg-purple-950/50 text-purple-300",
  },
};

export function PainelAlvosQuarry({
  workspace,
  campanhaId,
  alvoFocoInicialId,
  modoSeguroJogadores,
  onSalvarAlvo,
  onExcluirAlvo,
  onSincronizarEscudo,
  onPublicarPistasCelula,
  onNavegarAba,
}: Props) {
  const [selecionadoId, setSelecionadoId] = useState<string | null>(
    alvoFocoInicialId || workspace.alvos[0]?.id || null
  );
  const [editando, setEditando] = useState(false);
  const [criandoNovo, setCriandoNovo] = useState(false);
  const [subgrupoDestinoId, setSubgrupoDestinoId] = useState<string>(
    workspace.subgrupos[0]?.id || ""
  );

  // Nova pista rápida
  const [novaPistaTitulo, setNovaPistaTitulo] = useState("");
  const [novaPistaDesc, setNovaPistaDesc] = useState("");
  const [novaPistaFonte, setNovaPistaFonte] = useState("");

  // Form principal do dossiê
  const [form, setForm] = useState<Partial<AlvoMaster>>({});

  useEffect(() => {
    if (alvoFocoInicialId) {
      setSelecionadoId(alvoFocoInicialId);
      setEditando(false);
      setCriandoNovo(false);
    }
  }, [alvoFocoInicialId]);

  useEffect(() => {
    if (!subgrupoDestinoId && workspace.subgrupos[0]) {
      setSubgrupoDestinoId(workspace.subgrupos[0].id);
    }
  }, [workspace.subgrupos, subgrupoDestinoId]);

  const alvoSelecionado =
    workspace.alvos.find((a) => a.id === selecionadoId) ||
    workspace.alvos[0] ||
    null;

  function iniciarNovo() {
    setForm({
      campanhaId,
      nome: "",
      codinome: "",
      natureza: "Anomalia do Cenário",
      status: "investigando",
      nivelPerigo: 3,
      localPrincipalId: null,
      rumoresIniciais: "",
      anatomiaPoderes: "",
      fraquezasVulnerabilidades: "",
      padraoHabitos: "",
      origemLore: "",
      relogioAmeaca: {
        titulo: "Escalada da Presa",
        atual: 0,
        total: 6,
        consequencia: "",
      },
      pistas: [],
      statsCombate: {
        id: "",
        nome: "",
        categoria: "Presa / Monstro",
        dificuldadePadrao: "4 / 2",
        paradaFisico: 6,
        paradaSocial: 4,
        paradaMental: 6,
        paradasExtras: [],
        vitalidadeMax: 8,
        vitalidadeDano: Array(8).fill(""),
        vontadeMax: 5,
        vontadeDano: Array(5).fill(""),
        poderes: "",
        fraquezas: "",
        notas: "",
      },
    });
    setCriandoNovo(true);
    setEditando(true);
  }

  function iniciarEdicao(alvo: AlvoMaster) {
    setForm(structuredClone(alvo));
    setCriandoNovo(false);
    setEditando(true);
  }

  async function salvarFormulario() {
    if (!form.nome?.trim()) return;
    const salvo = await onSalvarAlvo({
      ...form,
      id: criandoNovo ? undefined : alvoSelecionado?.id,
      campanhaId,
      nome: form.nome.trim(),
    });
    setSelecionadoId(salvo.id);
    setEditando(false);
    setCriandoNovo(false);
  }

  async function alternarPistaDescoberta(pistaId: string) {
    if (!alvoSelecionado) return;
    const novas: PistaAlvo[] = alvoSelecionado.pistas.map((p) =>
      p.id === pistaId ? { ...p, descoberta: !p.descoberta } : p
    );
    await onSalvarAlvo({ ...alvoSelecionado, pistas: novas });
  }

  async function adicionarPistaRapida() {
    if (!alvoSelecionado || !novaPistaTitulo.trim()) return;
    const nova: PistaAlvo = {
      id: crypto.randomUUID(),
      titulo: novaPistaTitulo.trim(),
      descricao: novaPistaDesc.trim(),
      fonteLocalOuNpc: novaPistaFonte.trim(),
      descoberta: false,
    };
    await onSalvarAlvo({
      ...alvoSelecionado,
      pistas: [...alvoSelecionado.pistas, nova],
    });
    setNovaPistaTitulo("");
    setNovaPistaDesc("");
    setNovaPistaFonte("");
  }

  async function removerPista(pistaId: string) {
    if (!alvoSelecionado) return;
    await onSalvarAlvo({
      ...alvoSelecionado,
      pistas: alvoSelecionado.pistas.filter((p) => p.id !== pistaId),
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LISTA DE ALVOS / QUARRIES */}
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-zinc-800/90 bg-[#141416] p-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#f08b21]">
              Dossiês H5
            </span>
            <h3 className="font-display text-xl font-bold uppercase text-zinc-100">
              Alvos & Anomalias ({workspace.alvos.length})
            </h3>
          </div>
          {!modoSeguroJogadores && (
            <button
              type="button"
              onClick={iniciarNovo}
              className="inline-flex items-center gap-1 rounded-lg bg-[#f08b21] px-3 py-1.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo Alvo
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {workspace.alvos.map((alvo) => {
            const ativo = !criandoNovo && alvoSelecionado?.id === alvo.id;
            const descobertas = alvo.pistas.filter((p) => p.descoberta).length;
            return (
              <button
                key={alvo.id}
                type="button"
                onClick={() => {
                  setSelecionadoId(alvo.id);
                  setEditando(false);
                  setCriandoNovo(false);
                }}
                className={`w-full rounded-xl border p-4 text-left transition ${
                  ativo
                    ? "border-[#f08b21] bg-[#1a1a1e] shadow-xl"
                    : "border-zinc-800/90 bg-[#141416] hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${LABELS_STATUS[alvo.status].classe}`}
                  >
                    {LABELS_STATUS[alvo.status].texto}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
                    <Flame className="h-3.5 w-3.5" /> Perigo {alvo.nivelPerigo}/5
                  </span>
                </div>
                <h4 className="mt-2 font-display text-xl font-bold uppercase text-zinc-100">
                  {modoSeguroJogadores && alvo.codinome
                    ? alvo.codinome
                    : alvo.nome}
                </h4>
                {!modoSeguroJogadores && (
                  <p className="text-xs text-zinc-400">{alvo.natureza}</p>
                )}
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-500">
                  <span>
                    Pistas: {descobertas}/{alvo.pistas.length}
                  </span>
                  {alvo.sincronizadoEscudo && (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <FileCheck2 className="h-3 w-3" /> No Escudo Online
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* DOSSIÊ COMPLETO OU EDITOR */}
      <div className="lg:col-span-8">
        {editando ? (
          <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-display text-2xl font-bold uppercase text-zinc-100">
                {criandoNovo ? "Novo Dossiê de Alvo (Quarry)" : "Editar Dossiê"}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditando(false);
                    setCriandoNovo(false);
                  }}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={salvarFormulario}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-1.5 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar Dossiê
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Nome Verdadeiro da Entidade / Alvo
                </label>
                <input
                  value={form.nome ?? ""}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex: O Corista de Vidro"
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Codinome usado pela Célula (Visível aos Jogadores)
                </label>
                <input
                  value={form.codinome ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, codinome: e.target.value })
                  }
                  placeholder="Ex: Sinal 440 / Caso da Rádio"
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Classificação / Natureza no Seu Cenário
                </label>
                <input
                  value={form.natureza ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, natureza: e.target.value })
                  }
                  placeholder="Livre! Ex: Parasita Acústico, Culto Liminar..."
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400">
                    Status
                  </label>
                  <select
                    value={form.status ?? "investigando"}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as StatusAlvo })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100"
                  >
                    <option value="rumor">Rumor</option>
                    <option value="investigando">Investigando</option>
                    <option value="cacada_ativa">Caçada Ativa</option>
                    <option value="confrontado">Confrontado</option>
                    <option value="neutralizado">Neutralizado</option>
                    <option value="escapou">Escapou</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400">
                    Perigo (1–5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={form.nivelPerigo ?? 3}
                    onChange={(e) =>
                      setForm({ ...form, nivelPerigo: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Local Principal / Ninho (Wiki)
                </label>
                <select
                  value={form.localPrincipalId ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      localPrincipalId: e.target.value || null,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  <option value="">Sem local fixo definido</option>
                  {workspace.entidades
                    .filter((e) => e.tipo === "local")
                    .map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.nome}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Relógio de Escalada (Título & Total)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.relogioAmeaca?.titulo ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        relogioAmeaca: {
                          titulo: e.target.value,
                          atual: form.relogioAmeaca?.atual ?? 0,
                          total: form.relogioAmeaca?.total ?? 6,
                          consequencia: form.relogioAmeaca?.consequencia ?? "",
                        },
                      })
                    }
                    placeholder="O que acontece se demorarem?"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={3}
                    max={12}
                    value={form.relogioAmeaca?.total ?? 6}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        relogioAmeaca: {
                          titulo: form.relogioAmeaca?.titulo ?? "Escalada",
                          atual: form.relogioAmeaca?.atual ?? 0,
                          total: Number(e.target.value),
                          consequencia: form.relogioAmeaca?.consequencia ?? "",
                        },
                      })
                    }
                    className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400">
                Rumores Iniciais & Sinais na Cidade
              </label>
              <textarea
                rows={2}
                value={form.rumoresIniciais ?? ""}
                onChange={(e) =>
                  setForm({ ...form, rumoresIniciais: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-red-400">
                  Anatomia, Poderes & Manifestações
                </label>
                <textarea
                  rows={4}
                  value={form.anatomiaPoderes ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, anatomiaPoderes: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-emerald-400">
                  Fraquezas, Contramedidas & Ponto Fraco (Chave H5!)
                </label>
                <textarea
                  rows={4}
                  value={form.fraquezasVulnerabilidades ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      fraquezasVulnerabilidades: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Hábitos de Caça & Padrão Comportamental
                </label>
                <textarea
                  rows={2}
                  value={form.padraoHabitos ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, padraoHabitos: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400">
                  Origem & Conexão com o Cenário ([[Links]])
                </label>
                <textarea
                  rows={2}
                  value={form.origemLore ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, origemLore: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* BLOCO DE COMBATE SINCRONIZÁVEL COM CACADOR-FICHAS */}
            <div className="rounded-lg border border-[#f08b21]/30 bg-zinc-950 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#f08b21]">
                Ficha Tática Compatível com o Escudo do Fichas Online
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase text-zinc-400">
                    Dif. Geral / Combate
                  </label>
                  <input
                    value={form.statsCombate?.dificuldadePadrao ?? "4 / 2"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statsCombate: {
                          ...form.statsCombate!,
                          dificuldadePadrao: e.target.value,
                        },
                      })
                    }
                    className="mt-1 w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-zinc-400">
                    Físico (Dados)
                  </label>
                  <input
                    type="number"
                    value={form.statsCombate?.paradaFisico ?? 6}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statsCombate: {
                          ...form.statsCombate!,
                          paradaFisico: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-zinc-400">
                    Social (Dados)
                  </label>
                  <input
                    type="number"
                    value={form.statsCombate?.paradaSocial ?? 4}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statsCombate: {
                          ...form.statsCombate!,
                          paradaSocial: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-zinc-400">
                    Mental (Dados)
                  </label>
                  <input
                    type="number"
                    value={form.statsCombate?.paradaMental ?? 6}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        statsCombate: {
                          ...form.statsCombate!,
                          paradaMental: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-zinc-400">
                    Vitalidade Máx
                  </label>
                  <input
                    type="number"
                    value={form.statsCombate?.vitalidadeMax ?? 8}
                    onChange={(e) => {
                      const max = Math.max(1, Number(e.target.value));
                      setForm({
                        ...form,
                        statsCombate: {
                          ...form.statsCombate!,
                          vitalidadeMax: max,
                          vitalidadeDano: Array(max).fill(""),
                        },
                      });
                    }}
                    className="mt-1 w-full rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : alvoSelecionado ? (
          <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-6 shadow-2xl space-y-6">
            {/* Cabeçalho do Dossiê + Ações de Interconexão com Fichas Online */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-2.5 py-0.5 text-xs font-bold uppercase ${LABELS_STATUS[alvoSelecionado.status].classe}`}
                  >
                    {LABELS_STATUS[alvoSelecionado.status].texto}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-950/40 px-2.5 py-0.5 text-xs font-bold text-red-300">
                    <Skull className="h-3.5 w-3.5" /> Perigo{" "}
                    {alvoSelecionado.nivelPerigo}/5
                  </span>
                  {alvoSelecionado.codinome && (
                    <span className="text-xs text-zinc-400">
                      Codinome: <strong>{alvoSelecionado.codinome}</strong>
                    </span>
                  )}
                </div>
                <h2 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide text-zinc-100">
                  {modoSeguroJogadores && alvoSelecionado.codinome
                    ? alvoSelecionado.codinome
                    : alvoSelecionado.nome}
                </h2>
                {!modoSeguroJogadores && (
                  <p className="text-sm text-[#f08b21]">
                    {alvoSelecionado.natureza}
                  </p>
                )}
              </div>

              {!modoSeguroJogadores && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSincronizarEscudo(alvoSelecionado.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#f08b21]/50 bg-[#f08b21]/15 px-3 py-2 text-xs font-bold text-[#f08b21] transition hover:bg-[#f08b21] hover:text-zinc-950"
                    title="Envia parada de dados, vitalidade, poderes e fraquezas para o Escudo do Mestre no Fichas Online!"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Enviar ao Escudo (Fichas Online)
                  </button>
                  <button
                    type="button"
                    onClick={() => iniciarEdicao(alvoSelecionado)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 hover:border-[#f08b21]"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#f08b21]" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onExcluirAlvo(alvoSelecionado.id)}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* RELÓGIO DE ESCALADA DA AMEAÇA */}
            {!modoSeguroJogadores && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-500/30 bg-red-950/15 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">
                    Relógio de Escalada da Ameaça
                  </span>
                  <h4 className="text-sm font-bold text-zinc-100">
                    {alvoSelecionado.relogioAmeaca.titulo}
                  </h4>
                  {alvoSelecionado.relogioAmeaca.consequencia && (
                    <p className="mt-0.5 text-xs text-red-200/80">
                      Ao completar: {alvoSelecionado.relogioAmeaca.consequencia}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {Array.from({
                    length: alvoSelecionado.relogioAmeaca.total || 6,
                  }).map((_, idx) => {
                    const ativo = idx < alvoSelecionado.relogioAmeaca.atual;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          onSalvarAlvo({
                            ...alvoSelecionado,
                            relogioAmeaca: {
                              ...alvoSelecionado.relogioAmeaca,
                              atual:
                                ativo &&
                                idx + 1 === alvoSelecionado.relogioAmeaca.atual
                                  ? idx
                                  : idx + 1,
                            },
                          })
                        }
                        className={`h-7 w-6 rounded border transition ${
                          ativo
                            ? "border-red-400 bg-red-500"
                            : "border-zinc-700 bg-zinc-950 hover:border-red-400/60"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* QUADRO DE PISTAS REVELÁVEIS + PUBLICAÇÃO DIRETA NAS FICHAS DA CÉLULA */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold uppercase tracking-wide text-zinc-100">
                    Pistas da Investigação (
                    {alvoSelecionado.pistas.filter((p) => p.descoberta).length}/
                    {alvoSelecionado.pistas.length} descobertas)
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Marque as pistas que os jogadores já encontraram e sincronize com as fichas deles!
                  </p>
                </div>

                {!modoSeguroJogadores && workspace.subgrupos.length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={subgrupoDestinoId}
                      onChange={(e) => setSubgrupoDestinoId(e.target.value)}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200"
                    >
                      {workspace.subgrupos.map((sg) => (
                        <option key={sg.id} value={sg.id}>
                          {sg.nome}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onPublicarPistasCelula(
                          alvoSelecionado.id,
                          subgrupoDestinoId
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:border-emerald-400"
                      title="Atualiza a aba 'Caçada' de todas as fichas da célula apenas com as pistas marcadas como Descobertas!"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Publicar Pistas nas Fichas
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {alvoSelecionado.pistas
                  .filter((p) => !modoSeguroJogadores || p.descoberta)
                  .map((pista) => (
                    <div
                      key={pista.id}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-3 ${
                        pista.descoberta
                          ? "border-emerald-800/60 bg-emerald-950/15"
                          : "border-zinc-800 bg-zinc-900/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => alternarPistaDescoberta(pista.id)}
                        className="mt-0.5 text-left flex items-start gap-2.5 flex-1"
                      >
                        {pista.descoberta ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-zinc-100">
                              {pista.titulo}
                            </span>
                            {pista.fonteLocalOuNpc && (
                              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                                Fonte: {pista.fonteLocalOuNpc}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-zinc-300">
                            {pista.descricao}
                          </p>
                        </div>
                      </button>

                      {!modoSeguroJogadores && (
                        <button
                          type="button"
                          onClick={() => removerPista(pista.id)}
                          className="text-zinc-500 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
              </div>

              {!modoSeguroJogadores && (
                <div className="grid grid-cols-1 gap-2 border-t border-zinc-800 pt-3 sm:grid-cols-4">
                  <input
                    placeholder="Título da nova pista..."
                    value={novaPistaTitulo}
                    onChange={(e) => setNovaPistaTitulo(e.target.value)}
                    className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <input
                    placeholder="Onde encontrar (Fonte/NPC)..."
                    value={novaPistaFonte}
                    onChange={(e) => setNovaPistaFonte(e.target.value)}
                    className="rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <div className="sm:col-span-2 flex gap-2">
                    <input
                      placeholder="O que ela revela..."
                      value={novaPistaDesc}
                      onChange={(e) => setNovaPistaDesc(e.target.value)}
                      className="flex-1 rounded border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={adicionarPistaRapida}
                      className="rounded bg-[#f08b21] px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-[#ff9c33]"
                    >
                      + Pista
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* SEÇÕES CONFIDENCIAIS DO MESTRE */}
            {!modoSeguroJogadores && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-red-500/20 bg-red-950/10 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-red-300">
                    <ShieldAlert className="h-3.5 w-3.5" /> Poderes & Anatomia
                  </div>
                  <WikiTextoConectado
                    texto={alvoSelecionado.anatomiaPoderes}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    className="mt-2 text-xs text-zinc-200"
                  />
                </div>

                <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/10 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-300">
                    <Target className="h-3.5 w-3.5" /> Fraquezas & Contramedidas
                  </div>
                  <WikiTextoConectado
                    texto={alvoSelecionado.fraquezasVulnerabilidades}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    className="mt-2 text-xs text-zinc-200"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="text-xs font-bold uppercase text-zinc-400">
                    Hábitos de Caça & Rumores
                  </div>
                  <WikiTextoConectado
                    texto={`${alvoSelecionado.rumoresIniciais}\n\n${alvoSelecionado.padraoHabitos}`.trim()}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    className="mt-2 text-xs text-zinc-300"
                  />
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-400">
                    <Lock className="h-3.5 w-3.5" /> Origem & Paradas de Dados
                  </div>
                  <WikiTextoConectado
                    texto={alvoSelecionado.origemLore}
                    entidades={workspace.entidades}
                    alvos={workspace.alvos}
                    onAbrirEntidade={(id) => onNavegarAba("worldbuilding", id)}
                    className="mt-2 text-xs text-zinc-300"
                  />
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-zinc-800 pt-2.5 text-[11px] font-semibold text-zinc-200">
                    <span className="rounded bg-zinc-900 px-2 py-1">
                      Dif: {alvoSelecionado.statsCombate.dificuldadePadrao}
                    </span>
                    <span className="rounded bg-zinc-900 px-2 py-1">
                      Fís: {alvoSelecionado.statsCombate.paradaFisico}d
                    </span>
                    <span className="rounded bg-zinc-900 px-2 py-1">
                      Soc: {alvoSelecionado.statsCombate.paradaSocial}d
                    </span>
                    <span className="rounded bg-zinc-900 px-2 py-1">
                      Men: {alvoSelecionado.statsCombate.paradaMental}d
                    </span>
                    <span className="rounded bg-zinc-900 px-2 py-1">
                      Vit: {alvoSelecionado.statsCombate.vitalidadeMax}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-[#141416] p-8 text-center text-sm text-zinc-500">
            Nenhum alvo cadastrado nesta campanha.
          </div>
        )}
      </div>
    </div>
  );
}
