-- =====================================================================================
-- Marielisa App · esquema de Supabase (MVP con compras de clientas)
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Ejecútalo UNA sola vez en un proyecto nuevo. Crea tablas, reglas de acceso (RLS),
-- funciones del servidor, el bucket de fotos y la configuración inicial.
-- Referencias: docs/arquitectura.md (secciones 4 y 5) y docs/historias-usuario.md.
-- =====================================================================================

-- ---------- Tipos ----------
create type public.user_role as enum ('admin', 'seller', 'inventory', 'customer');
create type public.product_category as enum ('vestido', 'blusa', 'corset', 'conjunto', 'pantalon', 'falda', 'body', 'accesorio');
create type public.sale_channel as enum ('store', 'instagram', 'whatsapp', 'tiktok', 'web', 'app');
create type public.movement_type as enum ('entry', 'adjustment', 'sale', 'order', 'order_cancel');
create type public.order_status as enum ('pending_payment', 'payment_review', 'paid', 'shipped', 'ready_for_pickup', 'delivered', 'cancelled');
create type public.delivery_method as enum ('shipping', 'pickup');

-- ---------- Tablas ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'customer',
  active boolean not null default true,
  privacy_version text,
  privacy_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Datos de la clienta (HU-02). Se borran con su cuenta (HU-16).
create table public.customer_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (phone ~ '^09[0-9]{8}$'),
  cedula text check (cedula is null or cedula ~ '^[0-9]{10}$'),
  address text check (address is null or char_length(address) <= 200),
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  category public.product_category not null,
  price numeric(8, 2) not null check (price > 0),
  photo_path text,
  active boolean not null default true,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id),
  size text not null check (char_length(btrim(size)) between 1 and 10),
  color text not null check (char_length(btrim(color)) between 1 and 30),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- HU-04 C3: sin variantes repetidas (M / Negro = m / negro)
create unique index product_variants_unique on public.product_variants (product_id, upper(size), lower(color));

create table public.sales (
  id bigint generated always as identity (start with 1) primary key,
  channel public.sale_channel not null,
  payment_method text not null default 'transfer',
  total numeric(10, 2) not null default 0 check (total >= 0),
  client_request_id uuid not null unique,
  duplicate_confirmed boolean not null default false,
  seller_id uuid not null references public.profiles (id),
  cancelled_at timestamptz, -- pedido de la app cancelado después de pagado: no cuenta en los totales
  created_at timestamptz not null default now()
);
create index sales_created_at on public.sales (created_at desc);
create index sales_channel_created on public.sales (channel, created_at desc);

create table public.sale_items (
  id bigint generated always as identity primary key,
  sale_id bigint not null references public.sales (id),
  variant_id bigint not null references public.product_variants (id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(8, 2) not null check (unit_price > 0),
  created_at timestamptz not null default now()
);
create index sale_items_sale on public.sale_items (sale_id);

-- Datos personales de la clienta, separados a propósito (HU-15 C3)
create table public.sale_customers (
  sale_id bigint primary key references public.sales (id),
  customer_name text check (customer_name is null or char_length(customer_name) <= 80),
  customer_phone text check (customer_phone is null or customer_phone ~ '^09[0-9]{8}$'),
  created_at timestamptz not null default now()
);

-- Pedidos de clientas (HU-08, HU-09, HU-18)
create table public.orders (
  id bigint generated always as identity primary key,
  customer_id uuid references public.profiles (id) on delete set null,
  status public.order_status not null default 'pending_payment',
  delivery_method public.delivery_method not null,
  customer_name text,
  customer_phone text,
  shipping_address text,
  subtotal numeric(10, 2) not null check (subtotal > 0),
  shipping_fee numeric(10, 2) not null default 0 check (shipping_fee >= 0),
  total numeric(10, 2) not null check (total > 0),
  client_request_id uuid not null unique,
  payment_due_at timestamptz not null,
  proof_path text,
  proof_uploaded_at timestamptz,
  rejection_reason text,
  sale_id bigint references public.sales (id),
  customer_deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (delivery_method = 'pickup' or customer_deleted or char_length(btrim(coalesce(shipping_address, ''))) > 0)
);
create index orders_customer on public.orders (customer_id, created_at desc);
create index orders_status on public.orders (status, created_at desc);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id),
  variant_id bigint not null references public.product_variants (id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(8, 2) not null check (unit_price > 0),
  product_name text not null, -- copia para que la clienta vea su pedido sin leer el inventario
  size text not null,
  color text not null,
  created_at timestamptz not null default now()
);
create index order_items_order on public.order_items (order_id);

create table public.stock_movements (
  id bigint generated always as identity primary key,
  variant_id bigint not null references public.product_variants (id),
  type public.movement_type not null,
  quantity integer not null,
  stock_after integer not null check (stock_after >= 0),
  reason text,
  sale_id bigint references public.sales (id),
  order_id bigint references public.orders (id),
  created_by uuid references public.profiles (id) on delete set null, -- vacío si una clienta borró su cuenta o venció un pedido
  created_at timestamptz not null default now(),
  check (type in ('sale', 'order', 'order_cancel') or char_length(btrim(coalesce(reason, ''))) > 0)
);
create index stock_movements_variant on public.stock_movements (variant_id, created_at desc);
create index stock_movements_created on public.stock_movements (created_at desc);

