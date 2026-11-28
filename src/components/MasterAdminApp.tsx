"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Compass,
  Crosshair,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  LogIn,
  LogOut,
  Network,
  RefreshCw,
  Search,
  Target,
  Users,
  X,
} from "lucide-react";
import { PainelAlvosQuarry } from "@/components/PainelAlvosQuarry";
import { PainelCelulaIntegracao } from "@/components/PainelCelulaIntegracao";
import { PainelInvestigacaoMestre } from "@/components/PainelInvestigacaoMestre";
import { PainelSessoesECockpit } from "@/components/PainelSessoesECockpit";
import { PainelVisaoGeralECenario } from "@/components/PainelVisaoGeralECenario";
import { PainelWorldbuilding } from "@/components/PainelWorldbuilding";
import type { FichaDados } from "@/types/ficha";
import type {
  AlvoMaster,
  CampanhaMaster,
  EntidadeMaster,
  MarcoLinhaTempo,
  QuadroInvestigacao,
  RelacaoEntidade,
  SessaoMaster,
  TipoEntidade,
  WorkspacePayload,
} from "@/types/master";

type AbaId =
  | "visao"
  | "worldbuilding"
  | "investigacao"
  | "alvos"
  | "sessoes"
  | "celula";

interface UsuarioAuth {
  id: string;
  email: string;
  isAdmin: boolean;
  modoLocal?: boolean;
}

