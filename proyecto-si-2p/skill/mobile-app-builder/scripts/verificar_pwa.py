#!/usr/bin/env python3
"""Verifica los requisitos básicos de instalabilidad de una PWA en una carpeta compilada.

Uso: python3 verificar_pwa.py <carpeta>   (p. ej. app/dist o app/public)
"""
import json
import os
import re
import struct
import sys


def png_size(path):
    try:
        with open(path, "rb") as fh:
            head = fh.read(24)
        if head[:8] != b"\x89PNG\r\n\x1a\n":
            return None
        return struct.unpack(">II", head[16:24])
    except OSError:
        return None


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        print("Uso: python3 verificar_pwa.py <carpeta>")
        sys.exit(2)
    root = sys.argv[1]
    ok, fails = [], []

    def check(cond, msg):
        (ok if cond else fails).append(msg)

    index = os.path.join(root, "index.html")
    html = open(index, encoding="utf-8").read() if os.path.exists(index) else ""
    check(bool(html), "index.html existe")
    m = re.search(r'<link[^>]+rel=["\']manifest["\'][^>]*href=["\']([^"\']+)', html) or \
        re.search(r'<link[^>]+href=["\']([^"\']+)["\'][^>]*rel=["\']manifest', html)
    check(bool(m), "index.html enlaza el manifest")
    check("viewport" in html, "index.html tiene meta viewport")
    check("apple-touch-icon" in html, "index.html tiene apple-touch-icon (iPhone)")
    check("serviceWorker" in html or any(
        "serviceWorker" in open(os.path.join(d, f), encoding="utf-8", errors="ignore").read()
        for d, _, fs in os.walk(root) for f in fs if f.endswith(".js")),
        "se registra un service worker")

    manifest_path = None
    if m:
        manifest_path = os.path.join(root, m.group(1).lstrip("/"))
    else:
        for cand in ("manifest.webmanifest", "manifest.json"):
            if os.path.exists(os.path.join(root, cand)):
                manifest_path = os.path.join(root, cand)
    man = {}
    if manifest_path and os.path.exists(manifest_path):
        try:
            man = json.load(open(manifest_path, encoding="utf-8"))
            ok.append("manifest es JSON válido")
        except ValueError:
            fails.append("manifest es JSON válido")
    else:
        fails.append("archivo manifest encontrado")

    for field in ("name", "short_name", "start_url", "display", "theme_color", "background_color"):
        check(bool(man.get(field)), f"manifest.{field} definido")
    check(man.get("display") in ("standalone", "fullscreen", "minimal-ui"), "display es standalone/fullscreen/minimal-ui")
    placeholders = [k for k, v in man.items() if isinstance(v, str) and re.search(r"NOMBRE_|DESCRIPCION_", v)]
    check(not placeholders, f"sin textos de plantilla sin reemplazar {placeholders or ''}".strip())

    sizes = set()
    maskable = False
    for icon in man.get("icons", []):
        sizes.update(icon.get("sizes", "").split())
        maskable = maskable or "maskable" in icon.get("purpose", "")
        p = os.path.join(root, icon.get("src", "").lstrip("/"))
        real = png_size(p)
        if real is None:
            fails.append(f"ícono {icon.get('src')} existe y es PNG")
        elif f"{real[0]}x{real[1]}" not in icon.get("sizes", ""):
            fails.append(f"ícono {icon.get('src')} mide {real[0]}x{real[1]} (declarado {icon.get('sizes')})")
    check("192x192" in sizes, "ícono 192x192 declarado")
    check("512x512" in sizes, "ícono 512x512 declarado")
    check(maskable, "ícono maskable declarado (recomendado)")

    for msg in ok:
        print(f"  ✔ {msg}")
    for msg in fails:
        print(f"  ✘ {msg}")
    print(f"\n{len(ok)} correctos, {len(fails)} por corregir. Recuerda: en producción debe servirse por HTTPS.")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