create table public.settings (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table public.ai_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

insert into public.settings (key, value) values
  ('low_stock_threshold', '3'),       -- HU-12 (SUPUESTO)
  ('ai_daily_limit', '30'),           -- HU-14 (SUPUESTO)
  ('customer_ai_daily_limit', '10'),  -- HU-21 (SUPUESTO)
  ('privacy_version', '1.1'),         -- HU-15 (1.1: asistente de la clienta)
  ('duplicate_window_minutes', '10'), -- HU-10
  ('shipping_fee', '5.00'),           -- HU-08 C7 (SUPUESTO)
  ('order_payment_hours', '48'),      -- HU-08 C5 (SUPUESTO)
  ('bank_name', 'Banco de ejemplo (cambiar)'),               -- HU-08 C1 (SUPUESTO: datos ficticios)
  ('bank_account_type', 'Cuenta de ahorros'),
  ('bank_account_number', '0000000000'),
  ('bank_account_holder', 'Marielisa Taller de Modas (cambiar)');

-- ---------- Funciones de ayuda ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role::text from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active and role in ('admin', 'seller', 'inventory')
  )
$$;

create or replace function public.setting_int(p_key text, p_default integer) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select value::integer from public.settings where key = p_key), p_default)
$$;

create or replace function public.setting_num(p_key text, p_default numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select value::numeric from public.settings where key = p_key), p_default)
$$;

-- HU-02 C3: cédula ecuatoriana (10 dígitos, provincia 01–24 o 30, tercer dígito < 6, dígito verificador módulo 10).
create or replace function public.is_valid_cedula(p text) returns boolean
language plpgsql immutable as $$
declare
  v_sum integer := 0;
  v_d integer;
  v_province integer;
begin
  if p is null or p !~ '^[0-9]{10}$' then
    return false;
  end if;
  v_province := substr(p, 1, 2)::integer;
  if not (v_province between 1 and 24 or v_province = 30) or substr(p, 3, 1)::integer >= 6 then
    return false;
  end if;
  for i in 1..9 loop
    v_d := substr(p, i, 1)::integer * (case when i % 2 = 1 then 2 else 1 end);
    if v_d > 9 then v_d := v_d - 9; end if;
    v_sum := v_sum + v_d;
  end loop;
  return (10 - v_sum % 10) % 10 = substr(p, 10, 1)::integer;
end;
$$;

-- Al crear una cuenta en Auth se crea su perfil como 'customer' (sin acceso al personal).
-- Si la cuenta la crea una clienta desde la app (HU-02), también se guardan su celular, su cédula opcional
-- y la aceptación de la política marcada en el formulario (HU-15).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_phone text := nullif(btrim(v_meta ->> 'phone'), '');
  v_cedula text := nullif(btrim(v_meta ->> 'cedula'), '');
  v_version text := (select value from public.settings where key = 'privacy_version');
  v_accepted boolean := (v_meta ->> 'privacy_version') is not null and (v_meta ->> 'privacy_version') = v_version;
begin
  insert into public.profiles (id, full_name, role, privacy_version, privacy_accepted_at)
  values (
    new.id,
    left(coalesce(nullif(btrim(v_meta ->> 'full_name'), ''), split_part(new.email, '@', 1)), 80),
    'customer',
    case when v_accepted then v_version end,
    case when v_accepted then now() end
  );
  if v_phone is not null then
    if v_phone !~ '^09[0-9]{8}$' then
      raise exception 'Celular no válido';
    end if;
    if v_cedula is not null and not public.is_valid_cedula(v_cedula) then
      raise exception 'Cédula no válida';
    end if;
    if not v_accepted then
      raise exception 'Acepta la política de privacidad';
    end if;
    insert into public.customer_profiles (user_id, phone, cedula) values (new.id, v_phone, v_cedula);
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Nadie cambia su propio perfil (rol/activo) y siempre queda una administradora activa (HU-03).
-- Sin sesión (editor SQL o panel de Supabase) la administradora del proyecto sí puede asignarlos.
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.id <> old.id then
    raise exception 'No se puede cambiar el id del perfil';
  end if;
  if (new.role is distinct from old.role or new.active is distinct from old.active)
     and auth.uid() is not null
     and not (public.is_staff() and public.my_role() = 'admin') then
    raise exception 'Solo la administradora puede cambiar perfiles' using errcode = '42501';
  end if;
  if old.role = 'admin' and old.active and (new.role <> 'admin' or not new.active)
     and not exists (select 1 from public.profiles where role = 'admin' and active and id <> old.id) then
    raise exception 'Debe existir al menos una administradora';
  end if;
  return new;
end;
$$;
create trigger protect_role before update on public.profiles
  for each row execute function public.protect_role();

-- ---------- Funciones del servidor (las únicas que cambian el stock) ----------

