import { NextResponse } from "next/server";
import { temBancoConfigurado } from "@/db";
import { obterUsuarioSessao } from "@/lib/auth";

export async function GET() {
  const user = await obterUsuarioSessao();
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    modoPersistencia: temBancoConfigurado() ? "neon" : "local",
  });
}
