import { NextResponse } from "next/server";
import { autenticarRotaMestre } from "@/lib/api-guard";
import {
  atualizarEscudoRapido,
  atualizarSubgrupo,
  criarSubgrupo,
  importarFichaJson,
  importarPilaresDasFichas,
  publicarCacadaNasFichas,
  sincronizarAlvoNoEscudo,
} from "@/lib/repository";

export async function POST(request: Request) {
  const auth = await autenticarRotaMestre();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const acao = body?.acao as string;

    switch (acao) {
      case "atualizar_subgrupo": {
        if (!body.subgrupoId) {
          return NextResponse.json(
            { error: "subgrupoId obrigatório." },
            { status: 400 }
          );
        }
        const subgrupo = await atualizarSubgrupo(body.subgrupoId, {
          nome: body.nome,
          desespero: body.desespero,
          perigo: body.perigo,
          ficha_ids: body.ficha_ids,
        });
        return NextResponse.json({ subgrupo });
      }

      case "criar_subgrupo": {
        if (!body.nome) {
          return NextResponse.json(
            { error: "Informe o nome da célula." },
            { status: 400 }
          );
        }
        const subgrupo = await criarSubgrupo({
          nome: body.nome,
          desespero: body.desespero,
          perigo: body.perigo,
          ficha_ids: body.ficha_ids,
        });
        return NextResponse.json({ subgrupo }, { status: 201 });
      }

      case "sincronizar_alvo_escudo": {
        if (!body.alvoId) {
          return NextResponse.json(
            { error: "alvoId obrigatório." },
            { status: 400 }
          );
        }
        const res = await sincronizarAlvoNoEscudo(body.alvoId);
        return NextResponse.json(res);
      }

      case "publicar_pistas_fichas": {
        if (!body.alvoId || !body.subgrupoId) {
          return NextResponse.json(
            { error: "Selecione o Alvo e a Célula de destino." },
            { status: 400 }
          );
        }
        const res = await publicarCacadaNasFichas(body.alvoId, body.subgrupoId);
        return NextResponse.json(res);
      }

      case "importar_pilares": {
        if (!body.campanhaId) {
          return NextResponse.json(
            { error: "campanhaId obrigatório." },
            { status: 400 }
          );
        }
        const res = await importarPilaresDasFichas(
          body.campanhaId,
          body.subgrupoId
        );
        return NextResponse.json(res);
      }

      case "atualizar_escudo_rapido": {
        const escudo = await atualizarEscudoRapido({
          notas: body.notas,
          turno: body.turno,
          iniciativa: body.iniciativa,
          iniciativa_visibilidade: body.iniciativa_visibilidade,
          iniciativa_definida: body.iniciativa_definida,
        });
        return NextResponse.json({ escudo });
      }

      case "importar_ficha_json": {
        if (!body.dados) {
          return NextResponse.json(
            { error: "JSON de ficha inválido." },
            { status: 400 }
          );
        }
        const ficha = await importarFichaJson(body.dados);
        return NextResponse.json({ ficha }, { status: 201 });
      }

      default:
        return NextResponse.json(
          { error: `Ação de integração desconhecida: ${acao}` },
          { status: 400 }
        );
    }
  } catch (erro) {
    console.error("Erro em POST /api/integracao:", erro);
    return NextResponse.json(
      {
        error:
          erro instanceof Error
            ? erro.message
            : "Erro ao executar integração com Fichas Online.",
      },
      { status: 500 }
    );
  }
}