-- HU-06 y HU-10: registra una venta en una sola transacción.
create or replace function public.register_sale(
  p_channel text,
  p_items jsonb,
  p_customer_name text default null,
  p_customer_phone text default null,
  p_client_request_id uuid default null,
  p_force_duplicate boolean default false
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_lines jsonb;
  v_count integer;
  v_row record;
  v_existing record;
  v_dup bigint;
  v_sale_id bigint;
  v_after integer;
  v_total numeric(10, 2) := 0;
  v_name text := nullif(btrim(coalesce(p_customer_name, '')), '');
  v_phone text := nullif(btrim(coalesce(p_customer_phone, '')), '');
begin
  if v_uid is null or not public.is_staff() or public.my_role() not in ('admin', 'seller') then
    raise exception 'No tienes permiso para registrar ventas' using errcode = '42501';
  end if;
  if p_client_request_id is null then
    raise exception 'Falta el identificador de la venta';
  end if;
  if p_channel is null or p_channel not in ('store', 'instagram', 'whatsapp', 'tiktok', 'web') then
    raise exception 'Elige el canal de venta';
  end if;
  if v_phone is not null and v_phone !~ '^09[0-9]{8}$' then
    raise exception 'Celular no válido (10 dígitos, empieza con 09)';
  end if;
  if v_name is not null and char_length(v_name) > 80 then
    v_name := left(v_name, 80);
  end if;

  -- HU-10 C2: el mismo intento (doble toque) devuelve la venta ya registrada.
  select id, total into v_existing from public.sales where client_request_id = p_client_request_id;
  if found then
    return jsonb_build_object('status', 'ok', 'sale_id', v_existing.id, 'total', v_existing.total, 'replayed', true);
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Agrega al menos una prenda';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) e
    where coalesce((e ->> 'quantity')::integer, 0) <= 0 or (e ->> 'variant_id') is null
  ) then
    raise exception 'Cantidad no válida';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('variant_id', variant_id, 'quantity', qty) order by variant_id), '[]'::jsonb)
    into v_lines
  from (
    select (e ->> 'variant_id')::bigint as variant_id, sum((e ->> 'quantity')::integer)::integer as qty
    from jsonb_array_elements(p_items) e group by 1
  ) t;
  if jsonb_array_length(v_lines) = 0 then
    raise exception 'Agrega al menos una prenda';
  end if;

  -- Bloquea las variantes (FOR UPDATE) y valida el stock dentro de la transacción (HU-06 C3).
  v_count := 0;
  for v_row in
    select v.id, v.stock, v.size, v.color, v.active as variant_active, p.active as product_active, p.name,
           (l ->> 'quantity')::integer as qty
    from jsonb_array_elements(v_lines) l
    join public.product_variants v on v.id = (l ->> 'variant_id')::bigint
    join public.products p on p.id = v.product_id
    order by v.id
    for update of v
  loop
    v_count := v_count + 1;
    if not v_row.variant_active or not v_row.product_active then
      raise exception 'Una de las prendas ya no está disponible';
    end if;
    if v_row.stock < v_row.qty then
      raise exception 'Ya no hay stock de % % / %', v_row.name, v_row.size, v_row.color;
    end if;
  end loop;
  if v_count <> jsonb_array_length(v_lines) then
    raise exception 'Una de las prendas ya no está disponible';
  end if;

  -- HU-10 C1: misma venta (canal, prendas y celular si se ingresó) en los últimos N minutos.
  select s.id into v_dup
  from public.sales s
  left join public.sale_customers c on c.sale_id = s.id
  where s.created_at >= now() - make_interval(mins => public.setting_int('duplicate_window_minutes', 10))
    and s.cancelled_at is null
    and s.channel = p_channel::public.sale_channel
    and (v_phone is null or c.customer_phone = v_phone)
    and (
      select jsonb_agg(jsonb_build_object('variant_id', i.variant_id, 'quantity', i.quantity) order by i.variant_id)
      from public.sale_items i where i.sale_id = s.id
    ) = v_lines
  order by s.created_at desc
  limit 1;
  if v_dup is not null and not coalesce(p_force_duplicate, false) then
    return jsonb_build_object('status', 'duplicate', 'duplicate_of', v_dup);
  end if;

  begin
    insert into public.sales (channel, total, client_request_id, duplicate_confirmed, seller_id)
    values (p_channel::public.sale_channel, 0, p_client_request_id, v_dup is not null, v_uid)
    returning id into v_sale_id;
  exception when unique_violation then
    select id, total into v_existing from public.sales where client_request_id = p_client_request_id;
    return jsonb_build_object('status', 'ok', 'sale_id', v_existing.id, 'total', v_existing.total, 'replayed', true);
  end;

  -- El total se calcula con los precios de la base, nunca con los del celular.
  for v_row in
    select v.id, p.price, (l ->> 'quantity')::integer as qty
    from jsonb_array_elements(v_lines) l
    join public.product_variants v on v.id = (l ->> 'variant_id')::bigint
    join public.products p on p.id = v.product_id
    order by v.id
  loop
    insert into public.sale_items (sale_id, variant_id, quantity, unit_price) values (v_sale_id, v_row.id, v_row.qty, v_row.price);
    update public.product_variants set stock = stock - v_row.qty where id = v_row.id returning stock into v_after;
    insert into public.stock_movements (variant_id, type, quantity, stock_after, reason, sale_id, created_by)
    values (v_row.id, 'sale', -v_row.qty, v_after, 'Venta #' || lpad(v_sale_id::text, 4, '0'), v_sale_id, v_uid);
    v_total := v_total + v_row.price * v_row.qty;
  end loop;
  update public.sales set total = v_total where id = v_sale_id;

  -- HU-15 C4: los datos de la clienta son opcionales.
  if v_name is not null or v_phone is not null then
    insert into public.sale_customers (sale_id, customer_name, customer_phone) values (v_sale_id, v_name, v_phone);
  end if;

  return jsonb_build_object('status', 'ok', 'sale_id', v_sale_id, 'total', v_total);
end;
$$;

