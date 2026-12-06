#!/usr/bin/env bash
# HU-06 C3 con dos conexiones reales: dos vendedoras venden la última unidad al mismo tiempo.
# Uso: bash supabase/prueba_concurrencia.sh   (requiere PostgreSQL 15+ local; no toca Supabase)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$(dirname "$(command -v pg_ctl || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")"
DATA="$(mktemp -d)"; PORT=55433
RUNAS=""; [ "$(id -u)" = "0" ] && { chown postgres "$DATA"; RUNAS="su postgres -c"; }
run() { if [ -n "$RUNAS" ]; then $RUNAS "$*"; else bash -c "$*"; fi; }
run "$BIN/initdb -D $DATA -U postgres >/dev/null"
run "$BIN/pg_ctl -D $DATA -o '-p $PORT -k /tmp' -l $DATA/log start >/dev/null"
trap 'run "$BIN/pg_ctl -D $DATA stop -m fast >/dev/null"; rm -rf "$DATA"' EXIT
sleep 2
PSQL="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
$PSQL -f "$ROOT/skill/mobile-app-builder/assets/supabase-stub.sql"
$PSQL -f "$ROOT/supabase/schema.sql"
$PSQL <<'SQL'
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-0000000000b1','v1@demo.ec'), ('00000000-0000-0000-0000-0000000000b2','v2@demo.ec'),
 ('00000000-0000-0000-0000-0000000000c1','inv@demo.ec');
update profiles set role='seller' where id in ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000b2');
update profiles set role='inventory' where id='00000000-0000-0000-0000-0000000000c1';
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select save_product(null,'Vestido Amelie','vestido',80,true,null,'[{"size":"M","color":"Negro"}]');
select adjust_stock(1,'entry',1,'Última unidad');
SQL
sell() { # $1 seller uuid, $2 seconds to hold the transaction open
  $PSQL -v ON_ERROR_STOP=0 -t <<SQL 2>&1
begin;
select set_config('request.jwt.claim.sub','$1', true);
set local role authenticated;
select 'vendedora $1 → ' || (register_sale('store','[{"variant_id":1,"quantity":1}]',null,null,gen_random_uuid(),false) ->> 'status');
select pg_sleep($2);
commit;
SQL
}
sell 00000000-0000-0000-0000-0000000000b1 2 > /tmp/conc_a.txt &
sleep 0.5
sell 00000000-0000-0000-0000-0000000000b2 0 > /tmp/conc_b.txt
wait
echo "--- Vendedora 1 (confirma primero):"; grep -v '^\s*$' /tmp/conc_a.txt
echo "--- Vendedora 2 (llega 0,5 s después y espera el bloqueo):"; grep -v '^\s*$' /tmp/conc_b.txt
$PSQL -t -c "select 'Stock final: ' || stock || ' · ventas registradas: ' || (select count(*) from sales) from product_variants where id = 1"
