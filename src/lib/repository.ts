import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { garantirTabelasMaster, getDb, temBancoConfigurado } from "@/db";
import {
  cronicaSubgrupos,
  escudoMestre,
  fichas,
  masterAlvos,
  masterCampanhas,
  masterEntidades,
  masterLinhaTempo,
  masterQuadrosInvestigacao,
  masterRelacoes,
  masterSessoes,
  rolagensJogadoresPublicas,
} from "@/db/schema";
import { obterEmailAdmin } from "@/lib/auth";
import {
  criarCampanhaInicialPadrao,
  criarFichasDemoModoLocal,
} from "@/lib/seed-data";
import type {
  AmeacaCronica,
  FichaDados,
  FichaResumoOnline,
  ItemIniciativa,
  SubgrupoCronica,
  VisibilidadeIniciativa,
} from "@/types/ficha";
import type {
  AlvoMaster,
  CampanhaMaster,
  EntidadeMaster,
  EscudoSincronizadoResumo,
  MarcoLinhaTempo,
  QuadroInvestigacao,
  RelacaoEntidade,
  RolagemFeedJogador,
  SessaoMaster,
  TipoEntidade,
  WorkspacePayload,
} from "@/types/master";

interface LocalStoreData {
  campanhas: CampanhaMaster[];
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

const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "local-store.json");

function obterUrlFichasPublica(): string {
  return (
    process.env.NEXT_PUBLIC_FICHAS_URL?.trim() ||
    "https://cacador-fichas.vercel.app"
  ).replace(/\/+$/, "");
}

function statsCombatePadrao(nome: string, id?: string): AmeacaCronica {
  return {
    id: id || randomUUID(),
    nome,
    categoria: "Presa / Monstro",
    dificuldadePadrao: "4 / 2",
    paradaFisico: 6,
    paradaSocial: 4,
    paradaMental: 5,
    paradasExtras: [],
    vitalidadeMax: 8,
    vitalidadeDano: Array(8).fill(""),
    vontadeMax: 5,
    vontadeDano: Array(5).fill(""),
    poderes: "",
    fraquezas: "",
    notas: "",
  };
}

async function lerLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalStoreData;
    if (!Array.isArray(parsed.quadrosInvestigacao)) {
      parsed.quadrosInvestigacao = [];
    }
    return parsed;
  } catch {
    const seed = criarCampanhaInicialPadrao();
    const demoFichas = criarFichasDemoModoLocal();
    const inicial: LocalStoreData = {
      campanhas: [seed.campanha],
      entidades: seed.entidades,
      relacoes: seed.relacoes,
      alvos: seed.alvos,
      sessoes: seed.sessoes,
      linhaTempo: seed.linhaTempo,
      quadrosInvestigacao: [],
      fichas: demoFichas.fichas,
      subgrupos: demoFichas.subgrupos,
      escudo: {
        ficha_ids: [],
        notas: "",
        iniciativa: [],
        turno: 0,
        iniciativa_visibilidade: "parcial",
        iniciativa_definida: false,
        ameacas: [],
      },
      rolagensRecentes: [],
    };
    await salvarLocalStore(inicial);
    return inicial;
  }
}

async function salvarLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf-8");
}

function isoString(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  return val.toISOString();
}

function normalizarVisibilidade(val?: string | null): VisibilidadeIniciativa {
  if (val === "total" || val === "parcial" || val === "invisivel") return val;
  return "invisivel";
}

// ============================================================================
// CARREGAMENTO COMPLETO DO WORKSPACE
// ============================================================================

