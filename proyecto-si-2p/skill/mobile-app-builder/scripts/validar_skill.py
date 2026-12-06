#!/usr/bin/env python3
"""Valida que una carpeta de skill cumpla el estándar Agent Skills (agentskills.io)
y los requisitos del proyecto (6 etapas, references/, scripts/ o assets/).

Uso: python3 validar_skill.py <carpeta-del-skill>
"""
import os
import re
import sys


def parse_frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not m:
        return None
    try:
        import yaml  # type: ignore
        return yaml.safe_load(m.group(1)) or {}
    except ImportError:
        data = {}
        for line in m.group(1).splitlines():
            if ":" in line and not line.startswith(" "):
                k, v = line.split(":", 1)
                data[k.strip()] = v.strip().strip('"')
        return data


def main():
    if len(sys.argv) != 2:
        print("Uso: python3 validar_skill.py <carpeta-del-skill>")
        sys.exit(2)
    root = os.path.abspath(sys.argv[1])
    errors, warnings = [], []
    path = os.path.join(root, "SKILL.md")
    if not os.path.exists(path):
        print("✘ Falta SKILL.md")
        sys.exit(1)
    text = open(path, encoding="utf-8").read()
    fm = parse_frontmatter(text)
    if fm is None:
        errors.append("SKILL.md no empieza con un encabezado YAML entre líneas ---")
        fm = {}
    name = str(fm.get("name", ""))
    desc = str(fm.get("description", ""))
    if not name:
        errors.append("Falta el campo name")
    elif len(name) > 64 or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name):
        errors.append("name debe tener máx. 64 caracteres, minúsculas, números y guiones (sin guion al inicio/fin ni dobles)")
    elif name != os.path.basename(root):
        errors.append(f"name ('{name}') debe coincidir con el nombre de la carpeta ('{os.path.basename(root)}')")
    if not desc:
        errors.append("Falta el campo description")
    elif len(desc) > 1024:
        errors.append(f"description tiene {len(desc)} caracteres (máx. 1024)")
    if desc and not re.search(r"(?i)úsalo|usar cuando|use when|cuando", desc):
        warnings.append("description debería decir CUÁNDO usar el skill")

    body = text.split("---", 2)[-1]
    for n in range(1, 7):
        if not re.search(rf"(?m)^#+ .*Etapa {n}\b", body):
            errors.append(f"No se encontró la sección 'Etapa {n}'")
    if len(body.splitlines()) > 500:
        warnings.append("SKILL.md supera 500 líneas; mueve detalle a references/")

    refs = os.path.join(root, "references")
    if not (os.path.isdir(refs) and os.listdir(refs)):
        errors.append("references/ debe tener al menos un archivo")
    has_extra = any(os.path.isdir(os.path.join(root, d)) and os.listdir(os.path.join(root, d)) for d in ("scripts", "assets"))
    if not has_extra:
        errors.append("Debe haber al menos un archivo en scripts/ o assets/")

    for ref in sorted(set(re.findall(r"`((?:references|scripts|assets)/[^`\s]+)`", text))):
        if not os.path.exists(os.path.join(root, ref.rstrip("/"))):
            errors.append(f"SKILL.md menciona {ref} pero no existe")

    for w in warnings:
        print(f"  ! {w}")
    for e in errors:
        print(f"  ✘ {e}")
    if errors:
        print(f"\nSkill NO válido: {len(errors)} errores.")
        sys.exit(1)
    print(f"✔ Skill '{name}' válido ({len(desc)} caracteres de descripción, 6 etapas, recursos presentes).")


if __name__ == "__main__":
    main()
