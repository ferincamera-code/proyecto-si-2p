// P18 · Pedido y pago (clienta): transfer data, payment proof and status (HU-08 C1–C3 and C5, HU-18 C2).
import { useEffect, useState } from 'react';
import { formatDateTime, money } from '../core/format.js';
import { orderNumber, validateProofFile } from '../core/orders.js';
import { AlertBox, Btn, Card, ErrorBox, Loading, Page, Row, SectionTitle, Txt } from '../ui/components.js';
import { pickImage } from '../ui/pickImage.js';
import { useLoad, useMounted } from '../ui/useLoad.js';
import { ContactButton, OrderItems, StatusBadge } from './shared.js';

const STATUS_HELP = {
  payment_review: 'Recibimos tu comprobante. Te avisaremos aquí cuando se confirme el pago.',
  paid: 'Pago confirmado. Estamos preparando tu pedido.',
  shipped: 'Tu pedido va en camino.',
  ready_for_pickup: 'Tu pedido está listo para retirar en la tienda.',
  delivered: 'Pedido entregado. ¡Gracias por tu compra!',
  cancelled: 'Este pedido se canceló y las prendas volvieron a estar disponibles.',
};

export default function OrderScreen({ ctx }) {
  const { api } = ctx;
  const id = Number(ctx.param);
  const mounted = useMounted();
  const { data, error, loading, reload } = useLoad(ctx, async () => {
    const [list, info] = await Promise.all([api.listMyOrders(), api.getStoreInfo()]);
    return { order: list.find((o) => o.id === id) || null, info };
  });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data?.order) ctx.setHeader({ title: `Pedido ${orderNumber(data.order.id)}` });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  const { order, info } = data;
  if (!order) {
    return (
      <Page>
        <ErrorBox message="No encontramos este pedido." />
        <Btn title="Mis pedidos" variant="secondary" onPress={() => ctx.go('mis-pedidos', null, { reset: true })} />
      </Page>
    );
  }
  const waiting = order.status === 'pending_payment';

  async function upload() {
    setMsg(null);
    let photo;
    try {
      photo = await pickImage({ withBase64: api.mode !== 'demo', quality: 0.6 });
    } catch (e) {
      setMsg({ kind: 'error', text: e.message });
      return;
    }
    if (!photo) return;
    const problem = validateProofFile(photo);
    if (problem) {
      setMsg({ kind: 'error', text: problem }); // HU-08 C3: the order does not change
      return;
    }
    setBusy(true);
    setMsg({ kind: 'info', text: 'Subiendo comprobante…' });
    try {
      // Demo mode keeps the file address on the phone; Supabase receives the photo itself.
      await api.uploadPaymentProof(order.id, { ...photo, dataUrl: photo.uri });
      ctx.toast('Comprobante enviado. Tu pago está por verificar');
      if (mounted.current) {
        setBusy(false);
        setMsg(null);
        reload();
      }
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) {
        setBusy(false);
        setMsg({ kind: 'error', text });
      }
    }
  }

  return (
    <Page testID="screen-order">
      <Card>
        <Row>
          <StatusBadge status={order.status} />
          <Txt muted small>{formatDateTime(order.createdAt)}</Txt>
        </Row>
        <Txt style={{ marginTop: 8 }}>
          {waiting
            ? `Sube tu comprobante antes del ${formatDateTime(order.paymentDueAt)}; si no, el pedido se cancela y las prendas vuelven a estar disponibles.`
            : STATUS_HELP[order.status] || ''}
        </Txt>
      </Card>
      {order.rejectionReason && waiting ? <AlertBox kind="error">{`Pago rechazado: ${order.rejectionReason}`}</AlertBox> : null}
      {waiting ? (
        <>
          <Card testID="bank-data">
            <Txt bold style={{ fontSize: 17, marginBottom: 6 }}>Datos para la transferencia</Txt>
            <Row><Txt>Monto</Txt><Txt bold>{money(order.total)}</Txt></Row>
            <Row><Txt>Banco</Txt><Txt style={{ flexShrink: 1, textAlign: 'right' }}>{info.bankName}</Txt></Row>
            <Row><Txt>Tipo</Txt><Txt>{info.bankAccountType}</Txt></Row>
            <Row><Txt>Número</Txt><Txt bold selectable>{info.bankAccountNumber}</Txt></Row>
            <Row><Txt>Titular</Txt><Txt style={{ flexShrink: 1, textAlign: 'right' }}>{info.bankAccountHolder}</Txt></Row>
            {api.mode === 'demo' ? <Txt muted small style={{ marginTop: 4 }}>Datos ficticios del modo demostración.</Txt> : null}
          </Card>
          <Txt bold>Comprobante (foto o captura, hasta 5 MB)</Txt>
          <Btn title={order.rejectionReason ? 'Subir otro comprobante' : 'Subir comprobante'} onPress={upload} busy={busy} testID="upload-proof" />
        </>
      ) : null}
      {msg ? <AlertBox kind={msg.kind} testID="order-msg">{msg.text}</AlertBox> : null}
      <SectionTitle>Prendas</SectionTitle>
      <OrderItems order={order} />
      <ContactButton />
    </Page>
  );
}