export async function carregarWorkspace(
  campanhaIdParam?: string | null
): Promise<WorkspacePayload> {
  const fichasUrl = obterUrlFichasPublica();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    if (store.campanhas.length === 0) {
      const seed = criarCampanhaInicialPadrao();
      store.campanhas.push(seed.campanha);
      store.entidades.push(...seed.entidades);
      store.relacoes.push(...seed.relacoes);
      store.alvos.push(...seed.alvos);
      store.sessoes.push(...seed.sessoes);
      store.linhaTempo.push(...seed.linhaTempo);
      await salvarLocalStore(store);
    }

    const ativa =
      store.campanhas.find((c) => c.id === campanhaIdParam) ||
      store.campanhas[0];

    return {
      modoPersistencia: "local",
      fichasUrl,
      campanhas: store.campanhas,
      campanhaAtivaId: ativa.id,
      entidades: store.entidades.filter((e) => e.campanhaId === ativa.id),
      relacoes: store.relacoes.filter((r) => r.campanhaId === ativa.id),
      alvos: store.alvos.filter((a) => a.campanhaId === ativa.id),
      sessoes: store.sessoes
        .filter((s) => s.campanhaId === ativa.id)
        .sort((a, b) => a.numero - b.numero),
      linhaTempo: store.linhaTempo
        .filter((m) => m.campanhaId === ativa.id)
        .sort((a, b) => a.ordem - b.ordem),
      quadrosInvestigacao: (store.quadrosInvestigacao || []).filter(
        (q) => !q.campanhaId || q.campanhaId === ativa.id
      ),
      fichas: store.fichas,
      subgrupos: store.subgrupos,
      escudo: store.escudo,
      rolagensRecentes: store.rolagensRecentes,
    };
  }

  await garantirTabelasMaster();
  const db = getDb();

  let listaCampanhasRows = await db
    .select()
    .from(masterCampanhas)
    .orderBy(desc(masterCampanhas.updatedAt));

  // Se o banco Neon ainda não tem nenhuma campanha no master_campanhas, cria o template editável inicial
  if (listaCampanhasRows.length === 0) {
    const seed = criarCampanhaInicialPadrao();
    const [novaCampanha] = await db
      .insert(masterCampanhas)
      .values({
        titulo: seed.campanha.titulo,
        subtitulo: seed.campanha.subtitulo,
        sinopse: seed.campanha.sinopse,
        tomTemas: seed.campanha.tomTemas,
        cenarioAutoral: seed.campanha.cenarioAutoral,
        verdadesMundo: seed.campanha.verdadesMundo,
        status: seed.campanha.status,
      })
      .returning();

    // Mapear IDs antigos da seed para novos UUIDs do banco
    const mapaEntidades = new Map<string, string>();
    for (const ent of seed.entidades) {
      const novoId = randomUUID();
      mapaEntidades.set(ent.id, novoId);
      await db.insert(masterEntidades).values({
        id: novoId,
        campanhaId: novaCampanha.id,
        tipo: ent.tipo,
        nome: ent.nome,
        subtitulo: ent.subtitulo,
        resumo: ent.resumo,
        descricaoPublica: ent.descricaoPublica,
        segredosMestre: ent.segredosMestre,
        tags: ent.tags,
        destaque: ent.destaque,
        visivelJogadores: ent.visivelJogadores,
        metadados: ent.metadados,
        statsCombate: ent.statsCombate,
      });
    }

    for (const rel of seed.relacoes) {
      const orig = mapaEntidades.get(rel.origemId);
      const dest = mapaEntidades.get(rel.destinoId);
      if (orig && dest) {
        await db.insert(masterRelacoes).values({
          campanhaId: novaCampanha.id,
          origemId: orig,
          destinoId: dest,
          rotulo: rel.rotulo,
          natureza: rel.natureza,
          segredoMestre: rel.segredoMestre,
          notas: rel.notas,
        });
      }
    }

    let primeiroAlvoId: string | null = null;
    for (const alvo of seed.alvos) {
      const novoAlvoId = randomUUID();
      if (!primeiroAlvoId) primeiroAlvoId = novoAlvoId;
      await db.insert(masterAlvos).values({
        id: novoAlvoId,
        campanhaId: novaCampanha.id,
        nome: alvo.nome,
        codinome: alvo.codinome,
        natureza: alvo.natureza,
        status: alvo.status,
        nivelPerigo: alvo.nivelPerigo,
        localPrincipalId: alvo.localPrincipalId
          ? mapaEntidades.get(alvo.localPrincipalId) ?? null
          : null,
        rumoresIniciais: alvo.rumoresIniciais,
        anatomiaPoderes: alvo.anatomiaPoderes,
        fraquezasVulnerabilidades: alvo.fraquezasVulnerabilidades,
        padraoHabitos: alvo.padraoHabitos,
        origemLore: alvo.origemLore,
        relogioAmeaca: alvo.relogioAmeaca,
        pistas: alvo.pistas,
        statsCombate: { ...alvo.statsCombate, id: novoAlvoId },
        sincronizadoEscudo: false,
      });
    }

    for (const ses of seed.sessoes) {
      await db.insert(masterSessoes).values({
        campanhaId: novaCampanha.id,
        numero: ses.numero,
        titulo: ses.titulo,
        dataPrevista: ses.dataPrevista,
        status: ses.status,
        alvoFocoId: primeiroAlvoId,
        objetivoSessao: ses.objetivoSessao,
        recapAnterior: ses.recapAnterior,
        aberturaForte: ses.aberturaForte,
        cenas: ses.cenas.map((c) => ({
          ...c,
          localId: c.localId ? mapaEntidades.get(c.localId) : undefined,
        })),
        segredosPistas: ses.segredosPistas,
        npcsIds: ses.npcsIds
          .map((id) => mapaEntidades.get(id))
          .filter((v): v is string => Boolean(v)),
        locaisIds: ses.locaisIds
          .map((id) => mapaEntidades.get(id))
          .filter((v): v is string => Boolean(v)),
        notasAoVivo: ses.notasAoVivo,
        resumoPosSessao: ses.resumoPosSessao,
      });
    }

    for (const marco of seed.linhaTempo) {
      await db.insert(masterLinhaTempo).values({
        campanhaId: novaCampanha.id,
        ordem: marco.ordem,
        dataFiccional: marco.dataFiccional,
        era: marco.era,
        titulo: marco.titulo,
        descricao: marco.descricao,
        segredoMestre: marco.segredoMestre,
        entidadesIds: marco.entidadesIds
          .map((id) => mapaEntidades.get(id))
          .filter((v): v is string => Boolean(v)),
      });
    }

    listaCampanhasRows = await db
      .select()
      .from(masterCampanhas)
      .orderBy(desc(masterCampanhas.updatedAt));
  }

  const campanhas: CampanhaMaster[] = listaCampanhasRows.map((row) => ({
    id: row.id,
    titulo: row.titulo,
    subtitulo: row.subtitulo,
    sinopse: row.sinopse,
    tomTemas: row.tomTemas,
    cenarioAutoral: row.cenarioAutoral,
    verdadesMundo: Array.isArray(row.verdadesMundo) ? row.verdadesMundo : [],
    subgrupoPadraoId: row.subgrupoPadraoId ?? null,
    status: row.status,
    createdAt: isoString(row.createdAt),
    updatedAt: isoString(row.updatedAt),
  }));

  const campanhaAtiva =
    campanhas.find((c) => c.id === campanhaIdParam) || campanhas[0];

  const [
    entidadesRows,
    relacoesRows,
    alvosRows,
    sessoesRows,
    linhaTempoRows,
    quadrosRows,
    fichasRows,
    subgruposRows,
    escudoRows,
    rolagensRows,
  ] = await Promise.all([
    db
      .select()
      .from(masterEntidades)
      .where(eq(masterEntidades.campanhaId, campanhaAtiva.id))
      .orderBy(desc(masterEntidades.destaque), asc(masterEntidades.nome)),
    db
      .select()
      .from(masterRelacoes)
      .where(eq(masterRelacoes.campanhaId, campanhaAtiva.id)),
    db
      .select()
      .from(masterAlvos)
      .where(eq(masterAlvos.campanhaId, campanhaAtiva.id))
      .orderBy(desc(masterAlvos.updatedAt)),
    db
      .select()
      .from(masterSessoes)
      .where(eq(masterSessoes.campanhaId, campanhaAtiva.id))
      .orderBy(asc(masterSessoes.numero)),
    db
      .select()
      .from(masterLinhaTempo)
      .where(eq(masterLinhaTempo.campanhaId, campanhaAtiva.id))
      .orderBy(asc(masterLinhaTempo.ordem)),
    db
      .select()
      .from(masterQuadrosInvestigacao)
      .orderBy(desc(masterQuadrosInvestigacao.updatedAt)),
    db
      .select({
        id: fichas.id,
        nome: fichas.nome,
        owner_email: fichas.ownerEmail,
        updated_at: fichas.updatedAt,
        created_at: fichas.createdAt,
        dados: fichas.dados,
      })
      .from(fichas)
      .orderBy(desc(fichas.updatedAt)),
    db
      .select({
        id: cronicaSubgrupos.id,
        nome: cronicaSubgrupos.nome,
        ficha_ids: cronicaSubgrupos.fichaIds,
        desespero: cronicaSubgrupos.desespero,
        perigo: cronicaSubgrupos.perigo,
        updated_at: cronicaSubgrupos.updatedAt,
      })
      .from(cronicaSubgrupos)
      .orderBy(desc(cronicaSubgrupos.updatedAt)),
    db.select().from(escudoMestre).where(eq(escudoMestre.id, 1)).limit(1),
    db
      .select()
      .from(rolagensJogadoresPublicas)
      .orderBy(desc(rolagensJogadoresPublicas.createdAt))
      .limit(40),
  ]);

  const escudoRow = escudoRows[0];
  const escudoFormatado: EscudoSincronizadoResumo = {
    ficha_ids: escudoRow?.fichaIds ?? [],
    notas: escudoRow?.notas ?? "",
    iniciativa: Array.isArray(escudoRow?.iniciativa) ? escudoRow.iniciativa : [],
    turno: escudoRow?.turno ?? 0,
    iniciativa_visibilidade: normalizarVisibilidade(
      escudoRow?.iniciativaVisibilidade
    ),
    iniciativa_definida: Boolean(escudoRow?.iniciativaDefinida),
    ameacas: Array.isArray(escudoRow?.ameacas) ? escudoRow.ameacas : [],
  };

  return {
    modoPersistencia: "neon",
    fichasUrl,
    campanhas,
    campanhaAtivaId: campanhaAtiva.id,
    entidades: entidadesRows.map((e) => ({
      id: e.id,
      campanhaId: e.campanhaId,
      tipo: e.tipo,
      nome: e.nome,
      subtitulo: e.subtitulo,
      resumo: e.resumo,
      descricaoPublica: e.descricaoPublica,
      segredosMestre: e.segredosMestre,
      tags: e.tags ?? [],
      destaque: e.destaque,
      visivelJogadores: e.visivelJogadores,
      metadados: e.metadados ?? {},
      statsCombate: e.statsCombate ?? null,
      createdAt: isoString(e.createdAt),
      updatedAt: isoString(e.updatedAt),
    })),
    relacoes: relacoesRows.map((r) => ({
      id: r.id,
      campanhaId: r.campanhaId,
      origemId: r.origemId,
      destinoId: r.destinoId,
      rotulo: r.rotulo,
      natureza: r.natureza,
      segredoMestre: r.segredoMestre,
      notas: r.notas,
      createdAt: isoString(r.createdAt),
    })),
    alvos: alvosRows.map((a) => ({
      id: a.id,
      campanhaId: a.campanhaId,
      nome: a.nome,
      codinome: a.codinome,
      natureza: a.natureza,
      status: a.status,
      nivelPerigo: a.nivelPerigo,
      localPrincipalId: a.localPrincipalId ?? null,
      rumoresIniciais: a.rumoresIniciais,
      anatomiaPoderes: a.anatomiaPoderes,
      fraquezasVulnerabilidades: a.fraquezasVulnerabilidades,
      padraoHabitos: a.padraoHabitos,
      origemLore: a.origemLore,
      relogioAmeaca: a.relogioAmeaca,
      pistas: Array.isArray(a.pistas) ? a.pistas : [],
      statsCombate: a.statsCombate,
      sincronizadoEscudo: a.sincronizadoEscudo,
      createdAt: isoString(a.createdAt),
      updatedAt: isoString(a.updatedAt),
    })),
    sessoes: sessoesRows.map((s) => ({
      id: s.id,
      campanhaId: s.campanhaId,
      numero: s.numero,
      titulo: s.titulo,
      dataPrevista: s.dataPrevista,
      status: s.status,
      subgrupoId: s.subgrupoId ?? null,
      alvoFocoId: s.alvoFocoId ?? null,
      objetivoSessao: s.objetivoSessao,
      recapAnterior: s.recapAnterior,
      aberturaForte: s.aberturaForte,
      cenas: Array.isArray(s.cenas) ? s.cenas : [],
      segredosPistas: Array.isArray(s.segredosPistas) ? s.segredosPistas : [],
      npcsIds: s.npcsIds ?? [],
      locaisIds: s.locaisIds ?? [],
      notasAoVivo: s.notasAoVivo,
      resumoPosSessao: s.resumoPosSessao,
      createdAt: isoString(s.createdAt),
      updatedAt: isoString(s.updatedAt),
    })),
    linhaTempo: linhaTempoRows.map((m) => ({
      id: m.id,
      campanhaId: m.campanhaId,
      ordem: m.ordem,
      dataFiccional: m.dataFiccional,
      era: m.era,
      titulo: m.titulo,
      descricao: m.descricao,
      segredoMestre: m.segredoMestre,
      sessaoId: m.sessaoId ?? null,
      entidadesIds: m.entidadesIds ?? [],
      createdAt: isoString(m.createdAt),
    })),
    quadrosInvestigacao: quadrosRows
      .filter((q) => !q.campanhaId || q.campanhaId === campanhaAtiva.id)
      .map((q) => ({
        id: q.id,
        campanhaId: q.campanhaId ?? null,
        subgrupoId: q.subgrupoId ?? null,
        subgrupoNome: q.subgrupoNome ?? "",
        titulo: q.titulo,
        descricao: q.descricao ?? "",
        visivelJogadores: Boolean(q.visivelJogadores),
        permitirEdicaoJogadores: Boolean(q.permitirEdicaoJogadores),
        nodos: Array.isArray(q.nodos) ? q.nodos : [],
        conexoes: Array.isArray(q.conexoes) ? q.conexoes : [],
        createdAt: isoString(q.createdAt),
        updatedAt: isoString(q.updatedAt),
      })),
    fichas: fichasRows.map((f) => ({
      id: f.id,
      nome: f.nome,
      owner_email: f.owner_email,
      updated_at: isoString(f.updated_at),
      created_at: isoString(f.created_at),
      dados: f.dados,
    })),
    subgrupos: subgruposRows.map((sg) => ({
      id: sg.id,
      nome: sg.nome,
      ficha_ids: sg.ficha_ids ?? [],
      desespero: sg.desespero,
      perigo: sg.perigo,
      updated_at: isoString(sg.updated_at),
    })),
    escudo: escudoFormatado,
    rolagensRecentes: rolagensRows.map((r) => ({
      id: r.id,
      personagem: r.personagem,
      jogador: r.jogador,
      subgrupoNome: r.subgrupoNome,
      descricao: r.descricao,
      resultado: r.resultado,
      createdAt: isoString(r.createdAt),
    })),
  };
}

