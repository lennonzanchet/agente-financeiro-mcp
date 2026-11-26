"""Consulta a Plaid Sandbox (accounts/get, accounts/balance/get, transactions/get) com o Item de teste.
Segredos vêm do ambiente/.private; nada disso é impresso. Saída bruta fica em .private/ (fora do git)."""
import json, os, time, urllib.request, urllib.error, datetime
BASE = "https://sandbox.plaid.com"
item = json.load(open(".private/item.json"))
def post(path, body):
    body = {"client_id": os.environ["PLAID_CLIENT_ID"], "secret": os.environ["PLAID_SECRET"], "access_token": item["access_token"], **body}
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    try:
        return json.load(urllib.request.urlopen(req, timeout=60))
    except urllib.error.HTTPError as e:
        return json.load(e)
contas = post("/accounts/get", {})
print("accounts/get:", "ok" if "accounts" in contas else contas.get("error_code"), len(contas.get("accounts", [])), "contas")
bal = post("/accounts/balance/get", {})
print("accounts/balance/get:", "ok" if "accounts" in bal else bal.get("error_code"))
fim = datetime.date.today(); ini = fim - datetime.timedelta(days=90)
txs, total = [], None
for tentativa in range(10):
    r = post("/transactions/get", {"start_date": str(ini), "end_date": str(fim), "options": {"count": 100, "offset": 0}})
    if r.get("error_code") == "PRODUCT_NOT_READY":
        print("PRODUCT_NOT_READY, aguardando..."); time.sleep(5); continue
    break
if "transactions" not in r:
    print("erro:", r.get("error_code"), r.get("error_message")); raise SystemExit(1)
total = r["total_transactions"]; txs = r["transactions"]
while len(txs) < total:  # percorre TODAS as páginas
    r = post("/transactions/get", {"start_date": str(ini), "end_date": str(fim), "options": {"count": 100, "offset": len(txs)}})
    txs += r["transactions"]
print(f"transactions/get: {len(txs)} de {total} transações, {ini} a {fim}")
json.dump({"accounts": contas["accounts"], "balances": bal.get("accounts"), "transactions": txs, "periodo": [str(ini), str(fim)], "total": total},
          open(".private/dados.json", "w"))
os.chmod(".private/dados.json", 0o600)
