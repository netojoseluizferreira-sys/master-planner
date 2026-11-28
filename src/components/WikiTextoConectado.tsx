"use client";

import React from "react";
import { Link2 } from "lucide-react";
import type {
  AlvoMaster,
  EntidadeMaster,
  WorkspacePayload,
} from "@/types/master";

interface WikiTextoProps {
  texto: string;
  entidades: EntidadeMaster[];
  alvos: AlvoMaster[];
  onAbrirEntidade?: (entidadeId: string) => void;
  onAbrirAlvo?: (alvoId: string) => void;
  className?: string;
}

/**
 * Renderiza textos convertendo menções [[Nome da Entidade]] em pílulas clicáveis
 * que abrem diretamente o cartão correspondente na Wiki ou no Dossiê de Alvos.
 */
export function WikiTextoConectado({
  texto,
  entidades,
  alvos,
  onAbrirEntidade,
  onAbrirAlvo,
  className = "",
}: WikiTextoProps) {
  if (!texto) {
    return (
      <span className="italic text-zinc-600">Sem anotações registradas.</span>
    );
  }

  const partes = texto.split(/(\[\[[^\]]+\]\])/g);

  return (
    <div className={`whitespace-pre-wrap leading-relaxed ${className}`}>
      {partes.map((parte, idx) => {
        if (parte.startsWith("[[") && parte.endsWith("]]")) {
          const termo = parte.slice(2, -2).trim();
          const termoLower = termo.toLowerCase();

          const ent = entidades.find(
            (e) => e.nome.trim().toLowerCase() === termoLower
          );
          if (ent) {
            return (
              <button
                key={`${termo}-${idx}`}
                type="button"
                onClick={() => onAbrirEntidade?.(ent.id)}
                className="mx-0.5 inline-flex items-center gap-1 rounded border border-[#f08b21]/40 bg-[#f08b21]/12 px-1.5 py-0.5 text-xs font-medium text-[#f08b21] transition hover:border-[#f08b21] hover:bg-[#f08b21]/20"
                title={`${ent.tipo.toUpperCase()}: ${ent.resumo || ent.subtitulo}`}
              >
                <Link2 className="h-3 w-3 shrink-0" />
                {ent.nome}
              </button>
            );
          }

          const alvo = alvos.find(
            (a) =>
              a.nome.trim().toLowerCase() === termoLower ||
              a.codinome.trim().toLowerCase() === termoLower
          );
          if (alvo) {
            return (
              <button
                key={`${termo}-${idx}`}
                type="button"
                onClick={() => onAbrirAlvo?.(alvo.id)}
                className="mx-0.5 inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-950/50 px-1.5 py-0.5 text-xs font-medium text-red-300 transition hover:border-red-400 hover:bg-red-950/80"
                title={`ALVO (${alvo.natureza})`}
              >
                <Link2 className="h-3 w-3 shrink-0" />
                {alvo.nome}
              </button>
            );
          }

          return (
            <span
              key={`${termo}-${idx}`}
              className="mx-0.5 inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-xs text-zinc-300"
              title="Referência ainda não criada na Wiki"
            >
              [[{termo}]]
            </span>
          );
        }

        return <React.Fragment key={idx}>{parte}</React.Fragment>;
      })}
    </div>
  );
}

export interface BacklinkItem {
  id: string;
  origemTipo: "entidade" | "alvo" | "sessao" | "cenario" | "linha_tempo";
  titulo: string;
  subtitulo: string;
}

export function extrairBacklinksParaNome(
  nomeAlvo: string,
  idProprio: string,
  workspace: WorkspacePayload
): BacklinkItem[] {
  const needle = `[[${nomeAlvo.trim().toLowerCase()}]]`;
  const resultados: BacklinkItem[] = [];

  for (const ent of workspace.entidades) {
    if (ent.id === idProprio) continue;
    const blob = `${ent.resumo} ${ent.descricaoPublica} ${ent.segredosMestre}`.toLowerCase();
    if (blob.includes(needle)) {
      resultados.push({
        id: ent.id,
        origemTipo: "entidade",
        titulo: ent.nome,
        subtitulo: `Wiki (${ent.tipo.toUpperCase()})`,
      });
    }
  }

  for (const alvo of workspace.alvos) {
    if (alvo.id === idProprio) continue;
    const blob =
      `${alvo.rumoresIniciais} ${alvo.anatomiaPoderes} ${alvo.fraquezasVulnerabilidades} ${alvo.origemLore}`.toLowerCase();
    if (blob.includes(needle) || alvo.localPrincipalId === idProprio) {
      resultados.push({
        id: alvo.id,
        origemTipo: "alvo",
        titulo: alvo.nome,
        subtitulo: "Dossiê de Alvo (Quarry)",
      });
    }
  }

  for (const ses of workspace.sessoes) {
    const blob = [
      ses.objetivoSessao,
      ses.recapAnterior,
      ses.aberturaForte,
      ses.notasAoVivo,
      ...ses.cenas.map((c) => `${c.titulo} ${c.descricao} ${c.ganchos}`),
      ...ses.segredosPistas.map((s) => s.texto),
    ]
      .join(" ")
      .toLowerCase();

    if (
      blob.includes(needle) ||
      ses.npcsIds.includes(idProprio) ||
      ses.locaisIds.includes(idProprio) ||
      ses.alvoFocoId === idProprio
    ) {
      resultados.push({
        id: ses.id,
        origemTipo: "sessao",
        titulo: `Sessão #${ses.numero} — ${ses.titulo}`,
        subtitulo: "Planejamento de Sessão",
      });
    }
  }

  for (const marco of workspace.linhaTempo) {
    if (
      marco.descricao.toLowerCase().includes(needle) ||
      marco.entidadesIds.includes(idProprio)
    ) {
      resultados.push({
        id: marco.id,
        origemTipo: "linha_tempo",
        titulo: `${marco.dataFiccional}: ${marco.titulo}`,
        subtitulo: "Linha do Tempo",
      });
    }
  }

  return resultados;
}
