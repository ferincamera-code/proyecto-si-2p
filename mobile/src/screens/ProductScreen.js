// Product detail: variants with their stock; edit and stock actions for admin and inventory (HU-04, HU-05).
import { useEffect } from 'react';
import { View } from 'react-native';
import { CATEGORY_LABELS } from '../core/catalog.js';
import { money } from '../core/format.js';
import { can } from '../core/roles.js';
import { stockStatus, totalStock } from '../core/stock.js';
import { Badge, Btn, Card, ErrorBox, List, ListItem, Loading, Page, Photo, Row, SectionTitle, Txt } from '../ui/components.js';
import { useLoad } from '../ui/useLoad.js';

export default function ProductScreen({ ctx }) {
  const { api, state } = ctx;
  const id = Number(ctx.param);
  const canEdit = can(state.user, 'inventory.edit');
  const { data: product, error, loading, reload } = useLoad(ctx, async () => (await api.listProducts()).find((p) => p.id === id) || null);
  useEffect(() => {
    if (product) ctx.setHeader({ title: product.name, back: 'inventario' });
  }, [product]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  if (!product) {
    return (
      <Page>
        <ErrorBox message="Esta prenda no existe." />
        <Btn title="Volver al inventario" variant="secondary" onPress={() => ctx.go('inventario', null, { reset: true })} />
      </Page>
    );
  }
  const threshold = state.settings.lowStockThreshold;
  return (
    <Page testID="screen-product">
      <Photo url={product.photoUrl} name={product.name} big />
      <Card style={{ marginTop: 12 }}>
        <Row>
          <Txt bold style={{ fontSize: 20, flex: 1 }}>{product.name}</Txt>
          <Txt bold>{money(product.price)}</Txt>
        </Row>
        <Row style={{ justifyContent: 'flex-start' }} gap={6}>
          <Txt muted>{`${CATEGORY_LABELS[product.category] || product.category} · ${totalStock(product)} unidades`}</Txt>
          {product.active ? null : <Badge kind="danger">Desactivada</Badge>}
        </Row>
      </Card>
      <SectionTitle>Stock por talla y color</SectionTitle>
      <List>
        {product.variants
          .filter((v) => v.active !== false)
          .map((v) => {
            const st = stockStatus(v.stock, threshold);
            return (
              <ListItem key={v.id} testID={`variant-row-${v.id}`}>
                <Row gap={8}>
                  <Txt style={{ flex: 1 }}>{`${v.size} / ${v.color}`}</Txt>
                  {st === 'out' ? <Badge kind="danger">Agotado</Badge> : st === 'low' ? <Badge kind="warn">Bajo</Badge> : null}
                  <Txt bold style={{ minWidth: 28, textAlign: 'right' }} testID={`stock-${v.id}`}>{String(v.stock)}</Txt>
                  {canEdit ? (
                    <View>
                      <Btn title="± Stock" small variant="secondary" onPress={() => ctx.go('movimiento', v.id)} accessibilityLabel={`Ingreso o ajuste de ${v.size} / ${v.color}`} testID={`move-${v.id}`} />
                    </View>
                  ) : null}
                </Row>
              </ListItem>
            );
          })}
      </List>
      {canEdit ? <Btn title="Editar prenda" variant="secondary" onPress={() => ctx.go('prenda-editar', product.id)} testID="edit-product" /> : <Txt muted>Solo consulta.</Txt>}
    </Page>
  );
}
