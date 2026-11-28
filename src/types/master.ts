import type {
  AmeacaCronica,
  FichaResumoOnline,
  ItemIniciativa,
  RegistroRolagemFicha,
  SubgrupoCronica,
  VisibilidadeIniciativa,
} from "@/types/ficha";

export type StatusCampanha = "ativa" | "planejamento" | "pausada" | "concluida";

export interface VerdadeMundo {
  id: string;
  titulo: string;
  descricaoPublica: string;
  verdadeOculta: string;
  conhecidaPelosJogadores: boolean;
}

export interface CenarioAutoral {
  origemSobrenatural: string;
  leisDoMundo: string;
  esteticaAtmosfera: string;
  organizacoesVisaoGeral: string;
  diferencasRegras: string;
}

export interface CampanhaMaster {
  id: string;
  titulo: string;
  subtitulo: string;
  sinopse: string;
  tomTemas: string;
  cenarioAutoral: CenarioAutoral;
  verdadesMundo: VerdadeMundo[];
  subgrupoPadraoId: string | null;
  status: StatusCampanha;
  createdAt: string;
  updatedAt: string;
}

export type TipoEntidade =
  | "local"
  | "faccao"
  | "npc"
  | "pilar"
  | "conceito"
  | "item";

export interface MetadadosEntidade {
  // Local
  perigoLocal?: number;
  atmosfera?: string;
  pontosInteresse?: string;
  localPaiId?: string;
  // Facção / Organização
  influencia?: number;
  objetivoFaccao?: string;
  relogioTitulo?: string;
  relogioAtual?: number;
  relogioMax?: number;
  // NPC / Pilar (Touchstone)
  motivacaoNpc?: string;
  trejeitosVoz?: string;
  aliadoOuRival?: "aliado" | "neutro" | "rival" | "desconhecido";
  fichaVinculadaId?: string;
  cacadorPilarNome?: string;
  statusVital?: "vivo" | "ameacado" | "desaparecido" | "morto";
  // Conceito / Lei do Mundo / Item
  regraSobrenatural?: string;
  portadorAtual?: string;
  // Posição salva no Grafo de Worldbuilding
  grafoX?: number;
  grafoY?: number;
}

export interface EntidadeMaster {
  id: string;
  campanhaId: string;
  tipo: TipoEntidade;
  nome: string;
  subtitulo: string;
  resumo: string;
  descricaoPublica: string;
  segredosMestre: string;
  tags: string[];
  destaque: boolean;
  visivelJogadores: boolean;
  metadados: MetadadosEntidade;
  statsCombate: AmeacaCronica | null;
  createdAt: string;
  updatedAt: string;
}

export type NaturezaRelacao =
  | "alianca"
  | "conflito"
  | "controle"
  | "localizacao"
  | "segredo"
  | "pilar";

export interface RelacaoEntidade {
  id: string;
  campanhaId: string;
  origemId: string;
  destinoId: string;
  rotulo: string;
  natureza: NaturezaRelacao;
  segredoMestre: boolean;
  notas: string;
  createdAt: string;
}

export type StatusAlvo =
  | "rumor"
  | "investigando"
  | "cacada_ativa"
  | "confrontado"
  | "neutralizado"
  | "escapou";

export interface PistaAlvo {
  id: string;
  titulo: string;
  descricao: string;
  fonteLocalOuNpc: string;
  descoberta: boolean;
}

export interface RelogioAmeaca {
  titulo: string;
  atual: number;
  total: number;
  consequencia: string;
}

