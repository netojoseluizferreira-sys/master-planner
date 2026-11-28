import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import { carregarWorkspace } from "@/lib/repository";

export async function GET(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const campanhaId = searchParams.get("campanhaId");
    const workspace = await carregarWorkspace(campanhaId);
    return NextResponse.json(workspace);
  } catch (erro) {
    console.error("Erro em GET /api/workspace:", erro);
    return NextResponse.json(
      { error: "Erro ao carregar dados da crônica." },
      { status: 500 }
    );
  }
}
