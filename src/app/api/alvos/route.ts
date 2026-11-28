import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import { excluirAlvo, salvarAlvo } from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.campanhaId || !body?.nome) {
      return NextResponse.json(
        { error: "Campanha e nome do alvo são obrigatórios." },
        { status: 400 }
      );
    }
    const alvo = await salvarAlvo(body);
    return NextResponse.json({ alvo });
  } catch (erro) {
    console.error("Erro em POST /api/alvos:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar dossiê de alvo." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID ausente." }, { status: 400 });
    }
    await excluirAlvo(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/alvos:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir alvo." },
      { status: 500 }
    );
  }
}
