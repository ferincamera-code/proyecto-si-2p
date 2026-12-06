// P11 · Alertas de stock (HU-12): variants at or under the limit, sold-out ones sold recently first.
import { View } from 'react-native';
import { lowStockAlerts } from '../core/stock.js';
import { periodStart } from '../core/sales.js';
import { Badge, Empty, ErrorBox, List, ListItem, Loading, Page, Row, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';

export default function AlertsScreen({ ctx }) {
  const { api, state } = ctx;
  const threshold = state.settings.lowStockThreshold;
  const { data: alerts, error, loading, reload } = useLoad(ctx, async () => {
    const [products, sales] = await Promise.all([api.listProducts(), api.listSales({ since: periodStart('last30') })]);
    return lowStockAlerts({ products, sales, threshold });
  });
  if (loading) return <Page><Loading rows={5} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  return (
    <Page testID="screen-alerts">
      <Row style={{ marginBottom: 10 }}>
        <Txt muted>{`Límite: ${threshold} unidades o menos`}</Txt>
        <Badge>{String(alerts.length)}</Badge>
      </Row>
      {alerts.length ? (
        <>
          <List>
            {alerts.map((a) => (
              <ListItem key={a.variantId} onPress={() => ctx.go('movimiento', a.variantId)} accessibilityLabel={`Reponer ${a.productName} ${a.size} / ${a.color}`} testID={`alert-${a.variantId}`}>
                <Row>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt bold>{`${a.productName} ${a.size}/${a.color}`}</Txt>
                    {a.soldOut ? (
                      <Row style={{ justifyContent: 'flex-start' }} gap={6}>
                        <Badge kind="danger">Agotada</Badge>
                        {a.soldRecently ? <Txt muted small>se vendió en los últimos 30 días</Txt> : null}
                      </Row>
                    ) : null}
                  </View>
                  <Txt bold style={{ fontSize: 20 }}>{String(a.stock)}</Txt>
                </Row>
              </ListItem>
            ))}
          </List>
          <Txt muted small>Toca una alerta para registrar un ingreso.</Txt>
        </>
      ) : (
        <Empty text="Todo el stock está sobre el límite" />
      )}
    </Page>
  );
}
