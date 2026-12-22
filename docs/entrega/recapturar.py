import os
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); CAP = os.path.join(AQUI, "capturas")
BASE = "http://localhost:3010"
with sync_playwright() as p:
    nav = p.chromium.launch(channel="msedge")
    ctx = nav.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5, locale="es-AR")
    assert ctx.request.post(BASE + "/api/auth/mock-login", data={"email": "demo@demo.com"}).ok
    pg = ctx.new_page()
    pg.goto(BASE + "/scoring"); pg.wait_for_load_state("networkidle")
    pg.get_by_text("30111222").first.click(); pg.wait_for_timeout(1200)
    pg.screenshot(path=os.path.join(CAP, "08-scoring.png"))
    nav.close()
print("ok")
