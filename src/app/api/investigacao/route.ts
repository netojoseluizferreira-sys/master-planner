import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import {
  excluirQuadroInvestigacao,
  salvarQuadroInvestigacao,
} from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.titulo || typeof body.titulo !== "string") {
      return NextResponse.json(
        { error: "Informe o título do quadro de investigação." },
        { status: 400 }
      );
    }
    const quadro = await salvarQuadroInvestigacao(body);
    return NextResponse.json({ quadro });
  } catch (erro) {
    console.error("Erro em POST /api/investigacao:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar quadro de investigação." },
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
    await excluirQuadroInvestigacao(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/investigacao:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir quadro de investigação." },
      { status: 500 }
    );
  }
}
