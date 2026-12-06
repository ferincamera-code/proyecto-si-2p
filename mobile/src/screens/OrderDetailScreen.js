// P22 · Detalle del pedido (personal): proof, payment review and status changes (HU-09).
import { useEffect, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { ORDER_STATUS_LABELS } from '../core/catalog.js';
import { formatDateTime } from '../core/format.js';
import { canCancel, nextStatuses, orderNumber } from '../core/orders.js';
import { photoSource } from '../ui/photos.js';
import { AlertBox, Btn, Card, ErrorBox, Field, LinkText, Loading, Page, Row, SectionTitle, Txt } from '../ui/components.js';
import { useLoad, useMounted } from '../ui/useLoad.js';
import { OrderItems, StatusBadge } from './shared.js';

const ACTION_LABELS = { shipped: 'Marcar como enviado', ready_for_pickup: 'Listo para retirar', delivered: 'Marcar como entregado' };

export default function OrderDetailScreen({ ctx }) {
  const { api } = ctx;
  const id = Number(ctx.param);
  const mounted = useMounted();
  const { data, error, loading, reload } = useLoad(ctx, async () => {
    const order = (await api.listOrders()).find((o) => o.id === id) || null;
    const proofUrl = order?.hasProof ? await api.getProofUrl(id).catch(() => null) : null;
    return { order, proofUrl };
  });
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data?.order) ctx.setHeader({ title: `Pedido ${orderNumber(data.order.id)}` });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  const { order, proofUrl } = data;
  if (!order) {
    return (
      <Page>
        <ErrorBox message="El pedido no existe." />
        <Btn title="Pedidos" variant="secondary" onPress={() => ctx.go('pedidos')} />
      </Page>
    );
  }

  async function act(fn, okText) {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      ctx.toast(okText);
      if (mounted.current) {
        setBusy(false);
        setReason('');
        reload();
      }
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) {
        setMsg(text);
        setBusy(false);
      }
    }
  }

  async function cancel() {
    const choice = await ctx.confirm({
      title: `¿Cancelar el pedido ${orderNumber(id)}?`,
      message: 'Las prendas vuelven al stock. Si ya estaba pagado, su venta queda anulada y tendrás que devolver la transferencia.',
      buttons: [
        { label: 'No, volver', value: 'no', variant: 'secondary' },
        { label: 'Sí, cancelar pedido', value: 'yes', variant: 'danger' },
      ],
    });
    if (choice === 'yes') act(() => api.cancelOrder(id), 'Pedido cancelado; las prendas volvieron al stock');
  }

  const isPdf = order.proofType === 'application/pdf';
  const source = proofUrl && !isPdf ? photoSource(proofUrl) : null;
  return (
    <Page testID="screen-order-detail">
      <Card>
        <Row>
          <StatusBadge status={order.status} />
          <Txt muted small>{formatDateTime(order.createdAt)}</Txt>
        </Row>
        <Txt style={{ marginTop: 8 }}>
          <Txt bold>{order.customerName || 'Clienta'}</Txt>
          {order.customerPhone ? ` · ${order.customerPhone}` : ''}
        </Txt>
        {order.status === 'pending_payment' ? <Txt muted small>{`Plazo para el comprobante: ${formatDateTime(order.paymentDueAt)}`}</Txt> : null}
        {order.rejectionReason && order.status === 'pending_payment' ? <Txt small>{`Último rechazo: ${order.rejectionReason}`}</Txt> : null}
      </Card>
      {order.hasProof ? (
        <Card testID="proof">
          <Txt bold style={{ fontSize: 17 }}>Comprobante</Txt>
          <Txt muted small style={{ marginBottom: 8 }}>{`Subido el ${formatDateTime(order.proofUploadedAt)}`}</Txt>
          {source ? (
            <Image source={source} style={{ width: '100%', height: 360, borderRadius: 10, backgroundColor: '#f1edef' }} resizeMode="contain" accessibilityLabel={`Comprobante del pedido ${orderNumber(order.id)}`} />
          ) : proofUrl ? (
            <LinkText title="Abrir comprobante (PDF)" onPress={() => Linking.openURL(proofUrl)} />
          ) : (
            <Txt muted>No se pudo mostrar el comprobante.</Txt>
          )}
        </Card>
      ) : null}
      {msg ? <AlertBox kind="error" testID="detail-msg">{msg}</AlertBox> : null}
      {order.status === 'payment_review' ? (
        <View>
          <Btn title="Pago confirmado" onPress={() => act(() => api.reviewPayment(id, true), 'Pago confirmado: se registró la venta del canal App')} busy={busy} testID="approve" />
          <Field label="Motivo del rechazo" value={reason} onChangeText={setReason} maxLength={200} placeholder="Ej.: el monto no coincide" style={{ marginTop: 8 }} testID="reject-reason" />
          <Btn
            title="Rechazar pago"
            variant="secondary"
            busy={busy}
            testID="reject"
            onPress={() => {
              if (!reason.trim()) return setMsg('Escribe el motivo del rechazo');
              act(() => api.reviewPayment(id, false, reason.trim()), 'Pago rechazado; la clienta verá el motivo');
            }}
          />
        </View>
      ) : null}
      {nextStatuses(order).map((s) => (
        <Btn key={s} title={ACTION_LABELS[s]} busy={busy} onPress={() => act(() => api.setOrderStatus(id, s), `Pedido ${ORDER_STATUS_LABELS[s].toLowerCase()}`)} testID={`next-${s}`} />
      ))}
      <SectionTitle>Prendas</SectionTitle>
      <OrderItems order={order} />
      {canCancel(order) ? <Btn title="Cancelar pedido" variant="danger" busy={busy} onPress={cancel} testID="cancel-order" /> : null}
    </Page>
  );
}
