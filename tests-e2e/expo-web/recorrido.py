"""Recorrido automatizado de la app Expo en tamaño de teléfono, con cada perfil (Etapa 5, Ruta B).

La app de React Native se compila para un navegador común con piezas de reemplazo (shims/), así cada
historia se puede recorrer de forma automática con Playwright. No reemplaza la prueba en Expo Go con
teléfonos reales (M1–M23 de docs/plan-pruebas.md): comprueba la lógica de las pantallas, los textos,
los permisos por perfil y los flujos completos.

Requisitos: Node 22 con esbuild, react y react-dom (NODE_PATH), Python 3 y Playwright. Ver README.md.
    node tests-e2e/expo-web/build.mjs
    python3 -m http.server 8770 --directory tests-e2e/expo-web/out   (en otra ventana)
    python3 tests-e2e/expo-web/recorrido.py [URL] [carpeta_capturas]
"""
import asyncio
import os
import re
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8770/index.html"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "capturas"
CHROME = os.environ.get("CHROME_PATH")
results = []
PNG_URI = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNg+M/AAAADAAH+"
           "jVvmAAAAAElFTkSuQmCC")


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail and not cond else ""))


WIDE = []


def tid(test_id):
    return f'[data-testid="{test_id}"]'


async def shot(page, name):
    os.makedirs(SHOTS, exist_ok=True)
    if await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"):
        WIDE.append(name)
    try:  # the capture shows the screen, not a message left by a previous step
        await page.wait_for_selector(tid("toast"), state="detached", timeout=4500)
    except Exception:
        pass
    await page.wait_for_timeout(300)
    await page.screenshot(path=os.path.join(SHOTS, f"{name}.png"))


async def text(page):
    return await page.inner_text("#root")


async def route(page):
    return await page.evaluate("window.__marielisa?.route()?.name || ''")


async def go(page, name, param=None):
    """Opens a screen by name, like a link would (the access rules still apply)."""
    await page.evaluate("([n, p]) => window.__marielisa.go(n, p)", [name, param])
    await page.wait_for_timeout(350)


async def wait_screen(page, test_id, timeout=6000):
    await page.wait_for_selector(tid(test_id), timeout=timeout)
    await page.wait_for_timeout(200)


async def tap(page, test_id):
    await page.click(tid(test_id))


async def button(page, name):
    await page.get_by_role("button", name=name, exact=True).first.click()


async def login(page, chip_id, accept=True):
    await go(page, "login")
    await wait_screen(page, "screen-login")
    await tap(page, chip_id)
    await tap(page, "login-submit")
    if accept:
        await wait_screen(page, "privacy-accept")
        await tap(page, "privacy-accept")
        await tap(page, "privacy-continue")
    await page.wait_for_timeout(600)


async def logout(page):
    await page.click(tid("tab-mas") + ", " + tid("tab-cuenta"))
    await page.wait_for_timeout(400)
    await tap(page, "logout")
    await wait_screen(page, "screen-login")


async def pick(page, uri=PNG_URI, mime="image/png", name="comprobante.png", size=68):
    await page.evaluate("(a) => { window.__nextPick = a }", {"uri": uri, "mimeType": mime, "fileName": name, "fileSize": size})


async def sales_count(page):
    await page.click(tid("tab-ventas"))
    await wait_screen(page, "screen-sales")
    await page.locator("[data-testid^='sale-']").or_(page.get_by_text("Aún no hay ventas hoy")).first.wait_for()
    return await page.locator("[data-testid^='sale-']").count()


