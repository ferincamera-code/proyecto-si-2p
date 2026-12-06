// P8 · Inventario: search and stock by size and color (HU-04, HU-05, HU-12).
import { useState } from 'react';
import { View } from 'react-native';
import { CATEGORIES, CATEGORY_LABELS } from '../core/catalog.js';
import { money, normalizeText } from '../core/format.js';
import { can } from '../core/roles.js';
import { stockStatus, totalStock } from '../core/stock.js';
import { sessionStore } from '../services/storage.js';
import { Btn, Chip, Chips, Empty, ErrorBox, Field, List, ListItem, Loading, Page, Photo, Row, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';
import { useLoad } from '../ui/useLoad.js';

export default function InventoryScreen({ ctx }) {
  const { api, state } = ctx;
  const canEdit = can(state.user, 'inventory.edit');
  const [filters, setFiltersState] = useState(() => sessionStore.get('inventory-filters', { q: '', category: 'all' }));
  const setFilters = (next) => {
    sessionStore.set('inventory-filters', next);
    setFiltersState(next);
  };
  const { data: products, error, loading, reload } = useLoad(ctx, () => api.listProducts());
  if (loading) return <Page><Loading rows={5} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;

  const threshold = state.settings.lowStockThreshold;
  const used = CATEGORIES.filter((c) => products.some((p) => p.category === c && p.active));
  const hasInactive = products.some((p) => !p.active);
  const q = normalizeText(filters.q);
  const list = products.filter((p) => {
    if (filters.category === 'inactive') return !p.active;
    if (!p.active) return false;
    if (filters.category !== 'all' && p.category !== filters.category) return false;
    return !q || normalizeText(p.name).includes(q);
  });

  return (
    <Page testID="screen-inventory">
      <Row gap={8}>
        <Field placeholder="Buscar prenda…" value={filters.q} onChangeText={(text) => setFilters({ ...filters, q: text })} accessibilityLabel="Buscar prenda" style={{ flex: 1, marginBottom: 0 }} testID="inv-search" />
        {canEdit ? <Btn title="+ Prenda" small onPress={() => ctx.go('prenda-nueva')} testID="inv-new" /> : null}
      </Row>
      <Chips label="Categoría">
        <Chip label="Todas" selected={filters.category === 'all'} onPress={() => setFilters({ ...filters, category: 'all' })} />
        {used.map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c]} selected={filters.category === c} onPress={() => setFilters({ ...filters, category: c })} />
        ))}
        {hasInactive ? <Chip label="Desactivadas" selected={filters.category === 'inactive'} onPress={() => setFilters({ ...filters, category: 'inactive' })} testID="inv-inactive" /> : null}
      </Chips>
      <Txt muted small style={{ marginBottom: 6 }}>{`⚠ = ${threshold} o menos · ✕ = agotado${canEdit ? '' : ' · Solo consulta'}`}</Txt>
      {!list.length ? (
        products.length ? (
          <Empty text="No hay prendas con esos filtros" />
        ) : (
          <Empty text="Aún no hay prendas registradas" actionLabel={canEdit ? '+ Registrar la primera prenda' : undefined} onAction={() => ctx.go('prenda-nueva')} />
        )
      ) : (
        <List>
          {list.map((p) => (
            <ListItem key={p.id} onPress={() => ctx.go('prenda', p.id)} accessibilityLabel={p.name} testID={`inv-product-${p.id}`}>
              <Row gap={10} style={{ justifyContent: 'flex-start' }}>
                <Photo url={p.photoUrl} name={p.name} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt>
                    <Txt bold>{p.name}</Txt>
                    {` · ${money(p.price)} `}
                    <Txt muted small>{`(${totalStock(p)} u.)`}</Txt>
                  </Txt>
                  <Txt small testID={`inv-variants-${p.id}`}>
                    {p.variants.filter((v) => v.active !== false).length
                      ? p.variants
                          .filter((v) => v.active !== false)
                          .map((v, i) => {
                            const st = stockStatus(v.stock, threshold);
                            const mark = st === 'out' ? ' ✕' : st === 'low' ? ' ⚠' : '';
                            return (
                              <Txt key={v.id} small style={{ color: st === 'out' ? colors.danger : st === 'low' ? colors.warn : colors.ink }}>
                                {`${i ? ' · ' : ''}${v.size}/${v.color}:${v.stock}${mark}`}
                              </Txt>
                            );
                          })
                      : 'Sin variantes'}
                  </Txt>
                </View>
              </Row>
            </ListItem>
          ))}
        </List>
      )}
    </Page>
  );
}
