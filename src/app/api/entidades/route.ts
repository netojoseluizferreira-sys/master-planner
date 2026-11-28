import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import { excluirEntidade, salvarEntidade } from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.campanhaId || !body?.nome || !body?.tipo) {
      return NextResponse.json(
        { error: "Campanha, nome e tipo da entidade são obrigatórios." },
        { status: 400 }
      );
    }
    const entidade = await salvarEntidade(body);
    return NextResponse.json({ entidade });
  } catch (erro) {
    console.error("Erro em POST /api/entidades:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar entidade." },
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
    await excluirEntidade(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/entidades:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir entidade." },
      { status: 500 }
    );
  }
}