export function MasterAdminApp() {
  const [carregandoAuth, setCarregandoAuth] = useState(true);
  const [usuario, setUsuario] = useState<UsuarioAuth | null>(null);
  const [emailLogin, setEmailLogin] = useState("");
  const [senhaLogin, setSenhaLogin] = useState("");
  const [erroLogin, setErroLogin] = useState("");
  const [entrando, setEntrando] = useState(false);

  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [carregandoWorkspace, setCarregandoWorkspace] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState<AbaId>("visao");
  const [focoId, setFocoId] = useState<string | null>(null);
  const [modoSeguroJogadores, setModoSeguroJogadores] = useState(false);

  // Busca global rápida (Ctrl+K)
  const [modalBuscaAberto, setModalBuscaAberto] = useState(false);
  const [termoBuscaGlobal, setTermoBuscaGlobal] = useState("");

  // Modal Nova Campanha
  const [modalNovaCampanha, setModalNovaCampanha] = useState(false);
  const [novoTituloCampanha, setNovoTituloCampanha] = useState("");
  const [novoSubtituloCampanha, setNovoSubtituloCampanha] = useState("");

  // Toast
  const [toast, setToast] = useState<{
    texto: string;
    tipo: "sucesso" | "erro" | "info";
  } | null>(null);

  const notificar = useCallback(
    (texto: string, tipo: "sucesso" | "erro" | "info" = "sucesso") => {
      setToast({ texto, tipo });
      setTimeout(() => {
        setToast((atual) => (atual?.texto === texto ? null : atual));
      }, 3600);
    },
    []
  );

  const buscarWorkspace = useCallback(
    async (campanhaId?: string) => {
      setCarregandoWorkspace(true);
      try {
        const qs = campanhaId
          ? `?campanhaId=${encodeURIComponent(campanhaId)}`
          : "";
        const res = await fetch(`/api/workspace${qs}`, { cache: "no-store" });
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setUsuario(null);
            return;
          }
          throw new Error("Falha ao carregar dados da crônica.");
        }
        const data = (await res.json()) as WorkspacePayload;
        setWorkspace(data);
      } catch (e) {
        notificar(
          e instanceof Error ? e.message : "Erro ao carregar crônica.",
          "erro"
        );
      } finally {
        setCarregandoWorkspace(false);
      }
    },
    [notificar]
  );

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUsuario(data.user);
          await buscarWorkspace();
        }
      } finally {
        setCarregandoAuth(false);
      }
    })();
  }, [buscarWorkspace]);

  // Atalho de teclado Ctrl+K / Cmd+K para busca global instantânea
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setModalBuscaAberto((v) => !v);
      }
      if (e.key === "Escape") {
        setModalBuscaAberto(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function realizarLogin(e: React.FormEvent) {
    e.preventDefault();
    setErroLogin("");
    setEntrando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailLogin, senha: senhaLogin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErroLogin(data.error || "Falha no login.");
        return;
      }
      setUsuario(data.user);
      await buscarWorkspace();
    } catch {
      setErroLogin("Erro de conexão ao autenticar.");
    } finally {
      setEntrando(false);
    }
  }

  async function realizarLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUsuario(null);
    setWorkspace(null);
  }

  function navegarPara(aba: AbaId, idFoco?: string) {
    setAbaAtiva(aba);
    setFocoId(idFoco ?? null);
    setModalBuscaAberto(false);
  }

  const campanhaAtiva = useMemo(() => {
    if (!workspace) return null;
    return (
      workspace.campanhas.find((c) => c.id === workspace.campanhaAtivaId) ||
      workspace.campanhas[0] ||
      null
    );
  }, [workspace]);

  const resultadosBuscaGlobal = useMemo(() => {
    if (!workspace || !termoBuscaGlobal.trim()) return [];
    const q = termoBuscaGlobal.toLowerCase();
    const itens: {
      id: string;
      aba: AbaId;
      categoria: string;
      titulo: string;
      detalhe: string;
    }[] = [];

    for (const ent of workspace.entidades) {
      if (
        `${ent.nome} ${ent.subtitulo} ${ent.resumo} ${ent.tags.join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        itens.push({
          id: ent.id,
          aba: "worldbuilding",
          categoria: `Wiki · ${ent.tipo.toUpperCase()}`,
          titulo: ent.nome,
          detalhe: ent.subtitulo || ent.resumo,
        });
      }
    }

    for (const alvo of workspace.alvos) {
      if (
        `${alvo.nome} ${alvo.codinome} ${alvo.natureza}`
          .toLowerCase()
          .includes(q)
      ) {
        itens.push({
          id: alvo.id,
          aba: "alvos",
          categoria: "Alvo (Quarry)",
          titulo: alvo.nome,
          detalhe: alvo.natureza,
        });
      }
    }

    for (const ses of workspace.sessoes) {
      if (`${ses.titulo} ${ses.objetivoSessao}`.toLowerCase().includes(q)) {
        itens.push({
          id: ses.id,
          aba: "sessoes",
          categoria: `Sessão #${ses.numero}`,
          titulo: ses.titulo,
          detalhe: ses.objetivoSessao,
        });
      }
    }

    for (const f of workspace.fichas) {
      const nome = f.dados?.identidade?.nome || f.nome;
      if (`${nome} ${f.dados?.cacador?.credo}`.toLowerCase().includes(q)) {
        itens.push({
          id: f.id,
          aba: "celula",
          categoria: "Ficha de Caçador",
          titulo: nome,
          detalhe: `${f.dados?.cacador?.credo || ""} · ${f.dados?.identidade?.jogador || ""}`,
        });
      }
    }

    return itens.slice(0, 14);
  }, [workspace, termoBuscaGlobal]);

  // =========================================================================
  // MUTAÇÕES CONECTADAS À API
  // =========================================================================

  async function handleCriarCampanha() {
    if (!novoTituloCampanha.trim()) return;
    const res = await fetch("/api/campanhas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titulo: novoTituloCampanha.trim(),
        subtitulo: novoSubtituloCampanha.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Erro ao criar campanha", "erro");
      return;
    }
    setNovoTituloCampanha("");
    setNovoSubtituloCampanha("");
    setModalNovaCampanha(false);
    await buscarWorkspace(data.campanha.id);
    notificar("Nova campanha criada!");
  }

  async function handleSalvarCampanha(patch: Partial<CampanhaMaster>) {
    if (!campanhaAtiva) return;
    const res = await fetch("/api/campanhas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: campanhaAtiva.id, ...patch }),
    });
    if (!res.ok) {
      notificar("Erro ao salvar campanha.", "erro");
      return;
    }
    await buscarWorkspace(campanhaAtiva.id);
    notificar("Cenário atualizado!");
  }

  async function handleSalvarEntidade(
    payload: Partial<EntidadeMaster> & {
      campanhaId: string;
      nome: string;
      tipo: TipoEntidade;
    }
  ): Promise<EntidadeMaster> {
    const res = await fetch("/api/entidades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Erro ao salvar entidade.", "erro");
      throw new Error(data.error);
    }
    await buscarWorkspace(campanhaAtiva?.id);
    notificar(`"${data.entidade.nome}" salvo na Wiki!`);
    return data.entidade;
  }

  async function handleExcluirEntidade(id: string) {
    await fetch(`/api/entidades?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Entidade removida.", "info");
  }

  async function handleSalvarRelacao(
    payload: Partial<RelacaoEntidade> & {
      campanhaId: string;
      origemId: string;
      destinoId: string;
      rotulo: string;
    }
  ) {
    await fetch("/api/relacoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Vínculo adicionado à Teia!");
  }

  async function handleExcluirRelacao(id: string) {
    await fetch(`/api/relacoes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
  }

  async function handleSalvarAlvo(
    payload: Partial<AlvoMaster> & { campanhaId: string; nome: string }
  ): Promise<AlvoMaster> {
    const res = await fetch("/api/alvos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Erro ao salvar alvo.", "erro");
      throw new Error(data.error);
    }
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Dossiê de alvo atualizado!");
    return data.alvo;
  }

  async function handleExcluirAlvo(id: string) {
    await fetch(`/api/alvos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Alvo removido.", "info");
  }

  async function handleSalvarSessao(
    payload: Partial<SessaoMaster> & { campanhaId: string; titulo: string }
  ): Promise<SessaoMaster> {
    const res = await fetch("/api/sessoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Erro ao salvar sessão.", "erro");
      throw new Error(data.error);
    }
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Sessão salva!");
    return data.sessao;
  }

  async function handleExcluirSessao(id: string) {
    await fetch(`/api/sessoes?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Sessão removida.", "info");
  }

  async function handleSalvarMarco(
    payload: Partial<MarcoLinhaTempo> & { campanhaId: string; titulo: string }
  ) {
    await fetch("/api/linha-tempo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Marco registrado na Linha do Tempo!");
  }

  async function handleExcluirMarco(id: string) {
    await fetch(`/api/linha-tempo?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
  }

  async function handleSalvarQuadroInvestigacao(
    payload: Partial<QuadroInvestigacao> & { titulo: string }
  ): Promise<QuadroInvestigacao> {
    const res = await fetch("/api/investigacao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Erro ao salvar mural de pistas.", "erro");
      throw new Error(data.error);
    }
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Mural de Investigação sincronizado!");
    return data.quadro;
  }

  async function handleExcluirQuadroInvestigacao(id: string) {
    await fetch(`/api/investigacao?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await buscarWorkspace(campanhaAtiva?.id);
    notificar("Quadro removido.", "info");
  }

  async function chamarIntegracao(body: Record<string, unknown>, msgOk: string) {
    const res = await fetch("/api/integracao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      notificar(data.error || "Falha na integração.", "erro");
      return null;
    }
    await buscarWorkspace(campanhaAtiva?.id);
    notificar(msgOk);
    return data;
  }

  // =========================================================================
  // TELA DE CARREGAMENTO OU LOGIN (IDÊNTICA AO CACADOR-FICHAS)
  // =========================================================================

  if (carregandoAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-2">
          <Crosshair className="mx-auto h-8 w-8 animate-spin text-[#f08b21]" />
          <p className="font-display text-lg uppercase tracking-wider text-zinc-400">
            Carregando Central do Mestre...
          </p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="min-h-screen">
        <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f08b21]/40 bg-[#f08b21]/15 text-[#f08b21]">
                <Crosshair className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  Caçador: A Revanche · 5ª Ed.
                </p>
                <h1 className="font-display text-xl font-bold uppercase tracking-wide text-zinc-100">
                  Administração de Campanha
                </h1>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-xl px-4 py-16">
          <form
            onSubmit={realizarLogin}
            className="rounded-xl border border-zinc-800/90 bg-[#141416] p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#f08b21]/40 bg-[#f08b21]/15 text-[#f08b21]">
                <Crosshair className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#f08b21]">
                  Caçador: A Revanche · 5ª Edição
                </p>
                <h2 className="font-display text-3xl font-bold uppercase tracking-wide text-zinc-100">
                  Central do Mestre
                </h2>
              </div>
            </div>

            <p className="text-sm text-zinc-400">
              Entre com a mesma conta administradora utilizada no{" "}
              <strong className="text-zinc-200">Fichas Online</strong> para sincronizar células, fichas, Pilares, Desespero e Perigo em tempo real.
            </p>

            {erroLogin && (
              <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                {erroLogin}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                E-mail do Mestre
              </label>
              <input
                type="email"
                required
                value={emailLogin}
                onChange={(e) => setEmailLogin(e.target.value)}
                placeholder="seu-email@exemplo.com"
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#f08b21] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Senha
              </label>
              <input
                type="password"
                required
                value={senhaLogin}
                onChange={(e) => setSenhaLogin(e.target.value)}
                placeholder="Mesma senha do Fichas Online"
                className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#f08b21] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={entrando}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f08b21] px-4 py-3 text-sm font-bold text-zinc-950 transition hover:bg-[#ff9c33] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {entrando ? "Autenticando..." : "Entrar no Painel do Mestre"}
            </button>
          </form>
        </main>
      </div>
    );
  }

  // =========================================================================
  // WORKSPACE PRINCIPAL DO MESTRE
  // =========================================================================

  return (
    <div className="min-h-screen pb-16">
      {/* HEADER STICKY CONSISTENTE COM CACADOR-FICHAS */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f08b21]/40 bg-[#f08b21]/15 text-[#f08b21]">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  Caçador: A Revanche · 5ª Ed.
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    workspace?.modoPersistencia === "neon"
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700/50"
                      : "bg-amber-950/80 text-amber-300 border border-amber-700/50"
                  }`}
                >
                  {workspace?.modoPersistencia === "neon"
                    ? "Neon Sync"
                    : "Modo Local"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {workspace && (
                  <select
                    value={workspace.campanhaAtivaId}
                    onChange={(e) => buscarWorkspace(e.target.value)}
                    className="bg-transparent font-display text-lg font-bold uppercase tracking-wide text-zinc-100 focus:outline-none"
                  >
                    {workspace.campanhas.map((c) => (
                      <option
                        key={c.id}
                        value={c.id}
                        className="bg-zinc-950 font-sans text-sm text-zinc-100"
                      >
                        {c.titulo}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setModalNovaCampanha(true)}
                  className="rounded border border-zinc-800 bg-zinc-900 p-1 text-zinc-400 hover:border-[#f08b21] hover:text-[#f08b21]"
                  title="Criar nova campanha"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* AÇÕES GLOBAIS DO MESTRE */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalBuscaAberto(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            >
              <Search className="h-3.5 w-3.5 text-[#f08b21]" />
              <span>Buscar na Crônica...</span>
              <kbd className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-500">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setModoSeguroJogadores(!modoSeguroJogadores)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                modoSeguroJogadores
                  ? "border-emerald-500/60 bg-emerald-950/60 text-emerald-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
              }`}
              title="Oculta todos os segredos do mestre para compartilhar a tela com segurança!"
            >
              {modoSeguroJogadores ? (
                <>
                  <Eye className="h-3.5 w-3.5" /> Tela Segura (Jogadores)
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-amber-400" /> Visão do Mestre
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => buscarWorkspace(campanhaAtiva?.id)}
              disabled={carregandoWorkspace}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 hover:border-[#f08b21]"
              title="Recarregar fichas e dados do banco"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  carregandoWorkspace ? "animate-spin text-[#f08b21]" : ""
                }`}
              />
            </button>

            {workspace && (
              <a
                href={workspace.fichasUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f08b21]/40 bg-[#f08b21]/12 px-3 py-1.5 text-xs font-bold text-[#f08b21] hover:bg-[#f08b21] hover:text-zinc-950"
              >
                Fichas Online
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {!usuario.modoLocal && (
              <button
                type="button"
                onClick={realizarLogout}
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-400 hover:text-red-400"
                title="Sair"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* ABAS DE NAVEGAÇÃO PRINCIPAIS */}
        <div className="mx-auto max-w-7xl px-4">
          <nav className="flex gap-1 overflow-x-auto pb-2.5 pt-1">
            {[
              {
                id: "visao" as const,
                label: "Cenário & Linha do Tempo",
                icone: Compass,
              },
              {
                id: "worldbuilding" as const,
                label: `Worldbuilding & Grafo (${workspace?.entidades.length ?? 0})`,
                icone: Globe,
              },
              {
                id: "investigacao" as const,
                label: `Mural de Investigação (${workspace?.quadrosInvestigacao?.length ?? 0})`,
                icone: Network,
              },
              {
                id: "alvos" as const,
                label: `Dossiês de Alvos (${workspace?.alvos.length ?? 0})`,
                icone: Target,
              },
              {
                id: "sessoes" as const,
                label: `Planejamento & Sessão Ao Vivo (${workspace?.sessoes.length ?? 0})`,
                icone: CalendarClock,
              },
              {
                id: "celula" as const,
                label: `Célula & Fichas (${workspace?.fichas.length ?? 0})`,
                icone: Users,
              },
            ].map((item) => {
              const Icone = item.icone;
              const ativa = abaAtiva === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navegarPara(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    ativa
                      ? "bg-[#f08b21] text-zinc-950 shadow"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                  }`}
                >
                  <Icone className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* CONTEÚDO ATIVO */}
      <main className="mx-auto max-w-7xl px-4 pt-6">
        {workspace && campanhaAtiva ? (
          <>
            {abaAtiva === "visao" && (
              <PainelVisaoGeralECenario
                key={campanhaAtiva.id}
                workspace={workspace}
                campanha={campanhaAtiva}
                modoSeguroJogadores={modoSeguroJogadores}
                onSalvarCampanha={handleSalvarCampanha}
                onSalvarMarco={handleSalvarMarco}
                onExcluirMarco={handleExcluirMarco}
                onNavegarAba={navegarPara}
              />
            )}

            {abaAtiva === "worldbuilding" && (
              <PainelWorldbuilding
                workspace={workspace}
                campanhaId={campanhaAtiva.id}
                entidadeFocoInicialId={focoId}
                modoSeguroJogadores={modoSeguroJogadores}
                onSalvarEntidade={handleSalvarEntidade}
                onExcluirEntidade={handleExcluirEntidade}
                onSalvarRelacao={handleSalvarRelacao}
                onExcluirRelacao={handleExcluirRelacao}
                onImportarPilaresFichas={async () => {
                  const res = await chamarIntegracao(
                    {
                      acao: "importar_pilares",
                      campanhaId: campanhaAtiva.id,
                      subgrupoId: campanhaAtiva.subgrupoPadraoId,
                    },
                    "Pilares importados das fichas para a Wiki!"
                  );
                  if (res && res.criados === 0) {
                    notificar(
                      "Todos os Pilares das fichas já estavam na Wiki.",
                      "info"
                    );
                  }
                }}
                onNavegarAba={navegarPara}
              />
            )}

            {abaAtiva === "investigacao" && (
              <PainelInvestigacaoMestre
                workspace={workspace}
                campanhaId={campanhaAtiva.id}
                modoSeguroJogadores={modoSeguroJogadores}
                onSalvarQuadro={handleSalvarQuadroInvestigacao}
                onExcluirQuadro={handleExcluirQuadroInvestigacao}
              />
            )}

            {abaAtiva === "alvos" && (
              <PainelAlvosQuarry
                workspace={workspace}
                campanhaId={campanhaAtiva.id}
                alvoFocoInicialId={focoId}
                modoSeguroJogadores={modoSeguroJogadores}
                onSalvarAlvo={handleSalvarAlvo}
                onExcluirAlvo={handleExcluirAlvo}
                onSincronizarEscudo={async (alvoId) => {
                  await chamarIntegracao(
                    { acao: "sincronizar_alvo_escudo", alvoId },
                    "Alvo sincronizado com a aba Ameaças do Escudo no Fichas Online!"
                  );
                }}
                onPublicarPistasCelula={async (alvoId, subgrupoId) => {
                  const r = await chamarIntegracao(
                    { acao: "publicar_pistas_fichas", alvoId, subgrupoId },
                    "Pistas descobertas publicadas nas fichas da célula!"
                  );
                  if (r) {
                    notificar(
                      `Pistas enviadas para ${r.fichasAtualizadas} ficha(s)!`
                    );
                  }
                }}
                onNavegarAba={navegarPara}
              />
            )}

            {abaAtiva === "sessoes" && (
              <PainelSessoesECockpit
                workspace={workspace}
                campanhaId={campanhaAtiva.id}
                sessaoFocoInicialId={focoId}
                modoSeguroJogadores={modoSeguroJogadores}
                onSalvarSessao={handleSalvarSessao}
                onExcluirSessao={handleExcluirSessao}
                onAtualizarSubgrupo={async (subgrupoId, patch) => {
                  await chamarIntegracao(
                    { acao: "atualizar_subgrupo", subgrupoId, ...patch },
                    "Desespero / Perigo sincronizado com a célula!"
                  );
                }}
                onNavegarAba={navegarPara}
              />
            )}

            {abaAtiva === "celula" && (
              <PainelCelulaIntegracao
                workspace={workspace}
                campanhaPadraoSubgrupoId={campanhaAtiva.subgrupoPadraoId}
                onAtualizarSubgrupo={async (subgrupoId, patch) => {
                  await chamarIntegracao(
                    { acao: "atualizar_subgrupo", subgrupoId, ...patch },
                    "Célula atualizada no banco compartilhado!"
                  );
                }}
                onCriarSubgrupo={async (nome) => {
                  await chamarIntegracao(
                    { acao: "criar_subgrupo", nome },
                    `Célula "${nome}" criada!`
                  );
                }}
                onDefinirSubgrupoPadraoCampanha={async (subgrupoId) => {
                  await handleSalvarCampanha({ subgrupoPadraoId: subgrupoId });
                }}
                onImportarPilares={async (subgrupoId) => {
                  await chamarIntegracao(
                    {
                      acao: "importar_pilares",
                      campanhaId: campanhaAtiva.id,
                      subgrupoId,
                    },
                    "Pilares importados para o Worldbuilding!"
                  );
                }}
                onImportarFichaJson={async (dados: FichaDados) => {
                  await chamarIntegracao(
                    { acao: "importar_ficha_json", dados },
                    "Ficha JSON importada com sucesso!"
                  );
                }}
              />
            )}
          </>
        ) : (
          <div className="py-20 text-center text-sm text-zinc-400">
            Carregando estrutura da crônica...
          </div>
        )}
      </main>

      {/* MODAL DE BUSCA GLOBAL RÁPIDA (CTRL+K) */}
      {modalBuscaAberto && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-20 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-xl border border-zinc-700 bg-[#141416] p-4 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
              <Search className="h-4 w-4 text-[#f08b21]" />
              <input
                autoFocus
                value={termoBuscaGlobal}
                onChange={(e) => setTermoBuscaGlobal(e.target.value)}
                placeholder="Digite o nome de um NPC, Local, Facção, Alvo, Sessão ou Caçador..."
                className="flex-1 bg-transparent text-sm text-zinc-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setModalBuscaAberto(false)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto">
              {resultadosBuscaGlobal.map((item) => (
                <button
                  key={`${item.aba}-${item.id}`}
                  type="button"
                  onClick={() => navegarPara(item.aba, item.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2.5 text-left transition hover:border-[#f08b21]"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">
                      {item.titulo}
                    </p>
                    {item.detalhe && (
                      <p className="line-clamp-1 text-xs text-zinc-500">
                        {item.detalhe}
                      </p>
                    )}
                  </div>
                  <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase text-[#f08b21]">
                    {item.categoria}
                  </span>
                </button>
              ))}
              {termoBuscaGlobal && resultadosBuscaGlobal.length === 0 && (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Nenhum registro encontrado para &quot;{termoBuscaGlobal}&quot;.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL CRIAR NOVA CAMPANHA EM BRANCO */}
      {modalNovaCampanha && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-zinc-700 bg-[#141416] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase text-zinc-100">
                Nova Campanha Autoral
              </h3>
              <button
                type="button"
                onClick={() => setModalNovaCampanha(false)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400">
                Nome da Crônica / Campanha
              </label>
              <input
                autoFocus
                value={novoTituloCampanha}
                onChange={(e) => setNovoTituloCampanha(e.target.value)}
                placeholder="Ex: Operação Maré Negra"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400">
                Subtítulo / Conceito do Cenário
              </label>
              <input
                value={novoSubtituloCampanha}
                onChange={(e) => setNovoSubtituloCampanha(e.target.value)}
                placeholder="Ex: Caçadores em cenário próprio contemporâneo"
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-[#f08b21] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalNovaCampanha(false)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCriarCampanha}
                className="rounded-lg bg-[#f08b21] px-4 py-2 text-xs font-bold uppercase text-zinc-950 hover:bg-[#ff9c33]"
              >
                Criar Campanha Limpa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST DE FEEDBACK */}
      {toast && (
        <div
          className={`fixed right-5 bottom-5 z-50 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl ${
            toast.tipo === "erro"
              ? "border-red-500/50 bg-red-950 text-red-200"
              : toast.tipo === "info"
                ? "border-zinc-700 bg-zinc-900 text-zinc-200"
                : "border-[#f08b21]/50 bg-[#141416] text-[#f08b21]"
          }`}
        >
          {toast.texto}
        </div>
      )}
    </div>
  );
}
