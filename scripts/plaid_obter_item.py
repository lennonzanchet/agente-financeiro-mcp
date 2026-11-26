"""Cria um Item de teste na Plaid Sandbox via MCP (mcp-server-plaid, STDIO).
O access_token é gravado em .private/ (fora do git, chmod 600) e NUNCA é impresso."""
import asyncio, os, json, sys, stat
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    env = {k: os.environ[k] for k in ("PLAID_CLIENT_ID", "PLAID_SECRET", "PATH", "HOME") if k in os.environ}
    params = StdioServerParameters(command="uvx", args=["mcp-server-plaid"], env=env)
    with open(os.devnull, "w") as devnull:
        async with stdio_client(params, errlog=devnull) as (r, w):
            async with ClientSession(r, w) as s:
                await s.initialize()
                tools = (await s.list_tools()).tools
                t = [x for x in tools if x.name == "get_sandbox_access_token"][0]
                #print("schema:", json.dumps((getattr(t, "inputSchema", None) or t.input_schema), ensure_ascii=False)[:900])
                res = await s.call_tool("get_sandbox_access_token", {"initial_products": "transactions"})
                txt = "".join(getattr(c, "text", "") for c in res.content)
                os.makedirs(".private", exist_ok=True)
                import re
                m_tok = re.search(r"Access Token:\s*(\S+)", txt)
                m_item = re.search(r"Item ID:\s*(\S+)", txt)
                ok = bool(m_tok)
                print("is_error:", res.is_error, "| access_token recebido:", ok, "| item_id:", m_item.group(1) if m_item else None)
                if ok:
                    p = ".private/item.json"
                    json.dump({"access_token": m_tok.group(1), "item_id": m_item.group(1) if m_item else None}, open(p, "w"))
                    os.chmod(p, stat.S_IRUSR | stat.S_IWUSR)
                else:
                    print("resposta sem token (não impressa por segurança); tamanho:", len(txt))

asyncio.run(main())
