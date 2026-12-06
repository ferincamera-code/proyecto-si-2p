-- =====================================================================================
-- Catálogo inicial de Marielisa (opcional). Carga las 16 prendas con sus fotos y tallas S, M y L,
-- con stock 0: luego la encargada registra el stock real con "± Stock" (Ingreso).
-- Antes de ejecutarlo:
--   1. Haber ejecutado schema.sql y asignado el perfil de administradora (configuracion-nube.md, 3.4).
--   2. Subir las fotos de mobile/assets/productos/ a Storage → product-photos → carpeta "products"
--      (Create folder "products" → Upload files), con los mismos nombres de archivo.
-- Precios, tallas y colores son SUPUESTO: corríjanlos aquí o después en la app (Inventario → Editar prenda).
-- =====================================================================================
with admin as (
  select id from public.profiles where role = 'admin' and active order by created_at limit 1
), data (name, category, price, color, photo) as (
  values
    ('Amelie Dress', 'vestido', 60, 'Verde salvia', 'v05-amelie-dress'),
    ('Bellini Dress', 'vestido', 65, 'Azul', 'v02-bellini-dress'),
    ('Date Night Dress', 'vestido', 48, 'Azul marino', 'v10-date-night-dress'),
    ('Doll Dress', 'vestido', 55, 'Marfil', 'v01-doll-dress'),
    ('Dolce Dress', 'vestido', 62, 'Vainilla', 'v08-dolce-dress'),
    ('Eve Dress', 'vestido', 75, 'Verde esmeralda', 'v09-eve-dress'),
    ('Gardenia Dress', 'vestido', 60, 'Lila', 'v07-gardenia-dress'),
    ('Magnolia', 'vestido', 70, 'Perla', 'v03-magnolia'),
    ('Miel Dress', 'vestido', 58, 'Lavanda', 'v06-miel-dress'),
    ('Miss Holiday Dress', 'vestido', 68, 'Celeste', 'v11-miss-holiday-dress'),
    ('Santa Dress', 'vestido', 50, 'Rojo', 'v04-santa-dress'),
    ('Amaretto', 'vestido', 50, 'Petróleo', 'v12-amaretto'),
    ('Royal Top', 'blusa', 35, 'Vino', 'b01-royal-top'),
    ('Blusa Ópera', 'blusa', 38, 'Blanco', 'b02-blusa-opera'),
    ('Royal Pant', 'pantalon', 40, 'Vino', 'p01-royal-pant'),
    ('Martini Set', 'conjunto', 55, 'Vino', 'c01-martini-set')
), inserted as (
  insert into public.products (name, category, price, photo_path, created_by)
  select d.name, d.category::public.product_category, d.price, 'products/' || d.photo || '.jpg', (select id from admin)
  from data d
  where exists (select 1 from admin)
    and not exists (select 1 from public.products p where lower(p.name) = lower(d.name))
  returning id, name
)
insert into public.product_variants (product_id, size, color, stock)
select i.id, s.size, d.color, 0
from inserted i
join data d on d.name = i.name
cross join (values ('S'), ('M'), ('L')) as s (size);

-- Comprobación: deben salir 16 prendas y 48 variantes.
select (select count(*) from public.products) as prendas, (select count(*) from public.product_variants) as variantes;