-- HU-05: ingreso (suma) o ajuste por conteo (fija el stock), siempre con motivo.
create or replace function public.adjust_stock(p_variant_id bigint, p_type text, p_value integer, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_stock integer;
  v_after integer;
  v_qty integer;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  if auth.uid() is null or not public.is_staff() or public.my_role() not in ('admin', 'inventory') then
    raise exception 'No tienes permiso para cambiar el stock' using errcode = '42501';
  end if;
  if v_reason = '' then
    raise exception 'Indica un motivo';
  end if;
  if char_length(v_reason) > 120 then
    raise exception 'El motivo admite hasta 120 caracteres';
  end if;
  select stock into v_stock from public.product_variants where id = p_variant_id for update;
  if not found then
    raise exception 'La variante no existe';
  end if;
  if p_type = 'entry' then
    if p_value is null or p_value <= 0 then
      raise exception 'El ingreso debe ser de al menos 1 unidad';
    end if;
    v_after := v_stock + p_value;
    v_qty := p_value;
  elsif p_type = 'adjustment' then
    if p_value is null or p_value < 0 then
      raise exception 'El stock no puede ser negativo';
    end if;
    v_after := p_value;
    v_qty := p_value - v_stock;
  else
    raise exception 'Tipo de movimiento no válido';
  end if;
  update public.product_variants set stock = v_after where id = p_variant_id;
  insert into public.stock_movements (variant_id, type, quantity, stock_after, reason, created_by)
  values (p_variant_id, p_type::public.movement_type, v_qty, v_after, v_reason, auth.uid());
  return jsonb_build_object('stock_after', v_after);
end;
$$;

-- HU-04: crea o edita una prenda y agrega variantes nuevas con stock 0.
create or replace function public.save_product(
  p_id bigint,
  p_name text,
  p_category text,
  p_price numeric,
  p_active boolean default true,
  p_photo_path text default null,
  p_variants jsonb default '[]'::jsonb
) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint := p_id;
  v_name text := btrim(coalesce(p_name, ''));
  v_size text;
  v_color text;
  v_el jsonb;
begin
  if auth.uid() is null or not public.is_staff() or public.my_role() not in ('admin', 'inventory') then
    raise exception 'No tienes permiso para editar prendas' using errcode = '42501';
  end if;
  if v_name = '' then
    raise exception 'Escribe el nombre de la prenda';
  end if;
  if char_length(v_name) > 80 then
    raise exception 'El nombre admite hasta 80 caracteres';
  end if;
  if p_category is null or p_category not in ('vestido', 'blusa', 'corset', 'conjunto', 'pantalon', 'falda', 'body', 'accesorio') then
    raise exception 'Elige una categoría';
  end if;
  if p_price is null or p_price <= 0 then
    raise exception 'Ingresa un precio mayor a $0';
  end if;

  if v_id is null then
    insert into public.products (name, category, price, photo_path, active, created_by)
    values (v_name, p_category::public.product_category, round(p_price, 2), p_photo_path, coalesce(p_active, true), auth.uid())
    returning id into v_id;
  else
    update public.products
      set name = v_name, category = p_category::public.product_category, price = round(p_price, 2),
          active = coalesce(p_active, active), photo_path = coalesce(p_photo_path, photo_path)
    where id = v_id;
    if not found then
      raise exception 'La prenda no existe';
    end if;
  end if;

  for v_el in select * from jsonb_array_elements(coalesce(p_variants, '[]'::jsonb)) loop
    v_size := upper(btrim(coalesce(v_el ->> 'size', '')));
    v_color := btrim(regexp_replace(coalesce(v_el ->> 'color', ''), '\s+', ' ', 'g'));
    v_color := upper(left(v_color, 1)) || lower(substr(v_color, 2));
    if v_size = '' or v_color = '' then
      raise exception 'Cada variante necesita talla y color';
    end if;
    if exists (select 1 from public.product_variants where product_id = v_id and upper(size) = v_size and lower(color) = lower(v_color)) then
      raise exception 'La variante % / % ya existe', v_size, v_color;
    end if;
    insert into public.product_variants (product_id, size, color, stock) values (v_id, v_size, v_color, 0);
  end loop;

  if not exists (select 1 from public.product_variants where product_id = v_id) then
    raise exception 'Agrega al menos una talla y un color';
  end if;
  return v_id;
end;
$$;

-- HU-15 C2: guarda la versión y la fecha de aceptación de la política.
create or replace function public.accept_privacy(p_version text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión' using errcode = '42501';
  end if;
  if p_version is distinct from (select value from public.settings where key = 'privacy_version') then
    raise exception 'La versión de la política no es la vigente';
  end if;
  update public.profiles set privacy_version = p_version, privacy_accepted_at = now() where id = auth.uid();
end;
$$;

-- Nombres del personal para mostrar quién registró ventas y movimientos (solo para el personal).
create or replace function public.staff_directory() returns table (id uuid, full_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name from public.profiles p
  where public.is_staff() and p.role in ('admin', 'seller', 'inventory')
$$;

-- HU-14 C6 y HU-21 C6–C7: cuenta una consulta al asistente y devuelve el modo según el perfil de quien
-- llama. El modo nunca viene del teléfono: una clienta siempre recibe 'customer'.
create or replace function public.consume_ai_quota() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_mode text;
  v_limit integer;
  v_day date := (now() at time zone 'America/Guayaquil')::date;
  v_count integer;
begin
  if auth.uid() is not null and public.is_staff() then
    v_mode := 'staff';
    v_limit := public.setting_int('ai_daily_limit', 30);
  elsif auth.uid() is not null and exists (
    select 1 from public.profiles where id = auth.uid() and active and role = 'customer'
  ) then
    v_mode := 'customer';
    v_limit := public.setting_int('customer_ai_daily_limit', 10);
  else
    raise exception 'No tienes acceso al asistente' using errcode = '42501';
  end if;
  insert into public.ai_usage as u (user_id, day, count) values (auth.uid(), v_day, 1)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < v_limit
  returning count into v_count;
  if not found then
    return jsonb_build_object('allowed', false, 'used', v_limit, 'limit', v_limit, 'mode', v_mode);
  end if;
  return jsonb_build_object('allowed', true, 'used', v_count, 'limit', v_limit, 'mode', v_mode);
end;
$$;

-- ---------- Compras de clientas (HU-07, HU-08, HU-09, HU-16, HU-18) ----------

-- HU-07: catálogo para visitantes y clientas. Nunca devuelve cantidades exactas (C4).
create or replace function public.catalog() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.expire_overdue_orders();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'name', p.name, 'category', p.category, 'price', p.price, 'photo_path', p.photo_path,
      'variants', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', v.id, 'size', v.size, 'color', v.color,
          'availability', case when v.stock <= 0 then 'sold_out' when v.stock <= 3 then 'last_units' else 'available' end
        ) order by v.color, v.id), '[]'::jsonb)
        from public.product_variants v where v.product_id = p.id and v.active
      )
    ) order by p.name)
    from public.products p where p.active
  ), '[]'::jsonb);