// ============================================================================
// CRUD DE CAMPANHAS
// ============================================================================

export async function criarCampanha(dados: {
  titulo: string;
  subtitulo?: string;
  sinopse?: string;
  emBranco?: boolean;
}): Promise<CampanhaMaster> {
  const agora = new Date().toISOString();
  const cenarioVazio = {
    origemSobrenatural: "",
    leisDoMundo: "",
    esteticaAtmosfera: "",
    organizacoesVisaoGeral: "",
    diferencasRegras: "",
  };

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const nova: CampanhaMaster = {
      id: randomUUID(),
      titulo: dados.titulo.trim(),
      subtitulo: dados.subtitulo?.trim() || "Cenário Autoral — Caçador: A Revanche 5ª Ed.",
      sinopse: dados.sinopse?.trim() || "",
      tomTemas: "",
      cenarioAutoral: cenarioVazio,
      verdadesMundo: [],
      subgrupoPadraoId: store.subgrupos[0]?.id ?? null,
      status: "ativa",
      createdAt: agora,
      updatedAt: agora,
    };
    store.campanhas.unshift(nova);
    await salvarLocalStore(store);
    return nova;
  }

  await garantirTabelasMaster();
  const db = getDb();
  const [criada] = await db
    .insert(masterCampanhas)
    .values({
      titulo: dados.titulo.trim(),
      subtitulo: dados.subtitulo?.trim() || "Cenário Autoral — Caçador: A Revanche 5ª Ed.",
      sinopse: dados.sinopse?.trim() || "",
      tomTemas: "",
      cenarioAutoral: cenarioVazio,
      verdadesMundo: [],
      status: "ativa",
    })
    .returning();

  return {
    id: criada.id,
    titulo: criada.titulo,
    subtitulo: criada.subtitulo,
    sinopse: criada.sinopse,
    tomTemas: criada.tomTemas,
    cenarioAutoral: criada.cenarioAutoral,
    verdadesMundo: criada.verdadesMundo ?? [],
    subgrupoPadraoId: criada.subgrupoPadraoId ?? null,
    status: criada.status,
    createdAt: isoString(criada.createdAt),
    updatedAt: isoString(criada.updatedAt),
  };
}

export async function atualizarCampanha(
  id: string,
  patch: Partial<CampanhaMaster>
): Promise<CampanhaMaster> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const idx = store.campanhas.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error("Campanha não encontrada.");
    const atual = store.campanhas[idx];
    const atualizada: CampanhaMaster = {
      ...atual,
      ...patch,
      id: atual.id,
      updatedAt: new Date().toISOString(),
    };
    store.campanhas[idx] = atualizada;
    await salvarLocalStore(store);
    return atualizada;
  }

  await garantirTabelasMaster();
  const db = getDb();
  const [row] = await db
    .update(masterCampanhas)
    .set({
      ...(patch.titulo !== undefined ? { titulo: patch.titulo } : {}),
      ...(patch.subtitulo !== undefined ? { subtitulo: patch.subtitulo } : {}),
      ...(patch.sinopse !== undefined ? { sinopse: patch.sinopse } : {}),
      ...(patch.tomTemas !== undefined ? { tomTemas: patch.tomTemas } : {}),
      ...(patch.cenarioAutoral !== undefined
        ? { cenarioAutoral: patch.cenarioAutoral }
        : {}),
      ...(patch.verdadesMundo !== undefined
        ? { verdadesMundo: patch.verdadesMundo }
        : {}),
      ...(patch.subgrupoPadraoId !== undefined
        ? { subgrupoPadraoId: patch.subgrupoPadraoId }
        : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      updatedAt: new Date(),
    })
    .where(eq(masterCampanhas.id, id))
    .returning();

  if (!row) throw new Error("Campanha não encontrada.");

  return {
    id: row.id,
    titulo: row.titulo,
    subtitulo: row.subtitulo,
    sinopse: row.sinopse,
    tomTemas: row.tomTemas,
    cenarioAutoral: row.cenarioAutoral,
    verdadesMundo: row.verdadesMundo ?? [],
    subgrupoPadraoId: row.subgrupoPadraoId ?? null,
    status: row.status,
    createdAt: isoString(row.createdAt),
    updatedAt: isoString(row.updatedAt),
  };
}

export async function excluirCampanha(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.campanhas = store.campanhas.filter((c) => c.id !== id);
    store.entidades = store.entidades.filter((e) => e.campanhaId !== id);
    store.relacoes = store.relacoes.filter((r) => r.campanhaId !== id);
    store.alvos = store.alvos.filter((a) => a.campanhaId !== id);
    store.sessoes = store.sessoes.filter((s) => s.campanhaId !== id);
    store.linhaTempo = store.linhaTempo.filter((m) => m.campanhaId !== id);
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterCampanhas).where(eq(masterCampanhas.id, id));
}

// ============================================================================
// CRUD DE ENTIDADES DE WORLDBUILDING & RELAÇÕES
// ============================================================================

export async function salvarEntidade(
  payload: Partial<EntidadeMaster> & {
    campanhaId: string;
    nome: string;
    tipo: TipoEntidade;
  }
): Promise<EntidadeMaster> {
  const agora = new Date().toISOString();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    if (payload.id) {
      const idx = store.entidades.findIndex((e) => e.id === payload.id);
      if (idx !== -1) {
        const atual = store.entidades[idx];
        const editada: EntidadeMaster = {
          ...atual,
          ...payload,
          id: atual.id,
          campanhaId: atual.campanhaId,
          updatedAt: agora,
        };
        store.entidades[idx] = editada;
        await salvarLocalStore(store);
        return editada;
      }
    }
    const nova: EntidadeMaster = {
      id: payload.id || randomUUID(),
      campanhaId: payload.campanhaId,
      tipo: payload.tipo,
      nome: payload.nome.trim(),
      subtitulo: payload.subtitulo ?? "",
      resumo: payload.resumo ?? "",
      descricaoPublica: payload.descricaoPublica ?? "",
      segredosMestre: payload.segredosMestre ?? "",
      tags: payload.tags ?? [],
      destaque: Boolean(payload.destaque),
      visivelJogadores: Boolean(payload.visivelJogadores),
      metadados: payload.metadados ?? {},
      statsCombate: payload.statsCombate ?? null,
      createdAt: agora,
      updatedAt: agora,
    };
    store.entidades.unshift(nova);
    await salvarLocalStore(store);
    return nova;
  }

  await garantirTabelasMaster();
  const db = getDb();

  if (payload.id) {
    const [existente] = await db
      .select()
      .from(masterEntidades)
      .where(eq(masterEntidades.id, payload.id))
      .limit(1);

    if (existente) {
      const [atualizada] = await db
        .update(masterEntidades)
        .set({
          tipo: payload.tipo,
          nome: payload.nome.trim(),
          subtitulo: payload.subtitulo ?? existente.subtitulo,
          resumo: payload.resumo ?? existente.resumo,
          descricaoPublica:
            payload.descricaoPublica ?? existente.descricaoPublica,
          segredosMestre: payload.segredosMestre ?? existente.segredosMestre,
          tags: payload.tags ?? existente.tags,
          destaque:
            payload.destaque !== undefined
              ? payload.destaque
              : existente.destaque,
          visivelJogadores:
            payload.visivelJogadores !== undefined
              ? payload.visivelJogadores
              : existente.visivelJogadores,
          metadados: payload.metadados ?? existente.metadados,
          statsCombate:
            payload.statsCombate !== undefined
              ? payload.statsCombate
              : existente.statsCombate,
          updatedAt: new Date(),
        })
        .where(eq(masterEntidades.id, payload.id))
        .returning();

      return {
        id: atualizada.id,
        campanhaId: atualizada.campanhaId,
        tipo: atualizada.tipo,
        nome: atualizada.nome,
        subtitulo: atualizada.subtitulo,
        resumo: atualizada.resumo,
        descricaoPublica: atualizada.descricaoPublica,
        segredosMestre: atualizada.segredosMestre,
        tags: atualizada.tags ?? [],
        destaque: atualizada.destaque,
        visivelJogadores: atualizada.visivelJogadores,
        metadados: atualizada.metadados ?? {},
        statsCombate: atualizada.statsCombate ?? null,
        createdAt: isoString(atualizada.createdAt),
        updatedAt: isoString(atualizada.updatedAt),
      };
    }
  }

  const [criada] = await db
    .insert(masterEntidades)
    .values({
      campanhaId: payload.campanhaId,
      tipo: payload.tipo,
      nome: payload.nome.trim(),
      subtitulo: payload.subtitulo ?? "",
      resumo: payload.resumo ?? "",
      descricaoPublica: payload.descricaoPublica ?? "",
      segredosMestre: payload.segredosMestre ?? "",
      tags: payload.tags ?? [],
      destaque: Boolean(payload.destaque),
      visivelJogadores: Boolean(payload.visivelJogadores),
      metadados: payload.metadados ?? {},
      statsCombate: payload.statsCombate ?? null,
    })
    .returning();

  return {
    id: criada.id,
    campanhaId: criada.campanhaId,
    tipo: criada.tipo,
    nome: criada.nome,
    subtitulo: criada.subtitulo,
    resumo: criada.resumo,
    descricaoPublica: criada.descricaoPublica,
    segredosMestre: criada.segredosMestre,
    tags: criada.tags ?? [],
    destaque: criada.destaque,
    visivelJogadores: criada.visivelJogadores,
    metadados: criada.metadados ?? {},
    statsCombate: criada.statsCombate ?? null,
    createdAt: isoString(criada.createdAt),
    updatedAt: isoString(criada.updatedAt),
  };
}

