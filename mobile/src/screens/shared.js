// Pieces used by more than one screen (badges of availability and order status, order lines, contact).
import { Linking, View } from 'react-native';
import { AVAILABILITY_LABELS, DELIVERY_LABELS, ORDER_STATUS_LABELS } from '../core/catalog.js';
import { CONTACT_URL } from '../core/customerAssistant.js';
import { money } from '../core/format.js';
import { Badge, Btn, Card, List, ListItem, Row, TotalRow, Txt } from '../ui/components.js';

const AVAILABILITY_KIND = { available: 'ok', last_units: 'warn', sold_out: 'danger' };
export function AvailabilityBadge({ state, soldOutLabel = 'Agotada' }) {
  return <Badge kind={AVAILABILITY_KIND[state]}>{state === 'sold_out' ? soldOutLabel : AVAILABILITY_LABELS[state]}</Badge>;
}

const STATUS_KIND = { pending_payment: 'warn', payment_review: 'plain', paid: 'ok', shipped: 'ok', ready_for_pickup: 'ok', delivered: 'ok', cancelled: 'danger' };
export function StatusBadge({ status }) {
  return <Badge kind={STATUS_KIND[status] || 'plain'}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function OrderItems({ order }) {
  return (
    <View>
      <List>
        {order.items.map((i) => (
          <ListItem key={i.variantId}>
            <Row>
              <Txt style={{ flex: 1 }}>{`${i.productName} ${i.size}/${i.color} ×${i.quantity}`}</Txt>
              <Txt bold>{money(i.unitPrice * i.quantity)}</Txt>
            </Row>
          </ListItem>
        ))}
      </List>
      <Card>
        <Row><Txt>Subtotal</Txt><Txt>{money(order.subtotal)}</Txt></Row>
        <Row><Txt>Envío</Txt><Txt>{money(order.shippingFee)}</Txt></Row>
        <TotalRow value={money(order.total)} />
        <Txt muted small style={{ marginTop: 4 }}>
          {DELIVERY_LABELS[order.deliveryMethod]}
          {order.shippingAddress ? `: ${order.shippingAddress}` : ''}
        </Txt>
      </Card>
    </View>
  );
}

/** H4: opens the business's Instagram for shipping, exchanges or problems. */
export function ContactButton({ hint = true, testID = 'contact-marielisa' }) {
  return (
    <View style={{ marginVertical: 8 }}>
      {hint ? <Txt muted small style={{ marginBottom: 4 }}>¿Dudas sobre envíos, cambios o algún problema?</Txt> : null}
      <Btn
        title="Contactar a Marielisa"
        variant="secondary"
        onPress={() => Linking.openURL(CONTACT_URL).catch(() => {})}
        accessibilityLabel="Contactar a Marielisa por Instagram"
        testID={testID}
      />
    </View>
  );
}
