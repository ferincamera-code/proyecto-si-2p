// P16 · Prenda (clienta): choose size, color and quantity (HU-07 C2 and C4, HU-08).
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CATEGORY_LABELS } from '../core/catalog.js';
import { money } from '../core/format.js';
import { addToCart, MAX_UNITS_PER_LINE } from '../core/orders.js';
import { loadCart, saveCart } from '../services/cartStore.js';
import { AlertBox, Btn, Card, Chip, Chips, ErrorBox, Loading, Page, Photo, Qty, Row, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';
import { AvailabilityBadge } from './shared.js';

export default function ShopProductScreen({ ctx }) {
  const { api } = ctx;
  const id = Number(ctx.param);
  const { data: product, error, loading, reload } = useLoad(ctx, async () => (await api.getCatalog()).find((p) => p.id === id) || null);
  const [selected, setSelected] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (product) ctx.setHeader({ title: product.name });
  }, [product]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  if (!product) {
    return (
      <Page>
        <ErrorBox message="Esta prenda ya no está disponible." />
        <Btn title="Ver catálogo" variant="secondary" onPress={() => ctx.go('catalogo', null, { reset: true })} />
      </Page>
    );
  }
  const variant = product.variants.find((v) => v.id === selected);

  function add() {
    const cart = addToCart(
      loadCart(),
      { variantId: variant.id, productId: product.id, productName: product.name, size: variant.size, color: variant.color, price: product.price },
      quantity,
    );
    saveCart(cart);
    ctx.toast(`Agregado al carrito: ${product.name} ${variant.size} / ${variant.color}`);
    setAdded(true);
  }

  return (
    <Page
      testID="screen-shop-product"
      footer={<Btn title="Agregar al carrito" onPress={add} disabled={!selected} testID="add-to-cart" />}
    >
      <Photo url={product.photoUrl} name={product.name} big />
      <Card style={{ marginTop: 12 }}>
        <Row>
          <Txt bold style={{ fontSize: 20, flex: 1 }}>{product.name}</Txt>
          <Txt bold style={{ fontSize: 20 }}>{money(product.price)}</Txt>
        </Row>
        <Txt muted>{CATEGORY_LABELS[product.category] || ''}</Txt>
      </Card>
      <Txt bold>Talla y color</Txt>
      <Chips label="Talla y color">
        {product.variants.map((v) =>
          v.availability === 'sold_out' ? (
            <Chip key={v.id} label={`${v.size} / ${v.color} · Agotado`} disabled accessibilityLabel={`${v.size} / ${v.color}: agotado`} testID={`variant-${v.size}`} />
          ) : (
            <Chip
              key={v.id}
              label={`${v.size} / ${v.color}${v.availability === 'last_units' ? ' · Últimas' : ''}`}
              selected={selected === v.id}
              onPress={() => {
                setSelected(v.id);
                setAdded(false);
              }}
              testID={`variant-${v.size}`}
            />
          ),
        )}
      </Chips>
      {variant ? <View style={{ marginVertical: 6 }}><AvailabilityBadge state={variant.availability} /></View> : <Txt muted small>Elige una talla y un color.</Txt>}
      <Row style={{ justifyContent: 'flex-start', marginVertical: 12 }} gap={14}>
        <Txt bold>Cantidad</Txt>
        <Qty value={quantity} onMinus={() => setQuantity(Math.max(1, quantity - 1))} onPlus={() => setQuantity(Math.min(MAX_UNITS_PER_LINE, quantity + 1))} plusDisabled={quantity >= MAX_UNITS_PER_LINE} />
      </Row>
      {added ? (
        <AlertBox kind="ok" actionLabel="Ver carrito" onAction={() => ctx.go('carrito', null, { reset: true })}>Prenda agregada.</AlertBox>
      ) : null}
    </Page>
  );
}
