import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import {
  atualizarCampanha,
  criarCampanha,
  excluirCampanha,
} from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.titulo || typeof body.titulo !== "string") {
      return NextResponse.json(
        { error: "Informe o título da campanha." },
        { status: 400 }
      );
    }
    const campanha = await criarCampanha({
      titulo: body.titulo,
      subtitulo: body.subtitulo,
      sinopse: body.sinopse,
    });
    return NextResponse.json({ campanha }, { status: 201 });
  } catch (erro) {
    console.error("Erro em POST /api/campanhas:", erro);
    return NextResponse.json(
      { error: "Erro ao criar campanha." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.id) {
      return NextResponse.json(
        { error: "ID da campanha ausente." },
        { status: 400 }
      );
    }
    const campanha = await atualizarCampanha(body.id, body);
    return NextResponse.json({ campanha });
  } catch (erro) {
    console.error("Erro em PUT /api/campanhas:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar campanha." },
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
      return NextResponse.json(
        { error: "ID da campanha ausente." },
        { status: 400 }
      );
    }
    await excluirCampanha(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/campanhas:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir campanha." },
      { status: 500 }
    );
  }
}
