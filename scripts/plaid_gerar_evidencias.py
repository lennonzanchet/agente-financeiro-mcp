"""Gera docs/evidencias-plaid-mcp.md e os 'prints' (PNG) a partir de .private/dados.json.
Nada sensível é escrito: sem chaves, sem access_token, ids de conta mascarados (últimos 4)."""
import json, collections, html, os, datetime, asyncio
REPO = "/workspace/dio/solucoes/agente-financeiro-mcp"
d = json.load(open(".private/dados.json"))
accts = {a["account_id"]: a for a in d["accounts"]}
txs = sorted(d["transactions"], key=lambda t: (t["date"], t["transaction_id"]), reverse=True)
mask = lambda i: "…" + i[-4:]
usd = lambda v: "Não informado" if v is None else ("-" if v < 0 else "") + "US$ " + f"{abs(v):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
CAT = {"TRAVEL": "Viagem", "FOOD_AND_DRINK": "Alimentação", "TRANSPORTATION": "Transporte", "RENT_AND_UTILITIES": "Moradia e contas",
       "PERSONAL_CARE": "Cuidados pessoais", "GENERAL_MERCHANDISE": "Compras gerais", "LOAN_PAYMENTS": "Pagamento de dívidas",
       "TRANSFER_OUT": "Transferência (saída)", "TRANSFER_IN": "Transferência/juros (entrada)"}
cat = lambda t: (t.get("personal_finance_category") or {}).get("primary") or "OUTROS"
NAO_CONSUMO = {"LOAN_PAYMENTS", "TRANSFER_OUT", "TRANSFER_IN"}
TIPO = {"depository": "Depósito", "credit": "Crédito", "investment": "Investimento", "loan": "Empréstimo"}

# ---------- contas ----------
linhas_contas = []
for a in d["accounts"]:
    b = a["balances"]; t = a["type"]
    if t in ("credit", "loan"):
        atual = usd(b["current"]) + " de dívida"
        disp = (usd(b["available"]) + " de crédito") if b["available"] is not None else "Não informado"
    else:
        atual = usd(b["current"]); disp = usd(b["available"])
    linhas_contas.append([a["name"], f'{TIPO.get(t, t)} · {a["subtype"]}', atual, disp, usd(b["limit"]) if b["limit"] is not None else "Não informado", mask(a["account_id"])])
dinheiro = sum(a["balances"]["available"] or 0 for a in d["accounts"] if a["type"] == "depository")
div_cartoes = sum(a["balances"]["current"] for a in d["accounts"] if a["type"] == "credit")
div_emprest = sum(a["balances"]["current"] for a in d["accounts"] if a["type"] == "loan")
invest = sum(a["balances"]["current"] for a in d["accounts"] if a["type"] == "investment")

