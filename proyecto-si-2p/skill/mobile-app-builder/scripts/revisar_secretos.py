#!/usr/bin/env python3
"""Busca claves de API y secretos expuestos en el código de la app.

Uso: python3 revisar_secretos.py <carpeta>
Sale con código 1 si encuentra posibles secretos (útil en CI).
"""
import os
import re
import sys

PATTERNS = {
    "Clave Anthropic": r"sk-ant-[A-Za-z0-9_\-]{20,}",
    "Clave OpenAI": r"sk-(?!ant-)(?:proj-)?[A-Za-z0-9_\-]{20,}",
    "Clave Google/Gemini/Firebase": r"AIza[0-9A-Za-z_\-]{35}",
    "Token GitHub": r"gh[pousr]_[A-Za-z0-9]{30,}",
    "Clave AWS": r"AKIA[0-9A-Z]{16}",
    "Clave privada": r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----",
    "Supabase service_role en el cliente": r"(?i)service_role",
    "Secreto con prefijo público": r"(?i)(VITE|EXPO_PUBLIC|NEXT_PUBLIC)_[A-Z_]*(SECRET|PRIVATE|SERVICE_ROLE|OPENAI|ANTHROPIC|GEMINI|AI_API)[A-Z_]*",
    "Asignación de clave en texto plano": r"(?i)(api[_-]?key|secret|password)\s*[:=]\s*['\"][^'\"\s]{12,}['\"]",
}
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".expo", ".next", "coverage", ".vercel"}
SKIP_FILES = {".env.example", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"}
EXTS = {".js", ".jsx", ".ts", ".tsx", ".json", ".html", ".env", ".mjs", ".cjs", ".yml", ".yaml", ".md", ".txt", ".xml", ".gradle", ".properties", ".dart", ".kt", ".java", ".swift", ".plist"}


COMMENT_PREFIXES = ("//", "#", "--", "/*", "*", "<!--")


def is_comment(line):
    """Una mención de 'service_role' en un comentario es una advertencia, no una clave.
    Las claves reales (sk-..., AIza..., etc.) se reportan aunque estén en un comentario."""
    return line.strip().startswith(COMMENT_PREFIXES)


def scan(root):
    findings = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            path = os.path.join(dirpath, name)
            ext = os.path.splitext(name)[1]
            if name in SKIP_FILES or (ext not in EXTS and not name.startswith(".env")):
                continue
            # Las Edge Functions de backend pueden leer secretos con Deno.env / process.env
            backend = f"{os.sep}supabase{os.sep}functions{os.sep}" in path or f"{os.sep}api{os.sep}" in path
            try:
                with open(path, encoding="utf-8", errors="ignore") as fh:
                    for lineno, line in enumerate(fh, 1):
                        for label, pat in PATTERNS.items():
                            if label == "Supabase service_role en el cliente" and (backend or is_comment(line)):
                                continue
                            if re.search(pat, line):
                                findings.append((path, lineno, label, line.strip()[:120]))
            except OSError:
                pass
            if name.startswith(".env") and name != ".env.example":
                findings.append((path, 0, "Archivo .env presente (verifica que esté en .gitignore)", ""))
    return findings


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        print("Uso: python3 revisar_secretos.py <carpeta>")
        sys.exit(2)
    findings = scan(sys.argv[1])
    if not findings:
        print("OK: no se encontraron posibles secretos.")
        sys.exit(0)
    print(f"Se encontraron {len(findings)} posibles secretos:\n")
    for path, lineno, label, snippet in findings:
        print(f"- [{label}] {path}:{lineno}\n    {snippet}")
    print("\nMueve las claves al backend (secrets de la Edge Function) o a variables de entorno no públicas.")
    sys.exit(1)


if __name__ == "__main__":
    main()
