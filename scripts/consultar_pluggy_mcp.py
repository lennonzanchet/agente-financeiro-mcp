import json, sys, urllib.request
URL="https://mcp.pluggy.ai/mcp"
def call(method, params, id=1):
    req=urllib.request.Request(URL, data=json.dumps({"jsonrpc":"2.0","id":id,"method":method,"params":params}).encode(),
        headers={"Content-Type":"application/json","Accept":"application/json, text/event-stream"})
    raw=urllib.request.urlopen(req, timeout=60).read().decode()
    for line in raw.splitlines():
        if line.startswith("data:"): return json.loads(line[5:])
    return json.loads(raw)
if __name__=="__main__":
    call("initialize",{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"dio","version":"1"}})
    if sys.argv[1]=="list":
        r=call("tools/list",{},2)
        for t in r["result"]["tools"]: print(t["name"], "::", t.get("description","")[:200], "::", json.dumps(t.get("inputSchema",{}).get("properties",{}))[:300])
    else:
        r=call("tools/call",{"name":sys.argv[1],"arguments":json.loads(sys.argv[2])},3)
        print(json.dumps(r,ensure_ascii=False)[:6000])
