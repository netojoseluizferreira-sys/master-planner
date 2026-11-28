import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import {
  excluirMarcoLinhaTempo,
  salvarMarcoLinhaTempo,
} from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (!body?.campanhaId || !body?.titulo) {
      return NextResponse.json(
        { error: "Campanha e título do marco são obrigatórios." },
        { status: 400 }
      );
    }
    const marco = await salvarMarcoLinhaTempo(body);
    return NextResponse.json({ marco });
  } catch (erro) {
    console.error("Erro em POST /api/linha-tempo:", erro);
    return NextResponse.json(
      { error: "Erro ao salvar marco da linha do tempo." },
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
    await excluirMarcoLinhaTempo(id);
    return NextResponse.json({ ok: true });
  } catch (erro) {
    console.error("Erro em DELETE /api/linha-tempo:", erro);
    return NextResponse.json(
      { error: "Erro ao excluir marco." },
      { status: 500 }
    );
  }
}
