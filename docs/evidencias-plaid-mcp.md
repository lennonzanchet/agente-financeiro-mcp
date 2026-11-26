# Evidências — Plaid Sandbox via MCP (`mcp-server-plaid`)

Execução de **26/11/2026** (horário de Brasília), seguindo os passos 2 e 3 do enunciado. **Nenhuma chave nem `access_token` aparece neste arquivo, nos prints ou no repositório**; ids de conta estão mascarados (só os 4 últimos caracteres).

## Passo 2 — Preparar a Plaid
- Chaves de **Sandbox** (Client ID e secret) da conta Plaid do autor, passadas ao servidor apenas como variáveis de ambiente.
- `uv`/`uvx` instalado na máquina de execução.
- Servidor MCP **STDIO**: comando `uvx`, argumento `mcp-server-plaid`, variáveis `PLAID_CLIENT_ID` e `PLAID_SECRET`.
- Conexão com um cliente MCP em Python ([`scripts/plaid_obter_item.py`](../scripts/plaid_obter_item.py)): `initialize` → `tools/list`. Ferramentas expostas pelo servidor: `get_sandbox_access_token`, `search_documentation`, `get_mock_data_prompt`, `simulate_webhook`.

## Passo 3 — Consultar o banco fictício
1. **Item de teste:** `tools/call get_sandbox_access_token` com `initial_products = "transactions"` (dados prontos da Plaid, sem webhook). O servidor devolveu o `access_token` e o `item_id`; o token foi guardado fora do repositório e **não é exibido**.
2. **Contas e saldos:** `POST /accounts/get` e `POST /accounts/balance/get` em `https://sandbox.plaid.com` → **14 contas**.
3. **Transações:** `POST /transactions/get` (período 2026-08-28 a 2026-11-26, 100 por página, todas as páginas) → **48 de 48 transações**, todas em USD. Sem `PRODUCT_NOT_READY` nesta execução. O script de consulta é [`scripts/plaid_consultar_dados.py`](../scripts/plaid_consultar_dados.py).

> A API da Plaid foi chamada pelo script porque o MCP não expõe ferramentas de leitura de contas/transações (só cria o Item). Isso bate com o guia: o MCP prepara o acesso, a API retorna os dados e o assistente organiza e explica.

Os números (14 contas e 48 transações) são os mesmos do ensaio do Expert descritos no guia.

### Print 1 — contas e saldos
![Contas e saldos](../prints/plaid-1-contas-e-saldos.png)

| Conta | Tipo | Saldo atual | Disponível | Limite | ID |
|---|---|---|---|---|---|
| Plaid Checking | Depósito · checking | US$ 110,00 | US$ 100,00 | Não informado | …jagw |
| Plaid Saving | Depósito · savings | US$ 210,00 | US$ 200,00 | Não informado | …on9W |
| Plaid CD | Depósito · cd | US$ 1.000,00 | Não informado | Não informado | …qy4n |
| Plaid Credit Card | Crédito · credit card | US$ 410,00 de dívida | Não informado | US$ 2.000,00 | …81jq |
| Plaid Money Market | Depósito · money market | US$ 43.200,00 | US$ 43.200,00 | Não informado | …3mvL |
| Plaid IRA | Investimento · ira | US$ 320,76 | Não informado | Não informado | …xlZl |
| Plaid 401k | Investimento · 401k | US$ 23.631,98 | Não informado | Não informado | …ZEoj |
| Plaid Student Loan | Empréstimo · student | US$ 65.262,00 de dívida | Não informado | Não informado | …rPRx |
| Plaid Mortgage | Empréstimo · mortgage | US$ 56.302,06 de dívida | Não informado | Não informado | …M3JK |
| Plaid HSA | Depósito · hsa | US$ 6.009,00 | US$ 6.009,00 | Não informado | …lbPV |
| Plaid Cash Management | Depósito · cash management | US$ 12.060,00 | US$ 12.060,00 | Não informado | …bqgb |
| Plaid Auto Loan | Empréstimo · auto | US$ 23.211,33 de dívida | Não informado | Não informado | …yJRZ |
| Plaid Home Equity Line of Credit | Empréstimo · home equity | US$ 13.500,50 de dívida | US$ 47.647,50 de crédito | US$ 61.148,00 | …6Akz |
| Plaid Business Credit Card | Crédito · credit card | US$ 5.020,00 de dívida | US$ 4.980,00 de crédito | US$ 10.000,00 | …xDzm |

Dinheiro disponível (depósitos): **US$ 61.569,00** · dívida em cartões: **US$ 5.430,00** · empréstimos: **US$ 158.275,89** · investimentos: **US$ 23.952,74**. Por que o cartão aparece como dívida: na Plaid o saldo atual de conta de crédito/empréstimo é o valor devido; não é dinheiro disponível.

### Print 2 — transações (16 mais recentes)
![Transações](../prints/plaid-2-transacoes.png)

Valor **positivo = saída**, negativo = entrada (convenção da Plaid). Nenhuma transação pendente nesta amostra.

### Print 3 — três padrões de gasto
![Padrões de gasto](../prints/plaid-3-padroes-de-gasto.png)

**Padrão 1 — recorrentes.** Dez comerciantes aparecem com o mesmo valor nos 3 meses (ex.: United Airlines, Tectra Inc, Madison Bicycle Shop e KFC, US$ 500,00 cada), somando **US$ 731,99 por mês**. Observação honesta: o sandbox repete o mesmo conjunto de transações todo mês, então aqui *todo* o consumo é recorrente.

**Padrão 2 — consumo por categoria** (exclui pagamento de dívidas, transferências e estornos):

| Categoria | Total | Saídas |
|---|---|---|
| Alimentação | US$ 1.548,99 | 9 |
| Transporte | US$ 1.535,19 | 9 |
| Viagem | US$ 1.500,00 | 3 |
| Moradia e contas | US$ 1.500,00 | 3 |
| Compras gerais | US$ 268,20 | 3 |
| Cuidados pessoais | US$ 235,50 | 3 |

Total de consumo: **US$ 6.587,88** em 3 meses (≈ US$ 2.195,96 por mês). Alimentação e Transporte lideram, empatados com Viagem e Moradia por valor.

**Padrão 3 — o que sai da conta e não é consumo.** Pagamentos de dívida e transferências somam **US$ 26.860,50** em saídas; estornos, juros e entradas somam **US$ 1.512,66**. Além disso, 12 compras pequenas (< US$ 20) somam US$ 84,18. Lição: não tratar toda saída como consumo.

## Limitações e avisos
- A Plaid é um **laboratório**: não representa o Open Finance brasileiro, que em produção exige consentimento e segurança.
- Valores em **USD**, sem conversão para reais.
