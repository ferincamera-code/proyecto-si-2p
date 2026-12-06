// P9 · Prenda (nueva o editar): name, category, price, photo and size × color variants (HU-04).
// Products are never deleted, only deactivated (C4), so their sales history is kept.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CATEGORIES, CATEGORY_LABELS, SIZE_SUGGESTIONS } from '../core/catalog.js';
import { combineVariants, normalizeColor, normalizeSize, validateProduct, variantKey } from '../core/validate.js';
import { AlertBox, Btn, Card, Chip, Chips, ErrorBox, Field, Loading, Page, Photo, Row, Txt } from '../ui/components.js';
import { pickImage } from '../ui/pickImage.js';
import { useLoad, useMounted } from '../ui/useLoad.js';

const MAX_PHOTO_MB = 10;

export default function ProductFormScreen({ ctx }) {
  const editing = ctx.route === 'prenda-editar';
  const { data, error, loading, reload } = useLoad(ctx, async () =>
    editing ? (await ctx.api.listProducts()).find((p) => p.id === Number(ctx.param)) || null : null,
  );
  if (loading) return <Page><Loading rows={5} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  if (editing && !data) return <Page><ErrorBox message="Esta prenda no existe." /></Page>;
  return <ProductForm ctx={ctx} product={data} />;
}

