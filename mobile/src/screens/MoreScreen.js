// P13 · Más: profile, privacy policy, password, settings (admin) and logout (HU-01, HU-15).
import { useState } from 'react';
import { CONFIG } from '../config.js';
import { ROLE_LABELS } from '../core/catalog.js';
import { can } from '../core/roles.js';
import { flushStorage, sessionStore } from '../services/storage.js';
import { AlertBox, Badge, Btn, Card, Field, List, ListItem, Page, Row, SectionTitle, Txt } from '../ui/components.js';

export default function MoreScreen({ ctx }) {
  const { api, state } = ctx;
  const user = state.user;
  const demo = api.mode === 'demo';
  const s = state.settings;
  const [form, setForm] = useState({
    lowStockThreshold: String(s.lowStockThreshold),
    shippingFee: String(s.shippingFee).replace('.', ','),
    bankName: s.bankName,
    bankAccountType: s.bankAccountType,
    bankAccountNumber: s.bankAccountNumber,
    bankAccountHolder: s.bankAccountHolder,
  });
  const [msg, setMsg] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  async function saveSettings() {
    try {
      const next = await api.updateSettings(form);
      ctx.setSettings(next);
      setMsg({ kind: 'ok', text: 'Ajustes guardados.' });
    } catch (e) {
      setMsg({ kind: 'error', text: await ctx.handleError(e) });
    }
  }

  async function resetDemo() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await api.resetDemo();
    await flushStorage();
    sessionStore.clear();
    ctx.toast('Datos de demostración restablecidos');
    await ctx.logout();
  }

  return (
    <Page testID="screen-more">
      <Card>
        <Txt bold>{user.fullName}</Txt>
        <Txt muted>{user.email}</Txt>
        <Badge>{ROLE_LABELS[user.role]}</Badge>
      </Card>
      <List>
        <ListItem onPress={() => ctx.go('politica')} testID="more-policy"><Txt>Política de privacidad</Txt></ListItem>
        <ListItem onPress={() => ctx.go('cambiar-contrasena')}><Txt>Cambiar contraseña</Txt></ListItem>
        <ListItem>
          <Row>
            <Txt>Acerca de la app</Txt>
            <Txt muted>{`v${CONFIG.APP_VERSION} · ${demo ? 'demostración' : 'conectada'}`}</Txt>
          </Row>
        </ListItem>
      </List>
      {can(user, 'settings.edit') ? (
        <>
          <SectionTitle>Ajustes (administradora)</SectionTitle>
          <Card testID="settings">
            <Field label="Límite de stock bajo (unidades)" value={form.lowStockThreshold} onChangeText={set('lowStockThreshold')} keyboardType="number-pad" testID="set-threshold" />
            <Field label="Tarifa de envío (USD)" value={form.shippingFee} onChangeText={set('shippingFee')} keyboardType="decimal-pad" testID="set-shipping" />
            <Txt bold style={{ marginBottom: 8 }}>Datos para la transferencia (los ve la clienta al pedir)</Txt>
            <Field label="Banco" value={form.bankName} onChangeText={set('bankName')} maxLength={80} testID="set-bank" />
            <Field label="Tipo de cuenta" value={form.bankAccountType} onChangeText={set('bankAccountType')} maxLength={80} />
            <Field label="Número de cuenta" value={form.bankAccountNumber} onChangeText={set('bankAccountNumber')} keyboardType="number-pad" maxLength={80} />
            <Field label="Titular" value={form.bankAccountHolder} onChangeText={set('bankAccountHolder')} maxLength={80} />
            {msg ? <AlertBox kind={msg.kind} testID="settings-msg">{msg.text}</AlertBox> : null}
            <Btn title="Guardar ajustes" onPress={saveSettings} testID="settings-save" />
          </Card>
        </>
      ) : null}
      {demo ? (
        <>
          <SectionTitle>Modo demostración</SectionTitle>
          <Card>
            <Txt muted style={{ marginBottom: 8 }}>Vuelve a los datos ficticios iniciales en este teléfono.</Txt>
            <Btn title={confirmReset ? 'Toca otra vez para confirmar' : 'Restablecer datos de demostración'} variant="secondary" onPress={resetDemo} testID="reset-demo" />
          </Card>
        </>
      ) : null}
      <Btn title="Cerrar sesión" variant="secondary" onPress={ctx.logout} testID="logout" />
    </Page>
  );
}
