"use client";

import { useRef, useState } from "react";
import {
  DownloadCloud,
  ExternalLink,
  FileUp,
  Flame,
  Heart,
  Minus,
  Plus,
  Shield,
  ShieldAlert,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import type { FichaDados, FichaResumoOnline } from "@/types/ficha";
import type { WorkspacePayload } from "@/types/master";

interface Props {
  workspace: WorkspacePayload;
  campanhaPadraoSubgrupoId: string | null;
  onAtualizarSubgrupo: (
    subgrupoId: string,
    patch: {
      nome?: string;
      desespero?: number;
      perigo?: number;
      ficha_ids?: string[];
    }
  ) => Promise<void>;
  onCriarSubgrupo: (nome: string) => Promise<void>;
  onDefinirSubgrupoPadraoCampanha: (subgrupoId: string) => Promise<void>;
  onImportarPilares: (subgrupoId?: string) => Promise<void>;
  onImportarFichaJson: (dados: FichaDados) => Promise<void>;
}

function contarDano(marcadores: string[] = []) {
  const agravado = marcadores.filter((m) => m === "X").length;
  const superficial = marcadores.filter((m) => m === "/").length;
  return { agravado, superficial, total: agravado + superficial };
}

export function PainelCelulaIntegracao({
  workspace,
  campanhaPadraoSubgrupoId,
  onAtualizarSubgrupo,
  onCriarSubgrupo,
  onDefinirSubgrupoPadraoCampanha,
  onImportarPilares,
  onImportarFichaJson,
}: Props) {
  const [subgrupoSelId, setSubgrupoSelId] = useState<string>(
    campanhaPadraoSubgrupoId || workspace.subgrupos[0]?.id || "todas"
  );
  const [novoNomeCelula, setNovoNomeCelula] = useState("");
  const [gerenciandoMembros, setGerenciandoMembros] = useState(false);
  const inputJsonRef = useRef<HTMLInputElement | null>(null);

  const subgrupoAtivo =
    workspace.subgrupos.find((s) => s.id === subgrupoSelId) || null;

  const fichasExibidas: FichaResumoOnline[] = subgrupoAtivo
    ? workspace.fichas.filter((f) => subgrupoAtivo.ficha_ids.includes(f.id))
    : workspace.fichas;

  async function handleUploadJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const texto = await file.text();
    const parsed = JSON.parse(texto);
    const dadosFicha = (parsed.dados || parsed) as FichaDados;
    await onImportarFichaJson(dadosFicha);
    e.target.value = "";
  }

  async function toggleMembroCelula(fichaId: string) {
    if (!subgrupoAtivo) return;
    const atual = subgrupoAtivo.ficha_ids;
    const novaLista = atual.includes(fichaId)
      ? atual.filter((id) => id !== fichaId)
      : [...atual, fichaId];
    await onAtualizarSubgrupo(subgrupoAtivo.id, { ficha_ids: novaLista });
  }

  return (
    <div className="space-y-6">
      {/* HEADER DE INTERCONEXÃO COM CACADOR-FICHAS */}
      <div className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                  workspace.modoPersistencia === "neon"
                    ? "border-emerald-600/50 bg-emerald-950/60 text-emerald-300"
                    : "border-amber-500/40 bg-amber-950/50 text-amber-300"
                }`}
              >
                ●{" "}
                {workspace.modoPersistencia === "neon"
                  ? "Conectado ao Banco Neon do Fichas Online"
                  : "Modo Local (Adicione DATABASE_URL no .env.local para tempo real)"}
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-zinc-100">
              Central da Célula & Interconexão de Fichas
            </h2>
            <p className="text-xs text-zinc-400">
              Acompanhe Ambições, Desejos, Credos, Ímpetos, Pilares e trilhas de dano dos caçadores em tempo real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputJsonRef}
              type="file"
              accept=".json"
              onChange={handleUploadJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputJsonRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#f08b21]"
            >
              <FileUp className="h-3.5 w-3.5 text-[#f08b21]" />
              Importar Ficha .JSON
            </button>
            <button
              type="button"
              onClick={() =>
                onImportarPilares(subgrupoAtivo ? subgrupoAtivo.id : undefined)
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-300 hover:border-amber-400"
            >
              <DownloadCloud className="h-3.5 w-3.5" />
              Transformar Pilares em NPCs da Wiki
            </button>
            <a
              href={workspace.fichasUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f08b21] px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 transition hover:bg-[#ff9c33]"
            >
              Abrir Fichas Online
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* SELETOR DE CÉLULAS / SUBGRUPOS + CONTROLES DE DESESPERO E PERIGO */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubgrupoSelId("todas")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                subgrupoSelId === "todas"
                  ? "bg-[#f08b21] text-zinc-950"
                  : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
              }`}
            >
              Todas as Fichas ({workspace.fichas.length})
            </button>
            {workspace.subgrupos.map((sg) => (
              <button
                key={sg.id}
                type="button"
                onClick={() => setSubgrupoSelId(sg.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                  subgrupoSelId === sg.id
                    ? "bg-[#f08b21] text-zinc-950"
                    : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {sg.nome} ({sg.ficha_ids.length})
              </button>
            ))}

            <div className="flex items-center gap-1.5 pl-2">
              <input
                placeholder="Nova célula..."
                value={novoNomeCelula}
                onChange={(e) => setNovoNomeCelula(e.target.value)}
                className="w-36 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!novoNomeCelula.trim()) return;
                  await onCriarSubgrupo(novoNomeCelula.trim());
                  setNovoNomeCelula("");
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-[#f08b21] hover:border-[#f08b21]"
              >
                + Criar
              </button>
            </div>
          </div>

          {subgrupoAtivo && (
            <div className="flex flex-wrap items-center gap-3">
              {/* DESESPERO */}
              <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-1.5">
                <Flame className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold uppercase text-amber-200">
                  Desespero
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAtualizarSubgrupo(subgrupoAtivo.id, {
                      desespero: subgrupoAtivo.desespero - 1,
                    })
                  }
                  className="rounded bg-zinc-900 p-1 text-zinc-300 hover:bg-zinc-800"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-5 text-center font-display text-lg font-bold text-amber-300">
                  {subgrupoAtivo.desespero}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAtualizarSubgrupo(subgrupoAtivo.id, {
                      desespero: subgrupoAtivo.desespero + 1,
                    })
                  }
                  className="rounded bg-zinc-900 p-1 text-zinc-300 hover:bg-zinc-800"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* PERIGO */}
              <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-950/20 px-3 py-1.5">
                <ShieldAlert className="h-4 w-4 text-red-400" />
                <span className="text-xs font-bold uppercase text-red-200">
                  Perigo
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAtualizarSubgrupo(subgrupoAtivo.id, {
                      perigo: subgrupoAtivo.perigo - 1,
                    })
                  }
                  className="rounded bg-zinc-900 p-1 text-zinc-300 hover:bg-zinc-800"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-5 text-center font-display text-lg font-bold text-red-300">
                  {subgrupoAtivo.perigo}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onAtualizarSubgrupo(subgrupoAtivo.id, {
                      perigo: subgrupoAtivo.perigo + 1,
                    })
                  }
                  className="rounded bg-zinc-900 p-1 text-zinc-300 hover:bg-zinc-800"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setGerenciandoMembros(!gerenciandoMembros)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:border-[#f08b21]"
              >
                {gerenciandoMembros ? "Fechar Membros" : "Vincular Fichas"}
              </button>

              {campanhaPadraoSubgrupoId !== subgrupoAtivo.id && (
                <button
                  type="button"
                  onClick={() => onDefinirSubgrupoPadraoCampanha(subgrupoAtivo.id)}
                  className="rounded-lg border border-[#f08b21]/40 bg-[#f08b21]/10 px-3 py-1.5 text-xs font-semibold text-[#f08b21]"
                >
                  Definir como Célula da Crônica
                </button>
              )}
            </div>
          )}
        </div>

        {gerenciandoMembros && subgrupoAtivo && (
          <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Selecione quais fichas pertencem à célula {subgrupoAtivo.nome}:
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {workspace.fichas.map((f) => {
                const membro = subgrupoAtivo.ficha_ids.includes(f.id);
                const nomeChar = f.dados?.identidade?.nome || f.nome;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleMembroCelula(f.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      membro
                        ? "border-[#f08b21] bg-[#f08b21]/20 text-[#f08b21]"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {membro ? "✓ " : "+ "}
                    {nomeChar} ({f.dados?.identidade?.jogador || f.owner_email})
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* CARTÕES NARRATIVOS & TÁTICOS DOS CAÇADORES */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {fichasExibidas.map((ficha) => {
          const d = ficha.dados;
          const nome = d?.identidade?.nome || ficha.nome;
          const jogador = d?.identidade?.jogador || ficha.owner_email;
          const vitMax = d?.estados?.vitalidadeCaixas || 5;
          const vonMax = d?.estados?.forcaDeVontadeCaixas || 5;
          const vitDano = contarDano(d?.dano?.vitalidade);
          const vonDano = contarDano(d?.dano?.vontade);

          return (
            <div
              key={ficha.id}
              className="rounded-xl border border-zinc-800/90 bg-[#141416] p-5 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[#f08b21]/40 bg-[#f08b21]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#f08b21]">
                      Credo: {d?.cacador?.credo || "Indefinido"}
                    </span>
                    <span className="rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                      Ímpeto: {d?.cacador?.impeto || "Indefinido"}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-2xl font-bold uppercase text-zinc-100">
                    {nome}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Jogador(a): <strong className="text-zinc-200">{jogador}</strong>{" "}
                    {d?.identidade?.conceito ? `· ${d.identidade.conceito}` : ""}
                  </p>
                </div>

                <div className="flex gap-2 text-xs">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-center">
                    <div className="flex items-center gap-1 text-[10px] uppercase text-red-400">
                      <Heart className="h-3 w-3" /> Vitalidade
                    </div>
                    <span className="font-display text-base font-bold text-zinc-100">
                      {Math.max(0, vitMax - vitDano.total)}/{vitMax}
                    </span>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-center">
                    <div className="flex items-center gap-1 text-[10px] uppercase text-sky-400">
                      <Shield className="h-3 w-3" /> Vontade
                    </div>
                    <span className="font-display text-base font-bold text-zinc-100">
                      {Math.max(0, vonMax - vonDano.total)}/{vonMax}
                    </span>
                  </div>
                </div>
              </div>

              {/* GANCHOS PARA O MESTRE PREPARAR SESSÃO: AMBIÇÃO, DESEJO E PILARES */}
              <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-zinc-800/80 bg-zinc-950/70 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#f08b21]">
                    Ambição de Longo Prazo
                  </span>
                  <p className="mt-0.5 text-zinc-200">
                    {d?.identidade?.ambicao || "Não preenchida na ficha."}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-300">
                    Desejo da Sessão Atual
                  </span>
                  <p className="mt-0.5 text-zinc-200">
                    {d?.identidade?.desejo || "Não preenchido na ficha."}
                  </p>
                </div>
                <div className="sm:col-span-2 border-t border-zinc-800/80 pt-2">
                  <span className="text-[10px] font-bold uppercase text-zinc-400">
                    Pilares (Touchstones)
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {(d?.pilares || []).filter(Boolean).length > 0 ? (
                      d.pilares.filter(Boolean).map((p, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-[11px] text-amber-200"
                        >
                          {p}
                        </span>
                      ))
                    ) : (
                      <span className="text-zinc-500">Nenhum pilar registrado.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* TRUNFOS (EDGES), VANTAGENS & ATRIBUTOS RÁPIDOS */}
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  {(d?.trunfos || []).map((t, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded border border-purple-500/30 bg-purple-950/30 px-2 py-0.5 text-[11px] font-medium text-purple-200"
                      title={t.resumo || t.detalhe}
                    >
                      <Zap className="h-3 w-3 text-purple-400" />
                      {t.nome}
                    </span>
                  ))}
                  {(d?.vantagens || []).map((v, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300"
                    >
                      <Sparkles className="h-3 w-3 text-[#f08b21]" />
                      {v.nome} ({v.pontos}•)
                    </span>
                  ))}
                </div>

                {d?.cacada?.presa && (
                  <div className="rounded border border-zinc-800 bg-zinc-950/50 p-2.5 text-[11px] text-zinc-400">
                    <strong className="uppercase text-zinc-300">
                      Caçada anotada na ficha:
                    </strong>{" "}
                    {d.cacada.presa} {d.cacada.local ? `(${d.cacada.local})` : ""}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {fichasExibidas.length === 0 && (
          <div className="md:col-span-2 rounded-xl border border-zinc-800 bg-[#141416] p-8 text-center text-sm text-zinc-500">
            Nenhuma ficha vinculada a este filtro. Use &quot;Vincular Fichas&quot; ou importe um arquivo `.JSON` do Fichas Online!
          </div>
        )}
      </div>
    </div>
  );
}
