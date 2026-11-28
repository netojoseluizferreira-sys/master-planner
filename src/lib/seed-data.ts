import { randomUUID } from "node:crypto";
import type { FichaResumoOnline, SubgrupoCronica } from "@/types/ficha";
import type {
  AlvoMaster,
  CampanhaMaster,
  EntidadeMaster,
  MarcoLinhaTempo,
  RelacaoEntidade,
  SessaoMaster,
} from "@/types/master";

/**
 * Inicializa uma crônica limpa, sem personagens, monstros ou histórias fictícias de teste.
 */
export function criarCampanhaInicialPadrao(titulo?: string): {
  campanha: CampanhaMaster;
  entidades: EntidadeMaster[];
  relacoes: RelacaoEntidade[];
  alvos: AlvoMaster[];
  sessoes: SessaoMaster[];
  linhaTempo: MarcoLinhaTempo[];
} {
  const agora = new Date().toISOString();

  const campanha: CampanhaMaster = {
    id: randomUUID(),
    titulo: titulo || "Minha Crônica",
    subtitulo: "Caçador: A Revanche (5ª Edição) — Cenário Autoral",
    sinopse: "",
    tomTemas: "",
    cenarioAutoral: {
      origemSobrenatural: "",
      leisDoMundo: "",
      esteticaAtmosfera: "",
      organizacoesVisaoGeral: "",
      diferencasRegras: "",
    },
    verdadesMundo: [],
    subgrupoPadraoId: null,
    status: "ativa",
    createdAt: agora,
    updatedAt: agora,
  };

  return {
    campanha,
    entidades: [],
    relacoes: [],
    alvos: [],
    sessoes: [],
    linhaTempo: [],
  };
}

export function criarFichasDemoModoLocal(): {
  fichas: FichaResumoOnline[];
  subgrupos: SubgrupoCronica[];
} {
  return {
    fichas: [],
    subgrupos: [],
  };
}
