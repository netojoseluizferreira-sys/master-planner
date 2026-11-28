import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  AmeacaCronica,
  FichaDados,
  ItemIniciativa,
  MapaTaticoEstado,
  RegistroRolagemFicha,
  ResultadoRolagemMestre,
} from "@/types/ficha";
import type {
  CenaSessao,
  CenarioAutoral,
  ConexaoInvestigacao,
  EraLinhaTempo,
  MetadadosEntidade,
  NaturezaRelacao,
  NodoInvestigacao,
  PistaAlvo,
  RelogioAmeaca,
  SegredoSessao,
  StatusAlvo,
  StatusCampanha,
  StatusSessao,
  TipoEntidade,
  VerdadeMundo,
} from "@/types/master";

// ============================================================================
// TABELAS COMPARTILHADAS DO CACADOR-FICHAS (LEITURA / INTEGRAÇÃO DIRETA)
// Mantidas idênticas e protegidas por tablesFilter: ["master_*"] no drizzle.config.ts
// ============================================================================

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("users_email_idx").on(table.email)]
);

export const fichas = pgTable(
  "fichas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    ownerEmail: text("owner_email").notNull(),
    nome: text("nome").notNull().default("Ficha sem nome"),
    sistema: text("sistema").notNull().default("Caçador: A Revanche 5ª Edição"),
    dados: jsonb("dados").$type<FichaDados>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("fichas_user_id_idx").on(table.userId),
    index("fichas_owner_email_idx").on(table.ownerEmail),
    index("fichas_updated_at_idx").on(table.updatedAt),
  ]
);

