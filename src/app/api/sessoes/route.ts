import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import { excluirSessao, salvarSessao } from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.campanhaId || !body?.titulo) {
      return NextResponse.json(
        { error: "Campanha e título da sessão são obrigatórios." },
        { status: 400 }
      );
    }
    const sessao = await salvarSessao(body);
    return NextResponse.json({ sessao });
  } catch (erro) {
    console.error("Erro em POST /api/sessoes:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar sessão." },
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
    await excluirSessao(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/sessoes:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir sessão." },
      { status: 500 }
    );
  }
}
