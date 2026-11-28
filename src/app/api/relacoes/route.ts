import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import { excluirRelacao, salvarRelacao } from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (
      !body?.campanhaId ||
      !body?.origemId ||
      !body?.destinoId ||
      !body?.rotulo
    ) {
      return NextResponse.json(
        { error: "Origem, destino e rótulo da relação são obrigatórios." },
        { status: 400 }
      );
    }
    const relacao = await salvarRelacao(body);
    return NextResponse.json({ relacao });
  } catch (erro) {
    console.error("Erro em POST /api/relacoes:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar relação." },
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
    await excluirRelacao(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/relacoes:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir relação." },
      { status: 500 }
    );
  }
}
