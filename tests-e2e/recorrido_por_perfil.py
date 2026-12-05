"""Recorrido automatizado de la app en tamaño de teléfono, con cada perfil (Etapa 5).

Requisitos (computador del laboratorio): Python 3 y Playwright (`pip install playwright` y
`playwright install chromium`). Sirve la carpeta app/ y ejecuta:
    python3 -m http.server 8765 --directory app   (en otra ventana)
    python3 tests-e2e/recorrido_por_perfil.py [URL] [carpeta_capturas]
Usa el modo demostración (datos ficticios). Imprime PASS/FAIL por criterio y guarda capturas.
"""
import asyncio
import os
import re
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8765/"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else "capturas"
CHROME = os.environ.get("CHROME_PATH")  # opcional: navegador ya instalado
results = []
# 1×1 PNG used as a payment proof
PNG = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000"
                    "1f15c4890000000d49444154789c6360f8cfc0f01f0005000201e1e6f0a50000000049454e44ae426082")


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail and not cond else ""))


WIDE = []


async def shot(page, name):
    os.makedirs(SHOTS, exist_ok=True)
    if await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1"):
        WIDE.append(name)
    await page.wait_for_timeout(250)
    await page.screenshot(path=os.path.join(SHOTS, f"{name}.png"))


async def login(page, chip_text, accept=True):
    await page.goto(BASE + "#/login")
    await page.wait_for_selector("#login-form")
    await page.get_by_role("button", name=chip_text, exact=True).click()
    await page.click("#login-form button[type=submit]")
    if accept:
        await page.wait_for_selector("#accept")
        await page.check("#accept")
        await page.click("#continue")
    await page.wait_for_timeout(500)


async def logout(page):
    await page.goto(BASE + "#/mas")
    await page.click("#logout")
    await page.wait_for_selector("#login-form")


async def main_text(page):
    return await page.inner_text("main")


async def sales_count(page):
    await page.goto(BASE + "#/ventas")
    await page.wait_for_selector("#sales-list .list, #sales-list .empty")
    return await page.locator("#sales-list .list > li").count()


