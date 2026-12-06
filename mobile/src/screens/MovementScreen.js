// P10 · Movimiento de stock: entry or adjustment with a reason, and the history (HU-05).
import { useEffect, useState } from 'react';
import { MOVEMENT_LABELS } from '../core/catalog.js';
import { formatDateTime } from '../core/format.js';
import { computeMovement } from '../core/stock.js';
import { AlertBox, Btn, Card, Chip, Chips, Empty, ErrorBox, Field, List, ListItem, Loading, Page, Row, SectionTitle, Txt } from '../ui/components.js';
import { useLoad, useMounted } from '../ui/useLoad.js';

export default function MovementScreen({ ctx }) {
  const { api } = ctx;
  const variantId = Number(ctx.param);
  const mounted = useMounted();
  const { data, error, loading, reload } = useLoad(ctx, async () => {
    const products = await api.listProducts();
    const product = products.find((p) => p.variants.some((v) => v.id === variantId)) || null;
    const variant = product?.variants.find((v) => v.id === variantId) || null;
    const movements = variant ? await api.listMovements({ variantId }) : [];
    return { product, variant, movements };
  });
  const [type, setType] = useState('entry');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data?.variant) ctx.setHeader({ title: `${data.product.name} · ${data.variant.size}/${data.variant.color}`, back: `prenda/${data.product.id}` });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  const { product, variant, movements } = data;
  if (!variant) return <Page><ErrorBox message="Esta variante no existe." /></Page>;

  let after = '—';
  try {
    after = String(computeMovement({ type, currentStock: variant.stock, value, reason: 'x' }).stockAfter);
  } catch {
    /* incomplete value */
  }

  async function submit() {
    let result;
    try {
      result = computeMovement({ type, currentStock: variant.stock, value, reason });
    } catch (e) {
      setMsg(e.message);
      return;
    }
    setBusy(true);
    try {
      const saved = await api.adjustStock({ variantId, type, value: Number(value), reason: result.reason });
      ctx.toast(`Movimiento guardado. Stock: ${saved.stockAfter}`);
      ctx.go('prenda', product.id);
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) {
        setMsg(text);
        setBusy(false);
      }
    }
  }

  return (
    <Page testID="screen-movement">
      <Card>
        <Row>
          <Txt>Stock actual</Txt>
          <Txt bold style={{ fontSize: 22 }} testID="current-stock">{String(variant.stock)}</Txt>
        </Row>
      </Card>
      <Chips label="Tipo de movimiento">
        <Chip label="Ingreso" selected={type === 'entry'} onPress={() => setType('entry')} testID="type-entry" />
        <Chip label="Ajuste por conteo" selected={type === 'adjustment'} onPress={() => setType('adjustment')} testID="type-adjustment" />
      </Chips>
      <Field label={type === 'entry' ? 'Cantidad que ingresa' : 'Stock contado (unidades reales)'} value={value} onChangeText={setValue} keyboardType="number-pad" testID="move-value" />
      <Field label="Motivo *" value={reason} onChangeText={setReason} maxLength={120} placeholder={type === 'entry' ? 'Ingreso desde el taller' : 'Conteo físico'} testID="move-reason" />
      <Txt muted>
        {'Stock después del movimiento: '}
        <Txt bold testID="stock-after">{after}</Txt>
      </Txt>
      {msg ? <AlertBox kind="error" testID="move-msg">{msg}</AlertBox> : null}
      <Btn title="Guardar movimiento" onPress={submit} busy={busy} testID="move-save" />
      <SectionTitle>Historial de movimientos</SectionTitle>
      {movements.length ? (
        <List>
          {movements.map((m) => (
            <ListItem key={m.id}>
              <Row gap={8}>
                <Txt style={{ flex: 1 }}>{`${MOVEMENT_LABELS[m.type]}${m.reason ? ' · ' + m.reason : ''}`}</Txt>
                <Txt bold>{`${m.quantity > 0 ? '+' : ''}${m.quantity}`}</Txt>
              </Row>
              <Txt muted small>{`${formatDateTime(m.createdAt)} · ${m.createdByName} · queda ${m.stockAfter}`}</Txt>
            </ListItem>
          ))}
        </List>
      ) : (
        <Empty text="Sin movimientos todavía." />
      )}
    </Page>
  );
}
