import { neonConfig, Pool } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

if (typeof WebSocket === "undefined") {
  neonConfig.webSocketConstructor = ws;
}

const globalForDb = globalThis as unknown as {
  pool?: Pool;
  db?: NeonDatabase<typeof schema>;
  bootstrapped?: boolean;
};

export function temBancoConfigurado(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith("postgres"));
}

export function getDb(): NeonDatabase<typeof schema> {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL não está configurada. Defina DATABASE_URL no .env.local para conectar ao Neon."
    );
  }

  if (!globalForDb.pool) {
    globalForDb.pool = new Pool({ connectionString });
  }

  if (!globalForDb.db) {
    globalForDb.db = drizzle(globalForDb.pool, { schema });
  }

  return globalForDb.db;
}

/**
 * Garante de forma idempotente (CREATE TABLE IF NOT EXISTS) que todas as tabelas
 * master_* existam no banco compartilhado do Neon sem tocar nas tabelas do cacador-fichas.
 */
export async function garantirTabelasMaster(): Promise<void> {
  if (!temBancoConfigurado() || globalForDb.bootstrapped) return;
  const db = getDb();

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_campanhas (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      titulo text NOT NULL,
      subtitulo text NOT NULL DEFAULT '',
      sinopse text NOT NULL DEFAULT '',
      tom_temas text NOT NULL DEFAULT '',
      cenario_autoral jsonb NOT NULL DEFAULT '{"origemSobrenatural":"","leisDoMundo":"","esteticaAtmosfera":"","organizacoesVisaoGeral":"","diferencasRegras":""}'::jsonb,
      verdades_mundo jsonb NOT NULL DEFAULT '[]'::jsonb,
      subgrupo_padrao_id uuid,
      status text NOT NULL DEFAULT 'ativa',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_entidades (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid NOT NULL REFERENCES master_campanhas(id) ON DELETE CASCADE,
      tipo text NOT NULL DEFAULT 'npc',
      nome text NOT NULL,
      subtitulo text NOT NULL DEFAULT '',
      resumo text NOT NULL DEFAULT '',
      descricao_publica text NOT NULL DEFAULT '',
      segredos_mestre text NOT NULL DEFAULT '',
      tags text[] NOT NULL DEFAULT '{}'::text[],
      destaque boolean NOT NULL DEFAULT false,
      visivel_jogadores boolean NOT NULL DEFAULT false,
      metadados jsonb NOT NULL DEFAULT '{}'::jsonb,
      stats_combate jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_relacoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid NOT NULL REFERENCES master_campanhas(id) ON DELETE CASCADE,
      origem_id uuid NOT NULL REFERENCES master_entidades(id) ON DELETE CASCADE,
      destino_id uuid NOT NULL REFERENCES master_entidades(id) ON DELETE CASCADE,
      rotulo text NOT NULL DEFAULT 'Conectado a',
      natureza text NOT NULL DEFAULT 'segredo',
      segredo_mestre boolean NOT NULL DEFAULT true,
      notas text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_alvos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid NOT NULL REFERENCES master_campanhas(id) ON DELETE CASCADE,
      nome text NOT NULL,
      codinome text NOT NULL DEFAULT '',
      natureza text NOT NULL DEFAULT 'Anomalia Desconhecida',
      status text NOT NULL DEFAULT 'investigando',
      nivel_perigo integer NOT NULL DEFAULT 3,
      local_principal_id uuid,
      rumores_iniciais text NOT NULL DEFAULT '',
      anatomia_poderes text NOT NULL DEFAULT '',
      fraquezas_vulnerabilidades text NOT NULL DEFAULT '',
      padrao_habitos text NOT NULL DEFAULT '',
      origem_lore text NOT NULL DEFAULT '',
      relogio_ameaca jsonb NOT NULL DEFAULT '{"titulo":"Escalada da Ameaça","atual":0,"total":6,"consequencia":""}'::jsonb,
      pistas jsonb NOT NULL DEFAULT '[]'::jsonb,
      stats_combate jsonb NOT NULL,
      sincronizado_escudo boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_sessoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid NOT NULL REFERENCES master_campanhas(id) ON DELETE CASCADE,
      numero integer NOT NULL DEFAULT 1,
      titulo text NOT NULL,
      data_prevista text NOT NULL DEFAULT '',
      status text NOT NULL DEFAULT 'rascunho',
      subgrupo_id uuid,
      alvo_foco_id uuid,
      objetivo_sessao text NOT NULL DEFAULT '',
      recap_anterior text NOT NULL DEFAULT '',
      abertura_forte text NOT NULL DEFAULT '',
      cenas jsonb NOT NULL DEFAULT '[]'::jsonb,
      segredos_pistas jsonb NOT NULL DEFAULT '[]'::jsonb,
      npcs_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
      locais_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
      notas_ao_vivo text NOT NULL DEFAULT '',
      resumo_pos_sessao text NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_linha_tempo (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid NOT NULL REFERENCES master_campanhas(id) ON DELETE CASCADE,
      ordem integer NOT NULL DEFAULT 1,
      data_ficcional text NOT NULL DEFAULT '',
      era text NOT NULL DEFAULT 'campanha_atual',
      titulo text NOT NULL,
      descricao text NOT NULL DEFAULT '',
      segredo_mestre boolean NOT NULL DEFAULT false,
      sessao_id uuid,
      entidades_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS master_quadros_investigacao (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      campanha_id uuid REFERENCES master_campanhas(id) ON DELETE SET NULL,
      subgrupo_id uuid REFERENCES cronica_subgrupos(id) ON DELETE SET NULL,
      subgrupo_nome text NOT NULL DEFAULT '',
      titulo text NOT NULL,
      descricao text NOT NULL DEFAULT '',
      visivel_jogadores boolean NOT NULL DEFAULT true,
      permitir_edicao_jogadores boolean NOT NULL DEFAULT true,
      nodos jsonb NOT NULL DEFAULT '[]'::jsonb,
      conexoes jsonb NOT NULL DEFAULT '[]'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  globalForDb.bootstrapped = true;
}

export { schema };
