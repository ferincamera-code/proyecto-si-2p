// P17 · Carrito: delivery, address and order confirmation (HU-08 C1, C4, C6, C7; HU-11 C2).
import { useEffect, useRef, useState } from 'react';
import { money } from '../core/format.js';
import { cartTotals, MAX_UNITS_PER_LINE, orderNumber, reconcileCart, setCartQuantity, validateCheckout } from '../core/orders.js';
import { isCustomer } from '../core/roles.js';
import { clearCart, loadCart, saveCart } from '../services/cartStore.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Btn, Card, Chip, Chips, Empty, ErrorBox, Field, LinkText, List, ListItem, Loading, Page, Qty, Row, TotalRow, Txt } from '../ui/components.js';
import { useMounted } from '../ui/useLoad.js';

export default function CartScreen({ ctx }) {
  const { api, state } = ctx;
  const mounted = useMounted();
  const [cart, setCart] = useState(loadCart);
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  async function load() {
    setLoadError(null);
    try {
      const [catalog, storeInfo, profile] = await Promise.all([
        api.getCatalog(),
        api.getStoreInfo(),
        isCustomer(state.user) ? api.getMyCustomerProfile().catch(() => null) : Promise.resolve(null),
      ]);
      let current = loadCart();
      const result = reconcileCart(current, catalog);
      if (result.removed.length) {
        current = saveCart(result.cart);
        setMessage(`Quitamos del carrito lo que se agotó: ${result.removed.join(', ')}`);
      } else current = { ...current, lines: result.cart.lines };
      if (!current.address && profile?.address) current = { ...current, address: profile.address };
      if (!mounted.current) return;
      setCart(current);
      setInfo(storeInfo);
    } catch (error) {
      // Without connection the cart is still shown (it lives on the phone); confirming needs internet.
      if (error.code === 'offline') setInfo({ shippingFee: state.settings?.shippingFee ?? 5 });
      else setLoadError(await ctx.handleError(error));
    }
  }
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loadError) return <Page><ErrorBox message={loadError} onRetry={load} /></Page>;
  if (!info) return <Page><Loading rows={3} /></Page>;

  if (!cart.lines.length) {
    return (
      <Page testID="screen-cart">
        {message ? <AlertBox kind="error">{message}</AlertBox> : null}
        <Empty text="Tu carrito está vacío" actionLabel="Ver catálogo" onAction={() => ctx.go('catalogo', null, { reset: true })} />
      </Page>
    );
  }

  const totals = cartTotals(cart, cart.delivery, info.shippingFee);
  const update = (next, linesChanged = true) => {
    setCart(saveCart(next, { linesChanged }));
    setMessage('');
  };

  async function confirm() {
    if (busyRef.current) return; // HU-10 C2 idea: a second tap while saving does nothing
    try {
      validateCheckout({ lines: cart.lines, delivery: cart.delivery, address: cart.address });
    } catch (error) {
      setMessage(error.message);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await api.placeOrder({
        items: cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        delivery: cart.delivery,
        address: cart.delivery === 'shipping' ? cart.address : '',
        clientRequestId: cart.requestId,
      });
      clearCart();
      ctx.toast(`Pedido ${orderNumber(result.orderId)} creado. Ahora sube tu comprobante`);
      ctx.go('pedido', result.orderId, { reset: true });
    } catch (error) {
      busyRef.current = false;
      const text = await ctx.handleError(error); // the cart is kept (HU-11 C2)
      if (mounted.current) {
        setBusy(false);
        setMessage(text);
      }
    }
  }

  let footer;
  if (isCustomer(state.user)) footer = <Btn title={busy ? 'Confirmando…' : 'Confirmar pedido'} onPress={confirm} busy={busy} testID="cart-confirm" />;
  else if (state.user) footer = <AlertBox kind="info">Solo las cuentas de clientas pueden hacer pedidos.</AlertBox>;
  else {
    footer = (
      <>
        <Btn
          title="Inicia sesión para pedir"
          onPress={() => {
            sessionStore.set('return', { name: 'carrito', param: null });
            ctx.go('login');
          }}
          testID="cart-login"
        />
        <LinkText
          title="o crea tu cuenta"
          onPress={() => {
            sessionStore.set('return', { name: 'carrito', param: null });
            ctx.go('registro');
          }}
        />
      </>
    );
  }

  return (
    <Page testID="screen-cart" footer={footer}>
      <List>
        {cart.lines.map((l) => (
          <ListItem key={l.variantId}>
            <Row>
              <Txt style={{ flex: 1 }}>
                {`${l.productName} ${l.size}/${l.color}`}
                {'\n'}
                <Txt muted small>{`${money(l.price)} c/u${l.availability === 'last_units' ? ' · Últimas unidades' : ''}`}</Txt>
              </Txt>
              <Qty
                value={l.quantity}
                label={` de ${l.productName}`}
                onMinus={() => update({ ...setCartQuantity(cart, l.variantId, l.quantity - 1), delivery: cart.delivery, address: cart.address })}
                onPlus={() => update({ ...setCartQuantity(cart, l.variantId, l.quantity + 1), delivery: cart.delivery, address: cart.address })}
                plusDisabled={l.quantity >= MAX_UNITS_PER_LINE}
              />
            </Row>
          </ListItem>
        ))}
      </List>
      <Txt bold>Entrega *</Txt>
      <Chips label="Entrega">
        <Chip label={`Envío (${money(info.shippingFee)})`} selected={cart.delivery === 'shipping'} onPress={() => update({ ...cart, delivery: 'shipping' }, false)} testID="delivery-shipping" />
        <Chip label="Retiro en tienda" selected={cart.delivery === 'pickup'} onPress={() => update({ ...cart, delivery: 'pickup' }, false)} testID="delivery-pickup" />
      </Chips>
      {cart.delivery === 'shipping' ? (
        <Field
          label="Dirección de envío *"
          value={cart.address}
          onChangeText={(address) => setCart(saveCart({ ...cart, address }, { linesChanged: false }))}
          multiline
          maxLength={200}
          placeholder="Calle, número, ciudad y referencia"
          testID="cart-address"
        />
      ) : cart.delivery === 'pickup' ? (
        <Txt muted small style={{ marginBottom: 8 }}>Retiras en la tienda: Flores entre Malecón y General Barona, Babahoyo.</Txt>
      ) : null}
      <Card>
        <Row><Txt>Subtotal</Txt><Txt>{money(totals.subtotal)}</Txt></Row>
        <Row><Txt>Envío</Txt><Txt>{cart.delivery === 'shipping' ? money(totals.shipping) : '$0,00'}</Txt></Row>
        <TotalRow value={money(totals.total)} />
        <Txt muted small style={{ marginTop: 4 }}>Pagas por transferencia; al confirmar verás los datos de la cuenta.</Txt>
      </Card>
      {message ? <AlertBox kind="error" testID="cart-msg">{message}</AlertBox> : null}
    </Page>
  );
}