export async function excluirEntidade(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.entidades = store.entidades.filter((e) => e.id !== id);
    store.relacoes = store.relacoes.filter(
      (r) => r.origemId !== id && r.destinoId !== id
    );
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterEntidades).where(eq(masterEntidades.id, id));
}

export async function salvarRelacao(
  payload: Partial<RelacaoEntidade> & {
    campanhaId: string;
    origemId: string;
    destinoId: string;
    rotulo: string;
  }
): Promise<RelacaoEntidade> {
  const agora = new Date().toISOString();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const nova: RelacaoEntidade = {
      id: payload.id || randomUUID(),
      campanhaId: payload.campanhaId,
      origemId: payload.origemId,
      destinoId: payload.destinoId,
      rotulo: payload.rotulo.trim(),
      natureza: payload.natureza ?? "segredo",
      segredoMestre:
        payload.segredoMestre !== undefined ? payload.segredoMestre : true,
      notas: payload.notas ?? "",
      createdAt: agora,
    };
    const idx = store.relacoes.findIndex((r) => r.id === nova.id);
    if (idx >= 0) store.relacoes[idx] = nova;
    else store.relacoes.push(nova);
    await salvarLocalStore(store);
    return nova;
  }

  await garantirTabelasMaster();
  const db = getDb();
  const [criada] = await db
    .insert(masterRelacoes)
    .values({
      campanhaId: payload.campanhaId,
      origemId: payload.origemId,
      destinoId: payload.destinoId,
      rotulo: payload.rotulo.trim(),
      natureza: payload.natureza ?? "segredo",
      segredoMestre:
        payload.segredoMestre !== undefined ? payload.segredoMestre : true,
      notas: payload.notas ?? "",
    })
    .returning();

  return {
    id: criada.id,
    campanhaId: criada.campanhaId,
    origemId: criada.origemId,
    destinoId: criada.destinoId,
    rotulo: criada.rotulo,
    natureza: criada.natureza,
    segredoMestre: criada.segredoMestre,
    notas: criada.notas,
    createdAt: isoString(criada.createdAt),
  };
}

export async function excluirRelacao(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.relacoes = store.relacoes.filter((r) => r.id !== id);
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterRelacoes).where(eq(masterRelacoes.id, id));
}

// ============================================================================
// CRUD DE ALVOS / DOSSIÊS DE CAÇADA (QUARRY)
// ============================================================================

export async function salvarAlvo(
  payload: Partial<AlvoMaster> & { campanhaId: string; nome: string }
): Promise<AlvoMaster> {
  const agora = new Date().toISOString();
  const idAlvo = payload.id || randomUUID();
  const stats = payload.statsCombate
    ? { ...payload.statsCombate, id: idAlvo, nome: payload.nome.trim() }
    : statsCombatePadrao(payload.nome.trim(), idAlvo);

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const idx = store.alvos.findIndex((a) => a.id === idAlvo);
    if (idx !== -1) {
      const atual = store.alvos[idx];
      const atualizado: AlvoMaster = {
        ...atual,
        ...payload,
        id: atual.id,
        nome: payload.nome.trim(),
        statsCombate: stats,
        updatedAt: agora,
      };
      store.alvos[idx] = atualizado;
      await salvarLocalStore(store);
      return atualizado;
    }

    const novo: AlvoMaster = {
      id: idAlvo,
      campanhaId: payload.campanhaId,
      nome: payload.nome.trim(),
      codinome: payload.codinome ?? "",
      natureza: payload.natureza ?? "Anomalia do Cenário",
      status: payload.status ?? "investigando",
      nivelPerigo: payload.nivelPerigo ?? 3,
      localPrincipalId: payload.localPrincipalId ?? null,
      rumoresIniciais: payload.rumoresIniciais ?? "",
      anatomiaPoderes: payload.anatomiaPoderes ?? "",
      fraquezasVulnerabilidades: payload.fraquezasVulnerabilidades ?? "",
      padraoHabitos: payload.padraoHabitos ?? "",
      origemLore: payload.origemLore ?? "",
      relogioAmeaca: payload.relogioAmeaca ?? {
        titulo: "Escalada da Ameaça",
        atual: 0,
        total: 6,
        consequencia: "",
      },
      pistas: payload.pistas ?? [],
      statsCombate: stats,
      sincronizadoEscudo: Boolean(payload.sincronizadoEscudo),
      createdAt: agora,
      updatedAt: agora,
    };
    store.alvos.unshift(novo);
    await salvarLocalStore(store);
    return novo;
  }

  await garantirTabelasMaster();
  const db = getDb();

  if (payload.id) {
    const [existente] = await db
      .select()
      .from(masterAlvos)
      .where(eq(masterAlvos.id, payload.id))
      .limit(1);

    if (existente) {
      const [atualizado] = await db
        .update(masterAlvos)
        .set({
          nome: payload.nome.trim(),
          codinome: payload.codinome ?? existente.codinome,
          natureza: payload.natureza ?? existente.natureza,
          status: payload.status ?? existente.status,
          nivelPerigo: payload.nivelPerigo ?? existente.nivelPerigo,
          localPrincipalId:
            payload.localPrincipalId !== undefined
              ? payload.localPrincipalId
              : existente.localPrincipalId,
          rumoresIniciais: payload.rumoresIniciais ?? existente.rumoresIniciais,
          anatomiaPoderes: payload.anatomiaPoderes ?? existente.anatomiaPoderes,
          fraquezasVulnerabilidades:
            payload.fraquezasVulnerabilidades ??
            existente.fraquezasVulnerabilidades,
          padraoHabitos: payload.padraoHabitos ?? existente.padraoHabitos,
          origemLore: payload.origemLore ?? existente.origemLore,
          relogioAmeaca: payload.relogioAmeaca ?? existente.relogioAmeaca,
          pistas: payload.pistas ?? existente.pistas,
          statsCombate: payload.statsCombate
            ? { ...payload.statsCombate, id: existente.id, nome: payload.nome.trim() }
            : existente.statsCombate,
          sincronizadoEscudo:
            payload.sincronizadoEscudo !== undefined
              ? payload.sincronizadoEscudo
              : existente.sincronizadoEscudo,
          updatedAt: new Date(),
        })
        .where(eq(masterAlvos.id, payload.id))
        .returning();

      return {
        id: atualizado.id,
        campanhaId: atualizado.campanhaId,
        nome: atualizado.nome,
        codinome: atualizado.codinome,
        natureza: atualizado.natureza,
        status: atualizado.status,
        nivelPerigo: atualizado.nivelPerigo,
        localPrincipalId: atualizado.localPrincipalId ?? null,
        rumoresIniciais: atualizado.rumoresIniciais,
        anatomiaPoderes: atualizado.anatomiaPoderes,
        fraquezasVulnerabilidades: atualizado.fraquezasVulnerabilidades,
        padraoHabitos: atualizado.padraoHabitos,
        origemLore: atualizado.origemLore,
        relogioAmeaca: atualizado.relogioAmeaca,
        pistas: atualizado.pistas ?? [],
        statsCombate: atualizado.statsCombate,
        sincronizadoEscudo: atualizado.sincronizadoEscudo,
        createdAt: isoString(atualizado.createdAt),
        updatedAt: isoString(atualizado.updatedAt),
      };
    }
  }

  const [criado] = await db
    .insert(masterAlvos)
    .values({
      id: idAlvo,
      campanhaId: payload.campanhaId,
      nome: payload.nome.trim(),
      codinome: payload.codinome ?? "",
      natureza: payload.natureza ?? "Anomalia do Cenário",
      status: payload.status ?? "investigando",
      nivelPerigo: payload.nivelPerigo ?? 3,
      localPrincipalId: payload.localPrincipalId ?? null,
      rumoresIniciais: payload.rumoresIniciais ?? "",
      anatomiaPoderes: payload.anatomiaPoderes ?? "",
      fraquezasVulnerabilidades: payload.fraquezasVulnerabilidades ?? "",
      padraoHabitos: payload.padraoHabitos ?? "",
      origemLore: payload.origemLore ?? "",
      relogioAmeaca: payload.relogioAmeaca ?? {
        titulo: "Escalada da Ameaça",
        atual: 0,
        total: 6,
        consequencia: "",
      },
      pistas: payload.pistas ?? [],
      statsCombate: stats,
      sincronizadoEscudo: false,
    })
    .returning();

  return {
    id: criado.id,
    campanhaId: criado.campanhaId,
    nome: criado.nome,
    codinome: criado.codinome,
    natureza: criado.natureza,
    status: criado.status,
    nivelPerigo: criado.nivelPerigo,
    localPrincipalId: criado.localPrincipalId ?? null,
    rumoresIniciais: criado.rumoresIniciais,
    anatomiaPoderes: criado.anatomiaPoderes,
    fraquezasVulnerabilidades: criado.fraquezasVulnerabilidades,
    padraoHabitos: criado.padraoHabitos,
    origemLore: criado.origemLore,
    relogioAmeaca: criado.relogioAmeaca,
    pistas: criado.pistas ?? [],
    statsCombate: criado.statsCombate,
    sincronizadoEscudo: criado.sincronizadoEscudo,
    createdAt: isoString(criado.createdAt),
    updatedAt: isoString(criado.updatedAt),
  };
}

