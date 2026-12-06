// P6 · Nueva venta and P7 · Aviso de posible duplicado (HU-06, HU-10, HU-11 C2, HU-15 C4).
// The draft is kept while the app is open, so an error or a lost connection never erases the form.
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { CHANNELS, CHANNEL_LABELS } from '../core/catalog.js';
import { money, normalizeText, saleNumber } from '../core/format.js';
import { indexVariants, newRequestId, saleTotal, validateSale } from '../core/sales.js';
import { validatePhone } from '../core/validate.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Btn, Card, Chip, Chips, Empty, ErrorBox, Field, List, ListItem, Loading, Page, Photo, Qty, Row, SectionTitle, TotalRow, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';
import { useMounted } from '../ui/useLoad.js';

const DRAFT_KEY = 'sale-draft';
const emptyDraft = () => ({ channel: '', lines: [], customerName: '', customerPhone: '', requestId: newRequestId(), search: '', openProduct: null });

export default function NewSaleScreen({ ctx }) {
  const { api } = ctx;
  const mounted = useMounted();
  const [products, setProducts] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [draft, setDraftState] = useState(() => ({ ...emptyDraft(), ...sessionStore.get(DRAFT_KEY, {}) }));
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function loadProducts() {
    setLoadError(null);
    try {
      const list = (await api.listProducts()).filter((p) => p.active);
      if (mounted.current) setProducts(list);
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) setLoadError(text);
    }
  }
  useEffect(() => {
    loadProducts();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (next) => {
    sessionStore.set(DRAFT_KEY, next);
    setDraftState(next);
  };
  // Any change to the content of the sale is a new attempt: new request id (HU-10 C2).
  const change = (patch) => {
    setMessage('');
    save({ ...draft, ...patch, requestId: newRequestId() });
  };

  if (loadError) return <Page><ErrorBox message={loadError} onRetry={loadProducts} /></Page>;
  if (!products) return <Page><Loading rows={5} /></Page>;

  const index = indexVariants(products);
  const lineInfo = (line) => {
    const hit = index.get(String(line.variantId));
    return hit && { ...hit, unitPrice: Number(hit.product.price) };
  };
  const total = saleTotal(draft.lines.map((l) => ({ quantity: l.quantity, unitPrice: lineInfo(l)?.unitPrice || 0 })));
  const phoneError = draft.customerPhone ? validatePhone(draft.customerPhone) : null;

  function addUnit(variantId, delta) {
    const info = index.get(String(variantId));
    if (!info) return;
    const lines = draft.lines.map((l) => ({ ...l }));
    let line = lines.find((l) => l.variantId === variantId);
    if (!line) {
      if (delta < 0) return;
      line = { variantId, quantity: 0 };
      lines.push(line);
    }
    line.quantity = Math.min(info.variant.stock, line.quantity + delta);
    change({ lines: lines.filter((l) => l.quantity > 0) });
  }

  async function submit(forceDuplicate) {
    if (submittingRef.current) return; // HU-10 C2: a second tap while saving does nothing
    const payload = {
      channel: draft.channel,
      items: draft.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      clientRequestId: draft.requestId,
      forceDuplicate,
    };
    try {
      validateSale(payload);
    } catch (e) {
      setMessage(e.message);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setMessage('');
    try {
      const result = await api.registerSale(payload);
      if (result.status === 'duplicate') {
        submittingRef.current = false;
        setSubmitting(false);
        await askDuplicate(result.duplicateOf);
        return;
      }
      sessionStore.remove(DRAFT_KEY);
      ctx.toast(`Venta ${saleNumber(result.saleId)} registrada · ${money(result.total)}`);
      ctx.go('ventas', null, { reset: true });
    } catch (e) {
      submittingRef.current = false;
      const text = await ctx.handleError(e);
      if (e.code === 'no_stock' || e.code === 'validation') {
        // Refresh the stock so the seller sees what is left (HU-06 C3).
        try {
          const list = (await api.listProducts()).filter((p) => p.active);
          if (mounted.current) setProducts(list);
        } catch {
          /* keep the previous data */
        }
      }
      if (mounted.current) {
        setSubmitting(false);
        setMessage(text);
      }
    }
  }

  // P7 · HU-10 C1 and C3
  async function askDuplicate(saleId) {
    let when = '';
    try {
      const recent = await api.listSales({ since: new Date(Date.now() - 60 * 60 * 1000) });
      const sale = recent.find((s) => s.id === saleId);
      if (sale) {
        const minutes = Math.max(0, Math.round((Date.now() - new Date(sale.createdAt)) / 60000));
        when = `, registrada hace ${minutes === 0 ? 'menos de 1 minuto' : minutes === 1 ? '1 minuto' : minutes + ' minutos'}`;
      }
    } catch {
      /* the dialog works without the time */
    }
    const choice = await ctx.confirm({
      title: '¿Venta duplicada?',
      message: `Esta venta parece duplicada de la venta ${saleNumber(saleId)}${when} con el mismo canal y las mismas prendas.`,
      buttons: [
        { label: 'Cancelar', value: 'cancel', variant: 'secondary' },
        { label: 'Registrar de todas formas', value: 'force' },
      ],
    });
    if (choice === 'force') submit(true);
  }

  const q = normalizeText(draft.search);
  const found = products.filter((p) => !q || normalizeText(p.name).includes(q)).slice(0, 8);

  return (
    <Page
      testID="screen-new-sale"
      footer={<Btn title={submitting ? 'Registrando…' : 'Registrar venta'} onPress={() => submit(false)} busy={submitting} testID="sale-submit" />}
    >
      <Txt bold>Canal *</Txt>
      <Chips label="Canal">
        {CHANNELS.map((ch) => (
          <Chip key={ch} label={CHANNEL_LABELS[ch]} selected={draft.channel === ch} onPress={() => change({ channel: ch })} testID={`sale-channel-${ch}`} />
        ))}
      </Chips>

      <Field label="Prenda" placeholder="Buscar prenda…" value={draft.search} onChangeText={(search) => save({ ...draft, search })} style={{ marginTop: 10 }} testID="sale-search" />
      {found.length ? (
        <List>
          {found.map((p) => {
            const open = draft.openProduct === p.id;
            return (
              <View key={p.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Pressable
                  onPress={() => save({ ...draft, openProduct: open ? null : p.id })}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  accessibilityLabel={p.name}
                  testID={`sale-product-${p.id}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}
                >
                  <Photo url={p.photoUrl} name={p.name} />
                  <View style={{ flex: 1 }}>
                    <Txt bold>{p.name}</Txt>
                    <Txt muted>{money(p.price)}</Txt>
                  </View>
                  <Txt muted>{open ? '▾' : '▸'}</Txt>
                </Pressable>
                {open ? (
                  <View style={{ paddingHorizontal: 10, paddingBottom: 8 }}>
                    <Chips label={`Talla y color de ${p.name}`}>
                      {p.variants
                        .filter((v) => v.active !== false)
                        .map((v) => {
                          const inCart = draft.lines.find((l) => l.variantId === v.id)?.quantity || 0;
                          // HU-06 C2: sold-out variants are shown as "Agotado" and cannot be chosen.
                          return v.stock <= 0 ? (
                            <Chip key={v.id} label={`${v.size}/${v.color} · Agotado`} disabled accessibilityLabel={`${v.size} / ${v.color}: agotado`} testID={`sale-variant-${v.id}`} />
                          ) : (
                            <Chip key={v.id} label={`${v.size}/${v.color} (${v.stock})`} disabled={v.stock - inCart <= 0} onPress={() => addUnit(v.id, 1)} testID={`sale-variant-${v.id}`} />
                          );
                        })}
                    </Chips>
                  </View>
                ) : null}
              </View>
            );
          })}
        </List>
      ) : (
        <Empty text="No hay prendas con ese nombre." />
      )}

      <SectionTitle>Prendas de la venta</SectionTitle>
      {draft.lines.length ? (
        <List>
          {draft.lines.map((line) => {
            const info = lineInfo(line);
            if (!info) return null;
            const name = `${info.product.name} ${info.variant.size}/${info.variant.color}`;
            return (
              <ListItem key={line.variantId}>
                <Row gap={8}>
                  <View style={{ flex: 1 }}>
                    <Txt>{name}</Txt>
                    <Txt muted small>{`${money(info.unitPrice)} c/u`}</Txt>
                  </View>
                  <Qty value={line.quantity} label={` de ${name}`} onMinus={() => addUnit(line.variantId, -1)} onPlus={() => addUnit(line.variantId, 1)} plusDisabled={line.quantity >= info.variant.stock} />
                </Row>
                <Txt bold style={{ textAlign: 'right' }}>{money(info.unitPrice * line.quantity)}</Txt>
              </ListItem>
            );
          })}
        </List>
      ) : (
        <Txt muted>Toca una prenda y luego su talla y color para agregarla.</Txt>
      )}

      <SectionTitle>Clienta (opcional)</SectionTitle>
      <Field label="Nombre" value={draft.customerName} maxLength={80} onChangeText={(customerName) => save({ ...draft, customerName, requestId: newRequestId() })} testID="sale-cname" />
      <Field
        label="Celular"
        value={draft.customerPhone}
        maxLength={10}
        keyboardType="number-pad"
        placeholder="09…"
        onChangeText={(customerPhone) => change({ customerPhone: customerPhone.trim() })}
        error={phoneError}
        testID="sale-cphone"
      />

      <Card>
        <Row><Txt muted>Pago</Txt><Txt muted>Transferencia</Txt></Row>
        <TotalRow value={money(total)} />
      </Card>
      {message ? <AlertBox kind="error" testID="sale-msg">{message}</AlertBox> : null}
    </Page>
  );
}
