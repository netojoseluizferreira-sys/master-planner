import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { temBancoConfigurado } from "@/db";

export const SESSION_COOKIE_NAME = "cacador_session_master";
export const SHARED_COOKIE_NAME = "cacador_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30; // 30 dias
const ADMIN_EMAIL_PADRAO = "netojoseluizferreira@gmail.com";
const ADMIN_EMAILS_LEGADOS = ["netojoseluizferrreira@gmail.com"];

export interface UsuarioSessao {
  id: string;
  email: string;
  isAdmin: boolean;
  modoLocal?: boolean;
}

function obterSegredoJwt(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length < 16) {
    if (process.env.NODE_ENV === "production" && temBancoConfigurado()) {
      throw new Error(
        "AUTH_SECRET não está configurada ou é curta demais (mínimo de 16 caracteres)."
      );
    }
    return new TextEncoder().encode(
      "dev-secret-cacador-a-revanche-5e-local-only-key"
    );
  }
  return new TextEncoder().encode(secret);
}

export function obterEmailAdmin(): string {
  return (process.env.ADMIN_EMAIL || ADMIN_EMAIL_PADRAO).trim().toLowerCase();
}

export function usuarioEhAdminPorEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalizado = email.trim().toLowerCase();
  const adminsConfigurados = (process.env.ADMIN_EMAIL || ADMIN_EMAIL_PADRAO)
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return (
    adminsConfigurados.includes(normalizado) ||
    ADMIN_EMAILS_LEGADOS.includes(normalizado)
  );
}

const DUMMY_PASSWORD_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8h0R6V7W8p8g1bQ6yM6o9W8xZ5Y2K.";

export async function verificarSenhaTimingSafe(
  senha: string,
  hash?: string | null
): Promise<boolean> {
  const alvo = hash || DUMMY_PASSWORD_HASH;
  const ok = await bcrypt.compare(senha, alvo);
  return Boolean(hash && ok);
}

export async function criarTokenSessao(payload: {
  id: string;
  email: string;
}): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(obterSegredoJwt());
}

export async function verificarTokenSessao(
  token: string
): Promise<UsuarioSessao | null> {
  try {
    const { payload } = await jwtVerify(token, obterSegredoJwt());
    const id = payload.sub;
    const email = typeof payload.email === "string" ? payload.email : "";
    if (!id || !email) {
      return null;
    }
    return {
      id,
      email,
      isAdmin: usuarioEhAdminPorEmail(email),
    };
  } catch {
    return null;
  }
}

export async function obterUsuarioSessao(): Promise<UsuarioSessao | null> {
  // Em Modo Local (sem DATABASE_URL configurado), libera sessão local de Mestre automaticamente
  if (!temBancoConfigurado()) {
    return {
      id: "00000000-0000-0000-0000-000000000001",
      email: obterEmailAdmin(),
      isAdmin: true,
      modoLocal: true,
    };
  }

  const cookieStore = await cookies();
  const token =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get(SHARED_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verificarTokenSessao(token);
}

export async function definirCookieSessao(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function limparCookieSessao(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function exigirMestreAutenticado(): Promise<UsuarioSessao> {
  const user = await obterUsuarioSessao();
  if (!user) {
    throw new Error("NAO_AUTENTICADO");
  }
  if (!user.isAdmin) {
    throw new Error("NAO_ADMIN");
  }
  return user;
}
