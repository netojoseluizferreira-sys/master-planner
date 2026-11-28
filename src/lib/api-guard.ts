import { NextResponse } from "next/server";
import { exigirMestreAutenticado, type UsuarioSessao } from "@/lib/auth";

export async function autenticarRotaMestre(): Promise<
  { ok: true; user: UsuarioSessao } | { ok: false; response: NextResponse }
> {
  try {
    const user = await exigirMestreAutenticado();
    return { ok: true, user };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "NAO_AUTENTICADO") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Sessão expirada ou não autenticada." },
          { status: 401 }
        ),
      };
    }
    if (msg === "NAO_ADMIN") {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error:
              "Acesso restrito à conta Mestre/Admin configurada em ADMIN_EMAIL.",
          },
          { status: 403 }
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Falha ao validar permissão de Mestre." },
        { status: 500 }
      ),
    };
  }
}