async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"]) if CHROME else await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True,
                                        has_touch=True, locale="es-EC", timezone_id="America/Guayaquil")
        page = await ctx.new_page()
        console = []
        page.on("console", lambda m: console.append(f"{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: console.append(f"pageerror: {e}"))

        # ---------- Público ----------
        await page.goto(BASE + "privacidad.html")
        txt = await main_text(page)
        check("HU-15 C1: la política se ve sin iniciar sesión, con datos, uso, quién los ve, tiempo y borrado",
              all(s in txt for s in ["Qué datos guardamos", "Para qué", "Quién los ve", "Cuánto tiempo", "borrado"]))
        await shot(page, "p03-politica-publica")

        await page.goto(BASE)
        await page.wait_for_selector(".shop-grid")
        check("Sin sesión, la app abre en el catálogo", page.url.endswith("#/catalogo"))
        await page.goto(BASE + "#/login")
        await page.wait_for_selector("#login-form")
        await shot(page, "p01-inicio-de-sesion")
        check("La barra inferior no aparece antes de iniciar sesión", not await page.locator("nav.tabbar").is_visible())
        await page.fill("#email", "vendedora@demo.ec")
        await page.fill("#password", "incorrecta")
        await page.click("#login-form button[type=submit]")
        await page.wait_for_selector("#login-error .alert")
        check("HU-01 C3: contraseña incorrecta → mensaje genérico",
              (await page.inner_text("#login-error")).strip() == "Correo o contraseña incorrectos")
        await shot(page, "p01-error-credenciales")

        await page.click("text=¿Olvidaste tu contraseña?")
        await page.wait_for_selector("#recover-form")
        await page.fill("#email", "vendedora@demo.ec")
        await page.click("#recover-form button")
        await page.wait_for_selector("#msg .alert")
        check("HU-01 C4: recuperar contraseña muestra el aviso de envío", "recibirás el enlace" in await page.inner_text("#msg"))
        await shot(page, "p02-recuperar-contrasena")

        # ---------- Administradora ----------
        await page.goto(BASE + "#/login")
        await page.get_by_role("button", name="Administradora", exact=True).click()
        await page.click("#login-form button[type=submit]")
        await page.wait_for_selector("#accept")
        check("HU-15 C2: sin aceptar la política no se puede continuar", await page.is_disabled("#continue"))
        check("HU-15 C2: mientras no acepta, no hay barra de navegación", not await page.locator("nav.tabbar").is_visible())
        await page.goto(BASE + "#/ventas")
        await page.wait_for_timeout(300)
        check("HU-15 C2: escribir otra dirección vuelve a la política", "aceptar-politica" in page.url)
        await shot(page, "p03-aceptar-politica")
        await page.check("#accept")
        await page.click("#continue")
        await page.wait_for_selector("text=Hola, Lucía")
        await shot(page, "p04-inicio-administradora")
        check("HU-12: la administradora ve el aviso de stock bajo en Inicio", "stock bajo" in await main_text(page))

        await page.goto(BASE + "#/alertas")
        await page.wait_for_selector("main .list, main .empty")
        rows = await page.locator("main .list > li").all_inner_texts()
        stocks = [int(re.findall(r"(\d+)\s*$", r.strip())[0]) for r in rows]
        check("HU-12 C1: alertas ordenadas de menor a mayor stock", stocks == sorted(stocks), str(stocks))
        check("HU-12 C2: la agotada con ventas recientes aparece primero, marcada", "Agotada" in rows[0] and "últimos 30 días" in rows[0])
        await shot(page, "p11-alertas")

        # Prenda nueva (HU-04)
        await page.goto(BASE + "#/prenda-nueva")
        await page.wait_for_selector("#product-form")
        await page.fill("#name", "Blusa <b>Prueba</b> con un nombre bastante largo para revisar")
        await page.select_option("#category", "blusa")
        await page.fill("#price", "0")
        for s in ["S", "M", "L"]:
            await page.click(f"#sizes [data-size='{s}']")
        for c in ["negro", "Rojo"]:
            await page.fill("#new-color", c)
            await page.click("#add-color")
        await page.fill("#new-color", "NEGRO")
        await page.click("#add-color")
        check("HU-04 C3: color repetido avisa que la variante ya existe", "ya existe" in await page.inner_text("#msg"))
        check("HU-04 C1: se crearán 6 variantes con stock 0", "6 variantes" in await page.inner_text("#variants-summary"))
        await page.click("#save")
        await page.wait_for_timeout(300)
        check("HU-04 C2: precio 0 → 'Ingresa un precio mayor a $0'", "Ingresa un precio mayor a $0" in await page.inner_text("#msg"))
        await shot(page, "p09-prenda-nueva-error")
        await page.fill("#price", "45")
        await page.click("#save")
        await page.wait_for_url(re.compile(r"#/prenda/\d+"))
        await page.wait_for_selector("table.variants")
        body = await main_text(page)
        check("HU-04 C1: la prenda queda con 6 variantes en 0",
              await page.locator("table.variants tbody tr").count() == 6 and "0 unidades" in body)
        check("Seguridad: el nombre con HTML se muestra como texto", "<b>Prueba</b>" in body)
        await shot(page, "p08-detalle-prenda")
        product_url = page.url

        # Movimiento de stock (HU-05)
        await page.locator("table.variants a").first.click()
        await page.wait_for_selector("#mv-form")
        await page.fill("#value", "5")
        await page.click("#mv-form button[type=submit]")
        await page.wait_for_timeout(250)
        check("HU-05 C3: sin motivo → 'Indica un motivo'", "Indica un motivo" in await page.inner_text("#msg"))
        await page.fill("#reason", "Ingreso desde el taller")
        check("HU-05 C1: vista previa 0 + 5 = 5", (await page.inner_text("#after")).strip() == "5")
        await shot(page, "p10-movimiento")
        await page.click("#mv-form button[type=submit]")
        await page.wait_for_url(re.compile(r"#/prenda/\d+"))
        await page.locator("table.variants a").first.click()
        await page.wait_for_selector("#mv-form")
        check("HU-05 C1: el movimiento queda en el historial con la autora",
              "Ingreso desde el taller" in await main_text(page) and "Lucía Torres" in await main_text(page))
        await page.click("[data-type=adjustment]")
        await page.fill("#value", "-1")
        await page.fill("#reason", "Conteo físico")
        await page.click("#mv-form button[type=submit]")
        await page.wait_for_timeout(250)
        check("HU-05 C3: stock negativo → 'El stock no puede ser negativo'", "El stock no puede ser negativo" in await page.inner_text("#msg"))
        await page.fill("#value", "3")
        await page.click("#mv-form button[type=submit]")
        await page.wait_for_url(re.compile(r"#/prenda/\d+"))
        await page.wait_for_selector("table.variants")
        check("HU-05 C2: ajuste a 3 por conteo físico", "3 unidades" in await main_text(page))

        # Desactivar (HU-04 C4)
        await page.goto(product_url.replace("#/prenda/", "#/prenda-editar/"))
        await page.wait_for_selector("#toggle-active")
        await page.click("#toggle-active")
        await page.wait_for_url(re.compile(r"#/prenda/\d+"))
        await page.wait_for_selector("table.variants")
        check("HU-04 C4: la prenda se desactiva (no se elimina)", "Desactivada" in await main_text(page))
        await page.goto(BASE + "#/nueva-venta")
        await page.wait_for_selector("#sale-form")
        await page.fill("#search", "Prueba")
        check("HU-04 C4: la prenda desactivada no aparece en Nueva venta", "No hay prendas con ese nombre" in await page.inner_text("#products"))
        await page.fill("#search", "")

        # Configuración (admin)
        await page.goto(BASE + "#/mas")
        await page.fill("#threshold", "3")
        await page.click("#settings-form button")
        await page.wait_for_selector("#settings-msg .alert")
        check("HU-12: la administradora puede cambiar el límite", "guardado" in await page.inner_text("#settings-msg"))
        await shot(page, "p13-mas-administradora")
        await logout(page)

        # ---------- Vendedora ----------
        await login(page, "Vendedora")
        check("HU-01 C1: la vendedora entra a 'Registrar venta'", page.url.endswith("#/nueva-venta"))
        check("HU-01 C1: la vendedora no ve menús 'Personal' ni 'Ajustes de stock'",
              "Personal" not in await page.inner_text("nav.tabbar") and "Ajuste" not in await main_text(page))
        for route in ["alertas", "movimiento/1", "prenda-nueva"]:
            await page.goto(BASE + "#/" + route)
            await page.wait_for_timeout(350)
            check(f"HU-01 C1: la vendedora no abre #/{route}", route not in page.url)
        await page.goto(BASE + "#/inicio")
        await page.wait_for_selector("text=Hola, Ana")
        check("Mapa de pantallas: la vendedora no ve el aviso de alertas en Inicio", "stock bajo" not in await main_text(page))
        await shot(page, "p04-inicio-vendedora")
        await page.goto(BASE + "#/inventario")
        await page.wait_for_selector("main .list")
        check("P8: la vendedora solo consulta el inventario", "+ Prenda" not in await main_text(page) and "Solo consulta" in await main_text(page))
        await shot(page, "p08-inventario-vendedora")

        before = await sales_count(page)
        await page.goto(BASE + "#/nueva-venta")
        await page.wait_for_selector("#sale-form")
        await page.click("[data-open='3']")  # Date Night Dress (M agotada)
        chip = page.locator("button.chip:has-text('M/Azul marino')")
        check("HU-06 C2: la variante con stock 0 aparece 'Agotado' y no se puede elegir",
              await chip.is_disabled() and "Agotado" in await chip.inner_text())
        await page.click("button.chip:has-text('S/Azul marino')")
        await page.click("#submit")
        await page.wait_for_timeout(300)
        check("HU-06 C4: sin canal → 'Elige el canal de venta'", "Elige el canal de venta" in await page.inner_text("#msg"))
        await page.click("[data-channel=instagram]")
        await page.fill("#cname", "Clienta de prueba")
        await page.fill("#cphone", "0990000011")
        await page.locator("#cphone").blur()
        await shot(page, "p06-nueva-venta")
        # HU-11 C2: sin conexión no se guarda y no se borra el formulario
        await ctx.set_offline(True)
        await page.click("#submit")
        await page.wait_for_selector("#msg .alert")
        check("HU-11 C2: sin conexión → 'Sin conexión. No se guardó; intenta de nuevo'",
              "Sin conexión. No se guardó; intenta de nuevo" in await page.inner_text("#msg"))
        check("HU-11 C2: lo llenado se conserva", await page.input_value("#cphone") == "0990000011"
              and "Date Night Dress S/Azul marino" in await page.inner_text("#cart"))
        await shot(page, "p06-sin-conexion")
        await ctx.set_offline(False)
        await page.evaluate("window.dispatchEvent(new Event('online'))")
        # HU-10 C2: doble toque
        await page.dblclick("#submit")
        await page.wait_for_url(re.compile(r"#/ventas"))
        after = await sales_count(page)
        check("HU-06 C1 y HU-10 C2: doble toque registra una sola venta", after == before + 1, f"{before}->{after}")
        first = await page.locator("#sales-list .list > li").first.inner_text()
        check("HU-06 C1: la venta aparece con su canal y número", "Instagram" in first and "#0" in first)
        check("HU-15: la vendedora ve los datos de la clienta", "0990000011" in first)
        await shot(page, "p05-ventas-vendedora")
        # HU-10 C1 y C3: duplicado
        await page.goto(BASE + "#/nueva-venta")
        await page.wait_for_selector("#sale-form")
        await page.click("[data-channel=instagram]")
        await page.click("[data-open='3']")
        await page.click("button.chip:has-text('S/Azul marino')")
        await page.fill("#cphone", "0990000011")
        await page.locator("#cphone").blur()
        await page.click("#submit")
        await page.wait_for_selector(".dialog")
        dialog = await page.inner_text(".dialog")
        check("HU-10 C1: aviso 'Esta venta parece duplicada de la venta #N'", "parece duplicada de la venta #0" in dialog)
        await shot(page, "p07-aviso-duplicado")
        await page.click(".dialog >> text=Cancelar")
        check("HU-10: al cancelar, el formulario se conserva", "Date Night Dress S/Azul marino" in await page.inner_text("#cart"))
        await page.click("#submit")
        await page.wait_for_selector(".dialog")
        await page.click(".dialog >> text=Registrar de todas formas")
        await page.wait_for_url(re.compile(r"#/ventas"))
        await page.wait_for_selector("#sales-list .list")
        first = await page.locator("#sales-list .list > li").first.inner_text()
        check("HU-10 C3: queda 'Confirmada como no duplicada' con el nombre", "Confirmada como no duplicada" in first and "Ana Pérez" in first)

        # Asistente (HU-14)
        await page.goto(BASE + "#/asistente")
        await page.wait_for_selector("#ask-form")
        await page.fill("#question", "¿Cuántos Amelie Dress quedan en talla M?")
        await page.click("#ask-form button")
        await page.wait_for_selector(".bubble.bot .badge")
        answer = await page.locator(".bubble.bot").last.inner_text()
        check("HU-14 C1: responde cuántos Amelie Dress quedan en talla M", "Amelie Dress en talla M" in answer and "Quedan" in answer, answer)
        check("HU-14 C4: en demo la respuesta indica 'respuesta calculada sin IA'", "respuesta calculada sin IA" in answer)
        await page.click("[data-q='¿Qué fue lo más vendido esta semana?']")
        await page.wait_for_function("document.querySelectorAll('.bubble.bot .badge').length >= 2")
        await page.fill("#question", "¿Cuánto vendió la competencia?")
        await page.click("#ask-form button")
        await page.wait_for_function("document.querySelectorAll('.bubble.bot .badge').length >= 3")
        check("HU-14 C3: no inventa datos de la competencia", "No tengo esa información" in await page.locator(".bubble.bot").last.inner_text())
        check("HU-14 C6: el contador de consultas avanza", (await page.inner_text("#counter")).startswith("3/30"))
        await shot(page, "p12-asistente")
        await logout(page)

        # ---------- Encargada de inventario ----------
        await login(page, "Encargada de inventario")
        await page.wait_for_selector("text=Hola, Rosa")
        check("P4: la encargada ve alertas y movimientos del día", "stock bajo" in await main_text(page) and "movimientos de hoy" in (await main_text(page)).lower())
        await shot(page, "p04-inicio-encargada")
        await page.goto(BASE + "#/ventas")
        await page.wait_for_selector("#sales-list .list")
        txt = await main_text(page)
        check("HU-15 C3: la encargada no ve nombre ni celular de clientas", "Clienta" not in txt and "0990000011" not in txt)
        check("P5: la encargada no tiene el botón 'Nueva venta'", "+ Nueva venta" not in txt)
        await shot(page, "p05-ventas-encargada")
        await page.goto(BASE + "#/nueva-venta")
        await page.wait_for_timeout(350)
        check("La encargada no abre 'Nueva venta'", "nueva-venta" not in page.url)
        await page.goto(BASE + "#/inventario")
        await page.wait_for_selector("main .list")
        await shot(page, "p08-inventario-encargada")
        await logout(page)

        # ---------- Clienta: perfil de demostración ----------
        await page.goto(BASE + "#/login")
        await page.get_by_role("button", name="Clienta", exact=True).click()
        await page.click("#login-form button[type=submit]")
        await page.wait_for_selector("#accept")
        await page.check("#accept")
        await page.click("#continue")
        await page.wait_for_timeout(600)
        check("HU-01 C2: la clienta entra al catálogo", page.url.endswith("#/catalogo"))
        for route in ["inventario", "ventas", "asistente", "pedidos"]:
            await page.goto(BASE + "#/" + route)
            await page.wait_for_timeout(350)
            check(f"HU-01 C2: la clienta no abre #/{route} escribiendo la dirección", page.url.endswith("#/catalogo"))
        await page.goto(BASE + "#/cuenta")
        await page.wait_for_selector("#confirm-text")
        await page.fill("#confirm-text", "eliminar")
        check("HU-16 C4: si no escribe ELIMINAR exacto, el botón sigue deshabilitado", await page.is_disabled("#delete"))
        await page.fill("#confirm-text", "ELIMINAR")
        await page.click("#delete")
        await page.wait_for_selector("#msg .alert")
        check("HU-16 C3: con un pedido enviado sin entregar no se puede eliminar la cuenta",
              "Tienes un pedido en curso" in await page.inner_text("#msg"))
        await page.click("#logout")
        await page.wait_for_selector("#login-form")

        # ---------- Visitante y clienta nueva: compra completa ----------
        await page.goto(BASE + "#/catalogo")
        await page.wait_for_selector(".shop-grid")
        check("HU-07: el catálogo se ve sin iniciar sesión y todas las prendas tienen foto",
              await page.locator(".shop-card").count() > 0
              and await page.locator(".shop-card img").count() == await page.locator(".shop-card").count())
        grid = await page.inner_text(".shop-grid")
        check("HU-07 C4: no se muestran cantidades de stock, solo disponibilidad",
              re.search(r"\d+ (unidades|u\.)", grid) is None and ("Disponible" in grid or "Últimas" in grid))
        await shot(page, "p15-catalogo")
        await page.get_by_role("button", name="Vestidos", exact=True).click()
        await page.locator("[data-size='M']").click()
        names = await page.locator(".shop-name").all_inner_texts()
        check("HU-07 C1: Vestidos + talla M muestra solo vestidos con unidades en M (sin Date Night Dress, agotado en M)",
              names and not any(n in names for n in ["Royal Top", "Blusa Ópera", "Royal Pant", "Martini Set", "Date Night Dress"])
              and "Amelie Dress" in names, str(names))
        await page.locator("[data-color='Vino']").click()
        await page.wait_for_selector("#clear")
        check("HU-07 C3: sin resultados → 'No hay prendas con esos filtros' y 'Quitar filtros'",
              "No hay prendas con esos filtros" in await page.inner_text("#grid"))
        await page.click("#clear")
        await page.wait_for_selector(".shop-grid")
        await page.locator(".shop-card", has_text="Date Night Dress").click()
        await page.wait_for_selector("[data-v]")
        sold = page.locator("button.chip:has-text('M / Azul marino')")
        check("HU-07 C2: la variante agotada aparece 'Agotado' y no se puede elegir", await sold.is_disabled())
        await page.locator("[data-v]").first.click()
        await page.click("#plus")
        await shot(page, "p16-prenda-clienta")
        await page.click("#add")
        await page.wait_for_selector("#msg .alert")
        await page.reload()
        await page.goto(BASE + "#/carrito")
        await page.wait_for_selector(".cart-line")
        check("HU-08 C6: el carrito conserva sus prendas al cerrar y abrir la app", "Date Night Dress" in await page.inner_text(".list"))
        check("Sin cuenta, el carrito pide iniciar sesión para pedir", await page.locator("#login-to-order").is_visible())
        await page.click("#login-to-order")
        await page.wait_for_selector("#login-form")
        await page.click("text=Crear cuenta de clienta")
        await page.wait_for_selector("#reg-form")
        check("HU-02 C5: sin aceptar la política, 'Crear cuenta' está deshabilitado", await page.is_disabled("#create"))
        await page.fill("#fullName", "Lorena Nueva")
        await page.fill("#email", "clienta@demo.ec")
        await page.fill("#phone", "0991112233")
        await page.fill("#cedula", "1203456789")
        await page.locator("#cedula").blur()
        await page.fill("#password", "segura123")
        await page.check("#privacy")
        await page.click("#create")
        await page.wait_for_timeout(300)
        check("HU-02 C3: cédula inválida → 'Cédula no válida' junto al campo", "Cédula no válida" in await page.inner_text("#reg-form"))
        await page.fill("#cedula", "")
        await page.click("#create")
        await page.wait_for_selector("#msg .alert")
        await page.wait_for_timeout(300)
        check("HU-02 C4: correo ya registrado → 'Este correo ya tiene una cuenta. Inicia sesión'",
              "Este correo ya tiene una cuenta. Inicia sesión" in await page.inner_text("#msg"))
        await page.fill("#email", "lorena@demo.ec")
        await shot(page, "p14-crear-cuenta")
        await page.click("#create")
        await page.wait_for_timeout(800)
        check("HU-02 C1 y C2: sin cédula la cuenta se crea y la clienta vuelve a su carrito", page.url.endswith("#/carrito"))
        await page.goto(BASE + "#/mis-pedidos")
        await page.wait_for_selector("main .empty")
        check("HU-18 C3: sin pedidos → 'Aún no tienes pedidos' y 'Ver catálogo'",
              "Aún no tienes pedidos" in await main_text(page) and await page.locator("main .empty a", has_text="Ver catálogo").count() == 1)
        await page.goto(BASE + "#/carrito")
        await page.wait_for_selector("[data-delivery]")
        await page.click("[data-delivery=shipping]")
        await page.click("#confirm")
        await page.wait_for_selector("#msg .alert")
        check("HU-08 C4: envío sin dirección → 'Ingresa tu dirección de envío'", "Ingresa tu dirección de envío" in await page.inner_text("#msg"))
        await page.fill("#address", "Calle de Prueba 10 y Av. Ficticia, Babahoyo")
        totals = await page.inner_text(".card")
        check("HU-08 C7: el total incluye $5,00 de envío", "$5,00" in totals and "$101,00" in totals, totals)
        await shot(page, "p17-carrito")
        await ctx.set_offline(True)
        await page.click("#confirm")
        await page.wait_for_selector("#msg .alert")
        check("HU-11 C2: sin conexión el pedido no se crea y el carrito se conserva",
              "Sin conexión" in await page.inner_text("#msg") and await page.locator(".cart-line").count() == 1)
        await ctx.set_offline(False)
        await page.evaluate("window.dispatchEvent(new Event('online'))")
        await page.click("#confirm")
        await page.wait_for_url(re.compile(r"#/pedido/\d+"))
        await page.wait_for_selector("text=Datos para la transferencia")
        order_url = page.url
        order_id = order_url.rsplit("/", 1)[1]
        body = await main_text(page)
        check("HU-08 C1: se ve el número, 'Pendiente de pago', el total y los datos para la transferencia",
              "Pendiente de pago" in body and "$101,00" in body and "Banco" in body and f"Pedido #{int(order_id):04d}" in await page.inner_text("header"))
        await shot(page, "p18-pedido-y-pago")
        await page.set_input_files("#proof", files=[{"name": "nota.txt", "mimeType": "text/plain", "buffer": b"hola"}])
        await page.wait_for_selector("#msg .alert")
        check("HU-08 C3: un archivo que no es imagen ni PDF → 'Sube una imagen o PDF de hasta 5 MB'",
              "Sube una imagen o PDF de hasta 5 MB" in await page.inner_text("#msg"))
        await page.set_input_files("#proof", files=[{"name": "grande.pdf", "mimeType": "application/pdf", "buffer": b"%PDF" + b"0" * (5 * 1024 * 1024 + 10)}])
        await page.wait_for_timeout(300)
        check("HU-08 C3: un PDF de más de 5 MB se rechaza y el pedido no cambia",
              "Sube una imagen o PDF de hasta 5 MB" in await page.inner_text("#msg") and "Pendiente de pago" in await main_text(page))
        await page.set_input_files("#proof", files=[{"name": "comprobante.png", "mimeType": "image/png", "buffer": PNG}])
        await page.wait_for_selector("text=Pago por verificar")
        check("HU-08 C2: con el comprobante, el pedido pasa a 'Pago por verificar'", "Pago por verificar" in await main_text(page))
        await page.goto(BASE + "#/mis-pedidos")
        await page.wait_for_selector("main .list")
        check("HU-18 C1: 'Mis pedidos' muestra número, fecha, total y estado, el más reciente primero",
              f"#{int(order_id):04d}" in (await page.locator("main .list > li").first.inner_text()))
        await shot(page, "p19-mis-pedidos")
        await page.goto(BASE + "#/cuenta")
        await page.wait_for_selector("#logout")
        await shot(page, "p20-mi-cuenta")
        await page.click("#logout")
        await page.wait_for_selector("#login-form")

        # ---------- Vendedora: revisar el pago (HU-09) ----------
        await login(page, "Vendedora", accept=False)
        await page.goto(BASE + "#/inicio")
        await page.wait_for_selector("text=Hola, Ana")
        check("HU-09: la vendedora ve el aviso de pedidos por verificar", "por verificar" in await main_text(page))
        await page.goto(BASE + "#/pedidos")
        await page.wait_for_selector("main .list")
        await shot(page, "p21-pedidos")
        await page.goto(BASE + f"#/gestion-pedido/{order_id}")
        await page.wait_for_selector("#approve")
        check("HU-09: la vendedora ve el comprobante, el nombre y el celular", await page.locator("img.proof").count() == 1
              and "0991112233" in await main_text(page))
        check("HU-09 C3: en 'Pago por verificar' no se ofrece 'Enviado'", await page.locator("[data-next]").count() == 0)
        await shot(page, "p22-detalle-del-pedido")
        await page.click("#reject")
        await page.wait_for_selector("#msg .alert")
        check("HU-09 C2: rechazar exige motivo", "Escribe el motivo del rechazo" in await page.inner_text("#msg"))
        await page.fill("#reason", "El monto no coincide con el total")
        await page.click("#reject")
        await page.wait_for_selector("text=Pendiente de pago")
        await logout(page)
        await page.goto(BASE + "#/login")
        await page.fill("#email", "lorena@demo.ec")
        await page.fill("#password", "segura123")
        await page.click("#login-form button[type=submit]")
        await page.wait_for_url(re.compile(r"#/catalogo"))
        await page.wait_for_selector(".shop-grid")
        await page.goto(order_url)
        await page.wait_for_selector("text=Pago rechazado")
        await page.wait_for_timeout(400)
        body = await main_text(page)
        check("HU-18 C2 y HU-09 C2: la clienta ve el motivo y 'Subir otro comprobante'",
              "El monto no coincide con el total" in body and "Subir otro comprobante" in body, body[:400])
        await page.set_input_files("#proof", files=[{"name": "comprobante2.png", "mimeType": "image/png", "buffer": PNG}])
        await page.wait_for_selector("text=Pago por verificar")
        await page.goto(BASE + "#/cuenta")
        await page.click("#logout")
        await page.wait_for_selector("#login-form")
        await login(page, "Vendedora", accept=False)
        await page.goto(BASE + f"#/gestion-pedido/{order_id}")
        await page.wait_for_selector("#approve")
        await page.click("#approve")
        await page.wait_for_selector("[data-next=shipped]")
        check("HU-09 C1 y C3: con el pago confirmado queda 'Pagado' y se ofrece 'Enviado'", "Pagado" in await main_text(page))
        await page.click("[data-next=shipped]")
        await page.wait_for_selector("[data-next=delivered]")
        await page.click("[data-next=delivered]")
        await page.wait_for_function("!document.querySelector('.skeleton') && !document.querySelector('[data-next]') && !document.querySelector('#cancel')")
        check("HU-09 C3: Enviado → Entregado (ya no se puede cancelar)", "Entregado" in await main_text(page))
        await page.goto(BASE + "#/ventas")
        await page.wait_for_selector("#sales-list .list")
        await page.click("[data-channel=app]")
        await page.wait_for_selector("#sales-list .list")
        check("HU-09 C1: el pedido pagado cuenta como venta del canal App", "App" in await page.locator("#sales-list .list > li").first.inner_text()
              and "Lorena Nueva" in await page.inner_text("#sales-list"))
        # HU-09 C4: cancelar un pedido devuelve el stock
        await page.goto(BASE + "#/pedidos")
        await page.click("[data-status=pending_payment]")
        await page.wait_for_selector("main .list")
        await page.locator("main .list a").first.click()
        await page.wait_for_selector("#cancel")
        await page.click("#cancel")
        await page.click(".dialog >> text=Sí, cancelar pedido")
        await page.wait_for_selector("text=Cancelado")
        await page.goto(BASE + "#/inventario")
        await page.wait_for_selector("main .list")
        inv = await page.inner_text("main")
        check("HU-09 C4: al cancelar, la unidad reservada vuelve (Blusa Ópera M/Blanco de 10 a 11)", "M/Blanco:11" in inv,
              inv[inv.find("Blusa Ópera"):inv.find("Blusa Ópera") + 120] if "Blusa Ópera" in inv else inv[:300])
        await logout(page)

        # ---------- Encargada: no ve pedidos ----------
        await login(page, "Encargada de inventario", accept=False)
        await page.goto(BASE + "#/pedidos")
        await page.wait_for_timeout(350)
        check("La encargada no abre 'Pedidos' (tienen datos de clientas)", not page.url.endswith("#/pedidos"))
        await logout(page)

        # ---------- HU-08 C5: plazo de 48 horas ----------
        await page.evaluate("""() => { const k = 'marielisa-demo-db-v3'; const db = JSON.parse(localStorage.getItem(k));
          const o = db.orders.find((x) => x.id === 14); o.status = 'pending_payment';
          o.paymentDueAt = new Date(Date.now() - 60000).toISOString(); localStorage.setItem(k, JSON.stringify(db)); }""")
        await page.goto(BASE + "#/catalogo")
        await page.wait_for_selector(".shop-grid")
        expired = await page.evaluate("""() => JSON.parse(localStorage.getItem('marielisa-demo-db-v3')).orders
          .find(o => o.id === 14).status""")
        check("HU-08 C5: al pasar 48 horas sin comprobante, el pedido se cancela al abrir el catálogo", expired == "cancelled", expired)

        # ---------- HU-16: eliminar la cuenta ----------
        await page.goto(BASE + "#/login")
        await page.fill("#email", "lorena@demo.ec")
        await page.fill("#password", "segura123")
        await page.click("#login-form button[type=submit]")
        await page.wait_for_url(re.compile(r"#/catalogo"))
        await page.goto(BASE + "#/cuenta")
        await page.wait_for_selector("#confirm-text")
        await page.fill("#confirm-text", "ELIMINAR")
        await page.click("#delete")
        await page.wait_for_url(re.compile(r"#/catalogo"))
        await page.goto(BASE + "#/login")
        await page.fill("#email", "lorena@demo.ec")
        await page.fill("#password", "segura123")
        await page.click("#login-form button[type=submit]")
        await page.wait_for_selector("#login-error .alert")
        check("HU-16 C1: después de eliminarla, ya no puede ingresar con ese correo",
              "Correo o contraseña incorrectos" in await page.inner_text("#login-error"))
        await login(page, "Administradora", accept=False)
        await page.goto(BASE + "#/ventas")
        await page.click("[data-channel=app]")
        await page.wait_for_selector("#sales-list .list")
        sales_txt = await page.inner_text("#sales-list")
        check("HU-16 C2: sus compras siguen contando, como 'Clienta eliminada'", "Clienta eliminada" in sales_txt and "0991112233" not in sales_txt)
        await logout(page)

        # ---------- Persistencia y sin conexión ----------
        await login(page, "Vendedora 2")
        await page.goto(BASE + "#/ventas")
        await page.click("[data-channel=all]")
        await page.wait_for_selector("#sales-list .list")
        n1 = await page.locator("#sales-list .list > li").count()
        await page.reload()
        await page.wait_for_selector("#sales-list .list")
        check("HU-11 C1: las ventas siguen al cerrar y abrir la app", await page.locator("#sales-list .list > li").count() == n1)
        await page.wait_for_timeout(800)
        await ctx.set_offline(True)
        await page.reload()
        await page.wait_for_selector("nav.tabbar", timeout=5000)
        check("HU-11: la app abre sin conexión (service worker)", await page.locator("nav.tabbar").is_visible())
        check("HU-11: se avisa que no hay conexión", await page.locator(".offline-banner").is_visible())
        await shot(page, "p00-sin-conexion")
        await ctx.set_offline(False)

        check("Ninguna pantalla es más ancha que el teléfono (sin zoom ni desplazamiento lateral)", not WIDE, ", ".join(WIDE))
        check("Consola sin errores durante todo el recorrido", not console, "; ".join(console[:5]))
        await browser.close()

    failed = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(failed)} PASS · {len(failed)} FAIL")
    sys.exit(1 if failed else 0)


asyncio.run(run())