export const escudoMestre = pgTable("escudo_mestre", {
  id: integer("id").primaryKey().default(1),
  mestreEmail: text("mestre_email").notNull().default("netojoseluizferreira@gmail.com"),
  fichaIds: uuid("ficha_ids")
    .array()
    .notNull()
    .default(sql`'{}'::uuid[]`),
  notas: text("notas").notNull().default(""),
  iniciativa: jsonb("iniciativa")
    .$type<ItemIniciativa[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  turno: integer("turno").notNull().default(0),
  iniciativaVisibilidade: text("iniciativa_visibilidade")
    .notNull()
    .default("invisivel"),
  iniciativaDefinida: boolean("iniciativa_definida").notNull().default(false),
  ameacas: jsonb("ameacas")
    .$type<AmeacaCronica[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  mapaTatico: jsonb("mapa_tatico")
    .$type<MapaTaticoEstado>()
    .notNull()
    .default(sql`'{}'::jsonb`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cronicaSubgrupos = pgTable(
  "cronica_subgrupos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nome: text("nome").notNull(),
    fichaIds: uuid("ficha_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    desespero: integer("desespero").notNull().default(0),
    perigo: integer("perigo").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("cronica_subgrupos_ficha_ids_idx").using("gin", table.fichaIds)]
);

export const rolagensPublicas = pgTable(
  "rolagens_publicas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mestreEmail: text("mestre_email").notNull().default("netojoseluizferreira@gmail.com"),
    descricao: text("descricao").notNull().default("Rolagem pública"),
    resultado: jsonb("resultado").$type<ResultadoRolagemMestre>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rolagens_publicas_created_at_idx").on(table.createdAt)]
);

export const rolagensPrivadas = pgTable(
  "rolagens_privadas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mestreEmail: text("mestre_email").notNull().default("netojoseluizferreira@gmail.com"),
    descricao: text("descricao").notNull().default("Rolagem privada"),
    resultado: jsonb("resultado").$type<ResultadoRolagemMestre>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rolagens_privadas_created_at_idx").on(table.createdAt)]
);

export const rolagensJogadoresPublicas = pgTable(
  "rolagens_jogadores_publicas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    ownerEmail: text("owner_email").notNull(),
    fichaId: uuid("ficha_id").references(() => fichas.id, { onDelete: "cascade" }),
    rolagemId: text("rolagem_id").notNull(),
    subgrupoId: uuid("subgrupo_id").references(() => cronicaSubgrupos.id, {
      onDelete: "set null",
    }),
    subgrupoNome: text("subgrupo_nome").notNull().default(""),
    personagem: text("personagem").notNull().default("Ficha sem nome"),
    jogador: text("jogador").notNull().default(""),
    descricao: text("descricao").notNull().default("Rolagem"),
    resultado: jsonb("resultado").$type<RegistroRolagemFicha>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("rolagens_jogadores_publicas_ficha_rolagem_uniq").on(
      table.fichaId,
      table.rolagemId
    ),
    index("rolagens_jogadores_publicas_created_at_idx").on(table.createdAt),
    index("rolagens_jogadores_publicas_subgrupo_idx").on(
      table.subgrupoId,
      table.createdAt
    ),
  ]
);

// ============================================================================
// NOVAS TABELAS DO PAINEL DE ADMINISTRAÇÃO DE CAMPANHA (MASTER_*)
// ============================================================================

export const masterCampanhas = pgTable(
  "master_campanhas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titulo: text("titulo").notNull(),
    subtitulo: text("subtitulo").notNull().default(""),
    sinopse: text("sinopse").notNull().default(""),
    tomTemas: text("tom_temas").notNull().default(""),
    cenarioAutoral: jsonb("cenario_autoral")
      .$type<CenarioAutoral>()
      .notNull()
      .default(sql`'{"origemSobrenatural":"","leisDoMundo":"","esteticaAtmosfera":"","organizacoesVisaoGeral":"","diferencasRegras":""}'::jsonb`),
    verdadesMundo: jsonb("verdades_mundo")
      .$type<VerdadeMundo[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    subgrupoPadraoId: uuid("subgrupo_padrao_id"),
    status: text("status").$type<StatusCampanha>().notNull().default("ativa"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("master_campanhas_updated_idx").on(table.updatedAt)]
);

export const masterEntidades = pgTable(
  "master_entidades",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id")
      .notNull()
      .references(() => masterCampanhas.id, { onDelete: "cascade" }),
    tipo: text("tipo").$type<TipoEntidade>().notNull().default("npc"),
    nome: text("nome").notNull(),
    subtitulo: text("subtitulo").notNull().default(""),
    resumo: text("resumo").notNull().default(""),
    descricaoPublica: text("descricao_publica").notNull().default(""),
    segredosMestre: text("segredos_mestre").notNull().default(""),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    destaque: boolean("destaque").notNull().default(false),
    visivelJogadores: boolean("visivel_jogadores").notNull().default(false),
    metadados: jsonb("metadados")
      .$type<MetadadosEntidade>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    statsCombate: jsonb("stats_combate").$type<AmeacaCronica | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("master_entidades_campanha_idx").on(table.campanhaId, table.tipo),
    index("master_entidades_updated_idx").on(table.updatedAt),
  ]
);

export const masterRelacoes = pgTable(
  "master_relacoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id")
      .notNull()
      .references(() => masterCampanhas.id, { onDelete: "cascade" }),
    origemId: uuid("origem_id")
      .notNull()
      .references(() => masterEntidades.id, { onDelete: "cascade" }),
    destinoId: uuid("destino_id")
      .notNull()
      .references(() => masterEntidades.id, { onDelete: "cascade" }),
    rotulo: text("rotulo").notNull().default("Conectado a"),
    natureza: text("natureza")
      .$type<NaturezaRelacao>()
      .notNull()
      .default("segredo"),
    segredoMestre: boolean("segredo_mestre").notNull().default(true),
    notas: text("notas").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("master_relacoes_campanha_idx").on(table.campanhaId)]
);

export const masterAlvos = pgTable(
  "master_alvos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id")
      .notNull()
      .references(() => masterCampanhas.id, { onDelete: "cascade" }),
    nome: text("nome").notNull(),
    codinome: text("codinome").notNull().default(""),
    natureza: text("natureza").notNull().default("Anomalia Desconhecida"),
    status: text("status").$type<StatusAlvo>().notNull().default("investigando"),
    nivelPerigo: integer("nivel_perigo").notNull().default(3),
    localPrincipalId: uuid("local_principal_id"),
    rumoresIniciais: text("rumores_iniciais").notNull().default(""),
    anatomiaPoderes: text("anatomia_poderes").notNull().default(""),
    fraquezasVulnerabilidades: text("fraquezas_vulnerabilidades")
      .notNull()
      .default(""),
    padraoHabitos: text("padrao_habitos").notNull().default(""),
    origemLore: text("origem_lore").notNull().default(""),
    relogioAmeaca: jsonb("relogio_ameaca")
      .$type<RelogioAmeaca>()
      .notNull()
      .default(sql`'{"titulo":"Escalada da Ameaça","atual":0,"total":6,"consequencia":""}'::jsonb`),
    pistas: jsonb("pistas")
      .$type<PistaAlvo[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    statsCombate: jsonb("stats_combate").$type<AmeacaCronica>().notNull(),
    sincronizadoEscudo: boolean("sincronizado_escudo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("master_alvos_campanha_idx").on(table.campanhaId)]
);

export const masterSessoes = pgTable(
  "master_sessoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id")
      .notNull()
      .references(() => masterCampanhas.id, { onDelete: "cascade" }),
    numero: integer("numero").notNull().default(1),
    titulo: text("titulo").notNull(),
    dataPrevista: text("data_prevista").notNull().default(""),
    status: text("status").$type<StatusSessao>().notNull().default("rascunho"),
    subgrupoId: uuid("subgrupo_id"),
    alvoFocoId: uuid("alvo_foco_id"),
    objetivoSessao: text("objetivo_sessao").notNull().default(""),
    recapAnterior: text("recap_anterior").notNull().default(""),
    aberturaForte: text("abertura_forte").notNull().default(""),
    cenas: jsonb("cenas")
      .$type<CenaSessao[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    segredosPistas: jsonb("segredos_pistas")
      .$type<SegredoSessao[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    npcsIds: uuid("npcs_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    locaisIds: uuid("locais_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    notasAoVivo: text("notas_ao_vivo").notNull().default(""),
    resumoPosSessao: text("resumo_pos_sessao").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("master_sessoes_campanha_idx").on(table.campanhaId, table.numero)]
);

export const masterLinhaTempo = pgTable(
  "master_linha_tempo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id")
      .notNull()
      .references(() => masterCampanhas.id, { onDelete: "cascade" }),
    ordem: integer("ordem").notNull().default(1),
    dataFiccional: text("data_ficcional").notNull().default(""),
    era: text("era").$type<EraLinhaTempo>().notNull().default("campanha_atual"),
    titulo: text("titulo").notNull(),
    descricao: text("descricao").notNull().default(""),
    segredoMestre: boolean("segredo_mestre").notNull().default(false),
    sessaoId: uuid("sessao_id"),
    entidadesIds: uuid("entidades_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("master_linha_tempo_campanha_idx").on(table.campanhaId, table.ordem)]
);

export const masterQuadrosInvestigacao = pgTable(
  "master_quadros_investigacao",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campanhaId: uuid("campanha_id").references(() => masterCampanhas.id, {
      onDelete: "set null",
    }),
    subgrupoId: uuid("subgrupo_id").references(() => cronicaSubgrupos.id, {
      onDelete: "set null",
    }),
    subgrupoNome: text("subgrupo_nome").notNull().default(""),
    titulo: text("titulo").notNull(),
    descricao: text("descricao").notNull().default(""),
    visivelJogadores: boolean("visivel_jogadores").notNull().default(true),
    permitirEdicaoJogadores: boolean("permitir_edicao_jogadores")
      .notNull()
      .default(true),
    nodos: jsonb("nodos")
      .$type<NodoInvestigacao[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    conexoes: jsonb("conexoes")
      .$type<ConexaoInvestigacao[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("master_quadros_inv_subgrupo_idx").on(table.subgrupoId),
    index("master_quadros_inv_campanha_idx").on(table.campanhaId),
  ]
);