export async function excluirAlvo(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.alvos = store.alvos.filter((a) => a.id !== id);
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterAlvos).where(eq(masterAlvos.id, id));
}

// ============================================================================
// CRUD DE SESSÕES & LINHA DO TEMPO
// ============================================================================

export async function salvarSessao(
  payload: Partial<SessaoMaster> & { campanhaId: string; titulo: string }
): Promise<SessaoMaster> {
  const agora = new Date().toISOString();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    if (payload.id) {
      const idx = store.sessoes.findIndex((s) => s.id === payload.id);
      if (idx !== -1) {
        const atual = store.sessoes[idx];
        const editada: SessaoMaster = {
          ...atual,
          ...payload,
          id: atual.id,
          titulo: payload.titulo.trim(),
          updatedAt: agora,
        };
        store.sessoes[idx] = editada;
        await salvarLocalStore(store);
        return editada;
      }
    }

    const proxNumero =
      store.sessoes
        .filter((s) => s.campanhaId === payload.campanhaId)
        .reduce((m, s) => Math.max(m, s.numero), 0) + 1;

    const nova: SessaoMaster = {
      id: payload.id || randomUUID(),
      campanhaId: payload.campanhaId,
      numero: payload.numero ?? proxNumero,
      titulo: payload.titulo.trim(),
      dataPrevista: payload.dataPrevista ?? "",
      status: payload.status ?? "rascunho",
      subgrupoId: payload.subgrupoId ?? null,
      alvoFocoId: payload.alvoFocoId ?? null,
      objetivoSessao: payload.objetivoSessao ?? "",
      recapAnterior: payload.recapAnterior ?? "",
      aberturaForte: payload.aberturaForte ?? "",
      cenas: payload.cenas ?? [],
      segredosPistas: payload.segredosPistas ?? [],
      npcsIds: payload.npcsIds ?? [],
      locaisIds: payload.locaisIds ?? [],
      notasAoVivo: payload.notasAoVivo ?? "",
      resumoPosSessao: payload.resumoPosSessao ?? "",
      createdAt: agora,
      updatedAt: agora,
    };
    store.sessoes.push(nova);
    await salvarLocalStore(store);
    return nova;
  }

  await garantirTabelasMaster();
  const db = getDb();

  if (payload.id) {
    const [existente] = await db
      .select()
      .from(masterSessoes)
      .where(eq(masterSessoes.id, payload.id))
      .limit(1);

    if (existente) {
      const [atualizada] = await db
        .update(masterSessoes)
        .set({
          numero: payload.numero ?? existente.numero,
          titulo: payload.titulo.trim(),
          dataPrevista: payload.dataPrevista ?? existente.dataPrevista,
          status: payload.status ?? existente.status,
          subgrupoId:
            payload.subgrupoId !== undefined
              ? payload.subgrupoId
              : existente.subgrupoId,
          alvoFocoId:
            payload.alvoFocoId !== undefined
              ? payload.alvoFocoId
              : existente.alvoFocoId,
          objetivoSessao: payload.objetivoSessao ?? existente.objetivoSessao,
          recapAnterior: payload.recapAnterior ?? existente.recapAnterior,
          aberturaForte: payload.aberturaForte ?? existente.aberturaForte,
          cenas: payload.cenas ?? existente.cenas,
          segredosPistas: payload.segredosPistas ?? existente.segredosPistas,
          npcsIds: payload.npcsIds ?? existente.npcsIds,
          locaisIds: payload.locaisIds ?? existente.locaisIds,
          notasAoVivo: payload.notasAoVivo ?? existente.notasAoVivo,
          resumoPosSessao: payload.resumoPosSessao ?? existente.resumoPosSessao,
          updatedAt: new Date(),
        })
        .where(eq(masterSessoes.id, payload.id))
        .returning();

      return {
        id: atualizada.id,
        campanhaId: atualizada.campanhaId,
        numero: atualizada.numero,
        titulo: atualizada.titulo,
        dataPrevista: atualizada.dataPrevista,
        status: atualizada.status,
        subgrupoId: atualizada.subgrupoId ?? null,
        alvoFocoId: atualizada.alvoFocoId ?? null,
        objetivoSessao: atualizada.objetivoSessao,
        recapAnterior: atualizada.recapAnterior,
        aberturaForte: atualizada.aberturaForte,
        cenas: atualizada.cenas ?? [],
        segredosPistas: atualizada.segredosPistas ?? [],
        npcsIds: atualizada.npcsIds ?? [],
        locaisIds: atualizada.locaisIds ?? [],
        notasAoVivo: atualizada.notasAoVivo,
        resumoPosSessao: atualizada.resumoPosSessao,
        createdAt: isoString(atualizada.createdAt),
        updatedAt: isoString(atualizada.updatedAt),
      };
    }
  }

  const existentesCampanha = await db
    .select({ numero: masterSessoes.numero })
    .from(masterSessoes)
    .where(eq(masterSessoes.campanhaId, payload.campanhaId));
  const proxNumero =
    existentesCampanha.reduce((m, s) => Math.max(m, s.numero), 0) + 1;

  const [criada] = await db
    .insert(masterSessoes)
    .values({
      campanhaId: payload.campanhaId,
      numero: payload.numero ?? proxNumero,
      titulo: payload.titulo.trim(),
      dataPrevista: payload.dataPrevista ?? "",
      status: payload.status ?? "rascunho",
      subgrupoId: payload.subgrupoId ?? null,
      alvoFocoId: payload.alvoFocoId ?? null,
      objetivoSessao: payload.objetivoSessao ?? "",
      recapAnterior: payload.recapAnterior ?? "",
      aberturaForte: payload.aberturaForte ?? "",
      cenas: payload.cenas ?? [],
      segredosPistas: payload.segredosPistas ?? [],
      npcsIds: payload.npcsIds ?? [],
      locaisIds: payload.locaisIds ?? [],
      notasAoVivo: payload.notasAoVivo ?? "",
      resumoPosSessao: payload.resumoPosSessao ?? "",
    })
    .returning();

  return {
    id: criada.id,
    campanhaId: criada.campanhaId,
    numero: criada.numero,
    titulo: criada.titulo,
    dataPrevista: criada.dataPrevista,
    status: criada.status,
    subgrupoId: criada.subgrupoId ?? null,
    alvoFocoId: criada.alvoFocoId ?? null,
    objetivoSessao: criada.objetivoSessao,
    recapAnterior: criada.recapAnterior,
    aberturaForte: criada.aberturaForte,
    cenas: criada.cenas ?? [],
    segredosPistas: criada.segredosPistas ?? [],
    npcsIds: criada.npcsIds ?? [],
    locaisIds: criada.locaisIds ?? [],
    notasAoVivo: criada.notasAoVivo,
    resumoPosSessao: criada.resumoPosSessao,
    createdAt: isoString(criada.createdAt),
    updatedAt: isoString(criada.updatedAt),
  };
}

