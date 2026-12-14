-- Marielisa App · actualización 2.1.0 (13/12/2026) para un proyecto de Supabase que YA tiene schema.sql.
-- Ejecutar UNA vez en Supabase → SQL Editor → New query → pegar todo → Run. Se puede repetir sin error.
-- Para un proyecto nuevo no hace falta: schema.sql ya incluye estos cambios.
--
-- 1. HU-21 (asistente de la clienta): límite diario propio para clientas (SUPUESTO: 10 preguntas).
-- 2. consume_ai_quota() decide el modo ('staff' o 'customer') con la sesión y el perfil de quien llama.
-- 3. customer_assistant_context(): el servidor arma el contexto de la clienta (catálogo con Disponible/Agotada,
--    reglas de compra y SUS pedidos). Nunca cantidades exactas, ventas ni datos de otras clientas.
-- 4. store_info() informa el límite de la clienta.
-- 5. Política de privacidad versión 1.1 (explica el asistente de la clienta): todas vuelven a aceptarla.

insert into public.settings (key, value) values ('customer_ai_daily_limit', '10') -- HU-21 C7 (SUPUESTO)
  on conflict (key) do nothing;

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

-- HU-21 C9: contexto del asistente de la clienta, armado en el servidor con la sesión de quien pregunta.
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

-- Tarifa de envío, plazo de pago, datos para la transferencia y límite del asistente de la clienta.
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

-- Solo usuarias con sesión pueden pedir el contexto (y la función revisa que sea una clienta).
revoke execute on function public.customer_assistant_context() from public, anon;
grant execute on function public.customer_assistant_context() to authenticated;

-- Política de privacidad 1.1: explica qué recibe Gemini del asistente de la clienta (HU-15 C2).
update public.settings set value = '1.1' where key = 'privacy_version';