end;
$$;

-- Tarifa de envío, plazo de pago y datos para la transferencia (HU-08 C1 y C7).
create or replace function public.store_info() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'shipping_fee', public.setting_num('shipping_fee', 5),
    'order_payment_hours', public.setting_int('order_payment_hours', 48),
    'bank_name', (select value from public.settings where key = 'bank_name'),
    'bank_account_type', (select value from public.settings where key = 'bank_account_type'),
    'bank_account_number', (select value from public.settings where key = 'bank_account_number'),
    'bank_account_holder', (select value from public.settings where key = 'bank_account_holder'),
    'privacy_version', (select value from public.settings where key = 'privacy_version'),
    'customer_ai_daily_limit', public.setting_int('customer_ai_daily_limit', 10)
  )
$$;

-- HU-21 C9: contexto del asistente de la clienta, armado en el servidor con la sesión de quien pregunta.
-- Solo el catálogo público (Disponible/Agotada), las reglas de compra y SUS pedidos; nunca cantidades exactas.
create or replace function public.customer_assistant_context() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid and active and role = 'customer') then
    raise exception 'El asistente de la clienta es solo para clientas' using errcode = '42501';
  end if;
  perform public.expire_overdue_orders();
  return jsonb_build_object(
    'tienda', jsonb_build_object(
      'nombre', 'Marielisa Taller de Modas',
      'ciudad', 'Babahoyo, Ecuador',
      'contacto', 'Instagram @marielisa.ec (botón "Contactar a Marielisa")'),
    'reglas_de_compra', jsonb_build_object(
      'como_comprar', 'Elige la prenda, la talla y el color, agrégala al carrito, elige envío o retiro en tienda y confirma el pedido con tu cuenta.',
      'pago', 'Solo por transferencia bancaria. Al confirmar el pedido, la app muestra los datos de la cuenta. Luego subes la foto o captura del comprobante en el pedido (hasta 5 MB) y la tienda verifica el pago.',
      'plazo_para_pagar_horas', public.setting_int('order_payment_hours', 48),
      'envio', 'Envío a domicilio con tarifa fija.',
      'tarifa_envio_usd', public.setting_num('shipping_fee', 5),
      'retiro_en_tienda', 'Sin costo, en Flores entre Malecón y General Barona, Babahoyo.'),
    'catalogo', coalesce((
      select jsonb_agg(jsonb_build_object(
        'prenda', p.name,
        'categoria', case p.category
          when 'vestido' then 'Vestidos' when 'blusa' then 'Blusas' when 'corset' then 'Corsets'
          when 'conjunto' then 'Conjuntos' when 'pantalon' then 'Pantalones' when 'falda' then 'Faldas'
          when 'body' then 'Bodies' else 'Accesorios' end,
        'precio_usd', p.price,
        'tallas_y_colores', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'talla', v.size, 'color', v.color,
            'disponibilidad', case when v.stock <= 0 then 'Agotada' else 'Disponible' end
          ) order by v.color, v.id), '[]'::jsonb)
          from public.product_variants v where v.product_id = p.id and v.active)
      ) order by p.name)
      from public.products p where p.active), '[]'::jsonb),
    'mis_pedidos', coalesce((
      select jsonb_agg(x.pedido order by x.created_at desc)
      from (
        select o.created_at, jsonb_strip_nulls(jsonb_build_object(
          'numero', '#' || lpad(o.id::text, greatest(4, length(o.id::text)), '0'),
          'fecha', to_char(o.created_at at time zone 'America/Guayaquil', 'YYYY-MM-DD'),
          'estado', case o.status
            when 'pending_payment' then 'Pendiente de pago' when 'payment_review' then 'Pago por verificar'
            when 'paid' then 'Pagado' when 'shipped' then 'Enviado' when 'ready_for_pickup' then 'Listo para retirar'
            when 'delivered' then 'Entregado' else 'Cancelado' end,
          'entrega', case o.delivery_method when 'shipping' then 'Envío' else 'Retiro en tienda' end,
          'total_usd', o.total,
          'prendas', (
            select coalesce(jsonb_agg(jsonb_build_object(
              'prenda', i.product_name, 'talla', i.size, 'color', i.color, 'cantidad', i.quantity) order by i.id), '[]'::jsonb)
            from public.order_items i where i.order_id = o.id),
          'motivo_rechazo', case when o.status = 'pending_payment' then o.rejection_reason end,
          'pagar_antes_de', case when o.status = 'pending_payment' then o.payment_due_at end
        )) as pedido
        from public.orders o
        where o.customer_id = v_uid
        order by o.created_at desc
        limit 20
      ) x), '[]'::jsonb)
  );
end;
$$;

