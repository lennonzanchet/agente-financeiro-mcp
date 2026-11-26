# Configuração dos servidores MCP (Pluggy e Plaid)

Baseado no *Guia prático* do desafio (páginas 6, 12–16 e 30). **Você** precisa fazer estes passos no seu computador; eles envolvem chaves pessoais que não devem ser versionadas nem aparecer em print.

## 1. Pluggy — documentação (sem chave)
Servidor remoto, tipo **HTTP com streaming (Streamable HTTP)**:

| Campo | Valor |
|---|---|
| Nome | `pluggy` |
| Tipo | Streamable HTTP |
| URL | `https://mcp.pluggy.ai/mcp` |
| Token / cabeçalhos | vazios |

No Codex: *Configurações › Plug-ins › MCPs › Adicionar* (o menu pode variar por versão). Confirme com `/mcp` e peça, por exemplo:

> Use o MCP da Pluggy para explicar, como se eu não fosse técnico: o que é a Pluggy, o que é um Item e a diferença entre Item, conta e transação. Mostre os links das fontes.

Dica do guia: peça só busca de documentação; não execute operações de escrita.

## 2. Plaid Sandbox — dados fictícios (precisa de chaves)
1. Crie conta em <https://dashboard.plaid.com/> e copie, em *Developers › Keys*, o **Client ID** e o **secret de Sandbox**.
2. Instale o `uv` (https://docs.astral.sh/uv/) e descubra o caminho do `uvx`:
   ```bash
   uv --version
   command -v uvx      # Windows (PowerShell): Get-Command uvx
   ```
3. Adicione um servidor **STDIO**:

| Campo | Valor |
|---|---|
| Nome | `plaid` |
| Tipo | STDIO |
| Comando | caminho completo do `uvx` (resultado do passo 2) |
| Argumentos | `mcp-server-plaid` |
| Variável de ambiente | `PLAID_CLIENT_ID` = seu Client ID |
| Variável de ambiente | `PLAID_SECRET` = seu secret de **Sandbox** |

Equivalente no `~/.codex/config.toml` (**não versione este arquivo com os valores preenchidos**):

```toml
[mcp_servers.pluggy]
url = "https://mcp.pluggy.ai/mcp"

[mcp_servers.plaid]
command = "/CAMINHO/COMPLETO/DO/uvx"
args = ["mcp-server-plaid"]
env = { PLAID_CLIENT_ID = "COLE_AQUI", PLAID_SECRET = "COLE_AQUI" }
```

4. Salve e reinicie o Codex (a 1ª inicialização pode baixar dependências).

## 3. Consultando o banco fictício (prompts sugeridos)
- *Crie um Item de teste na Plaid Sandbox com o produto `transactions`, dados prontos, sem webhook.*
- *Liste as contas e saldos, e busque todas as páginas de transações dos últimos 90 dias.*
- *Monte tabelas com três padrões de gasto. Lembre: na Plaid, valor positivo é saída.*

Tire prints das tabelas e salve em `prints/` (sem chaves à mostra).

## Avisos
- A Plaid é só um laboratório e **não representa o Open Finance brasileiro**, que em produção exige consentimento e segurança.
- Os MCPs locais **não** ficam automaticamente disponíveis ao app web: para o chat publicado usar a Plaid é preciso um backend com os segredos (Etapa 2).
- Saldo de cartão aparece como **dívida** (não é dinheiro disponível).
