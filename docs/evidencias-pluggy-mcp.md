# Evidências — consulta à documentação da Pluggy via MCP

Servidor MCP: `https://mcp.pluggy.ai/mcp` (Streamable HTTP, **sem chave**). Ferramenta usada: `query` (resposta gerada com citações da documentação oficial).
Consulta feita em 26/11/2026 com o script [`scripts/consultar_pluggy_mcp.py`](../scripts/consultar_pluggy_mcp.py) (cliente MCP mínimo em Python: `initialize` → `tools/list` → `tools/call`).

Ferramentas expostas pelo servidor (sem login): `query`, `search_docs`, `search_changelog`, `list_changelog_changes`, `search_recipes`, `search_qa`, `get_guide`, `list_guides` (as demais exigem login de desenvolvedor e não foram usadas).

## P02 — Conceitos com fontes
**Pergunta:** Explique como se eu não fosse técnico: o que é a Pluggy, o que é um Item e qual a diferença entre Item, conta e transação? Dê um exemplo simples e mostre os links das fontes.

**Resposta do MCP (texto integral):**

A Pluggy é uma plataforma que permite que você conecte suas contas bancárias e acesse seus dados financeiros de forma segura e automatizada. 

Um **Item** é uma representação de uma conexão específica entre a Pluggy e uma conta bancária do usuário. Ele armazena as credenciais e parâmetros necessários para coletar dados dessa conta. 

Aqui estão as diferenças entre **Item**, **conta** e **transação**:

- **Item**: É a conexão que você tem com uma conta bancária específica. Por exemplo, se você conectar sua conta do Banco A, isso cria um Item que representa essa conexão.
  
- **Conta**: Refere-se à conta bancária em si, como uma conta corrente ou uma conta poupança. Cada Item pode estar associado a uma ou mais contas.

- **Transação**: São os movimentos financeiros que ocorrem na conta, como depósitos, saques ou pagamentos. Cada conta pode ter várias transações ao longo do tempo.

**Exemplo simples**: Imagine que você tem uma conta corrente no Banco A. Quando você conecta essa conta à Pluggy, um Item é criado para essa conexão. Dentro desse Item, você pode acessar as contas que possui no Banco A e ver todas as transações que ocorreram nessa conta.

Para mais informações, você pode consultar as seguintes fontes:
- [Item — Pluggy Documentation](https://docs.pluggy.ai/pt/docs/connections/item) [1]
- [Como acessar meus próprios dados do Meu Pluggy via API](https://meu.pluggy.ai/api-guide) [4]

Sources:
1. [Item](/pt/docs/connections/item)
2. [Criando um caso de uso do zero](/pt/docs/integration-checklist/use-case)
3. [Como acessar meus próprios dados do Meu Pluggy via API (uso pessoal)?](https://meu.pluggy.ai/api-guide)
4. [Quando uma conexão é atualizada automaticamente? (Meu Pluggy vs clientes Pluggy)](/en/docs)

## P03 — Endpoint atual de transações
**Pergunta:** Qual endpoint da API da Pluggy devo usar hoje para listar as transações de uma conta, quais parâmetros principais e como funciona a paginação?

**Resposta do MCP (texto integral):**

Para listar as transações de uma conta na API da Pluggy, você deve usar o endpoint `GET /v2/transactions`. Este endpoint utiliza paginação baseada em cursor e retorna até 500 transações por página.

### Parâmetros principais:
- `accountId`: ID da conta cujas transações você deseja listar.
- `createdAtFrom`: (opcional) filtra as transações criadas a partir de uma data específica.
- `after`: (opcional) usado para paginar para a próxima página de resultados.

### Funcionamento da paginação:
A paginação é feita através do valor `next` retornado em cada resposta. Você deve solicitar a próxima página usando esse valor até que `next` seja `null`, indicando que não há mais páginas a serem carregadas. Não há parâmetros como `page` ou `pageSize` no endpoint `/v2/transactions` [2][3].

Fontes:
- [Transação — /pt/docs/products/transactions](2)
- [Conceitos Básicos — /pt/docs/reference/basic-concepts](1)

Sources:
1. [Conceitos Básicos](/pt/docs/reference/basic-concepts)
2. [Transação](/pt/docs/products/transactions)
3. [Parcelas de Cartão de Crédito](/pt/docs/products/credit-card-installments)

> Conclusão: bate com o guia do desafio ("Atual: GET /v2/transactions"). Item conecta; conta organiza; transação registra a movimentação.
