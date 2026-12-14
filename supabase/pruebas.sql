-- Pruebas del esquema y de las reglas de acceso (RLS) en un PostgreSQL local.
-- Uso: bash skill/mobile-app-builder/scripts/probar_sql_local.sh supabase/schema.sql supabase/pruebas.sql
-- Cada prueba imprime PASS o FAIL. Las que "deben fallar" comprueban que la seguridad funciona.
\set QUIET on
\pset pager off
set client_min_messages = notice;

-- ---------- Ayudas de prueba ----------
create function public.t_ok(p_name text, p_cond boolean) returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS %', p_name; else raise notice 'FAIL %', p_name; end if;
end $$;

-- Ejecuta p_sql y espera un error cuyo mensaje contenga p_expected.
create function public.t_err(p_name text, p_sql text, p_expected text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise notice 'FAIL % (no dio error)', p_name;
exception when others then
  if position(lower(p_expected) in lower(sqlerrm)) > 0 then
    raise notice 'PASS % → "%"', p_name, sqlerrm;
  else
    raise notice 'FAIL % → error inesperado "%"', p_name, sqlerrm;
  end if;
end $$;
grant execute on function public.t_ok(text, boolean), public.t_err(text, text, text) to authenticated, anon;

-- Usuarias ficticias (el trigger crea su perfil como 'customer')
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@demo.ec', '{"full_name":"Lucía Torres"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'vendedora@demo.ec', '{"full_name":"Ana Pérez"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'vendedora2@demo.ec', '{"full_name":"Paola Ríos"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'inventario@demo.ec', '{"full_name":"Rosa Vera"}'),
  ('00000000-0000-0000-0000-0000000000d1', 'clienta@demo.ec', '{}');

select t_ok('T01 el trigger crea el perfil como clienta por defecto',
  (select count(*) from profiles where role = 'customer') = 5
  and (select full_name from profiles where id = '00000000-0000-0000-0000-0000000000d1') = 'clienta');

-- La administradora del proyecto asigna los perfiles desde el editor SQL (sin sesión)
update profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';
update profiles set role = 'seller' where id in ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2');
update profiles set role = 'inventory' where id = '00000000-0000-0000-0000-0000000000c1';
select t_ok('T02 perfiles asignados desde el panel', (select count(*) from profiles where role <> 'customer') = 4);

-- =============== Clienta (no es personal) ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d1', false);
set role authenticated;
select t_ok('T03 HU-01 C2: la clienta no ve prendas', (select count(*) from products) = 0);
select t_err('T04 HU-03 C3: la clienta no puede subirse a administradora',
  $$update profiles set role = 'admin' where id = auth.uid()$$, 'Solo la administradora');
select t_err('T05 HU-01 C2: la clienta no puede registrar ventas',
  $$select register_sale('store', '[{"variant_id":1,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'permiso');
select t_ok('T06 HU-14 C5 y HU-21 C6: la clienta solo obtiene el modo de clienta, nunca el del personal',
  (select q ->> 'mode' = 'customer' and (q ->> 'limit')::int = 10 from (select consume_ai_quota() as q) x));
select t_err('T07 la clienta no puede insertar ventas directamente',
  $$insert into sales (channel, client_request_id, seller_id) values ('store', gen_random_uuid(), auth.uid())$$, 'permission denied');
reset role;

-- =============== Visitante sin sesión (anon) ===============
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select t_err('T08 sin sesión no se leen prendas', $$select count(*) from products$$, 'permission denied');
select t_err('T09 sin sesión no se leen datos de clientas', $$select count(*) from sale_customers$$, 'permission denied');
reset role;

-- =============== Encargada de inventario: prendas y stock ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select save_product(null, 'Falda short', 'falda', 35, true, null,
    '[{"size":"S","color":"Beige"},{"size":"M","color":"Beige"},{"size":"L","color":"Beige"},{"size":"S","color":"Negro"},{"size":"M","color":"Negro"},{"size":"L","color":"Negro"}]');
select t_ok('T10 HU-04 C1: prenda con 3 tallas × 2 colores = 6 variantes en 0',
  (select count(*) from product_variants where product_id = 1 and stock = 0) = 6);
select t_err('T11 HU-04 C2: precio $0 se rechaza',
  $$select save_product(null, 'Blusa', 'blusa', 0, true, null, '[{"size":"M","color":"Negro"}]')$$, 'Ingresa un precio mayor a $0');
select t_err('T12 HU-04 C3: variante repetida (m / negro) se rechaza',
  $$select save_product(1, 'Falda short', 'falda', 35, true, null, '[{"size":"m","color":"negro"}]')$$, 'La variante M / Negro ya existe');
select save_product(1, 'Falda short', 'falda', 35, false, null, '[]');
select t_ok('T13 HU-04 C4: desactivar conserva la prenda', exists (select 1 from products where id = 1 and not active));
select save_product(1, 'Falda short', 'falda', 35, true, null, '[]');
select t_ok('T14 HU-05: ajuste por conteo a 4 (M / Beige)',
  (adjust_stock(2, 'adjustment', 4, 'Conteo físico') ->> 'stock_after')::int = 4);
select adjust_stock(5, 'adjustment', 2, 'Conteo físico');
select t_ok('T15a HU-05 C1: ingreso de 5 sobre 2 deja 7',
  (adjust_stock(5, 'entry', 5, 'Ingreso desde el taller') ->> 'stock_after')::int = 7);
select t_ok('T15b HU-05 C1: el movimiento guarda fecha, cantidad y autora',
  exists (select 1 from stock_movements where variant_id = 5 and type = 'entry' and quantity = 5 and stock_after = 7
              and created_by = '00000000-0000-0000-0000-0000000000c1'));
select t_err('T16 HU-05 C3: ajuste sin motivo', $$select adjust_stock(2, 'adjustment', 3, '  ')$$, 'Indica un motivo');
select t_err('T17 HU-05 C3: stock negativo', $$select adjust_stock(2, 'adjustment', -1, 'Conteo')$$, 'El stock no puede ser negativo');
select t_err('T18 nadie cambia el stock directamente',
  $$update product_variants set stock = 99 where id = 2$$, 'permission denied');
select t_err('T19 la encargada no registra ventas',
  $$select register_sale('store', '[{"variant_id":2,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'permiso');
update settings set value = '9' where key = 'low_stock_threshold';
select t_ok('T20 la encargada no cambia la configuración (RLS ignora su cambio)',
  (select value from settings where key = 'low_stock_threshold') = '3');
reset role;

-- =============== Vendedora: ventas ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select t_err('T21 HU-03 C3: la vendedora no cambia su perfil',
  $$update profiles set role = 'admin' where id = auth.uid()$$, 'Solo la administradora');
select t_err('T22 la vendedora no crea prendas',
  $$select save_product(null, 'X', 'blusa', 10, true, null, '[{"size":"M","color":"Negro"}]')$$, 'permiso');
select t_err('T23 la vendedora no ajusta stock', $$select adjust_stock(2, 'entry', 1, 'x')$$, 'permiso');
select t_ok('T24a HU-06 C1: venta por Instagram con total calculado con el precio de la base',
  (register_sale('instagram', '[{"variant_id":2,"quantity":1}]', 'María Ejemplo', '0990000001',
     '11111111-1111-1111-1111-111111111111', false) ->> 'total')::numeric = 35);
select t_ok('T24b HU-06 C1: el stock queda en 3 y el movimiento se guarda',
  (select stock from product_variants where id = 2) = 3
  and (select channel::text from sales order by id desc limit 1) = 'instagram'
  and exists (select 1 from stock_movements where variant_id = 2 and type = 'sale' and quantity = -1 and stock_after = 3));
select t_ok('T25 HU-10 C2: el mismo intento (doble toque) no crea otra venta',
  (register_sale('instagram', '[{"variant_id":2,"quantity":1}]', 'María Ejemplo', '0990000001',
     '11111111-1111-1111-1111-111111111111', false) ->> 'replayed')::boolean
  and (select count(*) from sales) = 1 and (select stock from product_variants where id = 2) = 3);
select t_ok('T26 HU-10 C1: venta igual en 10 minutos → aviso de duplicado con el número',
  (select r ->> 'status' = 'duplicate' and (r ->> 'duplicate_of')::int = 1
   from (select register_sale('instagram', '[{"variant_id":2,"quantity":1}]', null, '0990000001', gen_random_uuid(), false) r) x)
  and (select count(*) from sales) = 1);
select t_ok('T27 HU-10 C1: con otro celular no es duplicado',
  (register_sale('instagram', '[{"variant_id":2,"quantity":1}]', null, '0990000009', gen_random_uuid(), false) ->> 'status') = 'ok');
select t_ok('T28a HU-10 C3: "Registrar de todas formas" guarda la venta',
  (select (r ->> 'status') = 'ok' from (select register_sale('instagram', '[{"variant_id":2,"quantity":1}]', null, '0990000001', gen_random_uuid(), true) r) x));
select t_ok('T28b HU-10 C3: queda marcada como no duplicada, con la vendedora',
  (select duplicate_confirmed and seller_id = auth.uid() from sales order by id desc limit 1));
select t_err('T29 HU-06 C3: sin stock suficiente se rechaza con el nombre de la variante',
  $$select register_sale('store', '[{"variant_id":2,"quantity":5}]', null, null, gen_random_uuid(), false)$$,
  'Ya no hay stock de Falda short M / Beige');
select t_err('T30 HU-06 C2: variante en 0 no se puede vender',
  $$select register_sale('store', '[{"variant_id":3,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'Ya no hay stock');
select t_err('T31 HU-06 C4: sin canal no se guarda',
  $$select register_sale(null, '[{"variant_id":2,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'Elige el canal de venta');
select t_err('T32 celular inválido se rechaza',
  $$select register_sale('store', '[{"variant_id":5,"quantity":1}]', null, '12345', gen_random_uuid(), false)$$, 'Celular no válido');
select t_ok('T33 HU-15 C4: venta sin datos de clienta se guarda sin fila de clienta',
  (select (r ->> 'status') = 'ok' and not exists (select 1 from sale_customers where sale_id = (r ->> 'sale_id')::bigint)
   from (select register_sale('store', '[{"variant_id":5,"quantity":1}]', '', '', gen_random_uuid(), false) r) x));
select t_ok('T34 la vendedora ve los datos de la clienta', (select count(*) from sale_customers) >= 1);
select t_err('T35 la vendedora no inserta ventas directamente',
  $$insert into sales (channel, client_request_id, seller_id) values ('store', gen_random_uuid(), auth.uid())$$, 'permission denied');
reset role;

-- Otra vendedora vendió la última unidad un momento antes (HU-06 C3, secuencial)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
set role authenticated;
select adjust_stock(4, 'adjustment', 1, 'x') where false; -- (sin efecto: la vendedora no ajusta)
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select adjust_stock(4, 'adjustment', 1, 'Conteo físico');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
set role authenticated;
select register_sale('whatsapp', '[{"variant_id":4,"quantity":1}]', null, null, gen_random_uuid(), false);
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select t_err('T36 HU-06 C3: la última unidad ya la vendió otra vendedora',
  $$select register_sale('store', '[{"variant_id":4,"quantity":1}]', null, null, gen_random_uuid(), false)$$,
  'Ya no hay stock de Falda short S / Negro');
reset role;

-- =============== Encargada: privacidad de clientas ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select t_ok('T37 HU-15 C3: la encargada ve ventas pero no datos de clientas',
  (select count(*) from sales) > 0 and (select count(*) from sale_customers) = 0);
reset role;

-- =============== Administradora ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
set role authenticated;
select t_ok('T38 la administradora ve los perfiles del personal', (select count(*) from profiles) = 5);
update settings set value = '4' where key = 'low_stock_threshold';
select t_ok('T39 la administradora cambia el límite de stock bajo', (select value from settings where key = 'low_stock_threshold') = '4');
select t_err('T40 HU-03 C4: la única administradora no puede quitarse el perfil',
  $$update profiles set role = 'seller' where id = auth.uid()$$, 'Debe existir al menos una administradora');
select t_err('T41 HU-15 C2: aceptar una versión que no es la vigente',
  $$select accept_privacy('0.9')$$, 'no es la vigente');
select accept_privacy('1.1');
select t_ok('T42 HU-15 C2: se guarda versión y fecha de aceptación',
  (select privacy_version = '1.1' and privacy_accepted_at is not null from profiles where id = auth.uid()));
select t_ok('T43 staff_directory devuelve solo al personal', (select count(*) from staff_directory()) = 4);
reset role;

-- =============== Límite diario del asistente ===============
select set_config('request.jwt.claim.sub', '', false); -- como el panel de Supabase (sin sesión)
update settings set value = '2' where key = 'ai_daily_limit';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select t_ok('T44a HU-14 C6: consultas 1 y 2 permitidas', (consume_ai_quota() ->> 'allowed')::boolean);
select t_ok('T44b', (consume_ai_quota() ->> 'allowed')::boolean);
select t_ok('T44c HU-14 C6: la consulta 3 con límite 2 se rechaza', not (consume_ai_quota() ->> 'allowed')::boolean);
select t_ok('T44d el contador queda en 2', (select count from ai_usage where user_id = auth.uid()) = 2);
reset role;

-- =============== Personal desactivado ===============
select set_config('request.jwt.claim.sub', '', false);
update profiles set active = false where id = '00000000-0000-0000-0000-0000000000b2';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
set role authenticated;
select t_ok('T45 HU-03 C2: una cuenta desactivada no ve datos', (select count(*) from products) = 0);
select t_err('T46 una cuenta desactivada no registra ventas',
  $$select register_sale('store', '[{"variant_id":5,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'permiso');
reset role;

select t_ok('T47 cuadre: stock = ingresos/ajustes − ventas en cada variante',
  not exists (
    select 1 from product_variants v
    where v.stock <> coalesce((select stock_after from stock_movements m where m.variant_id = v.id order by m.id desc limit 1), 0)
  ));

-- =====================================================================================
-- Compras de clientas (HU-02, HU-07, HU-08, HU-09, HU-16 y HU-18)
-- =====================================================================================
select set_config('request.jwt.claim.sub', '', false);
update profiles set active = true where id = '00000000-0000-0000-0000-0000000000b2';
update settings set value = '3' where key = 'low_stock_threshold';
grant select, insert, delete on storage.objects to authenticated; -- Supabase ya lo trae; el simulador no

select t_ok('T50 cédula ficticia con dígito verificador válido', is_valid_cedula('1203456783') and not is_valid_cedula('1203456789')
  and not is_valid_cedula('123') and not is_valid_cedula('9903456783'));

-- Registro de clientas (como lo hace supabase.auth.signUp con los datos del formulario)
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'clienta1@demo.ec', '{"full_name":"María Ejemplo","phone":"0990000001","cedula":"1203456783","privacy_version":"1.1"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'clienta2@demo.ec', '{"full_name":"Daniela Prueba","phone":"0990000002","privacy_version":"1.1"}');
select t_ok('T51 HU-02 C1 y HU-15: la clienta queda como customer, con celular y política aceptada',
  (select role = 'customer' and privacy_version = '1.1' and privacy_accepted_at is not null from profiles where id = '00000000-0000-0000-0000-0000000000e1')
  and (select phone = '0990000001' and cedula = '1203456783' from customer_profiles where user_id = '00000000-0000-0000-0000-0000000000e1'));
select t_ok('T52 HU-02 C2: sin cédula la cuenta se crea igual',
  (select cedula is null from customer_profiles where user_id = '00000000-0000-0000-0000-0000000000e2'));
select t_err('T53 HU-02 C3: cédula con dígito verificador inválido no crea la cuenta',
  $$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'x@demo.ec', '{"full_name":"X","phone":"0990000003","cedula":"1203456789","privacy_version":"1.1"}')$$,
  'Cédula no válida');
select t_err('T54 HU-02 C5 y HU-15: sin aceptar la política no se crea la cuenta',
  $$insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), 'y@demo.ec', '{"full_name":"Y","phone":"0990000004"}')$$,
  'Acepta la política');

-- Prendas para pedir: variante 2 (Falda short M/Beige), 5 (S/Negro) y 3 (L/Beige, agotada)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select adjust_stock(2, 'adjustment', 6, 'Conteo físico');
select adjust_stock(5, 'adjustment', 2, 'Conteo físico');
select adjust_stock(3, 'adjustment', 0, 'Conteo físico');
reset role;

-- =============== Visitante sin cuenta: catálogo ===============
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select t_ok('T55 HU-07: un visitante ve el catálogo con disponibilidad y sin cantidades exactas',
  (select bool_and(not (v ? 'stock')) and bool_or(v ->> 'availability' = 'available') and bool_or(v ->> 'availability' = 'last_units')
          and bool_or(v ->> 'availability' = 'sold_out')
   from jsonb_array_elements(catalog()) p, jsonb_array_elements(p -> 'variants') v));
select t_ok('T56 HU-08 C7: los datos de la tienda incluyen la tarifa de envío', (store_info() ->> 'shipping_fee')::numeric = 5);
select t_err('T57 un visitante no puede pedir', $$select place_order('[{"variant_id":2,"quantity":1}]', 'pickup', null, gen_random_uuid())$$, 'permission denied');
reset role;

-- =============== Clienta 1: pedido ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
select t_ok('T58 HU-07 C4: la clienta no lee el stock exacto de las variantes', (select count(*) from product_variants) = 0);
select t_err('T59 HU-08 C4: envío sin dirección → "Ingresa tu dirección de envío"',
  $$select place_order('[{"variant_id":2,"quantity":1}]', 'shipping', '  ', gen_random_uuid())$$, 'Ingresa tu dirección de envío');
select t_err('T60 HU-07 C2: una variante agotada no se puede pedir',
  $$select place_order('[{"variant_id":3,"quantity":1}]', 'pickup', null, gen_random_uuid())$$, 'Ya no hay stock de Falda short L / Beige');
select t_ok('T61 HU-08 C1 y C7: pedido con envío, total = prendas + $5, calculado en el servidor',
  (place_order('[{"variant_id":2,"quantity":2}]', 'shipping', 'Av. Ejemplo 123, Babahoyo', '22222222-2222-2222-2222-222222222222') ->> 'total')::numeric = 75);
select t_ok('T62 HU-08 C1: queda "Pendiente de pago", con plazo de 48 h y la dirección guardada',
  (select status = 'pending_payment' and payment_due_at between now() + interval '47 hours' and now() + interval '49 hours' from orders where id = 1)
  and (select address = 'Av. Ejemplo 123, Babahoyo' from customer_profiles where user_id = auth.uid()));
select t_ok('T63 el mismo intento (doble toque) no crea otro pedido',
  (place_order('[{"variant_id":2,"quantity":2}]', 'shipping', 'Av. Ejemplo 123, Babahoyo', '22222222-2222-2222-2222-222222222222') ->> 'replayed')::boolean
  and (select count(*) from orders) = 1);
select t_ok('T64 HU-08 C1: retiro en tienda no cobra envío',
  (place_order('[{"variant_id":5,"quantity":1}]', 'pickup', null, gen_random_uuid()) ->> 'total')::numeric = 35);
select t_err('T65 HU-08 C2: no puede registrar un comprobante en la carpeta de otra persona',
  $$select submit_payment_proof(1, '00000000-0000-0000-0000-0000000000e2/1/x.jpg')$$, 'Comprobante no válido');
select t_err('T66 Storage: no puede subir archivos a la carpeta de otra persona',
  $$insert into storage.objects (bucket_id, name) values ('payment-proofs', '00000000-0000-0000-0000-0000000000e2/1/x.jpg')$$, 'row-level security');
insert into storage.objects (bucket_id, name) values ('payment-proofs', '00000000-0000-0000-0000-0000000000e1/1/comprobante.jpg');
select submit_payment_proof(1, '00000000-0000-0000-0000-0000000000e1/1/comprobante.jpg');
select t_ok('T67 HU-08 C2: con el comprobante, el pedido pasa a "Pago por verificar"', (select status = 'payment_review' from orders where id = 1));
select t_err('T68 la clienta no puede confirmar su propio pago', $$select review_payment(1, true, null)$$, 'permiso');
reset role;
select set_config('request.jwt.claim.sub', '', false);
select t_ok('T69 HU-08 C1: el stock queda reservado (6 − 2 = 4 y 2 − 1 = 1)',
  (select stock from product_variants where id = 2) = 4 and (select stock from product_variants where id = 5) = 1);

-- =============== Clienta 2 y encargada: privacidad de pedidos ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e2', false);
set role authenticated;
select t_ok('T70 una clienta no ve pedidos ajenos', (select count(*) from orders) = 0 and (select count(*) from order_items) = 0);
select t_ok('T71 una clienta no ve comprobantes ajenos', (select count(*) from storage.objects) = 0);
select t_err('T72 una clienta no puede usar el comprobante de otro pedido', $$select submit_payment_proof(1, '00000000-0000-0000-0000-0000000000e2/1/x.jpg')$$, 'no existe');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000c1', false);
set role authenticated;
select t_ok('T73 la encargada no ve pedidos (tienen datos de clientas)', (select count(*) from orders) = 0);
select t_err('T74 la encargada no revisa pagos', $$select review_payment(1, true, null)$$, 'permiso');
reset role;

-- =============== Vendedora: gestionar pedidos (HU-09) ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select t_ok('T75 HU-09: la vendedora ve los pedidos y el comprobante', (select count(*) from orders) = 2 and (select count(*) from storage.objects) = 1);
select t_err('T76 HU-09 C3: no se puede marcar como Enviado un pedido sin pago confirmado', $$select set_order_status(1, 'shipped')$$, 'no está permitido');
select t_err('T77 HU-09 C2: rechazar exige un motivo', $$select review_payment(1, false, '  ')$$, 'Escribe el motivo del rechazo');
select review_payment(1, false, 'El monto no coincide');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
select t_ok('T78 HU-09 C2 y HU-18 C2: la clienta ve el pedido otra vez "Pendiente de pago" con el motivo',
  (select status = 'pending_payment' and rejection_reason = 'El monto no coincide' from orders where id = 1));
select submit_payment_proof(1, '00000000-0000-0000-0000-0000000000e1/1/comprobante.jpg');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select review_payment(1, true, null);
select t_ok('T79 HU-09 C1: "Pago confirmado" → Pagado y venta del canal App por el valor de las prendas',
  (select o.status = 'paid' and s.channel = 'app' and s.total = 70 and s.seller_id = auth.uid()
   from orders o join sales s on s.id = o.sale_id where o.id = 1)
  and (select count(*) from sale_items i join orders o on o.sale_id = i.sale_id where o.id = 1) = 1);
select t_ok('T80 al confirmar el pago no se descuenta el stock otra vez', (select stock from product_variants where id = 2) = 4);
select t_err('T81 HU-09 C3: un pedido con envío no pasa a "Listo para retirar"', $$select set_order_status(1, 'ready_for_pickup')$$, 'no está permitido');
select set_order_status(1, 'shipped');
select t_ok('T82 HU-09 C3: Pagado → Enviado', (select status = 'shipped' from orders where id = 1));
select t_err('T83 no se puede registrar una venta manual del canal App', $$select register_sale('app', '[{"variant_id":2,"quantity":1}]', null, null, gen_random_uuid(), false)$$, 'Elige el canal de venta');
select cancel_order(2);
select t_ok('T84 HU-09 C4: cancelar un pedido no entregado devuelve las unidades (1 → 2)',
  (select status = 'cancelled' from orders where id = 2) and (select stock from product_variants where id = 5) = 2);
select t_err('T85 un pedido cancelado no se vuelve a cancelar', $$select cancel_order(2)$$, 'ya no se puede cancelar');
reset role;

-- =============== Plazo de 48 horas (HU-08 C5) ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e2', false);
set role authenticated;
select place_order('[{"variant_id":5,"quantity":2}]', 'pickup', null, '33333333-3333-3333-3333-333333333333');
reset role;
select set_config('request.jwt.claim.sub', '', false);
select t_ok('T86 el pedido de la clienta 2 reservó las 2 unidades', (select stock from product_variants where id = 5) = 0);
update orders set payment_due_at = now() - interval '1 minute' where id = 3; -- simula que pasaron 48 horas
set role anon;
select jsonb_array_length(catalog()); -- abrir el catálogo revisa los plazos
reset role;
select t_ok('T87 HU-08 C5: sin comprobante en 48 h el pedido se cancela y las unidades vuelven',
  (select status = 'cancelled' from orders where id = 3) and (select stock from product_variants where id = 5) = 2
  and exists (select 1 from stock_movements where order_id = 3 and type = 'order_cancel' and quantity = 2));

-- =============== Asistente de la clienta (HU-21) ===============
select set_config('request.jwt.claim.sub', '', false); -- desde el panel
update settings set value = '2' where key = 'customer_ai_daily_limit';
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
select t_ok('T93 HU-21 C7: la clienta tiene su propio límite diario (2 permitidas, la 3.ª no)',
  (consume_ai_quota() ->> 'allowed')::boolean and (consume_ai_quota() ->> 'allowed')::boolean
  and not (consume_ai_quota() ->> 'allowed')::boolean);
create temp table t_ctx as select customer_assistant_context() as c;
select t_ok('T94 HU-21 C9: el contexto solo tiene tienda, reglas de compra, catálogo y sus pedidos',
  (select array_agg(k order by k) from t_ctx, jsonb_object_keys(c) k) = array['catalogo', 'mis_pedidos', 'reglas_de_compra', 'tienda']);
select t_ok('T95 HU-21 C1 y C9: el catálogo dice Disponible o Agotada por talla y color, sin cantidades',
  (select bool_and(v ->> 'disponibilidad' in ('Disponible', 'Agotada'))
          and bool_and((select array_agg(k order by k) from jsonb_object_keys(v) k) = array['color', 'disponibilidad', 'talla'])
          and bool_or(v ->> 'disponibilidad' = 'Agotada')
   from t_ctx, jsonb_array_elements(c -> 'catalogo') p, jsonb_array_elements(p -> 'tallas_y_colores') v)
  and position('"stock' in (select c::text from t_ctx)) = 0);
select t_ok('T96 HU-21 C4 y C9: solo sus pedidos (#0001 y #0002), sin datos de otras clientas ni sus propios datos personales',
  (select jsonb_array_length(c -> 'mis_pedidos') = 2
          and (select array_agg(p ->> 'numero' order by p ->> 'numero') from jsonb_array_elements(c -> 'mis_pedidos') p) = array['#0001', '#0002']
          and position('#0003' in c::text) = 0 and position('Daniela' in c::text) = 0 and position('0990000002' in c::text) = 0
          and position('María' in c::text) = 0 and position('0990000001' in c::text) = 0 and position('Av. Ejemplo' in c::text) = 0
          and position('1203456783' in c::text) = 0 and position('clienta1@' in c::text) = 0
   from t_ctx));
select t_ok('T97 HU-21 C4: cada pedido trae número, estado, prendas y total',
  (select p ->> 'estado' = 'Enviado' and (p ->> 'total_usd')::numeric = 75 and p -> 'prendas' -> 0 ->> 'prenda' is not null
   from t_ctx, jsonb_array_elements(c -> 'mis_pedidos') p where p ->> 'numero' = '#0001'));
drop table t_ctx;
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select t_ok('T98 HU-21 C6: la vendedora sigue en modo del personal', consume_ai_quota() ->> 'mode' = 'staff');
select t_err('T99 HU-21 C6: el contexto de la clienta no es para el personal', $$select customer_assistant_context()$$, 'solo para clientas');
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select t_err('T100 HU-21: sin sesión no se pide el contexto de la clienta', $$select customer_assistant_context()$$, 'permission denied');
reset role;

-- =============== Borrar la cuenta (HU-16) ===============
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
select t_err('T88 HU-16 C3: con un pedido enviado sin entregar no se puede borrar la cuenta',
  $$select delete_my_account()$$, 'Tienes un pedido en curso');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b1', false);
set role authenticated;
select set_order_status(1, 'delivered');
select t_err('T89 la vendedora no puede borrar su cuenta con la función de clientas', $$select delete_my_account()$$, 'Solo una clienta');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false);
set role authenticated;
delete from storage.objects where bucket_id = 'payment-proofs' and name like auth.uid()::text || '/%'; -- la app borra sus comprobantes
select delete_my_account();
reset role;
select set_config('request.jwt.claim.sub', '', false);
select t_ok('T90 HU-16 C1: se borran la cuenta, el celular, la cédula, la dirección y los comprobantes',
  not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-0000000000e1')
  and not exists (select 1 from profiles where id = '00000000-0000-0000-0000-0000000000e1')
  and not exists (select 1 from customer_profiles where user_id = '00000000-0000-0000-0000-0000000000e1')
  and not exists (select 1 from storage.objects where name like '00000000-0000-0000-0000-0000000000e1/%')
  and not exists (select 1 from orders where customer_phone = '0990000001' or shipping_address is not null and customer_deleted));
select t_ok('T91 HU-16 C2: sus compras siguen contando, como "Clienta eliminada"',
  (select o.customer_deleted and o.customer_name = 'Clienta eliminada' and s.total = 70 and c.customer_name = 'Clienta eliminada' and c.customer_phone is null
   from orders o join sales s on s.id = o.sale_id join sale_customers c on c.sale_id = s.id where o.id = 1));

select t_ok('T92 cuadre final: stock = último movimiento de cada variante',
  not exists (
    select 1 from product_variants v
    where v.stock <> coalesce((select stock_after from stock_movements m where m.variant_id = v.id order by m.id desc limit 1), 0)
  ));
