#!/usr/bin/env bash
# Prueba un esquema SQL de Supabase en un PostgreSQL local, simulando auth y storage.
# Uso: bash probar_sql_local.sh <schema.sql> [pruebas.sql]
# Requiere PostgreSQL 15+ instalado (initdb, pg_ctl, psql). No toca ningún proyecto real de Supabase.
set -euo pipefail
SCHEMA="${1:?Uso: probar_sql_local.sh <schema.sql> [pruebas.sql]}"
TESTS="${2:-}"
STUB="$(cd "$(dirname "$0")/.." && pwd)/assets/supabase-stub.sql"
BIN="$(dirname "$(command -v pg_ctl || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")"
DATA="$(mktemp -d)"; PORT=55432
RUNAS=""; [ "$(id -u)" = "0" ] && { chown postgres "$DATA"; RUNAS="su postgres -c"; }
run() { if [ -n "$RUNAS" ]; then $RUNAS "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $DATA -U postgres >/dev/null"
run "$BIN/pg_ctl -D $DATA -o '-p $PORT -k /tmp' -l $DATA/log start >/dev/null"
trap 'run "$BIN/pg_ctl -D $DATA stop -m fast >/dev/null"; rm -rf "$DATA"' EXIT
sleep 2
PSQL="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -f "$STUB"
$PSQL -f "$SCHEMA" && echo "✔ El esquema se ejecutó sin errores"
if [ -n "$TESTS" ]; then
  $PSQL -v ON_ERROR_STOP=0 -f "$TESTS"
  echo "Revisa arriba que cada prueba muestre el resultado esperado (los ERROR esperados prueban la seguridad)."
fi