export async function excluirSessao(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.sessoes = store.sessoes.filter((s) => s.id !== id);
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterSessoes).where(eq(masterSessoes.id, id));
}

export async function salvarMarcoLinhaTempo(
  payload: Partial<MarcoLinhaTempo> & { campanhaId: string; titulo: string }
): Promise<MarcoLinhaTempo> {
  const agora = new Date().toISOString();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    if (payload.id) {
      const idx = store.linhaTempo.findIndex((m) => m.id === payload.id);
      if (idx !== -1) {
        const atual = store.linhaTempo[idx];
        const editado: MarcoLinhaTempo = {
          ...atual,
          ...payload,
          id: atual.id,
          titulo: payload.titulo.trim(),
        };
        store.linhaTempo[idx] = editado;
        await salvarLocalStore(store);
        return editado;
      }
    }
    const proxOrdem =
      store.linhaTempo
        .filter((m) => m.campanhaId === payload.campanhaId)
        .reduce((acc, m) => Math.max(acc, m.ordem), 0) + 1;

    const novo: MarcoLinhaTempo = {
      id: payload.id || randomUUID(),
      campanhaId: payload.campanhaId,
      ordem: payload.ordem ?? proxOrdem,
      dataFiccional: payload.dataFiccional ?? "",
      era: payload.era ?? "campanha_atual",
      titulo: payload.titulo.trim(),
      descricao: payload.descricao ?? "",
      segredoMestre: Boolean(payload.segredoMestre),
      sessaoId: payload.sessaoId ?? null,
      entidadesIds: payload.entidadesIds ?? [],
      createdAt: agora,
    };
    store.linhaTempo.push(novo);
    await salvarLocalStore(store);
    return novo;
  }

  await garantirTabelasMaster();
  const db = getDb();

  if (payload.id) {
    const [existente] = await db
      .select()
      .from(masterLinhaTempo)
      .where(eq(masterLinhaTempo.id, payload.id))
      .limit(1);

    if (existente) {
      const [atualizado] = await db
        .update(masterLinhaTempo)
        .set({
          ordem: payload.ordem ?? existente.ordem,
          dataFiccional: payload.dataFiccional ?? existente.dataFiccional,
          era: payload.era ?? existente.era,
          titulo: payload.titulo.trim(),
          descricao: payload.descricao ?? existente.descricao,
          segredoMestre:
            payload.segredoMestre !== undefined
              ? payload.segredoMestre
              : existente.segredoMestre,
          sessaoId:
            payload.sessaoId !== undefined
              ? payload.sessaoId
              : existente.sessaoId,
          entidadesIds: payload.entidadesIds ?? existente.entidadesIds,
        })
        .where(eq(masterLinhaTempo.id, payload.id))
        .returning();

      return {
        id: atualizado.id,
        campanhaId: atualizado.campanhaId,
        ordem: atualizado.ordem,
        dataFiccional: atualizado.dataFiccional,
        era: atualizado.era,
        titulo: atualizado.titulo,
        descricao: atualizado.descricao,
        segredoMestre: atualizado.segredoMestre,
        sessaoId: atualizado.sessaoId ?? null,
        entidadesIds: atualizado.entidadesIds ?? [],
        createdAt: isoString(atualizado.createdAt),
      };
    }
  }

  const existentes = await db
    .select({ ordem: masterLinhaTempo.ordem })
    .from(masterLinhaTempo)
    .where(eq(masterLinhaTempo.campanhaId, payload.campanhaId));
  const proxOrdem = existentes.reduce((acc, m) => Math.max(acc, m.ordem), 0) + 1;

  const [criado] = await db
    .insert(masterLinhaTempo)
    .values({
      campanhaId: payload.campanhaId,
      ordem: payload.ordem ?? proxOrdem,
      dataFiccional: payload.dataFiccional ?? "",
      era: payload.era ?? "campanha_atual",
      titulo: payload.titulo.trim(),
      descricao: payload.descricao ?? "",
      segredoMestre: Boolean(payload.segredoMestre),
      sessaoId: payload.sessaoId ?? null,
      entidadesIds: payload.entidadesIds ?? [],
    })
    .returning();

  return {
    id: criado.id,
    campanhaId: criado.campanhaId,
    ordem: criado.ordem,
    dataFiccional: criado.dataFiccional,
    era: criado.era,
    titulo: criado.titulo,
    descricao: criado.descricao,
    segredoMestre: criado.segredoMestre,
    sessaoId: criado.sessaoId ?? null,
    entidadesIds: criado.entidadesIds ?? [],
    createdAt: isoString(criado.createdAt),
  };
}

export async function excluirMarcoLinhaTempo(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.linhaTempo = store.linhaTempo.filter((m) => m.id !== id);
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db.delete(masterLinhaTempo).where(eq(masterLinhaTempo.id, id));
}

// ============================================================================
// INTEGRAÇÃO BIDIRECIONAL COM CACADOR-FICHAS (CÉLULA, ESCUDO E FICHAS)
// ============================================================================

export async function atualizarSubgrupo(
  subgrupoId: string,
  patch: {
    nome?: string;
    desespero?: number;
    perigo?: number;
    ficha_ids?: string[];
  }
): Promise<SubgrupoCronica> {
  const clamp = (v: number) => Math.max(0, Math.min(10, Math.round(v)));

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const idx = store.subgrupos.findIndex((s) => s.id === subgrupoId);
    if (idx === -1) throw new Error("Célula/Subgrupo não encontrado.");
    const atual = store.subgrupos[idx];
    const editado: SubgrupoCronica = {
      ...atual,
      ...(patch.nome !== undefined ? { nome: patch.nome.trim() } : {}),
      ...(patch.desespero !== undefined
        ? { desespero: clamp(patch.desespero) }
        : {}),
      ...(patch.perigo !== undefined ? { perigo: clamp(patch.perigo) } : {}),
      ...(patch.ficha_ids !== undefined ? { ficha_ids: patch.ficha_ids } : {}),
      updated_at: new Date().toISOString(),
    };
    store.subgrupos[idx] = editado;
    await salvarLocalStore(store);
    return editado;
  }

  const db = getDb();
  const [atualizado] = await db
    .update(cronicaSubgrupos)
    .set({
      ...(patch.nome !== undefined ? { nome: patch.nome.trim() } : {}),
      ...(patch.desespero !== undefined
        ? { desespero: clamp(patch.desespero) }
        : {}),
      ...(patch.perigo !== undefined ? { perigo: clamp(patch.perigo) } : {}),
      ...(patch.ficha_ids !== undefined ? { fichaIds: patch.ficha_ids } : {}),
      updatedAt: new Date(),
    })
    .where(eq(cronicaSubgrupos.id, subgrupoId))
    .returning();

  if (!atualizado) throw new Error("Célula/Subgrupo não encontrado.");

  return {
    id: atualizado.id,
    nome: atualizado.nome,
    ficha_ids: atualizado.fichaIds ?? [],
    desespero: atualizado.desespero,
    perigo: atualizado.perigo,
    updated_at: isoString(atualizado.updatedAt),
  };
}

export async function criarSubgrupo(dados: {
  nome: string;
  desespero?: number;
  perigo?: number;
  ficha_ids?: string[];
}): Promise<SubgrupoCronica> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const novo: SubgrupoCronica = {
      id: randomUUID(),
      nome: dados.nome.trim(),
      desespero: dados.desespero ?? 0,
      perigo: dados.perigo ?? 0,
      ficha_ids: dados.ficha_ids ?? [],
      updated_at: new Date().toISOString(),
    };
    store.subgrupos.unshift(novo);
    await salvarLocalStore(store);
    return novo;
  }

  const db = getDb();
  const [criado] = await db
    .insert(cronicaSubgrupos)
    .values({
      nome: dados.nome.trim(),
      desespero: dados.desespero ?? 0,
      perigo: dados.perigo ?? 0,
      fichaIds: dados.ficha_ids ?? [],
    })
    .returning();

  return {
    id: criado.id,
    nome: criado.nome,
    ficha_ids: criado.fichaIds ?? [],
    desespero: criado.desespero,
    perigo: criado.perigo,
    updated_at: isoString(criado.updatedAt),
  };
}

/**
 * Envia/Atualiza as estatísticas de combate de um Alvo (Quarry) diretamente
 * na lista de Ameaças do Escudo do Mestre do cacador-fichas!
 */