-- Cancela un pedido y devuelve sus unidades al stock (uso interno).
create or replace function public._cancel_order(p_order_id bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_row record;
  v_after integer;
  v_sale bigint;
begin
  for v_row in
    select i.variant_id, i.quantity from public.order_items i where i.order_id = p_order_id order by i.variant_id
  loop
    update public.product_variants set stock = stock + v_row.quantity where id = v_row.variant_id returning stock into v_after;
    insert into public.stock_movements (variant_id, type, quantity, stock_after, reason, order_id, created_by)
    values (v_row.variant_id, 'order_cancel', v_row.quantity, v_after, p_reason || ' · pedido #' || lpad(p_order_id::text, 4, '0'), p_order_id, auth.uid());
  end loop;
  update public.orders set status = 'cancelled', updated_at = now() where id = p_order_id returning sale_id into v_sale;
  if v_sale is not null then
    update public.sales set cancelled_at = now() where id = v_sale;
  end if;
end;
$$;

-- HU-08 C5: pedidos sin comprobante después del plazo se cancelan y devuelven el stock.
create or replace function public.expire_overdue_orders() returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_count integer := 0;
begin
  for v_id in
    select id from public.orders where status = 'pending_payment' and payment_due_at < now()
    order by id for update skip locked
  loop
    perform public._cancel_order(v_id, 'Plazo de pago vencido');
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- HU-08 C1, C4 y C7: crea el pedido, calcula el total en el servidor y reserva las unidades.
create or replace function public.place_order(
  p_items jsonb,
  p_delivery text,
  p_address text default null,
  p_client_request_id uuid default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_customer record;
  v_lines jsonb;
  v_count integer := 0;
  v_row record;
  v_existing record;
  v_order_id bigint;
  v_after integer;
  v_subtotal numeric(10, 2) := 0;
  v_fee numeric(10, 2);
  v_address text := nullif(btrim(coalesce(p_address, '')), '');
begin
  select p.full_name, p.active, c.phone into v_customer
  from public.profiles p join public.customer_profiles c on c.user_id = p.id
  where p.id = v_uid and p.role = 'customer';
  if v_uid is null or not found or not v_customer.active then
    raise exception 'Inicia sesión con tu cuenta de clienta para pedir' using errcode = '42501';
  end if;
  if p_client_request_id is null then
    raise exception 'Falta el identificador del pedido';
  end if;
  select id, total, payment_due_at into v_existing from public.orders where client_request_id = p_client_request_id and customer_id = v_uid;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'total', v_existing.total, 'payment_due_at', v_existing.payment_due_at, 'replayed', true);
  end if;
  perform public.expire_overdue_orders();
  if p_delivery is null or p_delivery not in ('shipping', 'pickup') then
    raise exception 'Elige envío o retiro en tienda';
  end if;
  if p_delivery = 'shipping' and v_address is null then
    raise exception 'Ingresa tu dirección de envío';
  end if;
  if v_address is not null and char_length(v_address) > 200 then
    raise exception 'La dirección admite hasta 200 caracteres';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío';
  end if;
  if exists (select 1 from jsonb_array_elements(p_items) e where coalesce((e ->> 'quantity')::integer, 0) <= 0 or (e ->> 'variant_id') is null) then
    raise exception 'Cantidad no válida';
  end if;
  select jsonb_agg(jsonb_build_object('variant_id', variant_id, 'quantity', qty) order by variant_id) into v_lines
  from (
    select (e ->> 'variant_id')::bigint as variant_id, sum((e ->> 'quantity')::integer)::integer as qty
    from jsonb_array_elements(p_items) e group by 1
  ) t;

  for v_row in
    select v.id, v.stock, v.size, v.color, v.active as variant_active, p.active as product_active, p.name, p.price,
           (l ->> 'quantity')::integer as qty
    from jsonb_array_elements(v_lines) l
    join public.product_variants v on v.id = (l ->> 'variant_id')::bigint
    join public.products p on p.id = v.product_id
    order by v.id
    for update of v
  loop
    v_count := v_count + 1;
    if not v_row.variant_active or not v_row.product_active then
      raise exception 'Una de las prendas ya no está disponible';
    end if;
    if v_row.stock < v_row.qty then
      raise exception 'Ya no hay stock de % % / %', v_row.name, v_row.size, v_row.color;
    end if;
    v_subtotal := v_subtotal + v_row.price * v_row.qty;
  end loop;
  if v_count <> jsonb_array_length(v_lines) then
    raise exception 'Una de las prendas ya no está disponible';
  end if;

  v_fee := case when p_delivery = 'shipping' then public.setting_num('shipping_fee', 5) else 0 end;
  begin
    insert into public.orders (customer_id, delivery_method, customer_name, customer_phone, shipping_address, subtotal,
                               shipping_fee, total, client_request_id, payment_due_at)
    values (v_uid, p_delivery::public.delivery_method, v_customer.full_name, v_customer.phone,
            case when p_delivery = 'shipping' then v_address end, v_subtotal, v_fee, v_subtotal + v_fee,
            p_client_request_id, now() + make_interval(hours => public.setting_int('order_payment_hours', 48)))
    returning id into v_order_id;
  exception when unique_violation then
    raise exception 'Este pedido ya se está procesando; revisa "Mis pedidos"';
  end;

  for v_row in
    select v.id, v.size, v.color, p.name, p.price, (l ->> 'quantity')::integer as qty
    from jsonb_array_elements(v_lines) l
    join public.product_variants v on v.id = (l ->> 'variant_id')::bigint
    join public.products p on p.id = v.product_id
    order by v.id
  loop
    insert into public.order_items (order_id, variant_id, quantity, unit_price, product_name, size, color)
    values (v_order_id, v_row.id, v_row.qty, v_row.price, v_row.name, v_row.size, v_row.color);
    update public.product_variants set stock = stock - v_row.qty where id = v_row.id returning stock into v_after;
    insert into public.stock_movements (variant_id, type, quantity, stock_after, reason, order_id, created_by)
    values (v_row.id, 'order', -v_row.qty, v_after, 'Reserva · pedido #' || lpad(v_order_id::text, 4, '0'), v_order_id, v_uid);
  end loop;

  if p_delivery = 'shipping' then
    update public.customer_profiles set address = v_address where user_id = v_uid;
  end if;
  return (select jsonb_build_object('order_id', id, 'total', total, 'payment_due_at', payment_due_at) from public.orders where id = v_order_id);
end;
$$;

-- HU-08 C2: la clienta registra el comprobante que subió a su carpeta privada.
create or replace function public.submit_payment_proof(p_order_id bigint, p_path text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_status public.order_status;
begin
  perform public.expire_overdue_orders();
  select status into v_status from public.orders where id = p_order_id and customer_id = auth.uid() for update;
  if not found then
    raise exception 'El pedido no existe' using errcode = '42501';
  end if;
  if v_status = 'cancelled' then
    raise exception 'El pedido fue cancelado porque venció el plazo de pago';
  end if;
  if v_status <> 'pending_payment' then
    raise exception 'Este pedido ya no espera un comprobante';
  end if;
  if p_path is null or position(auth.uid()::text || '/' in p_path) <> 1 then
    raise exception 'Comprobante no válido';
  end if;
  update public.orders
    set proof_path = p_path, proof_uploaded_at = now(), status = 'payment_review', rejection_reason = null, updated_at = now()
  where id = p_order_id;
end;
$$;

-- HU-09 C1 y C2: confirmar (crea la venta del canal App) o rechazar el pago con motivo.
create or replace function public.review_payment(p_order_id bigint, p_approve boolean, p_reason text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_order record;
  v_sale_id bigint;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if auth.uid() is null or not public.is_staff() or public.my_role() not in ('admin', 'seller') then
    raise exception 'No tienes permiso para revisar pagos' using errcode = '42501';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'El pedido no existe';
  end if;
  if v_order.status <> 'payment_review' then
    raise exception 'El pedido no está en "Pago por verificar"';
  end if;
  if not coalesce(p_approve, false) then
    if v_reason is null then
      raise exception 'Escribe el motivo del rechazo';
    end if;
    update public.orders
      set status = 'pending_payment', rejection_reason = left(v_reason, 200), proof_path = null,
          payment_due_at = now() + make_interval(hours => public.setting_int('order_payment_hours', 48)), updated_at = now()
    where id = p_order_id;
    return jsonb_build_object('status', 'pending_payment');
  end if;
  insert into public.sales (channel, total, client_request_id, seller_id)
  values ('app', v_order.subtotal, gen_random_uuid(), auth.uid()) returning id into v_sale_id;
  insert into public.sale_items (sale_id, variant_id, quantity, unit_price)
  select v_sale_id, variant_id, quantity, unit_price from public.order_items where order_id = p_order_id;
  if v_order.customer_name is not null or v_order.customer_phone is not null then
    insert into public.sale_customers (sale_id, customer_name, customer_phone) values (v_sale_id, v_order.customer_name, v_order.customer_phone);
  end if;
  update public.orders set status = 'paid', sale_id = v_sale_id, rejection_reason = null, updated_at = now() where id = p_order_id;
  return jsonb_build_object('status', 'paid', 'sale_id', v_sale_id);
end;
$$;

-- HU-09 C3: solo transiciones válidas.
create or replace function public.set_order_status(p_order_id bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_order record;
begin
  if auth.uid() is null or not public.is_staff() or public.my_role() not in ('admin', 'seller') then
    raise exception 'No tienes permiso para cambiar pedidos' using errcode = '42501';
  end if;
  select status, delivery_method into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'El pedido no existe';
  end if;
  if not (
    (v_order.status = 'paid' and p_status = 'shipped' and v_order.delivery_method = 'shipping')
    or (v_order.status = 'paid' and p_status = 'ready_for_pickup' and v_order.delivery_method = 'pickup')
    or (v_order.status in ('shipped', 'ready_for_pickup') and p_status = 'delivered')
  ) then
    raise exception 'Ese cambio de estado no está permitido';
  end if;
  update public.orders set status = p_status::public.order_status, updated_at = now() where id = p_order_id;
end;
$$;

-- HU-09 C4: cancelar un pedido no entregado devuelve las unidades al stock.
create or replace function public.cancel_order(p_order_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_status public.order_status;
begin
  if auth.uid() is null or not public.is_staff() or public.my_role() not in ('admin', 'seller') then
    raise exception 'No tienes permiso para cancelar pedidos' using errcode = '42501';
  end if;
  select status into v_status from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'El pedido no existe';
  end if;
  if v_status in ('delivered', 'cancelled') then
    raise exception 'Este pedido ya no se puede cancelar';
  end if;
  perform public._cancel_order(p_order_id, 'Cancelado por la tienda');
end;
$$;

-- HU-16: la clienta borra su cuenta. Antes, la app borra sus comprobantes con la API de Storage.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id bigint;
begin
  if v_uid is null or public.my_role() is distinct from 'customer' then
    raise exception 'Solo una clienta puede eliminar su cuenta desde la app' using errcode = '42501';
  end if;
  if exists (select 1 from public.orders where customer_id = v_uid and status in ('paid', 'shipped', 'ready_for_pickup')) then
    raise exception 'Tienes un pedido en curso; podrás eliminar tu cuenta cuando se entregue o cancele';
  end if;
  for v_id in select id from public.orders where customer_id = v_uid and status in ('pending_payment', 'payment_review') order by id for update loop
    perform public._cancel_order(v_id, 'Cuenta eliminada');
  end loop;
  update public.sale_customers set customer_name = 'Clienta eliminada', customer_phone = null
  where sale_id in (select sale_id from public.orders where customer_id = v_uid and sale_id is not null);
  update public.orders
    set customer_name = 'Clienta eliminada', customer_phone = null, shipping_address = null, proof_path = null,
        customer_deleted = true, updated_at = now()
  where customer_id = v_uid;
  delete from auth.users where id = v_uid; -- borra en cascada profiles, customer_profiles y ai_usage
end;
$$;

-- ---------- Reglas de acceso (RLS) ----------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_customers enable row level security;
alter table public.stock_movements enable row level security;
alter table public.settings enable row level security;
alter table public.ai_usage enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (public.is_staff() and public.my_role() = 'admin'));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or (public.is_staff() and public.my_role() = 'admin'))
  with check (id = auth.uid() or (public.is_staff() and public.my_role() = 'admin'));

create policy products_select on public.products for select to authenticated using (public.is_staff());
create policy products_insert on public.products for insert to authenticated
  with check (public.is_staff() and public.my_role() in ('admin', 'inventory'));
create policy products_update on public.products for update to authenticated
  using (public.is_staff() and public.my_role() in ('admin', 'inventory'))
  with check (public.is_staff() and public.my_role() in ('admin', 'inventory'));

create policy variants_select on public.product_variants for select to authenticated using (public.is_staff());
create policy movements_select on public.stock_movements for select to authenticated using (public.is_staff());
create policy sales_select on public.sales for select to authenticated using (public.is_staff());
create policy sale_items_select on public.sale_items for select to authenticated using (public.is_staff());
-- HU-15 C3: la encargada de inventario no ve datos de clientas.
create policy sale_customers_select on public.sale_customers for select to authenticated
  using (public.is_staff() and public.my_role() in ('admin', 'seller'));
create policy settings_select on public.settings for select to authenticated using (public.is_staff());
create policy settings_update on public.settings for update to authenticated
  using (public.is_staff() and public.my_role() = 'admin')
  with check (public.is_staff() and public.my_role() = 'admin');
create policy ai_usage_select on public.ai_usage for select to authenticated using (user_id = auth.uid());
create policy customer_profiles_select on public.customer_profiles for select to authenticated using (user_id = auth.uid());
-- Cada clienta ve solo sus pedidos; la administradora y las vendedoras ven todos (HU-09). La encargada no.
create policy orders_select on public.orders for select to authenticated
  using (customer_id = auth.uid() or (public.is_staff() and public.my_role() in ('admin', 'seller')));
create policy order_items_select on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.customer_id = auth.uid() or (public.is_staff() and public.my_role() in ('admin', 'seller')))));

