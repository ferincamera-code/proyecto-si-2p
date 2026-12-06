// P19 · Mis pedidos (HU-18): newest first, with number, date, total and status.
import { View } from 'react-native';
import { formatDateTime, money } from '../core/format.js';
import { orderNumber } from '../core/orders.js';
import { Badge, Empty, ErrorBox, List, ListItem, Loading, Page, Row, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';
import { StatusBadge } from './shared.js';

export default function MyOrdersScreen({ ctx }) {
  const { data: orders, error, loading, reload } = useLoad(ctx, () => ctx.api.listMyOrders());
  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  if (!orders.length) {
    // HU-18 C3
    return (
      <Page testID="screen-my-orders">
        <Empty text="Aún no tienes pedidos" actionLabel="Ver catálogo" onAction={() => ctx.go('catalogo', null, { reset: true })} />
      </Page>
    );
  }
  return (
    <Page testID="screen-my-orders">
      <List>
        {orders.map((o) => (
          <ListItem key={o.id} onPress={() => ctx.go('pedido', o.id)} accessibilityLabel={`Pedido ${orderNumber(o.id)}`} testID={`my-order-${o.id}`}>
            <Row>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt>
                  <Txt bold>{orderNumber(o.id)}</Txt>
                  <Txt muted small>{` · ${formatDateTime(o.createdAt)}`}</Txt>
                </Txt>
                <Row style={{ justifyContent: 'flex-start' }} gap={6}>
                  <StatusBadge status={o.status} />
                  {o.status === 'pending_payment' && o.rejectionReason ? <Badge kind="danger">Pago rechazado</Badge> : null}
                </Row>
              </View>
              <Txt bold>{money(o.total)}</Txt>
            </Row>
          </ListItem>
        ))}
      </List>
    </Page>
  );
}
