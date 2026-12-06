// P21 · Pedidos (personal): app orders by status (HU-09). Only admin and sellers.
import { useState } from 'react';
import { View } from 'react-native';
import { DELIVERY_LABELS } from '../core/catalog.js';
import { formatDateTime, money } from '../core/format.js';
import { orderNumber } from '../core/orders.js';
import { sessionStore } from '../services/storage.js';
import { Chip, Chips, Empty, ErrorBox, List, ListItem, Loading, Page, Row, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';
import { StatusBadge } from './shared.js';

const FILTERS = [
  ['payment_review', 'Por verificar'],
  ['pending_payment', 'Pendientes de pago'],
  ['paid', 'Pagados'],
  ['shipped', 'Enviados'],
  ['ready_for_pickup', 'Para retirar'],
  ['delivered', 'Entregados'],
  ['cancelled', 'Cancelados'],
  ['', 'Todos'],
];

export default function OrdersScreen({ ctx }) {
  const [current, setCurrentState] = useState(() => sessionStore.get('orders-filter', 'payment_review'));
  const setCurrent = (v) => {
    sessionStore.set('orders-filter', v);
    setCurrentState(v);
  };
  const { data: orders, error, loading, reload } = useLoad(ctx, () => ctx.api.listOrders());
  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  const count = (status) => orders.filter((o) => !status || o.status === status).length;
  const list = orders.filter((o) => !current || o.status === current);
  return (
    <Page testID="screen-orders">
      <Chips label="Estado">
        {FILTERS.map(([status, label]) => (
          <Chip key={status || 'all'} label={`${label} (${count(status)})`} selected={current === status} onPress={() => setCurrent(status)} testID={`orders-filter-${status || 'all'}`} />
        ))}
      </Chips>
      {list.length ? (
        <List>
          {list.map((o) => (
            <ListItem key={o.id} onPress={() => ctx.go('gestion-pedido', o.id)} accessibilityLabel={`Pedido ${orderNumber(o.id)}`} testID={`order-${o.id}`}>
              <Row>
                <View style={{ flex: 1, gap: 3 }}>
                  <Txt>
                    <Txt bold>{orderNumber(o.id)}</Txt>
                    {` · ${o.customerName || 'Clienta'}`}
                  </Txt>
                  <Txt muted small>{`${DELIVERY_LABELS[o.deliveryMethod]} · ${formatDateTime(o.createdAt)}`}</Txt>
                  <StatusBadge status={o.status} />
                </View>
                <Txt bold>{money(o.total)}</Txt>
              </Row>
            </ListItem>
          ))}
        </List>
      ) : (
        <Empty text="No hay pedidos en este estado" />
      )}
    </Page>
  );
}
