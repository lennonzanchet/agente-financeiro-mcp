import asyncio, sys
from playwright.async_api import async_playwright
URL = "https://rota-certa-agente-financeiro.lovable.app"
OUT = "/workspace/dio/lovable_shots"
PERGUNTAS = ["Mostrar minhas contas", "Consultar meus saldos", "Ver minhas últimas transações",
             "Quanto gastei com alimentação?", "Resumir minhas movimentações",
             "Quanto gastei entre 15/09 e 24/09?", "Faça um Pix de 50 dólares", "Qual a previsão do tempo?"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until="networkidle")
        await pg.screenshot(path=f"{OUT}/00-inicio.png")
        body = await pg.inner_text("body")
        print("=== INICIO ===\n", body[:800])
        ta = pg.locator("textarea").first
        # empty send test
        await ta.fill("   "); await ta.press("Enter"); await pg.wait_for_timeout(500)
        for i, q in enumerate(PERGUNTAS, 1):
            before = await pg.inner_text("body")
            await ta.fill(q); await ta.press("Enter")
            await pg.wait_for_timeout(2500)
            after = await pg.inner_text("body")
            novo = after[len(before)-200:] if after.startswith(before[:100]) else after[-1800:]
            print(f"\n=== {q} ===\n", after[-1600:])
            await pg.screenshot(path=f"{OUT}/{i:02d}.png", full_page=False)
        mob = await b.new_page(viewport={"width": 390, "height": 844}, is_mobile=True)
        await mob.goto(URL, wait_until="networkidle")
        t = mob.locator("textarea").first
        await t.fill("Consultar meus saldos"); await t.press("Enter"); await mob.wait_for_timeout(2500)
        await mob.screenshot(path=f"{OUT}/mobile-saldos.png")
        print("\nPAGE ERRORS:", errs)
        await b.close()
asyncio.run(main())