export async function sincronizarAlvoNoEscudo(alvoId: string): Promise<{
  ameacasTotal: number;
}> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const alvo = store.alvos.find((a) => a.id === alvoId);
    if (!alvo) throw new Error("Alvo não encontrado.");

    const ameaca: AmeacaCronica = {
      ...alvo.statsCombate,
      id: alvo.id,
      nome: alvo.nome,
      poderes: alvo.statsCombate.poderes || alvo.anatomiaPoderes,
      fraquezas: alvo.statsCombate.fraquezas || alvo.fraquezasVulnerabilidades,
    };

    const idx = store.escudo.ameacas.findIndex((x) => x.id === alvo.id);
    if (idx >= 0) store.escudo.ameacas[idx] = ameaca;
    else store.escudo.ameacas.unshift(ameaca);

    alvo.sincronizadoEscudo = true;
    await salvarLocalStore(store);
    return { ameacasTotal: store.escudo.ameacas.length };
  }

  await garantirTabelasMaster();
  const db = getDb();
  const [alvo] = await db
    .select()
    .from(masterAlvos)
    .where(eq(masterAlvos.id, alvoId))
    .limit(1);

  if (!alvo) throw new Error("Alvo não encontrado.");

  const ameaca: AmeacaCronica = {
    ...alvo.statsCombate,
    id: alvo.id,
    nome: alvo.nome,
    poderes: alvo.statsCombate.poderes || alvo.anatomiaPoderes,
    fraquezas: alvo.statsCombate.fraquezas || alvo.fraquezasVulnerabilidades,
  };

  const [escudoAtual] = await db
    .select()
    .from(escudoMestre)
    .where(eq(escudoMestre.id, 1))
    .limit(1);

  const listaAtual = Array.isArray(escudoAtual?.ameacas)
    ? [...escudoAtual.ameacas]
    : [];
  const idx = listaAtual.findIndex(
    (x) => x.id === alvo.id || x.nome.toLowerCase() === alvo.nome.toLowerCase()
  );
  if (idx >= 0) listaAtual[idx] = ameaca;
  else listaAtual.unshift(ameaca);

  await db
    .insert(escudoMestre)
    .values({
      id: 1,
      mestreEmail: obterEmailAdmin(),
      ameacas: listaAtual,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: escudoMestre.id,
      set: {
        ameacas: listaAtual,
        updatedAt: new Date(),
      },
    });

  await db
    .update(masterAlvos)
    .set({ sincronizadoEscudo: true, updatedAt: new Date() })
    .where(eq(masterAlvos.id, alvo.id));

  return { ameacasTotal: listaAtual.length };
}

/**
 * Publica nas fichas dos caçadores de uma Célula apenas o nome/codinome da Presa
 * e as Pistas marcadas como DESCOBERTAS (sem vazar segredos ocultos do Mestre!).
 */
export async function publicarCacadaNasFichas(
  alvoId: string,
  subgrupoId: string
): Promise<{ fichasAtualizadas: number }> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const alvo = store.alvos.find((a) => a.id === alvoId);
    const subgrupo = store.subgrupos.find((s) => s.id === subgrupoId);
    if (!alvo || !subgrupo) {
      throw new Error("Alvo ou célula não encontrados.");
    }
    const localNome =
      store.entidades.find((e) => e.id === alvo.localPrincipalId)?.nome || "";
    const pistasTexto = alvo.pistas
      .filter((p) => p.descoberta)
      .map((p) => `• ${p.titulo}: ${p.descricao}`)
      .join("\n");

    let count = 0;
    for (const ficha of store.fichas) {
      if (subgrupo.ficha_ids.includes(ficha.id)) {
        ficha.dados.cacada = {
          ...ficha.dados.cacada,
          presa: alvo.codinome ? `${alvo.codinome} (${alvo.nome})` : alvo.nome,
          local: localNome || ficha.dados.cacada?.local || "",
          pistas: pistasTexto,
        };
        ficha.updated_at = new Date().toISOString();
        count += 1;
      }
    }
    await salvarLocalStore(store);
    return { fichasAtualizadas: count };
  }

  await garantirTabelasMaster();
  const db = getDb();
  const [alvo] = await db
    .select()
    .from(masterAlvos)
    .where(eq(masterAlvos.id, alvoId))
    .limit(1);
  const [subgrupo] = await db
    .select()
    .from(cronicaSubgrupos)
    .where(eq(cronicaSubgrupos.id, subgrupoId))
    .limit(1);

  if (!alvo || !subgrupo) {
    throw new Error("Alvo ou célula não encontrados.");
  }

  let localNome = "";
  if (alvo.localPrincipalId) {
    const [loc] = await db
      .select({ nome: masterEntidades.nome })
      .from(masterEntidades)
      .where(eq(masterEntidades.id, alvo.localPrincipalId))
      .limit(1);
    localNome = loc?.nome ?? "";
  }

  const pistasDescobertas = (alvo.pistas ?? [])
    .filter((p) => p.descoberta)
    .map((p) => `• ${p.titulo}: ${p.descricao}`)
    .join("\n");

  const ids = subgrupo.fichaIds ?? [];
  if (ids.length === 0) return { fichasAtualizadas: 0 };

  const fichasAlvo = await db
    .select()
    .from(fichas)
    .where(inArray(fichas.id, ids));

  for (const f of fichasAlvo) {
    const novosDados: FichaDados = {
      ...f.dados,
      cacada: {
        ...(f.dados.cacada ?? {
          presa: "",
          local: "",
          pistas: "",
          consequencias: "",
        }),
        presa: alvo.codinome || alvo.nome,
        local: localNome || f.dados.cacada?.local || "",
        pistas: pistasDescobertas,
      },
    };
    await db
      .update(fichas)
      .set({ dados: novosDados, updatedAt: new Date() })
      .where(eq(fichas.id, f.id));
  }

  return { fichasAtualizadas: fichasAlvo.length };
}

/**
 * Lê os Pilares (Touchstones) cadastrados nas fichas dos jogadores e os importa
 * automaticamente como entidades do tipo 'pilar' na Wiki de Worldbuilding!
 */
export async function importarPilaresDasFichas(
  campanhaId: string,
  subgrupoId?: string | null
): Promise<{ criados: number }> {
  const workspace = await carregarWorkspace(campanhaId);
  const nomesExistentes = new Set(
    workspace.entidades.map((e) => e.nome.trim().toLowerCase())
  );

  let fichasCandidatas = workspace.fichas;
  if (subgrupoId) {
    const sg = workspace.subgrupos.find((s) => s.id === subgrupoId);
    if (sg && sg.ficha_ids.length > 0) {
      fichasCandidatas = workspace.fichas.filter((f) =>
        sg.ficha_ids.includes(f.id)
      );
    }
  }

  let criados = 0;
  for (const ficha of fichasCandidatas) {
    const nomeCacador =
      ficha.dados?.identidade?.nome?.trim() || ficha.nome || "Caçador";
    const pilares = Array.isArray(ficha.dados?.pilares)
      ? ficha.dados.pilares
      : [];

    for (const pilarRaw of pilares) {
      const texto = pilarRaw?.trim();
      if (!texto) continue;
      const nomeLimpo = texto.split("(")[0]?.trim() || texto;
      if (nomesExistentes.has(nomeLimpo.toLowerCase())) continue;

      await salvarEntidade({
        campanhaId,
        tipo: "pilar",
        nome: nomeLimpo,
        subtitulo: `Pilar de ${nomeCacador}`,
        resumo: texto,
        descricaoPublica: `Vínculo humano (Touchstone) registrado na ficha de ${nomeCacador}.`,
        segredosMestre: "",
        tags: ["pilar", "importado-da-ficha"],
        destaque: false,
        visivelJogadores: true,
        metadados: {
          aliadoOuRival: "aliado",
          statusVital: "vivo",
          cacadorPilarNome: nomeCacador,
          fichaVinculadaId: ficha.id,
        },
      });

      nomesExistentes.add(nomeLimpo.toLowerCase());
      criados += 1;
    }
  }

  return { criados };
}