function ProductForm({ ctx, product }) {
  const { api } = ctx;
  const editing = Boolean(product);
  const mounted = useMounted();
  const existing = product ? product.variants : [];
  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || '');
  const [price, setPrice] = useState(product ? String(product.price).replace('.', ',') : '');
  const [sizes, setSizes] = useState(product ? [...new Set(existing.map((v) => v.size))] : []);
  const [colorsList, setColors] = useState(product ? [...new Set(existing.map((v) => v.color))] : []);
  const [newSize, setNewSize] = useState('');
  const [newColor, setNewColor] = useState('');
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (product) ctx.setHeader({ title: 'Editar prenda', back: `prenda/${product.id}` });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const existingKeys = new Set(existing.map((v) => variantKey(v.size, v.color)));
  const newVariants = combineVariants(sizes, colorsList).filter((v) => !existingKeys.has(variantKey(v.size, v.color)));
  const sizeOptions = [...new Set([...SIZE_SUGGESTIONS.map(normalizeSize), ...sizes])];

  function addSize() {
    const s = normalizeSize(newSize);
    if (!s) return;
    if (!sizes.includes(s)) setSizes([...sizes, s]);
    setNewSize('');
  }
  function addColor() {
    const c = normalizeColor(newColor);
    if (!c) return;
    if (colorsList.some((x) => x.toLowerCase() === c.toLowerCase())) {
      setMsg(`La variante ${sizes.length ? sizes.join(', ') : '—'} / ${c} ya existe`); // HU-04 C3
      return;
    }
    setMsg('');
    setColors([...colorsList, c]);
    setNewColor('');
  }

  async function choosePhoto(camera) {
    try {
      const picked = await pickImage({ camera, withBase64: api.mode !== 'demo', quality: 0.5, square: true });
      if (!picked) return;
      if (picked.size > MAX_PHOTO_MB * 1024 * 1024) {
        setMsg(`Sube una imagen de hasta ${MAX_PHOTO_MB} MB`);
        return;
      }
      setPhoto(picked);
      setMsg('');
    } catch (e) {
      setMsg(e.message || 'No se pudo leer la imagen');
    }
  }

  async function save(active) {
    const input = {
      id: product?.id,
      name,
      category,
      price,
      active,
      newVariants,
      // Demo mode keeps the file address on the phone; Supabase receives the photo itself.
      photo: photo ? { dataUrl: photo.uri, base64: photo.base64 } : null,
    };
    const found = validateProduct(input, existing);
    setErrors(found);
    if (Object.keys(found).length) {
      setMsg(found.price || found.variants || found.name || found.category);
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const saved = await api.saveProduct(input);
      ctx.toast(editing ? 'Cambios guardados' : 'Prenda registrada');
      ctx.go('prenda', saved?.id ?? product?.id);
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) {
        setMsg(text);
        setBusy(false);
      }
    }
  }

  const n = newVariants.length;
  return (
    <Page
      testID="screen-product-form"
      footer={<Btn title={editing ? 'Guardar cambios' : 'Guardar'} onPress={() => save(product ? product.active : true)} busy={busy} testID="product-save" />}
    >
      <Txt bold>Foto</Txt>
      <View style={{ width: 150, marginVertical: 8 }}>
        <Photo url={photo?.uri || product?.photoUrl} name={name || '+'} big />
      </View>
      <Row gap={8} style={{ justifyContent: 'flex-start' }}>
        <Btn title="📷 Tomar foto" small variant="secondary" onPress={() => choosePhoto(true)} />
        <Btn title="🖼 Elegir foto" small variant="secondary" onPress={() => choosePhoto(false)} testID="pick-photo" />
      </Row>
      <Txt muted small style={{ marginBottom: 10 }}>Opcional. Se reduce antes de guardarla.</Txt>

      <Field label="Nombre *" value={name} onChangeText={setName} maxLength={80} placeholder="Ej.: Amelie Dress" error={errors.name} testID="product-name" />
      <Txt bold>Categoría *</Txt>
      <Chips label="Categoría">
        {CATEGORIES.map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} selected={category === c} onPress={() => setCategory(c)} testID={`product-cat-${c}`} />
        ))}
      </Chips>
      {errors.category ? <AlertBox kind="error">{errors.category}</AlertBox> : null}
      <Field label="Precio (USD) *" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="80,00" error={errors.price} style={{ marginTop: 8 }} testID="product-price" />

      <Txt bold>Tallas</Txt>
      <Chips label="Tallas">
        {sizeOptions.map((s) => {
          const locked = existing.some((v) => v.size === s);
          return (
            <Chip
              key={s}
              label={s}
              selected={sizes.includes(s)}
              disabled={locked}
              accessibilityLabel={locked ? `${s}: ya tiene variantes guardadas` : s}
              onPress={() => setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s])}
              testID={`product-size-${s}`}
            />
          );
        })}
      </Chips>
      <Row gap={8}>
        <Field placeholder="Otra talla" value={newSize} onChangeText={setNewSize} maxLength={10} style={{ flex: 1, marginBottom: 0 }} accessibilityLabel="Otra talla" />
        <Btn title="Agregar" small variant="secondary" onPress={addSize} />
      </Row>

      <Txt bold style={{ marginTop: 14 }}>Colores</Txt>
      <Chips label="Colores">
        {colorsList.length ? (
          colorsList.map((c) => {
            const locked = existing.some((v) => v.color === c);
            return (
              <Chip
                key={c}
                label={locked ? c : `${c} ✕`}
                selected
                disabled={locked}
                accessibilityLabel={locked ? c : `Quitar ${c}`}
                onPress={() => setColors(colorsList.filter((x) => x !== c))}
              />
            );
          })
        ) : (
          <Txt muted small>Aún no hay colores.</Txt>
        )}
      </Chips>
      <Row gap={8}>
        <Field placeholder="Ej.: Negro" value={newColor} onChangeText={setNewColor} maxLength={30} onSubmitEditing={addColor} style={{ flex: 1, marginBottom: 0 }} accessibilityLabel="Nuevo color" testID="product-new-color" />
        <Btn title="+ color" small variant="secondary" onPress={addColor} testID="product-add-color" />
      </Row>

      <Txt muted style={{ marginTop: 12 }} testID="variants-summary">
        {editing ? `${existing.length} variantes guardadas${n ? ` · se agregarán ${n} nuevas con stock 0` : ''}` : `Se crearán ${n} ${n === 1 ? 'variante' : 'variantes'} con stock 0`}
      </Txt>
      {msg ? <AlertBox kind="error" testID="product-msg">{msg}</AlertBox> : null}
      {editing ? (
        <Card style={{ marginTop: 18 }}>
          <Txt muted style={{ marginBottom: 8 }}>
            Las prendas no se eliminan: al desactivarla deja de aparecer en "Nueva venta" y se conserva su historial de ventas.
          </Txt>
          <Btn title={product.active ? 'Desactivar prenda' : 'Activar prenda'} variant={product.active ? 'danger' : 'secondary'} busy={busy} onPress={() => save(!product.active)} testID="toggle-active" />
        </Card>
      ) : null}
    </Page>
  );
}
