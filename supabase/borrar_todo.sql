-- =====================================================================================
-- SOLO si ya ejecutaron una versión anterior de schema.sql en este proyecto de Supabase.
-- Borra TODAS las tablas, funciones, reglas y archivos de Marielisa App (no borra las cuentas de Auth).
-- Luego ejecuten schema.sql completo otra vez. Es más simple crear un proyecto nuevo si no hay datos reales.
-- =====================================================================================
drop trigger if exists on_auth_user_created on auth.users;
drop policy if exists product_photos_insert on storage.objects;
drop policy if exists payment_proofs_insert on storage.objects;
drop policy if exists payment_proofs_select on storage.objects;
drop policy if exists payment_proofs_delete on storage.objects;
drop table if exists public.order_items, public.stock_movements, public.orders, public.sale_customers, public.sale_items,
  public.sales, public.product_variants, public.products, public.customer_profiles, public.ai_usage, public.settings,
  public.profiles cascade;
drop function if exists public.my_role, public.is_staff, public.setting_int, public.setting_num, public.is_valid_cedula,
  public.handle_new_user, public.protect_role, public.register_sale, public.adjust_stock, public.save_product,
  public.accept_privacy, public.staff_directory, public.consume_ai_quota, public.catalog, public.store_info,
  public._cancel_order, public.expire_overdue_orders, public.place_order, public.submit_payment_proof,
  public.review_payment, public.set_order_status, public.cancel_order, public.delete_my_account cascade;
drop type if exists public.user_role, public.product_category, public.sale_channel, public.movement_type,
  public.order_status, public.delivery_method cascade;
-- Los archivos de los buckets se vacían desde Storage → (bucket) → seleccionar todo → Delete;
-- Supabase no permite borrarlos con SQL.
