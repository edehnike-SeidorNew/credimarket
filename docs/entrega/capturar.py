"""Saca las capturas y los textos de cada pantalla de la demo (con la demo corriendo en el puerto 3010)."""
import os, json
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
CAP = os.path.join(AQUI, "capturas"); TXT = os.path.join(AQUI, "textos")
BASE = "http://localhost:3010"

def guardar(page, nombre, extra=None):
    page.wait_for_timeout(700)
    page.screenshot(path=os.path.join(CAP, nombre + ".png"))
    t = page.inner_text("main") if page.locator("main").count() else page.inner_text("body")
    open(os.path.join(TXT, nombre + ".txt"), "w", encoding="utf-8").write(t)

with sync_playwright() as p:
    nav = p.chromium.launch(channel="msedge")
    ctx = nav.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5, locale="es-AR")
    page = ctx.new_page()

    # Pantallas sin sesión
    page.goto(BASE + "/login"); guardar(page, "01-login")
    page.goto(BASE + "/solicitar"); page.get_by_label("Sí, deseo continuar").check(); guardar(page, "02-solicitar")

    # Sesión de demostración
    r = ctx.request.post(BASE + "/api/auth/mock-login", data={"email": "demo@demo.com"})
    assert r.ok, r.status

    def ir(ruta, nombre, antes=None):
        page.goto(BASE + ruta); page.wait_for_load_state("networkidle")
        if antes: antes(page)
        guardar(page, nombre)

    ir("/solicitudes", "03-solicitudes")
    ir("/solicitudes", "04-solicitud-detalle", lambda pg: pg.get_by_text("Julián Benítez").first.click())
    ir("/legajos", "05-legajos")
    ir("/contratos", "06-contratos")
    ir("/central-deudores", "07-central-deudores")
    ir("/scoring", "08-scoring")
    ir("/mensajes", "09-mensajes")
    ir("/tasas", "10-tasas")
    ir("/clientes", "11-clientes")
    ir("/clientes", "12-ficha-cliente", lambda pg: pg.locator("tbody tr").first.click())
    ir("/prestamos", "13-prestamos")
    ir("/cobranzas", "14-cobranzas")
    ir("/cancelados", "15-cancelados")
    ir("/historial-cliente", "16-historial-cliente")
    ir("/cotizador", "17-cotizador")
    ir("/historial-documentos", "18-historial-documentos")
    ir("/reportes", "19-reportes")
    ir("/usuarios", "20-usuarios")
    ir("/configuracion", "21-configuracion")
    ir("/solicitudes", "22-asistente", lambda pg: pg.get_by_label("Abrir el asistente de IA").click())
    nav.close()
print("ok")