# ---------- padrões ----------
saidas = [t for t in txs if t["amount"] > 0]
consumo = [t for t in saidas if cat(t) not in NAO_CONSUMO]
# 1) recorrência: comerciante com mesmo valor em >=3 meses distintos
rec = collections.defaultdict(list)
for t in consumo: rec[(t["name"], t["amount"])].append(t["date"])
recorrentes = [(n, v, sorted(ds)) for (n, v), ds in rec.items() if len({x[:7] for x in ds}) >= 3]
recorrentes.sort(key=lambda x: -x[1])
mensal_recorrente = sum(v for _, v, _ in recorrentes) / 3
# 2) por categoria
por_cat = collections.defaultdict(float); qtd_cat = collections.Counter()
for t in consumo: por_cat[cat(t)] += t["amount"]; qtd_cat[cat(t)] += 1
cats = sorted(por_cat.items(), key=lambda x: -x[1])
tot_consumo = sum(por_cat.values())
meses = sorted({t["date"][:7] for t in consumo})
por_mes = collections.defaultdict(float)
for t in consumo: por_mes[t["date"][:7]] += t["amount"]
# 3) não-consumo e estornos
nc = [t for t in txs if cat(t) in NAO_CONSUMO or t["amount"] < 0]
nc_saida = sum(t["amount"] for t in nc if t["amount"] > 0); nc_entrada = -sum(t["amount"] for t in nc if t["amount"] < 0)
estornos = [t for t in txs if t["amount"] < 0 and cat(t) == "TRAVEL"]
# pequenos e frequentes
peq = [t for t in consumo if t["amount"] < 20]
res = {
 "periodo": d["periodo"], "contas": len(d["accounts"]), "transacoes": len(txs), "total_api": d["total"],
 "consumo_total": round(tot_consumo, 2), "dinheiro": dinheiro, "div_cartoes": div_cartoes, "div_emprest": round(div_emprest, 2), "invest": round(invest, 2),
 "por_cat": {k: round(v, 2) for k, v in cats}, "por_mes": {k: round(v, 2) for k, v in por_mes.items()},
 "recorrentes": [(n, v, len(ds)) for n, v, ds in recorrentes], "mensal_recorrente": round(mensal_recorrente, 2),
 "nc_saida": round(nc_saida, 2), "nc_entrada": round(nc_entrada, 2), "pequenos": (len(peq), round(sum(t["amount"] for t in peq), 2)),
}
json.dump(res, open(".private/resumo.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1))

# ---------- HTML helpers ----------
CSS = """body{font-family:system-ui,Segoe UI,Arial;margin:0;padding:24px;background:#fff;color:#1c2321;width:1180px}
h1{font-size:22px;color:#0b4d3a;margin:0 0 4px}.sub{color:#555;font-size:13px;margin-bottom:14px}
table{border-collapse:collapse;width:100%;font-size:14px}th{background:#e6f0ec;text-align:left;padding:8px 10px}td{padding:7px 10px;border-bottom:1px solid #ddd}
.num{text-align:right;white-space:nowrap}.tag{background:#fff7e0;color:#7a5b00;padding:2px 8px;border-radius:10px;font-size:12px}
.nota{background:#f3f4f5;border-radius:8px;padding:10px 14px;margin-top:12px;font-size:13px;color:#333}.ok{color:#0b4d3a;font-weight:600}
.bar{background:#0b4d3a;height:14px;border-radius:3px}"""
def page(titulo, sub, corpo): return f"<html><head><meta charset=utf-8><style>{CSS}</style></head><body><h1>{html.escape(titulo)}</h1><div class=sub>{html.escape(sub)}</div>{corpo}</body></html>"
def table(head, rows, numcols=()):
    h = "".join(f"<th>{html.escape(x)}</th>" for x in head)
    r = "".join("<tr>" + "".join(f"<td class='{'num' if i in numcols else ''}'>{c if str(c).startswith('<') else html.escape(str(c))}</td>" for i, c in enumerate(row)) + "</tr>" for row in rows)
    return f"<table><tr>{h}</tr>{r}</table>"
SUB = f"Plaid Sandbox · dados fictícios · via MCP mcp-server-plaid · período {d['periodo'][0]} a {d['periodo'][1]} · valor positivo = saída"
pages = {}
pages["plaid-1-contas-e-saldos"] = page(f"Plaid Sandbox — {len(d['accounts'])} contas e saldos (USD)", SUB,
    table(["Conta", "Tipo", "Saldo atual", "Disponível", "Limite", "ID"], linhas_contas) +
    f"<div class=nota>Dinheiro disponível (depósitos): <b>{usd(dinheiro)}</b> · Dívida em cartões: <b>{usd(div_cartoes)}</b> · Empréstimos: <b>{usd(div_emprest)}</b> · Investimentos: <b>{usd(invest)}</b>. Nos cartões/empréstimos o saldo atual é o valor devido, não é dinheiro disponível.</div>")
tx_rows = [[t["date"], t["name"], CAT.get(cat(t), cat(t)), accts[t["account_id"]]["name"], usd(t["amount"]), "Saída" if t["amount"] > 0 else "Entrada", "pendente" if t["pending"] else "confirmada"] for t in txs[:16]]
pages["plaid-2-transacoes"] = page(f"Plaid Sandbox — {len(txs)} transações (16 mais recentes)", SUB,
    table(["Data", "Descrição", "Categoria", "Conta", "Valor", "Sentido", "Situação"], tx_rows, numcols=(4,)) +
    f"<div class=nota>Total retornado por /transactions/get: <b>{d['total']}</b>, todas as páginas percorridas. Moeda: USD (preservada).</div>")
bars = "".join(f"<tr><td>{CAT.get(k,k)}</td><td class=num>{usd(v)}</td><td class=num>{qtd_cat[k]}</td><td class=num>{100*v/tot_consumo:.1f}%</td><td><div class=bar style='width:{max(2,int(260*v/cats[0][1]))}px'></div></td></tr>" for k, v in cats)
rec_rows = [[n, usd(v), f"{len(ds)} meses", ", ".join(x[5:] for x in ds)] for n, v, ds in recorrentes]
pages["plaid-3-padroes-de-gasto"] = page("Plaid Sandbox — 3 padrões de gasto", SUB,
    f"<h3>Padrão 1 — Gastos recorrentes (mesmo comerciante e valor em 3 meses)</h3>" + table(["Comerciante", "Valor", "Frequência", "Datas (MM-DD)"], rec_rows, numcols=(1,)) +
    f"<div class=nota>Recorrentes somam <b>{usd(mensal_recorrente)}</b> por mês.</div>"
    f"<h3>Padrão 2 — Consumo por categoria (exclui dívidas, transferências e estornos)</h3><table><tr><th>Categoria</th><th>Total</th><th>Qtd</th><th>%</th><th></th></tr>{bars}</table>"
    f"<div class=nota>Consumo confirmado: <b>{usd(tot_consumo)}</b> em {sum(qtd_cat.values())} saídas, em {len(meses)} meses (≈ {usd(tot_consumo/len(meses))}/mês).</div>"
    f"<h3>Padrão 3 — O que sai da conta mas não é consumo</h3>" + table(["Item", "Valor"], [["Pagamentos de dívida e transferências (saídas)", usd(nc_saida)], ["Estornos, juros e entradas", usd(nc_entrada)], ["Gastos pequenos e frequentes (< US$ 20)", f"{res['pequenos'][0]} compras = {usd(res['pequenos'][1])}"]], numcols=(1,)) +
    "<div class=nota>Não tratar toda saída como consumo: pagamento de empréstimo/cartão e transferência entre contas não são gasto de consumo.</div>")
async def render():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1230, "height": 400})
        for nome, h in pages.items():
            await pg.set_content(h); await pg.screenshot(path=f"{REPO}/prints/{nome}.png", full_page=True)
        await b.close()
asyncio.run(render())
json.dump({"linhas_contas": linhas_contas}, open(".private/tmp.json", "w"))
# guarda estruturas para o markdown
import pickle; pickle.dump(dict(linhas_contas=linhas_contas, tx_rows=tx_rows, cats=cats, qtd_cat=dict(qtd_cat), recorrentes=recorrentes, por_mes=dict(por_mes), res=res, CAT=CAT), open(".private/md.pkl", "wb"))