async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]) if CHROME else await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True,
                                        has_touch=True, locale="es-EC", timezone_id="America/Guayaquil")
        page = await ctx.new_page()
        console = []
        page.on("console", lambda m: console.append(f"{m.type}: {m.text}") if m.type == "error" and "favicon" not in m.text and "404" not in m.text else None)
        page.on("pageerror", lambda e: console.append(f"pageerror: {e}"))

        await page.goto(BASE)
        await wait_screen(page, "screen-shop")
        check("Sin sesión, la app abre en el catálogo", await route(page) == "catalogo")

        # ---------- Política (HU-15 C1) ----------
        await go(page, "politica")
        await wait_screen(page, "policy-text")
        txt = await text(page)
        check("HU-15 C1: la política se ve sin iniciar sesión, con datos, uso, quién los ve, tiempo y borrado",
              all(s in txt for s in ["Qué datos guardamos", "Para qué", "Quién los ve", "Cuánto tiempo", "borrado"]))
        await shot(page, "p03-politica-publica")

        await go(page, "login")
        await wait_screen(page, "screen-login")
        await shot(page, "p01-inicio-de-sesion")
        check("La barra inferior no aparece en Iniciar sesión", await page.locator(tid("tab-catalogo")).count() == 0)
        await page.fill(tid("login-email"), "vendedora@demo.ec")
        await page.fill(tid("login-password"), "incorrecta")
        await tap(page, "login-submit")
        await wait_screen(page, "login-error")
        check("HU-01 C3: contraseña incorrecta → mensaje genérico",
              (await page.inner_text(tid("login-error"))).strip() == "Correo o contraseña incorrectos")
        await shot(page, "p01-error-credenciales")

        # ---------- Recuperar contraseña con código (HU-01 C4) ----------
        await tap(page, "go-recover")
        await wait_screen(page, "screen-recover")
        await page.fill(tid("recover-email"), "vendedora2@demo.ec")
        await tap(page, "recover-send")
        await wait_screen(page, "recover-code")
        check("HU-01 C4: recuperar contraseña muestra el aviso del código", "código de 6 dígitos" in await page.inner_text(tid("recover-msg")))
        await shot(page, "p02-recuperar-contrasena")
        await page.fill(tid("recover-code"), "000000")
        await page.fill(tid("recover-pw1"), "nueva1234")
        await page.fill(tid("recover-pw2"), "nueva1234")
        await tap(page, "recover-save")
        await page.wait_for_timeout(500)
        check("HU-01 C4: un código equivocado no cambia la contraseña", "no es válido" in await page.inner_text(tid("recover-msg")))
        await page.fill(tid("recover-code"), "123456")
        await tap(page, "recover-save")
        await wait_screen(page, "privacy-accept")
        check("HU-01 C4: con el código correcto entra con la contraseña nueva (y pide aceptar la política)", await route(page) == "aceptar-politica")
        await page.click(tid("privacy-continue"), force=True)
        await page.wait_for_timeout(200)
        check("HU-15 C2: 'Aceptar y continuar' no avanza sin marcar la casilla", await route(page) == "aceptar-politica")
        await page.get_by_role("button", name="Cerrar sesión").click()
        await wait_screen(page, "screen-login")

        # ---------- Administradora ----------
        await go(page, "login")
        await tap(page, "demo-u-admin")
        await tap(page, "login-submit")
        await wait_screen(page, "privacy-accept")
        check("HU-15 C2: mientras no acepta, no hay barra de navegación", await page.locator(tid("tab-inicio")).count() == 0)
        await go(page, "ventas")
        check("HU-15 C2: abrir otra pantalla vuelve a la política", await route(page) == "aceptar-politica")
        await shot(page, "p03-aceptar-politica")
        await tap(page, "privacy-accept")
        await tap(page, "privacy-continue")
        await page.wait_for_selector("text=Hola, Lucía")
        await shot(page, "p04-inicio-administradora")
        check("HU-12: la administradora ve el aviso de stock bajo en Inicio", "stock bajo" in await text(page))

        await page.click(tid("home-alerts") + " >> text=\"Ver\"")
        await wait_screen(page, "screen-alerts")
        rows = await page.locator("[data-testid^='alert-']").all_inner_texts()
        stocks = [int(re.findall(r"(\d+)\s*$", r.replace("›", "").strip())[0]) for r in rows]
        check("HU-12 C1: alertas ordenadas de menor a mayor stock", stocks == sorted(stocks), str(stocks))
        check("HU-12 C2: la agotada con ventas recientes aparece primero, marcada", "Agotada" in rows[0] and "últimos 30 días" in rows[0])
        await shot(page, "p11-alertas")

        # Prenda nueva (HU-04)
        await page.click(tid("tab-inventario"))
        await wait_screen(page, "screen-inventory")
        await tap(page, "inv-new")
        await wait_screen(page, "screen-product-form")
        await page.fill(tid("product-name"), "Blusa <b>Prueba</b> con un nombre bastante largo para revisar")
        await tap(page, "product-cat-blusa")
        await page.fill(tid("product-price"), "0")
        for s in ["S", "M", "L"]:
            await tap(page, f"product-size-{s}")
        for c in ["negro", "Rojo"]:
            await page.fill(tid("product-new-color"), c)
            await tap(page, "product-add-color")
        await page.fill(tid("product-new-color"), "NEGRO")
        await tap(page, "product-add-color")
        check("HU-04 C3: color repetido avisa que la variante ya existe", "ya existe" in await page.inner_text(tid("product-msg")))
        check("HU-04 C1: se crearán 6 variantes con stock 0", "6 variantes" in await page.inner_text(tid("variants-summary")))
        await pick(page, uri=PNG_URI)
        await tap(page, "pick-photo")
        await tap(page, "product-save")
        await page.wait_for_timeout(300)
        check("HU-04 C2: precio 0 → 'Ingresa un precio mayor a $0'", "Ingresa un precio mayor a $0" in await page.inner_text(tid("product-msg")))
        await shot(page, "p09-prenda-nueva-error")
        await page.fill(tid("product-price"), "45")
        await tap(page, "product-save")
        await wait_screen(page, "screen-product")
        body = await text(page)
        check("HU-04 C1: la prenda queda con 6 variantes en 0",
              await page.locator("[data-testid^='variant-row-']").count() == 6 and "0 unidades" in body)
        check("Seguridad: el nombre con HTML se muestra como texto", "<b>Prueba</b>" in body)
        check("HU-04: la foto elegida queda en la prenda", await page.locator(tid("screen-product") + " img").count() == 1)
        await shot(page, "p08-detalle-prenda")
        product_id = (await page.evaluate("window.__marielisa.route().param"))

        # Movimiento de stock (HU-05)
        await page.locator("[data-testid^='move-']").first.click()
        await wait_screen(page, "screen-movement")
        await page.fill(tid("move-value"), "5")
        await tap(page, "move-save")
        await page.wait_for_timeout(250)
        check("HU-05 C3: sin motivo → 'Indica un motivo'", "Indica un motivo" in await page.inner_text(tid("move-msg")))
        await page.fill(tid("move-reason"), "Ingreso desde el taller")
        check("HU-05 C1: vista previa 0 + 5 = 5", (await page.inner_text(tid("stock-after"))).strip() == "5")
        await shot(page, "p10-movimiento")
        await tap(page, "move-save")
        await wait_screen(page, "screen-product")
        await page.locator("[data-testid^='move-']").first.click()
        await wait_screen(page, "screen-movement")
        body = await text(page)
        check("HU-05 C1: el movimiento queda en el historial con la autora", "Ingreso desde el taller" in body and "Lucía Torres" in body)
        await tap(page, "type-adjustment")
        await page.fill(tid("move-value"), "-1")
        await page.fill(tid("move-reason"), "Conteo físico")
        await tap(page, "move-save")
        await page.wait_for_timeout(250)
        check("HU-05 C3: stock negativo → 'El stock no puede ser negativo'", "El stock no puede ser negativo" in await page.inner_text(tid("move-msg")))
        await page.fill(tid("move-value"), "3")
        await tap(page, "move-save")
        await wait_screen(page, "screen-product")
        check("HU-05 C2: ajuste a 3 por conteo físico", "3 unidades" in await text(page))
        await tap(page, "header-back")
        await wait_screen(page, "screen-inventory")
        check("La flecha ← de la prenda vuelve al inventario", await route(page) == "inventario")

        # Desactivar (HU-04 C4)
        await go(page, "prenda-editar", product_id)
        await wait_screen(page, "toggle-active")
        await tap(page, "toggle-active")
        await wait_screen(page, "screen-product")
        check("HU-04 C4: la prenda se desactiva (no se elimina)", "Desactivada" in await text(page))
        await go(page, "nueva-venta")
        await wait_screen(page, "screen-new-sale")
        await page.fill(tid("sale-search"), "Prueba")
        check("HU-04 C4: la prenda desactivada no aparece en Nueva venta", "No hay prendas con ese nombre" in await text(page))
        await page.fill(tid("sale-search"), "")

        # Ajustes (admin)
        await page.click(tid("tab-mas"))
        await wait_screen(page, "settings")
        await page.fill(tid("set-threshold"), "3")
        await tap(page, "settings-save")
        await wait_screen(page, "settings-msg")
        check("HU-12: la administradora puede cambiar el límite", "guardado" in await page.inner_text(tid("settings-msg")))
        await shot(page, "p13-mas-administradora")
        await logout(page)

        # ---------- Vendedora ----------
        await login(page, "demo-u-seller")
        check("HU-01 C1: la vendedora entra a 'Nueva venta'", await route(page) == "nueva-venta")
        check("HU-01 C1: la vendedora no ve menús de ajustes de stock", "Ajuste" not in await text(page))
        for name, param in [("alertas", None), ("movimiento", "1"), ("prenda-nueva", None)]:
            await go(page, name, param)
            check(f"HU-01 C1: la vendedora no abre '{name}'", await route(page) != name)
        await page.click(tid("tab-inicio"))
        await page.wait_for_selector("text=Hola, Ana")
        check("Mapa de pantallas: la vendedora no ve el aviso de alertas en Inicio", "stock bajo" not in await text(page))
        await shot(page, "p04-inicio-vendedora")
        await page.click(tid("tab-inventario"))
        await wait_screen(page, "screen-inventory")
        body = await text(page)
        check("P8: la vendedora solo consulta el inventario", "+ Prenda" not in body and "Solo consulta" in body)
        await shot(page, "p08-inventario-vendedora")

        before = await sales_count(page)
        await tap(page, "sales-new")
        await wait_screen(page, "screen-new-sale")
        await tap(page, "sale-product-3")  # Date Night Dress (M agotada)
        chip = page.locator(tid("sale-variant-8"))
        check("HU-06 C2: la variante con stock 0 aparece 'Agotado' y no se puede elegir",
              await chip.get_attribute("aria-disabled") == "true" and "Agotado" in await chip.inner_text())
        await tap(page, "sale-variant-7")
        await tap(page, "sale-submit")
        await page.wait_for_timeout(300)
        check("HU-06 C4: sin canal → 'Elige el canal de venta'", "Elige el canal de venta" in await page.inner_text(tid("sale-msg")))
        await tap(page, "sale-channel-instagram")
        await page.fill(tid("sale-cname"), "Clienta de prueba")
        await page.fill(tid("sale-cphone"), "0990000011")
        await shot(page, "p06-nueva-venta")
        # HU-11 C2: sin conexión no se guarda y no se borra el formulario
        await page.evaluate("window.__setOnline(false)")
        await tap(page, "sale-submit")
        await wait_screen(page, "sale-msg")
        check("HU-11 C2: sin conexión → 'Sin conexión. No se guardó; intenta de nuevo'",
              "Sin conexión. No se guardó; intenta de nuevo" in await page.inner_text(tid("sale-msg")))
        check("HU-11: se avisa que no hay conexión", await page.locator(tid("offline-banner")).is_visible())
        check("HU-11 C2: lo llenado se conserva", await page.input_value(tid("sale-cphone")) == "0990000011"
              and "Date Night Dress S/Azul marino" in await text(page))
        await shot(page, "p06-sin-conexion")
        await page.evaluate("window.__setOnline(true)")
        # HU-10 C2: doble toque
        await page.dblclick(tid("sale-submit"))
        await wait_screen(page, "screen-sales")
        after = await sales_count(page)
        check("HU-06 C1 y HU-10 C2: doble toque registra una sola venta", after == before + 1, f"{before}->{after}")
        first = await page.locator("[data-testid^='sale-']").first.inner_text()
        check("HU-06 C1: la venta aparece con su canal y número", "Instagram" in first and "#0" in first)
        check("HU-15: la vendedora ve los datos de la clienta", "0990000011" in first)
        await shot(page, "p05-ventas-vendedora")
        # HU-10 C1 y C3: duplicado
        await tap(page, "sales-new")
        await wait_screen(page, "screen-new-sale")
        await tap(page, "sale-channel-instagram")
        await tap(page, "sale-product-3")
        await tap(page, "sale-variant-7")
        await page.fill(tid("sale-cphone"), "0990000011")
        await tap(page, "sale-submit")
        await wait_screen(page, "dialog")
        dialog = await page.inner_text(tid("dialog"))
        check("HU-10 C1: aviso 'Esta venta parece duplicada de la venta #N'", "parece duplicada de la venta #0" in dialog)
        await shot(page, "p07-aviso-duplicado")
        await page.click(tid("dialog") + " >> text=Cancelar")
        await page.wait_for_timeout(250)
        check("HU-10: al cancelar, el formulario se conserva", "Date Night Dress S/Azul marino" in await text(page))
        await tap(page, "sale-submit")
        await wait_screen(page, "dialog")
        await page.click(tid("dialog") + " >> text=Registrar de todas formas")
        await wait_screen(page, "screen-sales")
        await page.wait_for_selector("[data-testid^='sale-']")
        first = await page.locator("[data-testid^='sale-']").first.inner_text()
        check("HU-10 C3: queda 'Confirmada como no duplicada' con el nombre", "Confirmada como no duplicada" in first and "Ana Pérez" in first)

        # Asistente (HU-14)
        await page.click(tid("tab-asistente"))
        await wait_screen(page, "screen-assistant")
        await page.fill(tid("question"), "¿Cuántos Amelie Dress quedan en talla M?")
        await tap(page, "ask")
        await page.wait_for_selector(tid("bot-answer"))
        answer = await page.locator(tid("bot-answer")).last.inner_text()
        check("HU-14 C1: responde cuántos Amelie Dress quedan en talla M", "Amelie Dress en talla M" in answer and "Quedan" in answer, answer)
        check("HU-14 C4: en demo la respuesta indica 'respuesta calculada sin IA'", "respuesta calculada sin IA" in answer)
        await page.get_by_role("button", name="¿Qué fue lo más vendido esta semana?").click()
        await page.wait_for_function("document.querySelectorAll('[data-testid=bot-answer]').length >= 2")
        await page.fill(tid("question"), "¿Cuánto vendió la competencia?")
        await tap(page, "ask")
        await page.wait_for_function("document.querySelectorAll('[data-testid=bot-answer]').length >= 3")
        check("HU-14 C3: no inventa datos de la competencia", "No tengo esa información" in await page.locator(tid("bot-answer")).last.inner_text())
        check("HU-14 C6: el contador de consultas avanza", "3/30 hoy" in await text(page))
        await shot(page, "p12-asistente")
        await logout(page)

        # ---------- Encargada de inventario ----------
        await login(page, "demo-u-inventory")
        await page.wait_for_selector("text=Hola, Rosa")
        body = await text(page)
        check("P4: la encargada ve alertas y movimientos del día", "stock bajo" in body and "movimientos de hoy" in body.lower())
        await shot(page, "p04-inicio-encargada")
        await page.click(tid("tab-asistente"))
        await wait_screen(page, "screen-assistant")
        check("Al cambiar de usuaria no se ve el chat de la anterior (la vendedora preguntó antes)",
              await page.locator(tid("bot-answer")).count() == 0 and "0/30 hoy" in await text(page))
        await page.click(tid("tab-ventas"))
        await wait_screen(page, "screen-sales")
        await page.wait_for_selector("[data-testid^='sale-']")
        body = await text(page)
        check("HU-15 C3: la encargada no ve nombre ni celular de clientas", "Clienta:" not in body and "0990000011" not in body)
        check("P5: la encargada no tiene el botón 'Nueva venta'", "+ Nueva venta" not in body)
        await shot(page, "p05-ventas-encargada")
        await go(page, "nueva-venta")
        check("La encargada no abre 'Nueva venta'", await route(page) != "nueva-venta")
        await go(page, "pedidos")
        check("La encargada no abre 'Pedidos' (tienen datos de clientas)", await route(page) != "pedidos")
        await page.click(tid("tab-inventario"))
        await wait_screen(page, "screen-inventory")
        await shot(page, "p08-inventario-encargada")
        await logout(page)

        # ---------- Clienta de demostración ----------
        await login(page, "demo-u-customer")
        check("HU-01 C2: la clienta entra al catálogo", await route(page) == "catalogo")
        for name in ["inventario", "ventas", "asistente", "pedidos"]:
            await go(page, name)
            check(f"HU-01 C2: la clienta no abre '{name}'", await route(page) == "catalogo")
        await page.click(tid("tab-cuenta"))
        await wait_screen(page, "delete-confirm")
        await page.fill(tid("delete-confirm"), "eliminar")
        check("HU-16 C4: si no escribe ELIMINAR exacto, el botón sigue deshabilitado",
              await page.locator(tid("delete-account")).get_attribute("aria-disabled") == "true")
        await page.fill(tid("delete-confirm"), "ELIMINAR")
        await tap(page, "delete-account")
        await wait_screen(page, "delete-msg")
        check("HU-16 C3: con un pedido enviado sin entregar no se puede eliminar la cuenta", "Tienes un pedido en curso" in await page.inner_text(tid("delete-msg")))
        await tap(page, "logout")
        await wait_screen(page, "screen-login")

        # ---------- Visitante y clienta nueva: compra completa ----------
        await go(page, "catalogo")
        await wait_screen(page, "screen-shop")
        cards = page.locator("[data-testid^='shop-card-']")
        check("HU-07: el catálogo se ve sin iniciar sesión y todas las prendas tienen foto",
              await cards.count() == 16 and await page.locator("[data-testid^='shop-card-'] img").count() == 16)
        grid = await text(page)
        check("HU-07 C4: no se muestran cantidades de stock, solo disponibilidad",
              re.search(r"\d+ (unidades|u\.)", grid) is None and ("Disponible" in grid or "Últimas" in grid))
        check("H6: en la cabecera del Catálogo están el logo \"M\" y el ícono del carrito",
              await page.locator(tid("header-logo")).is_visible() and await page.locator(tid("header-cart")).is_visible())
        check("HU-21 C6: sin sesión no aparece la pestaña \"Asistente\" de la clienta", await page.locator(tid("tab-asistente-clienta")).count() == 0)
        await shot(page, "p15-catalogo")
        await tap(page, "cat-vestido")
        await tap(page, "size-M")
        names = [await c.get_attribute("aria-label") for c in await cards.all()]
        names = [n.split(",")[0] for n in names]
        check("HU-07 C1: Vestidos + talla M muestra solo vestidos con unidades en M (sin Date Night Dress, agotado en M)",
              names and not any(n in names for n in ["Royal Top", "Blusa Ópera", "Royal Pant", "Martini Set", "Date Night Dress"])
              and "Amelie Dress" in names, str(names))
        await tap(page, "color-Vino")
        await page.wait_for_selector("text=Quitar filtros")
        check("HU-07 C3: sin resultados → 'No hay prendas con esos filtros' y 'Quitar filtros'", "No hay prendas con esos filtros" in await text(page))
        await button(page, "Quitar filtros")
        await page.wait_for_selector("[data-testid^='shop-card-']")
        await tap(page, "shop-card-3")
        await wait_screen(page, "screen-shop-product")
        sold = page.locator(tid("variant-M"))
        check("HU-07 C2: la variante agotada aparece 'Agotado' y no se puede elegir", await sold.get_attribute("aria-disabled") == "true")
        await tap(page, "variant-S")
        await page.get_by_role("button", name="Agregar una unidad").click()
        await shot(page, "p16-prenda-clienta")
        await tap(page, "add-to-cart")
        await page.wait_for_selector("text=Prenda agregada.")
        check("El contador del carrito aparece en la barra", "2 prendas" in (await page.locator(tid("tab-carrito")).get_attribute("aria-label")))
        await page.click(tid("tab-catalogo"))
        await wait_screen(page, "screen-shop")
        check("H6: el ícono del carrito de la cabecera muestra el número de prendas",
              (await page.inner_text(tid("header-cart-count"))).strip() == "2" and "2 prendas" in await page.locator(tid("header-cart")).get_attribute("aria-label"))
        await shot(page, "p15-catalogo-con-carrito")
        await tap(page, "header-cart")
        await wait_screen(page, "screen-cart")
        check("H6: el ícono de la cabecera lleva al Carrito y la pestaña Carrito sigue abajo",
              await route(page) == "carrito" and await page.locator(tid("tab-carrito")).is_visible())
        await page.reload()  # cerrar y abrir la app
        await wait_screen(page, "screen-shop")
        await page.click(tid("tab-carrito"))
        await wait_screen(page, "screen-cart")
        await page.wait_for_selector("text=Date Night Dress S/Azul marino")
        check("HU-08 C6: el carrito conserva sus prendas al cerrar y abrir la app", "Date Night Dress" in await text(page))
        check("Sin cuenta, el carrito pide iniciar sesión para pedir", await page.locator(tid("cart-login")).is_visible())
        await tap(page, "cart-login")
        await wait_screen(page, "screen-login")
        await tap(page, "go-register")
        await wait_screen(page, "screen-register")
        check("HU-02 C5: sin aceptar la política, 'Crear cuenta' está deshabilitado",
              await page.locator(tid("reg-submit")).get_attribute("aria-disabled") == "true")
        await page.fill(tid("reg-name"), "Lorena Nueva")
        await page.fill(tid("reg-email"), "clienta@demo.ec")
        await page.fill(tid("reg-phone"), "0991112233")
        await page.fill(tid("reg-cedula"), "1203456789")
        await page.locator(tid("reg-cedula")).blur()
        await page.fill(tid("reg-password"), "segura123")
        await tap(page, "reg-privacy")
        await tap(page, "reg-submit")
        await page.wait_for_timeout(300)
        check("HU-02 C3: cédula inválida → 'Cédula no válida' junto al campo", "Cédula no válida" in await text(page))
        await page.fill(tid("reg-cedula"), "")
        await tap(page, "reg-submit")
        await wait_screen(page, "reg-msg")
        await page.wait_for_timeout(300)
        check("HU-02 C4: correo ya registrado → 'Este correo ya tiene una cuenta. Inicia sesión'",
              "Este correo ya tiene una cuenta. Inicia sesión" in await page.inner_text(tid("reg-msg")))
        await page.fill(tid("reg-email"), "lorena@demo.ec")
        await shot(page, "p14-crear-cuenta")
        await tap(page, "reg-submit")
        await page.wait_for_timeout(900)
        check("HU-02 C1 y C2: sin cédula la cuenta se crea y la clienta vuelve a su carrito", await route(page) == "carrito")
        await page.click(tid("tab-mis-pedidos"))
        await wait_screen(page, "screen-my-orders")
        body = await text(page)
        check("HU-18 C3: sin pedidos → 'Aún no tienes pedidos' y 'Ver catálogo'", "Aún no tienes pedidos" in body and "Ver catálogo" in body)
        await page.click(tid("tab-carrito"))
        await wait_screen(page, "delivery-shipping")
        await tap(page, "delivery-shipping")
        await tap(page, "cart-confirm")
        await wait_screen(page, "cart-msg")
        check("HU-08 C4: envío sin dirección → 'Ingresa tu dirección de envío'", "Ingresa tu dirección de envío" in await page.inner_text(tid("cart-msg")))
        await page.fill(tid("cart-address"), "Calle de Prueba 10 y Av. Ficticia, Babahoyo")
        body = await text(page)
        check("HU-08 C7: el total incluye $5,00 de envío", "$5,00" in body and "$101,00" in body)
        await shot(page, "p17-carrito")
        await page.evaluate("window.__setOnline(false)")
        await tap(page, "cart-confirm")
        await wait_screen(page, "cart-msg")
        check("HU-11 C2: sin conexión el pedido no se crea y el carrito se conserva",
              "Sin conexión" in await page.inner_text(tid("cart-msg")) and "Date Night Dress" in await text(page))
        await page.evaluate("window.__setOnline(true)")
        await tap(page, "cart-confirm")
        await wait_screen(page, "screen-order")
        await page.wait_for_selector("text=Datos para la transferencia")
        order_id = await page.evaluate("window.__marielisa.route().param")
        body = await text(page)
        check("HU-08 C1: se ve el número, 'Pendiente de pago', el total y los datos para la transferencia",
              "Pendiente de pago" in body and "$101,00" in body and "Banco" in body
              and f"Pedido #{int(order_id):04d}" in await page.inner_text(tid("header-title")))
        await shot(page, "p18-pedido-y-pago")
        await page.locator(tid("contact-marielisa")).scroll_into_view_if_needed()
        await tap(page, "contact-marielisa")
        check("H4: en el pedido, \"Contactar a Marielisa\" abre el Instagram del negocio",
              (await page.evaluate("window.__opened.slice(-1)[0]")) == "https://instagram.com/marielisa.ec")
        await pick(page, uri="file:///nota.txt", mime="text/plain", name="nota.txt", size=4)
        await tap(page, "upload-proof")
        await wait_screen(page, "order-msg")
        check("HU-08 C3: un archivo que no es imagen → 'Sube una imagen o PDF de hasta 5 MB'",
              "Sube una imagen o PDF de hasta 5 MB" in await page.inner_text(tid("order-msg")))
        await pick(page, uri="file:///grande.jpg", mime="image/jpeg", name="grande.jpg", size=5 * 1024 * 1024 + 10)
        await tap(page, "upload-proof")
        await page.wait_for_timeout(300)
        check("HU-08 C3: una foto de más de 5 MB se rechaza y el pedido no cambia",
              "Sube una imagen o PDF de hasta 5 MB" in await page.inner_text(tid("order-msg")) and "Pendiente de pago" in await text(page))
        await pick(page)
        await tap(page, "upload-proof")
        await page.wait_for_selector("text=Pago por verificar")
        check("HU-08 C2: con el comprobante, el pedido pasa a 'Pago por verificar'", "Pago por verificar" in await text(page))
        await tap(page, "header-back")
        await wait_screen(page, "screen-my-orders")
        first = await page.locator("[data-testid^='my-order-']").first.inner_text()
        check("HU-18 C1: 'Mis pedidos' muestra número, fecha, total y estado, el más reciente primero", f"#{int(order_id):04d}" in first and "$101,00" in first)
        await shot(page, "p19-mis-pedidos")
        await page.click(tid("tab-cuenta"))
        await wait_screen(page, "screen-account")
        check("H4: en Mi cuenta está \"Contactar a Marielisa\"", await page.locator(tid("contact-marielisa")).count() == 1)
        await shot(page, "p20-mi-cuenta")

        # ---------- Asistente de la clienta (HU-21) ----------
        await page.click(tid("tab-asistente-clienta"))
        await wait_screen(page, "screen-customer-assistant")
        check("HU-21 C7: el contador muestra 0/10 preguntas hoy", "0/10 hoy" in await text(page))
        await page.fill(tid("customer-question"), "¿Hay Date Night Dress en talla M?")
        await tap(page, "customer-ask")
        await page.wait_for_selector(tid("customer-bot-answer"))
        answer = await page.locator(tid("customer-bot-answer")).last.inner_text()
        check("HU-21 C1: agotada en M, con la talla disponible y sin cantidades", "agotada en M" in answer and "talla S" in answer
              and re.search(r"\b\d+ (unidades|u\.)|quedan \d", answer) is None, answer)
        check("HU-21 C8: en demostración dice \"respuesta calculada sin IA\"", "respuesta calculada sin IA" in answer)
        await page.get_by_role("button", name="¿Cómo va mi pedido?").click()
        await page.wait_for_function("document.querySelectorAll('[data-testid=customer-bot-answer]').length >= 2")
        answer = await page.locator(tid("customer-bot-answer")).last.inner_text()
        check("HU-21 C4: responde con su pedido (número, estado y total)", f"#{int(order_id):04d}" in answer and "Pago por verificar" in answer and "$101,00" in answer, answer)
        await page.fill(tid("customer-question"), "¿A qué hora abren?")
        await tap(page, "customer-ask")
        await page.wait_for_function("document.querySelectorAll('[data-testid=customer-bot-answer]').length >= 3")
        answer = await page.locator(tid("customer-bot-answer")).last.inner_text()
        check("HU-21 C5: si no sabe, dice \"No tengo esa información\" y muestra \"Contactar a Marielisa\"",
              answer.startswith("No tengo esa información") and await page.locator(tid("contact-from-answer")).count() == 1)
        await tap(page, "contact-from-answer")
        check("HU-21 C5 y H4: el botón abre el Instagram de Marielisa", (await page.evaluate("window.__opened.slice(-1)[0]")) == "https://instagram.com/marielisa.ec")
        check("HU-21 C7: el contador avanza con cada pregunta", "3/10 hoy" in await text(page))
        await shot(page, "p23-asistente-clienta")
        await page.click(tid("tab-cuenta"))
        await wait_screen(page, "screen-account")
        await tap(page, "logout")
        await wait_screen(page, "screen-login")

        # ---------- Vendedora: revisar el pago (HU-09) ----------
        await login(page, "demo-u-seller", accept=False)
        await page.click(tid("tab-inicio"))
        await page.wait_for_selector("text=Hola, Ana")
        check("HU-09: la vendedora ve el aviso de pedidos por verificar", "por verificar" in await text(page))
        await page.click(tid("home-orders") + " >> text=\"Ver\"")
        await wait_screen(page, "screen-orders")
        await shot(page, "p21-pedidos")
        await tap(page, f"order-{order_id}")
        await wait_screen(page, "approve")
        check("HU-09: la vendedora ve el comprobante, el nombre y el celular",
              await page.locator(tid("proof") + " img").count() == 1 and "0991112233" in await text(page))
        check("HU-09 C3: en 'Pago por verificar' no se ofrece 'Enviado'", await page.locator("[data-testid^='next-']").count() == 0)
        await shot(page, "p22-detalle-del-pedido")
        await tap(page, "reject")
        await wait_screen(page, "detail-msg")
        check("HU-09 C2: rechazar exige motivo", "Escribe el motivo del rechazo" in await page.inner_text(tid("detail-msg")))
        await page.fill(tid("reject-reason"), "El monto no coincide con el total")
        await tap(page, "reject")
        await page.wait_for_selector("text=Pendiente de pago")
        await logout(page)
        await page.fill(tid("login-email"), "lorena@demo.ec")
        await page.fill(tid("login-password"), "segura123")
        await tap(page, "login-submit")
        await wait_screen(page, "screen-shop")
        await page.click(tid("tab-mis-pedidos"))
        await tap(page, f"my-order-{order_id}")
        await page.wait_for_selector("text=Pago rechazado")
        await page.wait_for_timeout(300)
        body = await text(page)
        check("HU-18 C2 y HU-09 C2: la clienta ve el motivo y 'Subir otro comprobante'",
              "El monto no coincide con el total" in body and "Subir otro comprobante" in body, body[:300])
        await pick(page)
        await tap(page, "upload-proof")
        await page.wait_for_selector("text=Pago por verificar")
        await logout(page)
        await login(page, "demo-u-seller", accept=False)
        await go(page, "gestion-pedido", order_id)
        await wait_screen(page, "approve")
        await tap(page, "approve")
        await wait_screen(page, "next-shipped")
        check("HU-09 C1 y C3: con el pago confirmado queda 'Pagado' y se ofrece 'Enviado'", "Pagado" in await text(page))
        await tap(page, "next-shipped")
        await wait_screen(page, "next-delivered")
        await tap(page, "next-delivered")
        await page.wait_for_function("!document.querySelector('[data-testid^=next-]') && !document.querySelector('[data-testid=cancel-order]') && document.body.innerText.includes('Entregado')")
        check("HU-09 C3: Enviado → Entregado (ya no se puede cancelar)", "Entregado" in await text(page))
        await page.click(tid("tab-ventas"))
        await wait_screen(page, "screen-sales")
        await tap(page, "channel-app")
        await page.wait_for_selector("[data-testid^='sale-']")
        check("HU-09 C1: el pedido pagado cuenta como venta del canal App",
              "App" in await page.locator("[data-testid^='sale-']").first.inner_text() and "Lorena Nueva" in await text(page))
        # HU-09 C4: cancelar un pedido devuelve el stock (Blusa Ópera M/Blanco del pedido de María)
        await go(page, "pedidos")
        await wait_screen(page, "screen-orders")
        await tap(page, "orders-filter-pending_payment")
        await page.locator("[data-testid^='order-']:not([data-testid^='orders-'])").first.click()
        await wait_screen(page, "cancel-order")
        await tap(page, "cancel-order")
        await page.click(tid("dialog") + " >> text=Sí, cancelar pedido")
        await page.wait_for_selector("text=Cancelado")
        await page.click(tid("tab-inventario"))
        await wait_screen(page, "screen-inventory")
        line = await page.inner_text(tid("inv-variants-14"))
        check("HU-09 C4: al cancelar, la unidad reservada vuelve (Blusa Ópera M/Blanco de 10 a 11)", "M/Blanco:11" in line, line)
        await logout(page)

        # ---------- HU-08 C5: plazo de 48 horas ----------
        await page.evaluate("""() => { const k = 'marielisa-demo-db-v3'; const db = JSON.parse(localStorage.getItem(k));
          const o = db.orders.find((x) => x.id === 14); o.status = 'pending_payment';
          o.paymentDueAt = new Date(Date.now() - 60000).toISOString(); localStorage.setItem(k, JSON.stringify(db)); }""")
        await page.reload()
        await wait_screen(page, "screen-shop")
        expired = await page.evaluate("JSON.parse(localStorage.getItem('marielisa-demo-db-v3')).orders.find(o => o.id === 14).status")
        check("HU-08 C5: al pasar 48 horas sin comprobante, el pedido se cancela al abrir el catálogo", expired == "cancelled", expired)

        # ---------- HU-16: eliminar la cuenta ----------
        await go(page, "login")
        await page.fill(tid("login-email"), "lorena@demo.ec")
        await page.fill(tid("login-password"), "segura123")
        await tap(page, "login-submit")
        await wait_screen(page, "screen-shop")
        await page.click(tid("tab-cuenta"))
        await wait_screen(page, "delete-confirm")
        await page.fill(tid("delete-confirm"), "ELIMINAR")
        await tap(page, "delete-account")
        await wait_screen(page, "screen-shop")
        await go(page, "login")
        await page.fill(tid("login-email"), "lorena@demo.ec")
        await page.fill(tid("login-password"), "segura123")
        await tap(page, "login-submit")
        await wait_screen(page, "login-error")
        check("HU-16 C1: después de eliminarla, ya no puede ingresar con ese correo", "Correo o contraseña incorrectos" in await page.inner_text(tid("login-error")))
        await login(page, "demo-u-admin", accept=False)
        await page.click(tid("tab-ventas"))
        await wait_screen(page, "screen-sales")
        await tap(page, "channel-app")
        await page.wait_for_selector("[data-testid^='sale-']")
        body = await text(page)
        check("HU-16 C2: sus compras siguen contando, como 'Clienta eliminada'", "Clienta eliminada" in body and "0991112233" not in body)
        await logout(page)

        # ---------- Persistencia, sin conexión y botón atrás ----------
        # Vendedora 2 cambió su contraseña al inicio (HU-01 C4): entra con la nueva.
        await go(page, "login")
        await page.fill(tid("login-email"), "vendedora2@demo.ec")
        await page.fill(tid("login-password"), "nueva1234")
        await tap(page, "login-submit")
        await wait_screen(page, "privacy-accept")
        await tap(page, "privacy-accept")
        await tap(page, "privacy-continue")
        await wait_screen(page, "screen-new-sale")
        n1 = await sales_count(page)
        await page.reload()
        await wait_screen(page, "screen-new-sale")
        n2 = await sales_count(page)
        check("HU-11 C1: las ventas siguen al cerrar y abrir la app", n1 == n2 and n1 > 0, f"{n1} vs {n2}")
        await page.evaluate("window.__setOnline(false)")
        await page.click(tid("tab-inventario"))
        await wait_screen(page, "screen-inventory")
        check("HU-11: sin conexión se puede consultar el inventario y se avisa", await page.locator(tid("offline-banner")).is_visible()
              and await page.locator("[data-testid^='inv-product-']").count() > 0)
        await shot(page, "p00-sin-conexion")
        await page.evaluate("window.__setOnline(true)")
        await tap(page, "inv-product-1")
        await wait_screen(page, "screen-product")
        went_back = await page.evaluate("window.__hardwareBack()")
        await page.wait_for_timeout(300)
        check("Android: el botón atrás vuelve a la pantalla anterior", went_back and await route(page) == "inventario")

        check("HU-21 C6: el personal no tiene la pestaña del asistente de la clienta", await page.locator(tid("tab-asistente-clienta")).count() == 0)
        await go(page, "asistente-clienta")
        check("HU-21 C6: el personal no abre el asistente de la clienta", await route(page) != "asistente-clienta")

        # ---------- H2: 5 contraseñas incorrectas → bloqueo de 60 s ----------
        await page.click(tid("tab-mas"))
        await tap(page, "logout")
        await wait_screen(page, "screen-login")
        for i in range(5):
            await page.fill(tid("login-email"), "vendedora@demo.ec")
            await page.fill(tid("login-password"), f"incorrecta{i}")
            await tap(page, "login-submit")
            await page.wait_for_function("document.querySelector('[data-testid=login-error]')")
            await page.wait_for_timeout(250)
        check("H2: a la 5.ª contraseña incorrecta, \"Demasiados intentos. Espera 1 minuto.\" y el botón bloqueado",
              (await page.inner_text(tid("login-error"))).strip() == "Demasiados intentos. Espera 1 minuto."
              and await page.locator(tid("login-submit")).get_attribute("aria-disabled") == "true")
        await shot(page, "p01-demasiados-intentos")
        await page.reload()
        await wait_screen(page, "screen-shop")
        await go(page, "login")
        await wait_screen(page, "screen-login")
        check("H2: el bloqueo sigue al cerrar y abrir la app", await page.locator(tid("login-submit")).get_attribute("aria-disabled") == "true")
        # Simulate that the minute has passed (the counter lives on the phone).
        await page.evaluate("localStorage.setItem('marielisa-login-guard', JSON.stringify({ failures: 0, lockedUntil: Date.now() - 1 }))")
        await page.reload()
        await wait_screen(page, "screen-shop")
        await go(page, "login")
        await wait_screen(page, "screen-login")
        await tap(page, "demo-u-seller")
        await tap(page, "login-submit")
        await wait_screen(page, "screen-new-sale")
        check("H2: pasado el minuto se puede entrar y el contador vuelve a 0",
              (await page.evaluate("JSON.parse(localStorage.getItem('marielisa-login-guard')).failures")) == 0)

        check("Ninguna pantalla es más ancha que el teléfono", not WIDE, ", ".join(WIDE))
        errors = console + (await page.evaluate("window.__errors || []"))
        check("Consola sin errores durante todo el recorrido", not errors, "; ".join(errors[:5]))
        await browser.close()

    failed = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(failed)} PASS · {len(failed)} FAIL")
    sys.exit(1 if failed else 0)


asyncio.run(run())