export async function atualizarEscudoRapido(patch: {
  notas?: string;
  turno?: number;
  iniciativa?: ItemIniciativa[];
  iniciativa_visibilidade?: VisibilidadeIniciativa;
  iniciativa_definida?: boolean;
}): Promise<EscudoSincronizadoResumo> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.escudo = {
      ...store.escudo,
      ...(patch.notas !== undefined ? { notas: patch.notas } : {}),
      ...(patch.turno !== undefined ? { turno: patch.turno } : {}),
      ...(patch.iniciativa !== undefined
        ? { iniciativa: patch.iniciativa }
        : {}),
      ...(patch.iniciativa_visibilidade !== undefined
        ? { iniciativa_visibilidade: patch.iniciativa_visibilidade }
        : {}),
      ...(patch.iniciativa_definida !== undefined
        ? { iniciativa_definida: patch.iniciativa_definida }
        : {}),
    };
    await salvarLocalStore(store);
    return store.escudo;
  }

  const db = getDb();
  const [atual] = await db
    .select()
    .from(escudoMestre)
    .where(eq(escudoMestre.id, 1))
    .limit(1);

  const novoNotas = patch.notas ?? atual?.notas ?? "";
  const novoTurno = patch.turno ?? atual?.turno ?? 0;
  const novaIniciativa = patch.iniciativa ?? atual?.iniciativa ?? [];
  const novaVis =
    patch.iniciativa_visibilidade ??
    normalizarVisibilidade(atual?.iniciativaVisibilidade);
  const novaDef =
    patch.iniciativa_definida ?? Boolean(atual?.iniciativaDefinida);

  const [salvo] = await db
    .insert(escudoMestre)
    .values({
      id: 1,
      mestreEmail: obterEmailAdmin(),
      notas: novoNotas,
      turno: novoTurno,
      iniciativa: novaIniciativa,
      iniciativaVisibilidade: novaVis,
      iniciativaDefinida: novaDef,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: escudoMestre.id,
      set: {
        notas: novoNotas,
        turno: novoTurno,
        iniciativa: novaIniciativa,
        iniciativaVisibilidade: novaVis,
        iniciativaDefinida: novaDef,
        updatedAt: new Date(),
      },
    })
    .returning();

  return {
    ficha_ids: salvo.fichaIds ?? [],
    notas: salvo.notas ?? "",
    iniciativa: salvo.iniciativa ?? [],
    turno: salvo.turno ?? 0,
    iniciativa_visibilidade: normalizarVisibilidade(salvo.iniciativaVisibilidade),
    iniciativa_definida: Boolean(salvo.iniciativaDefinida),
    ameacas: Array.isArray(salvo.ameacas) ? salvo.ameacas : [],
  };
}

export async function importarFichaJson(
  dadosFicha: FichaDados
): Promise<FichaResumoOnline> {
  const agora = new Date().toISOString();
  const nome =
    dadosFicha?.identidade?.nome?.trim() || "Caçador Importado";

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    const nova: FichaResumoOnline = {
      id: randomUUID(),
      nome,
      owner_email: obterEmailAdmin(),
      created_at: agora,
      updated_at: agora,
      dados: dadosFicha,
    };
    store.fichas.unshift(nova);
    if (store.subgrupos[0]) {
      store.subgrupos[0].ficha_ids.push(nova.id);
    }
    await salvarLocalStore(store);
    return nova;
  }

  const db = getDb();
  const [criada] = await db
    .insert(fichas)
    .values({
      ownerEmail: obterEmailAdmin(),
      nome,
      dados: dadosFicha,
    })
    .returning();

  return {
    id: criada.id,
    nome: criada.nome,
    owner_email: criada.ownerEmail,
    created_at: isoString(criada.createdAt),
    updated_at: isoString(criada.updatedAt),
    dados: criada.dados,
  };
}

// ============================================================================
// CRUD DE QUADROS DE INVESTIGAÇÃO / MURAL DE PISTAS COMPARTILHADO
// ============================================================================

export async function salvarQuadroInvestigacao(
  payload: Partial<QuadroInvestigacao> & { titulo: string }
): Promise<QuadroInvestigacao> {
  const agora = new Date().toISOString();

  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    if (payload.id) {
      const idx = store.quadrosInvestigacao.findIndex((q) => q.id === payload.id);
      if (idx !== -1) {
        const atual = store.quadrosInvestigacao[idx];
        const editado: QuadroInvestigacao = {
          ...atual,
          ...payload,
          id: atual.id,
          titulo: payload.titulo.trim(),
          updatedAt: agora,
        };
        store.quadrosInvestigacao[idx] = editado;
        await salvarLocalStore(store);
        return editado;
      }
    }

    const novo: QuadroInvestigacao = {
      id: payload.id || randomUUID(),
      campanhaId: payload.campanhaId ?? null,
      subgrupoId: payload.subgrupoId ?? null,
      subgrupoNome: payload.subgrupoNome ?? "",
      titulo: payload.titulo.trim(),
      descricao: payload.descricao ?? "",
      visivelJogadores:
        payload.visivelJogadores !== undefined ? payload.visivelJogadores : true,
      permitirEdicaoJogadores:
        payload.permitirEdicaoJogadores !== undefined
          ? payload.permitirEdicaoJogadores
          : true,
      nodos: payload.nodos ?? [],
      conexoes: payload.conexoes ?? [],
      createdAt: agora,
      updatedAt: agora,
    };
    store.quadrosInvestigacao.unshift(novo);
    await salvarLocalStore(store);
    return novo;
  }

  await garantirTabelasMaster();
  const db = getDb();

  let subgrupoNome = payload.subgrupoNome ?? "";
  if (payload.subgrupoId) {
    const [sg] = await db
      .select({ nome: cronicaSubgrupos.nome })
      .from(cronicaSubgrupos)
      .where(eq(cronicaSubgrupos.id, payload.subgrupoId))
      .limit(1);
    if (sg) subgrupoNome = sg.nome;
  }

  if (payload.id) {
    const [existente] = await db
      .select()
      .from(masterQuadrosInvestigacao)
      .where(eq(masterQuadrosInvestigacao.id, payload.id))
      .limit(1);

    if (existente) {
      const [atualizado] = await db
        .update(masterQuadrosInvestigacao)
        .set({
          campanhaId:
            payload.campanhaId !== undefined
              ? payload.campanhaId
              : existente.campanhaId,
          subgrupoId:
            payload.subgrupoId !== undefined
              ? payload.subgrupoId
              : existente.subgrupoId,
          subgrupoNome:
            payload.subgrupoId !== undefined
              ? subgrupoNome
              : existente.subgrupoNome,
          titulo: payload.titulo.trim(),
          descricao: payload.descricao ?? existente.descricao,
          visivelJogadores:
            payload.visivelJogadores !== undefined
              ? payload.visivelJogadores
              : existente.visivelJogadores,
          permitirEdicaoJogadores:
            payload.permitirEdicaoJogadores !== undefined
              ? payload.permitirEdicaoJogadores
              : existente.permitirEdicaoJogadores,
          nodos: payload.nodos ?? existente.nodos,
          conexoes: payload.conexoes ?? existente.conexoes,
          updatedAt: new Date(),
        })
        .where(eq(masterQuadrosInvestigacao.id, payload.id))
        .returning();

      return {
        id: atualizado.id,
        campanhaId: atualizado.campanhaId ?? null,
        subgrupoId: atualizado.subgrupoId ?? null,
        subgrupoNome: atualizado.subgrupoNome,
        titulo: atualizado.titulo,
        descricao: atualizado.descricao,
        visivelJogadores: atualizado.visivelJogadores,
        permitirEdicaoJogadores: atualizado.permitirEdicaoJogadores,
        nodos: atualizado.nodos ?? [],
        conexoes: atualizado.conexoes ?? [],
        createdAt: isoString(atualizado.createdAt),
        updatedAt: isoString(atualizado.updatedAt),
      };
    }
  }

  const [criado] = await db
    .insert(masterQuadrosInvestigacao)
    .values({
      campanhaId: payload.campanhaId ?? null,
      subgrupoId: payload.subgrupoId ?? null,
      subgrupoNome,
      titulo: payload.titulo.trim(),
      descricao: payload.descricao ?? "",
      visivelJogadores:
        payload.visivelJogadores !== undefined ? payload.visivelJogadores : true,
      permitirEdicaoJogadores:
        payload.permitirEdicaoJogadores !== undefined
          ? payload.permitirEdicaoJogadores
          : true,
      nodos: payload.nodos ?? [],
      conexoes: payload.conexoes ?? [],
    })
    .returning();

  return {
    id: criado.id,
    campanhaId: criado.campanhaId ?? null,
    subgrupoId: criado.subgrupoId ?? null,
    subgrupoNome: criado.subgrupoNome,
    titulo: criado.titulo,
    descricao: criado.descricao,
    visivelJogadores: criado.visivelJogadores,
    permitirEdicaoJogadores: criado.permitirEdicaoJogadores,
    nodos: criado.nodos ?? [],
    conexoes: criado.conexoes ?? [],
    createdAt: isoString(criado.createdAt),
    updatedAt: isoString(criado.updatedAt),
  };
}

export async function excluirQuadroInvestigacao(id: string): Promise<void> {
  if (!temBancoConfigurado()) {
    const store = await lerLocalStore();
    store.quadrosInvestigacao = store.quadrosInvestigacao.filter(
      (q) => q.id !== id
    );
    await salvarLocalStore(store);
    return;
  }

  await garantirTabelasMaster();
  const db = getDb();
  await db
    .delete(masterQuadrosInvestigacao)
    .where(eq(masterQuadrosInvestigacao.id, id));
}
