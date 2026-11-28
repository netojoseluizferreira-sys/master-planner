import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, temBancoConfigurado } from "@/db";
import { users } from "@/db/schema";
import {
  criarTokenSessao,
  definirCookieSessao,
  obterEmailAdmin,
  usuarioEhAdminPorEmail,
  verificarSenhaTimingSafe,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe sua senha."),
});

export async function POST(request: Request) {
  try {
    if (!temBancoConfigurado()) {
      return NextResponse.json({
        user: {
          id: "00000000-0000-0000-0000-000000000001",
          email: obterEmailAdmin(),
          isAdmin: true,
          modoLocal: true,
        },
      });
    }

    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Credenciais inválidas." },
        { status: 400 }
      );
    }

    const emailNormalizado = parsed.data.email.trim().toLowerCase();
    const db = getDb();
    const [usuario] = await db
      .select()
      .from(users)
      .where(sql`lower(trim(${users.email})) = ${emailNormalizado}`)
      .limit(1);

    const senhaValida = await verificarSenhaTimingSafe(
      parsed.data.senha,
      usuario?.passwordHash
    );

    if (!usuario || !senhaValida) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    if (!usuarioEhAdminPorEmail(usuario.email)) {
      return NextResponse.json(
        {
          error:
            "Esta conta existe no Fichas Online, mas não possui permissão de Mestre/Admin.",
        },
        { status: 403 }
      );
    }

    const token = await criarTokenSessao({
      id: usuario.id,
      email: usuario.email,
    });
    await definirCookieSessao(token);

    return NextResponse.json({
      user: {
        id: usuario.id,
        email: usuario.email,
        isAdmin: true,
      },
    });
  } catch (erro) {
    console.error("Erro em POST /api/auth/login:", erro);
    return NextResponse.json(
      { error: "Erro ao autenticar no banco compartilhado." },
      { status: 500 }
    );
  }
}
