// P4 · Inicio: summary of the day by role (HU-01, HU-11, HU-12).
import { View } from 'react-native';
import { ALL_CHANNELS, CHANNEL_LABELS, MOVEMENT_LABELS, ROLE_LABELS } from '../core/catalog.js';
import { formatTime, money } from '../core/format.js';
import { can } from '../core/roles.js';
import { lowStockAlerts } from '../core/stock.js';
import { indexVariants, periodStart, salesOfDay, summarizeSales } from '../core/sales.js';
import { AlertBox, Badge, Btn, Empty, ErrorBox, LinkText, List, ListItem, Loading, Page, Row, SectionTitle, Stat, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';

export default function HomeScreen({ ctx }) {
  const { api, state } = ctx;
  const user = state.user;
  const { data, error, loading, reload } = useLoad(ctx, async () => {
    const [products, sales, movements, toReview] = await Promise.all([
      api.listProducts(),
      api.listSales({ since: periodStart('last30') }),
      user.role === 'inventory' ? api.listMovements({ since: periodStart('today'), limit: 200 }) : Promise.resolve([]),
      can(user, 'orders.manage') ? api.listOrders({ status: 'payment_review' }) : Promise.resolve([]),
    ]);
    return { products, sales, movements, toReview };
  });
  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;

  const { products, sales, movements, toReview } = data;
  const today = summarizeSales(salesOfDay(sales));
  const alerts = can(user, 'alerts.view') ? lowStockAlerts({ products, sales, threshold: state.settings.lowStockThreshold }) : [];
  const soldOut = alerts.filter((a) => a.soldOut).length;

  const header = (
    <Row style={{ marginBottom: 12 }}>
      <Txt bold style={{ fontSize: 20 }}>{`Hola, ${user.fullName.split(' ')[0] || ''}`}</Txt>
      <Badge>{ROLE_LABELS[user.role]}</Badge>
    </Row>
  );
  const alertsBanner = can(user, 'alerts.view') ? (
    alerts.length ? (
      <AlertBox kind="warn" actionLabel="Ver" onAction={() => ctx.go('alertas')} testID="home-alerts">
        {`⚠ ${alerts.length} ${alerts.length === 1 ? 'variante' : 'variantes'} con stock bajo${soldOut ? ` (${soldOut} agotadas)` : ''}`}
      </AlertBox>
    ) : (
      <AlertBox kind="ok">Todo el stock está sobre el límite.</AlertBox>
    )
  ) : null;

  if (user.role === 'inventory') {
    const index = indexVariants(products);
    const label = (m) => {
      const hit = index.get(String(m.variantId));
      return hit ? `${hit.product.name} ${hit.variant.size} / ${hit.variant.color}` : 'Variante';
    };
    const counts = { entry: 0, adjustment: 0, sale: 0, order: 0, order_cancel: 0 };
    movements.forEach((m) => (counts[m.type] = (counts[m.type] || 0) + 1));
    return (
      <Page testID="screen-home">
        {header}
        {alertsBanner}
        <Row gap={10}>
          <Stat value={counts.entry} label="ingresos hoy" />
          <Stat value={counts.sale} label="salidas por venta hoy" />
        </Row>
        <Row gap={10} style={{ marginTop: 10 }}>
          <Btn title="+ Prenda" onPress={() => ctx.go('prenda-nueva')} style={{ flex: 1 }} />
          <Btn title="Inventario" variant="secondary" onPress={() => ctx.go('inventario', null, { reset: true })} style={{ flex: 1 }} />
        </Row>
        <SectionTitle>Movimientos de hoy</SectionTitle>
        {movements.length ? (
          <List>
            {movements.slice(0, 8).map((m) => (
              <ListItem key={m.id}>
                <Row>
                  <Txt style={{ flex: 1 }}>{label(m)}</Txt>
                  <Txt bold>{`${m.quantity > 0 ? '+' : ''}${m.quantity}`}</Txt>
                </Row>
                <Txt muted small>{`${MOVEMENT_LABELS[m.type]} · ${formatTime(m.createdAt)} · ${m.createdByName}`}</Txt>
              </ListItem>
            ))}
          </List>
        ) : (
          <Empty text="Aún no hay movimientos hoy." />
        )}
      </Page>
    );
  }

  return (
    <Page testID="screen-home">
      {header}
      <Row gap={10}>
        <Stat value={today.count} label="ventas hoy" />
        <Stat value={money(today.total)} label="vendido hoy" />
      </Row>
      <View style={{ marginTop: 10 }}>
        <Btn title="+ Nueva venta" onPress={() => ctx.go('nueva-venta')} testID="home-new-sale" />
      </View>
      {toReview.length ? (
        <AlertBox kind="info" actionLabel="Ver" onAction={() => ctx.go('pedidos')} testID="home-orders">
          {`📦 ${toReview.length} ${toReview.length === 1 ? 'pedido' : 'pedidos'} de la app por verificar`}
        </AlertBox>
      ) : null}
      {alertsBanner}
      <SectionTitle>Ventas de hoy por canal</SectionTitle>
      <List>
        {ALL_CHANNELS.map((ch) => (
          <ListItem key={ch}>
            <Row>
              <Txt>{CHANNEL_LABELS[ch]}</Txt>
              <Txt bold>{today.byChannel[ch]?.count || 0}</Txt>
            </Row>
          </ListItem>
        ))}
      </List>
      <LinkText title="Consultar stock en Inventario" onPress={() => ctx.go('inventario', null, { reset: true })} />
    </Page>
  );
}
