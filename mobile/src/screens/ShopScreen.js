// P15 · Catálogo (HU-07): photos, price and availability, never the exact stock.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CATEGORY_LABELS } from '../core/catalog.js';
import { money } from '../core/format.js';
import { catalogFacets, filterCatalog, productAvailability } from '../core/orders.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Chip, Chips, Empty, ErrorBox, Field, Loading, Page, Photo, Txt } from '../ui/components.js';
import { colors, radius } from '../ui/theme.js';
import { useLoad } from '../ui/useLoad.js';
import { AvailabilityBadge } from './shared.js';

const FILTERS = 'catalog-filters';
const NO_FILTERS = { category: '', size: '', color: '', query: '' };

export default function ShopScreen({ ctx }) {
  const { api, state } = ctx;
  const { data: products, error, loading, reload } = useLoad(ctx, () => api.getCatalog());
  const [filters, setFiltersState] = useState(() => sessionStore.get(FILTERS, NO_FILTERS));
  const setFilters = (next) => {
    sessionStore.set(FILTERS, next);
    setFiltersState(next);
  };
  const toggle = (kind, value) => setFilters({ ...filters, [kind]: filters[kind] === value && kind !== 'category' ? '' : value });

  if (loading) return <Page><Loading rows={4} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;

  const { sizes, colors: colorList, categories } = catalogFacets(products);
  const list = filterCatalog(products, filters);
  return (
    <Page testID="screen-shop">
      {!state.user ? (
        <AlertBox kind="info" actionLabel="Ingresar" onAction={() => ctx.go('login')}>
          ¿Ya tienes cuenta? Ingresa para comprar y ver tus pedidos.
        </AlertBox>
      ) : null}
      {api.mode === 'demo' ? (
        <Txt muted small style={{ marginBottom: 6 }}>Modo demostración: prendas y fotos de Marielisa; precios, tallas y stock de ejemplo.</Txt>
      ) : null}
      <Field placeholder="Buscar prenda…" value={filters.query} onChangeText={(q) => setFilters({ ...filters, query: q })} accessibilityLabel="Buscar prenda" style={{ marginBottom: 4 }} testID="shop-search" />
      <Chips label="Categoría">
        <Chip label="Todo" selected={filters.category === ''} onPress={() => toggle('category', '')} />
        {categories.map((c) => (
          <Chip key={c} label={CATEGORY_LABELS[c] || c} selected={filters.category === c} onPress={() => toggle('category', c)} testID={`cat-${c}`} />
        ))}
      </Chips>
      <Chips label="Talla">
        {sizes.map((s) => (
          <Chip key={s} label={s} selected={filters.size === s} onPress={() => toggle('size', s)} testID={`size-${s}`} />
        ))}
      </Chips>
      <Chips label="Color" scroll>
        {colorList.map((c) => (
          <Chip key={c} label={c} selected={filters.color === c} onPress={() => toggle('color', c)} testID={`color-${c}`} />
        ))}
      </Chips>
      {!list.length ? (
        // HU-07 C3
        products.length ? (
          <Empty text="No hay prendas con esos filtros" actionLabel="Quitar filtros" onAction={() => setFilters(NO_FILTERS)} />
        ) : (
          <Empty text="Pronto tendremos prendas disponibles" />
        )
      ) : (
        <View style={styles.grid}>
          {list.map((p) => (
            <Pressable
              key={p.id}
              style={styles.card}
              onPress={() => ctx.go('tienda-prenda', p.id)}
              accessibilityRole="button"
              accessibilityLabel={`${p.name}, ${money(p.price)}`}
              testID={`shop-card-${p.id}`}
            >
              <Photo url={p.photoUrl} name={p.name} big />
              <Txt bold numberOfLines={1} style={{ marginTop: 6 }}>{p.name}</Txt>
              <View style={styles.cardRow}>
                <Txt bold>{money(p.price)}</Txt>
                <AvailabilityBadge state={productAvailability(p)} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 8 },
  card: { width: '48.5%', backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.line, padding: 8, marginBottom: 12 },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, marginTop: 2 },
});