export interface AlvoMaster {
  id: string;
  campanhaId: string;
  nome: string;
  codinome: string;
  natureza: string;
  status: StatusAlvo;
  nivelPerigo: number;
  localPrincipalId: string | null;
  rumoresIniciais: string;
  anatomiaPoderes: string;
  fraquezasVulnerabilidades: string;
  padraoHabitos: string;
  origemLore: string;
  relogioAmeaca: RelogioAmeaca;
  pistas: PistaAlvo[];
  statsCombate: AmeacaCronica;
  sincronizadoEscudo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StatusSessao =
  | "rascunho"
  | "pronta"
  | "em_andamento"
  | "concluida";

export interface CenaSessao {
  id: string;
  titulo: string;
  localId?: string;
  tensao: "baixa" | "media" | "alta" | "critica";
  descricao: string;
  ganchos: string;
  concluida: boolean;
}

export interface SegredoSessao {
  id: string;
  texto: string;
  ondeDescobrir: string;
  revelado: boolean;
}

export interface SessaoMaster {
  id: string;
  campanhaId: string;
  numero: number;
  titulo: string;
  dataPrevista: string;
  status: StatusSessao;
  subgrupoId: string | null;
  alvoFocoId: string | null;
  objetivoSessao: string;
  recapAnterior: string;
  aberturaForte: string;
  cenas: CenaSessao[];
  segredosPistas: SegredoSessao[];
  npcsIds: string[];
  locaisIds: string[];
  notasAoVivo: string;
  resumoPosSessao: string;
  createdAt: string;
  updatedAt: string;
}

export type EraLinhaTempo =
  | "origem_mundo"
  | "pre_campanha"
  | "campanha_atual";

export interface MarcoLinhaTempo {
  id: string;
  campanhaId: string;
  ordem: number;
  dataFiccional: string;
  era: EraLinhaTempo;
  titulo: string;
  descricao: string;
  segredoMestre: boolean;
  sessaoId: string | null;
  entidadesIds: string[];
  createdAt: string;
}

export interface RolagemFeedJogador {
  id: string;
  personagem: string;
  jogador: string;
  subgrupoNome: string;
  descricao: string;
  resultado: RegistroRolagemFicha;
  createdAt: string;
}

export interface EscudoSincronizadoResumo {
  ficha_ids: string[];
  notas: string;
  iniciativa: ItemIniciativa[];
  turno: number;
  iniciativa_visibilidade: VisibilidadeIniciativa;
  iniciativa_definida: boolean;
  ameacas: AmeacaCronica[];
}

export type CategoriaNodoInvestigacao =
  | "pista"
  | "suspeito"
  | "local"
  | "faccao"
  | "alvo"
  | "evidencia"
  | "hipotese"
  | "pilar";

export type StatusNodoInvestigacao =
  | "confirmado"
  | "hipotese"
  | "perigo"
  | "incognita"
  | "descartado";

export type CorFioInvestigacao =
  | "vermelho"
  | "ambar"
  | "azul"
  | "verde"
  | "roxo"
  | "cinza";

export interface NodoInvestigacao {
  id: string;
  titulo: string;
  subtitulo: string;
  descricao: string;
  categoria: CategoriaNodoInvestigacao;
  status: StatusNodoInvestigacao;
  x: number;
  y: number;
  ocultoJogadores: boolean;
  criadoPor: string;
  entidadeOrigemId?: string;
  alvoOrigemId?: string;
}

export interface ConexaoInvestigacao {
  id: string;
  origemId: string;
  destinoId: string;
  rotulo: string;
  cor: CorFioInvestigacao;
  tracejado: boolean;
  ocultoJogadores: boolean;
  criadoPor: string;
}

export interface QuadroInvestigacao {
  id: string;
  campanhaId: string | null;
  subgrupoId: string | null;
  subgrupoNome: string;
  titulo: string;
  descricao: string;
  visivelJogadores: boolean;
  permitirEdicaoJogadores: boolean;
  nodos: NodoInvestigacao[];
  conexoes: ConexaoInvestigacao[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspacePayload {
  modoPersistencia: "neon" | "local";
  fichasUrl: string;
  campanhas: CampanhaMaster[];
  campanhaAtivaId: string;
  entidades: EntidadeMaster[];
  relacoes: RelacaoEntidade[];
  alvos: AlvoMaster[];
  sessoes: SessaoMaster[];
  linhaTempo: MarcoLinhaTempo[];
  quadrosInvestigacao: QuadroInvestigacao[];
  fichas: FichaResumoOnline[];
  subgrupos: SubgrupoCronica[];
  escudo: EscudoSincronizadoResumo;
  rolagensRecentes: RolagemFeedJogador[];
}