-- Permisos de tabla: nada para visitantes sin sesión; solo lectura salvo lo indispensable.
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.products, public.product_variants, public.sales, public.sale_items,
  public.sale_customers, public.stock_movements, public.settings, public.ai_usage,
  public.customer_profiles, public.orders, public.order_items to authenticated;
grant update (full_name, role, active) on public.profiles to authenticated;
grant insert (name, category, price, photo_path, active), update (name, category, price, photo_path, active) on public.products to authenticated;
grant update (value) on public.settings to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.my_role(), public.is_staff(), public.setting_int(text, integer),
  public.register_sale(text, jsonb, text, text, uuid, boolean),
  public.adjust_stock(bigint, text, integer, text),
  public.save_product(bigint, text, text, numeric, boolean, text, jsonb),
  public.accept_privacy(text), public.staff_directory(), public.consume_ai_quota(),
  public.place_order(jsonb, text, text, uuid), public.submit_payment_proof(bigint, text),
  public.review_payment(bigint, boolean, text), public.set_order_status(bigint, text),
  public.cancel_order(bigint), public.delete_my_account(), public.customer_assistant_context()
  to authenticated;
-- El catálogo y los datos de la tienda también los ven visitantes sin cuenta (HU-07).
grant execute on function public.catalog(), public.store_info(), public.expire_overdue_orders(),
  public.setting_num(text, numeric), public.setting_int(text, integer) to anon, authenticated;

-- ---------- Fotos de las prendas (bucket público, sin datos personales) ----------
insert into storage.buckets (id, name, public) values ('product-photos', 'product-photos', true)
  on conflict (id) do nothing;
create policy product_photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and public.is_staff() and public.my_role() in ('admin', 'inventory'));

-- ---------- Comprobantes de pago (bucket privado, HU-08) ----------
insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false)
  on conflict (id) do nothing;
-- Límite de 5 MB e imagen o PDF también en el servidor (columnas que existen en Supabase).
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'storage' and table_name = 'buckets' and column_name = 'file_size_limit') then
    execute $q$update storage.buckets set file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']
      where id = 'payment-proofs'$q$;
  end if;
end $$;
-- Cada clienta sube, ve y borra solo su carpeta (<su id>/...). La administradora y las vendedoras pueden verlos.
create policy payment_proofs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text and public.my_role() = 'customer');
create policy payment_proofs_select on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text
         or (public.is_staff() and public.my_role() in ('admin', 'seller'))));
create policy payment_proofs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
