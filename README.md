# Central do Mestre — Administração de Campanha (`master-admin`)

Painel consistente para administração geral de campanhas de **Caçador: A Revanche (5ª Edição)** em **cenário próprio (fora do World of Darkness)**, projetado na mesma identidade visual, stack e banco de dados do **[Fichas Online](https://cacador-fichas.vercel.app/)**.

## O que este sistema resolve (sem a fricção do Notion)

1. **Bíblia do Cenário Autoral & Linha do Tempo**:
   - Fundamentos do seu universo próprio (Origem do Sobrenatural, Leis Imutáveis do Mundo, Atmosfera Sensorial, Organizações Humanas e Adaptações H5).
   - **Verdades do Mundo** em dupla camada (*Fachada Pública* vs. *Verdade Oculta do Mestre*, marcáveis conforme os jogadores descobrem).
   - **Linha do Tempo** dividida por eras (*Mito/Origem*, *Pré-Campanha* e *Crônica Atual*).
2. **Atlas de Worldbuilding + Teia Visual + `[[WikiLinks]]`**:
   - Fichas especializadas para **Locais**, **Facções** (com relógio de progresso clicável), **NPCs**, **Pilares (Touchstones)**, **Conceitos/Leis** e **Artefatos**.
   - Escreva `[[Nome da Entidade]]` em qualquer texto (cenas, dossiês, verdades, notas) para gerar pílulas clicáveis e **Backlinks Automáticos** (*"Citado em..."*) sem precisar configurar propriedades relacionais manuais.
   - **Teia de Conexões (Grafo Interativo SVG)** com filtro automático de segredos.
3. **Dossiês de Alvos / Presas (Quarry — H5)**:
   - Classificação livre para criaturas/anomalias do seu cenário, Relógio de Escalada da Ameaça, Anatomia/Poderes e **Fraquezas/Contramedidas**.
   - **Sincronização em 1 Clique com o Fichas Online**:
     - **Enviar ao Escudo**: injeta/atualiza a ficha tática da presa diretamente em `escudo_mestre.ameacas` no `cacador-fichas`.
     - **Publicar Pistas nas Fichas**: envia para a aba *Caçada* das fichas da célula **apenas** as pistas já marcadas como descobertas.
4. **Planejador de Sessão (Lazy DM) + Cockpit Ao Vivo**:
   - Prepare *Abertura Forte*, *Cenas Potenciais* e *Segredos Flutuantes*.
   - Na hora do jogo, ligue o **Cockpit Ao Vivo**: roteiro e consulta rápida de NPCs/Locais/Fraquezas à esquerda + controles em tempo real de **Desespero & Perigo**, Vitalidade/Vontade dos caçadores, Diário Ao Vivo e feed das últimas rolagens à direita.
5. **Modo Tela Segura (`Ctrl+K` + Visão dos Jogadores)**:
   - Botão no topo oculta instantaneamente todos os segredos do Mestre caso queira compartilhar a tela com o grupo.

---

## Como Rodar

### 1. Teste imediato (Modo Local — zero configuração)
Se `DATABASE_URL` não estiver definida, o sistema roda automaticamente em **Modo Local** (`data/local-store.json`) com uma crônica autoral de exemplo pronta para editar ou criar uma nova em branco:

```bash
npm run dev
```
Acesse `http://localhost:3001`.

### 2. Conectando ao mesmo banco Neon do `cacador-fichas`
Crie um arquivo `.env.local` copiando `.env.example` e preencha exatamente as mesmas variáveis do seu projeto `cacador-fichas`:

```env
DATABASE_URL="postgresql://..."
AUTH_SECRET="mesmo-segredo-do-cacador-fichas"
ADMIN_EMAIL="netojoseluizferreira@gmail.com"
NEXT_PUBLIC_FICHAS_URL="https://cacador-fichas.vercel.app"
```

- **Segurança Total do Banco Compartilhado**: O `drizzle.config.ts` utiliza `tablesFilter: ["master_*"]` e o servidor cria as tabelas `master_*` automaticamente (`CREATE TABLE IF NOT EXISTS`). Nenhuma tabela original do `cacador-fichas` (`users`, `fichas`, `cronica_subgrupos`, `escudo_mestre`, `rolagens_*`) é removida ou alterada estruturalmente.
