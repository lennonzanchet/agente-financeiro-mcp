# Rota Certa Viagens — Agente Financeiro com MCP

Assistente financeiro em formato de chat, que leva o banco **para onde o cliente já está**: o app de uma agência de viagens, na hora de decidir uma viagem. Responde em português sobre contas, saldos e transações de um banco de teste, sem inventar números.

Projeto do desafio DIO *Levando o Banco para Onde o Cliente Já Está: Um Agente Financeiro com MCP* (Bradesco · Agentes de IA do Zero à Prática).

> ⚠️ **Demonstração · dados fictícios.** Os dados vêm de uma amostra local (4 contas, 12 transações) no formato da **Plaid Sandbox**. Nenhum dado bancário real é usado. As respostas deste protótipo vêm de **regras locais**, não de IA, e **não há integração ativa** com a Plaid.

## Status do projeto (honesto)

| Item | Estado |
|---|---|
| Protótipo web do chat (`index.html` + `src/`) | ✅ pronto e testado (6 testes passando) |
| Prompt/especificação para o Lovable (`docs/prompt-lovable.md`) | ✅ pronto; **ainda não enviado ao Lovable** |
| Configuração dos MCPs Pluggy e Plaid (`docs/configuracao-mcp.md`) | ✅ documentada; **ainda não executada** (exige chaves da Plaid) |
| App publicado no Lovable | ⏳ pendente (ação do autor) |
| Prints das tabelas na IA e da conversa no app publicado | ⏳ pendente (ação do autor) |
| Integração real com a Plaid (Etapa 2, backend) | ⏳ não implementada (melhoria opcional) |

## Onde o cliente já está, o que o assistente responde e de onde vem cada dado

- **Onde:** no app da agência de viagens *Rota Certa*, quando o cliente planeja uma viagem e quer saber quanto pode gastar.
- **O que responde:** contas e tipos; saldo atual e disponível (separando dinheiro, dívida e limite); 5 últimas transações; gastos por categoria (Alimentação, Viagem, Transporte, Assinaturas); resumo das movimentações.
- **De onde vem cada dado:**
  - Documentação da integração brasileira: **Pluggy** (via MCP `https://mcp.pluggy.ai/mcp`).
  - Contas, saldos e transações de teste: **Plaid Sandbox** (via MCP `mcp-server-plaid`); neste protótipo, uma amostra equivalente em `src/dados.js`.
  - Cálculos (totais, categorias): sempre feitos pelo **código** em `src/motor.js`; o assistente só apresenta o resultado.

### Caminho de uma pergunta ("qual é o meu saldo?")
`pergunta` → `interpretar()` identifica a intenção `saldos` → `resumoSaldos()` calcula (dinheiro disponível = checking + saving; dívida = cartões) → a resposta mostra a tabela. Na Etapa 2 o caminho seria: backend → `POST /accounts/get` na Plaid Sandbox → mesma função de cálculo → resposta.

O saldo de cartão aparece como **dívida** porque, na Plaid, o saldo atual de uma conta de crédito é o quanto se deve; por isso ele **não** entra no "disponível". Na Plaid, valor de transação **positivo = saída**, negativo = entrada.

## Como rodar o protótipo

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

A especificação (páginas 25–28 do guia, adaptada ao cenário) está em [`docs/prompt-lovable.md`](docs/prompt-lovable.md).

> TODO (autor): depois de gerar o app no Lovable, liste aqui o que você ajustou em relação à primeira versão.

## Melhoria escolhida

> TODO (autor): confirme a melhoria. Sugestão já presente no protótipo: **perguntas novas por categoria** (alimentação, viagem, transporte, assinaturas), com pendentes separados dos confirmados. Outras opções do enunciado: valores também em reais (com conversão declarada), skill de agente para a configuração dos MCPs, ou backend com chaves só no servidor.

## App publicado

> TODO (autor): endereço do app publicado no Lovable: `https://...`

## Prints

> TODO (autor): em `prints/`, adicione (1) as tabelas na sua IA (contas, saldos, transações via MCP) e (2) a conversa no app publicado. `prints/interface-local-demo.png` é só a captura do protótipo local, não substitui esses prints.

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
│   └── configuracao-mcp.md     # passo a passo dos MCPs
├── prints/                     # evidências
├── .env.example                # só nomes de variáveis (Etapa 2)
└── package.json
```

## Segurança
Nenhuma chave, token ou senha neste repositório. Histórico do chat fica só no `localStorage` do navegador. A Plaid é um laboratório e não representa o Open Finance brasileiro, que em produção exige consentimento e segurança.
