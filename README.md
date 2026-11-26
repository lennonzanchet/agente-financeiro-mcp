# Rota Certa Viagens — Agente Financeiro com MCP

Assistente financeiro em formato de chat, que leva o banco **para onde o cliente já está**: o app de uma agência de viagens, na hora de decidir uma viagem. Responde em português sobre contas, saldos e transações de um banco de teste, sem inventar números.

Projeto do desafio DIO *Levando o Banco para Onde o Cliente Já Está: Um Agente Financeiro com MCP* (Bradesco · Agentes de IA do Zero à Prática).

> ⚠️ **Demonstração · dados fictícios.** O app usa uma amostra local (4 contas, 12 transações) no formato da **Plaid Sandbox**. Nenhum dado bancário real é usado. As respostas vêm de **regras locais determinísticas** (o código calcula, o texto só apresenta), e o próprio app mostra "Modo local · nenhuma API conectada": **não há integração ativa** com a Plaid no app publicado.

## App publicado

🌐 **https://rota-certa-agente-financeiro.lovable.app** (gerado no Lovable a partir de [`docs/prompt-lovable.md`](docs/prompt-lovable.md))

## Status do projeto (honesto)

| Item | Estado |
|---|---|
| Chat publicado no Lovable (Etapa 1: dados locais fictícios, respostas por regras determinísticas) | ✅ no ar e testado ponta a ponta (ver prints) |
| Testes do motor do app Lovable (`lovable-app/src/test/rota-engine.test.ts`) | ✅ 7/7 passando |
| Pluggy via MCP (documentação, sem chave) | ✅ consultado; respostas com fontes em [`docs/evidencias-pluggy-mcp.md`](docs/evidencias-pluggy-mcp.md) |
| Plaid Sandbox via MCP (`mcp-server-plaid`, STDIO) | ✅ Item de teste criado; 14 contas e 48 transações consultadas; 3 padrões de gasto em [`docs/evidencias-plaid-mcp.md`](docs/evidencias-plaid-mcp.md) |
| Tabelas da Plaid (prints) | ✅ em `prints/plaid-*.png` (renderizadas a partir dos dados consultados, sem chaves) |
| Etapa 2 (backend com chaves só no servidor, Plaid real) | ⏳ não implementada (evolução opcional) |
| Protótipo estático anterior (`index.html` + `src/`) | ✅ mantido como referência (6 testes `node --test`) |

## Onde o cliente já está, o que o assistente responde e de onde vem cada dado

- **Onde:** no app da agência de viagens *Rota Certa*, quando o cliente planeja uma viagem e quer saber quanto pode gastar.
- **O que responde:** contas e tipos; saldo atual e disponível (separando dinheiro, dívida e limite); 5 últimas transações; gastos por categoria (Alimentação, Viagem, Transporte, Assinaturas); resumo das movimentações.
- **De onde vem cada dado:**
  - Documentação da integração brasileira: **Pluggy** (via MCP `https://mcp.pluggy.ai/mcp`).
  - Contas, saldos e transações de teste: **Plaid Sandbox** (via MCP `mcp-server-plaid`); no app publicado, uma amostra equivalente em `lovable-app/src/lib/rota/demo-data.ts` (e `src/dados.js` no protótipo estático).
  - Cálculos (totais, categorias): sempre feitos pelo **código** em `lovable-app/src/lib/rota/engine.ts` (e `src/motor.js` no protótipo); o assistente só apresenta o resultado.

### Caminho de uma pergunta ("qual é o meu saldo?")
`pergunta` → `answer()` identifica a intenção de saldos → `computeBalances()` calcula (dinheiro disponível = checking + saving; dívida = cartões) → a resposta mostra a tabela. Na Etapa 2 o caminho seria: backend → `POST /accounts/get` na Plaid Sandbox → mesma função de cálculo → resposta.

O saldo de cartão aparece como **dívida** porque, na Plaid, o saldo atual de uma conta de crédito é o quanto se deve; por isso ele **não** entra no "disponível". Na Plaid, valor de transação **positivo = saída**, negativo = entrada.

## Como rodar o protótipo estático (referência)

Precisa de Node 18+ (só para os testes) e Python 3 (servidor estático simples):

```bash
npm start            # serve em http://localhost:8080 (módulos ES não abrem direto por file://)
npm test             # 6 testes da lógica de saldos, categorias e intenções
```

Para trocar marca/assistente, edite `src/config.js`.

## Como configurar os servidores MCP

Veja [`docs/configuracao-mcp.md`](docs/configuracao-mcp.md):
- **Pluggy:** Streamable HTTP, URL `https://mcp.pluggy.ai/mcp`, sem chave.
- **Plaid:** STDIO, comando `uvx` com argumento `mcp-server-plaid` e as variáveis `PLAID_CLIENT_ID` e `PLAID_SECRET` (Sandbox). **Chaves nunca vão para o repositório.**

## Especificação enviada ao Lovable e ajustes

