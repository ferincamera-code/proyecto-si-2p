// P5 · Ventas: list by period and channel (HU-06, HU-10, HU-15 C3).
import { useState } from 'react';
import { ALL_CHANNELS, CHANNEL_LABELS } from '../core/catalog.js';
import { formatDateTime, money, saleNumber } from '../core/format.js';
import { can } from '../core/roles.js';
import { indexVariants, periodStart, summarizeSales } from '../core/sales.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Badge, Btn, Chip, Chips, Empty, ErrorBox, List, ListItem, Loading, Page, Row, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';

const PERIODS = [
  ['today', 'Hoy'],
  ['last7', '7 días'],
  ['last30', '30 días'],
];

export default function SalesScreen({ ctx }) {
  const { api, state } = ctx;
  const [filters, setFiltersState] = useState(() => sessionStore.get('sales-filters', { period: 'today', channel: 'all' }));
  const setFilters = (next) => {
    sessionStore.set('sales-filters', next);
    setFiltersState(next);
  };
  const { data, error, loading, reload } = useLoad(
    ctx,
    async () => {
      const [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart(filters.period) })]);
      return { products, sales };
    },
    [filters.period],
  );
  const canCreate = can(state.user, 'sales.create');
  const showCustomer = can(state.user, 'sales.viewCustomer');

  let body;
  if (loading) body = <Loading rows={4} />;
  else if (error) body = <ErrorBox message={error.message} onRetry={reload} />;
  else {
    const sales = filters.channel === 'all' ? data.sales : data.sales.filter((s) => s.channel === filters.channel);
    if (!sales.length) body = <Empty text={filters.period === 'today' ? 'Aún no hay ventas hoy' : 'No hay ventas en este periodo'} />;
    else {
      const index = indexVariants(data.products);
      const summary = summarizeSales(sales);
      body = (
        <>
          <Txt muted style={{ marginBottom: 8 }}>
            {`${summary.count} ${summary.count === 1 ? 'venta' : 'ventas'} · ${summary.units} prendas · `}
            <Txt bold>{money(summary.total)}</Txt>
          </Txt>
          <List>
            {sales.map((s) => {
              const items = s.items
                .map((i) => {
                  const hit = index.get(String(i.variantId));
                  return `${hit ? `${hit.product.name} ${hit.variant.size}/${hit.variant.color}` : 'Prenda'} ×${i.quantity}`;
                })
                .join(', ');
              const customer = showCustomer && s.customer && (s.customer.name || s.customer.phone) ? [s.customer.name, s.customer.phone].filter(Boolean).join(' · ') : '';
              return (
                <ListItem key={s.id} testID={`sale-${s.id}`}>
                  <Row>
                    <Row gap={6} style={{ flex: 1, justifyContent: 'flex-start' }}>
                      <Txt>
                        <Txt bold>{saleNumber(s.id)}</Txt>
                        {` · ${CHANNEL_LABELS[s.channel]}`}
                      </Txt>
                      {s.cancelledAt ? <Badge kind="danger">Anulada</Badge> : null}
                    </Row>
                    <Txt bold style={s.cancelledAt ? { textDecorationLine: 'line-through' } : null}>{money(s.total)}</Txt>
                  </Row>
                  <Txt muted small>{items}</Txt>
                  {customer ? <Txt muted small>{`Clienta: ${customer}`}</Txt> : null}
                  <Txt muted small>{`${formatDateTime(s.createdAt)} · ${s.sellerName}`}</Txt>
                  {s.duplicateConfirmed ? <Badge kind="warn">Confirmada como no duplicada</Badge> : null}
                </ListItem>
              );
            })}
          </List>
        </>
      );
    }
  }

  return (
    <Page testID="screen-sales" footer={canCreate ? <Btn title="+ Nueva venta" onPress={() => ctx.go('nueva-venta')} testID="sales-new" /> : null}>
      {can(state.user, 'orders.manage') ? (
        <AlertBox kind="info" actionLabel="Ver" onAction={() => ctx.go('pedidos')} testID="sales-orders">📦 Pedidos de la app</AlertBox>
      ) : null}
      <Chips label="Periodo">
        {PERIODS.map(([key, label]) => (
          <Chip key={key} label={label} selected={filters.period === key} onPress={() => setFilters({ ...filters, period: key })} testID={`period-${key}`} />
        ))}
      </Chips>
      <Chips label="Canal">
        <Chip label="Todos" selected={filters.channel === 'all'} onPress={() => setFilters({ ...filters, channel: 'all' })} />
        {ALL_CHANNELS.map((ch) => (
          <Chip key={ch} label={CHANNEL_LABELS[ch]} selected={filters.channel === ch} onPress={() => setFilters({ ...filters, channel: ch })} testID={`channel-${ch}`} />
        ))}
      </Chips>
      {body}
    </Page>
  );
}