A especificação enviada (páginas 25–28 do guia, adaptada ao cenário) está em [`docs/prompt-lovable.md`](docs/prompt-lovable.md). O código gerado pelo Lovable usa React + TypeScript (TanStack Start, Tailwind, shadcn/ui); os arquivos principais estão copiados em [`lovable-app/`](lovable-app):
- `src/lib/rota/demo-data.ts`: amostra fictícia (4 contas, 12 transações);
- `src/lib/rota/engine.ts`: interpretação de intenção por regras e cálculos;
- `src/components/rota/Blocks.tsx` e `src/routes/index.tsx`: interface do chat;
- `src/test/rota-engine.test.ts`: testes dos totais.

**Ajustes em relação ao guia do Expert:**
1. Troquei a marca desfocada pelo meu cenário: *Rota Certa Viagens*, assistente *Rota*, no app de uma agência de viagens.
2. Incluí no pedido uma **amostra de 12 transações** e os **valores esperados** (Alimentação US$ 147,85 + US$ 38,90 pendente; consumo total US$ 912,24; disponível US$ 300,00; dívidas US$ 5.430,00), para conferir os cálculos.
3. Exigi respostas **determinísticas, sem LLM** nesta etapa, com o aviso "Respostas geradas por regras locais sobre dados de demonstração".
4. Depois da primeira versão, conferi o app publicado com um teste automatizado no navegador (contas, saldos, últimas transações, alimentação, resumo, período, Pix bloqueado, pergunta sem suporte, mensagem vazia e layout no celular). Todos os valores bateram, então nenhuma correção foi necessária.

## Melhoria escolhida

**Perguntas novas por categoria e período.** Exemplos: "Quanto gastei com viagem?", "Quanto gastei em setembro?", "Quanto gastei entre 15/09 e 24/09?" (→ US$ 824,90 em 6 transações confirmadas, US$ 38,90 pendente, 10 registros analisados). Toda resposta informa o período e a quantidade de registros analisados, e os pendentes ficam fora do total.

## Prints

| | |
|---|---|
| Início | ![Início](prints/app-publicado-inicio.png) |
| Contas | ![Contas](prints/app-publicado-contas.png) |
| Saldos (dinheiro × dívida × crédito) | ![Saldos](prints/app-publicado-saldos.png) |
| Últimas transações | ![Últimas](prints/app-publicado-ultimas-transacoes.png) |
| Gasto com alimentação | ![Alimentação](prints/app-publicado-alimentacao.png) |
| Resumo por categoria | ![Resumo](prints/app-publicado-resumo.png) |
| Melhoria: período | ![Período](prints/app-publicado-periodo.png) |
| Operação de escrita bloqueada | ![Pix](prints/app-publicado-pix-bloqueado.png) |
| Pergunta sem suporte | ![Sem suporte](prints/app-publicado-pergunta-sem-suporte.png) |
| Celular | ![Celular](prints/app-publicado-celular-saldos.png) |

### Tabelas da Plaid Sandbox (via MCP)

Dados fictícios consultados em 26/11/2026 (14 contas, 48 transações, USD). Detalhes e método em [`docs/evidencias-plaid-mcp.md`](docs/evidencias-plaid-mcp.md).

| | |
|---|---|
| Contas e saldos (14) | ![Contas](prints/plaid-1-contas-e-saldos.png) |
| Transações | ![Transações](prints/plaid-2-transacoes.png) |
| 3 padrões de gasto | ![Padrões](prints/plaid-3-padroes-de-gasto.png) |

> Observação: estes prints são tabelas **renderizadas por mim a partir dos dados consultados** (HTML → PNG), e não capturas de tela da conversa numa IA. Se preferir, o autor pode refazer as consultas no Codex/seu cliente e trocar pelas capturas reais.

## Estrutura

```
agente-financeiro-mcp/
├── index.html, styles.css      # interface do chat
├── src/
│   ├── dados.js                # amostra local fictícia (formato Plaid)
│   ├── motor.js                # cálculos e respostas (funções puras)
│   ├── config.js               # nome da marca e do assistente
│   └── app.js                  # DOM: mensagens, sugestões, histórico (localStorage)
├── tests/motor.test.mjs        # testes automatizados
├── docs/
│   ├── prompt-lovable.md       # especificação para o Lovable
│   ├── configuracao-mcp.md     # passo a passo dos MCPs
│   ├── evidencias-pluggy-mcp.md# respostas reais do MCP da Pluggy, com fontes
│   └── evidencias-plaid-mcp.md # Item de teste, contas, transações e padrões (Plaid Sandbox)
├── lovable-app/                # arquivos principais do app gerado no Lovable
├── scripts/                    # clientes MCP (Pluggy, Plaid), consulta à API e teste do app publicado
├── prints/                     # evidências
├── .env.example                # só nomes de variáveis (Etapa 2)
└── package.json
```

## Segurança
Nenhuma chave, token ou senha neste repositório. Histórico do chat fica só no `localStorage` do navegador. A Plaid é um laboratório e não representa o Open Finance brasileiro, que em produção exige consentimento e segurança.
