// P20 · Mi cuenta (HU-15, HU-16): my data, the policy, contact (H4), logout and deleting the account.
import { useState } from 'react';
import { clearCart } from '../services/cartStore.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Btn, Card, ErrorBox, Field, List, ListItem, Loading, Page, Row, Txt } from '../ui/components.js';
import { useLoad, useMounted } from '../ui/useLoad.js';
import { ContactButton } from './shared.js';

export default function AccountScreen({ ctx }) {
  const { api, state } = ctx;
  const mounted = useMounted();
  const { data: profile, error, loading, reload } = useLoad(ctx, () => api.getMyCustomerProfile());
  const [confirmText, setConfirmText] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Page><Loading rows={3} /></Page>;
  if (error) return <Page><ErrorBox message={error.message} onRetry={reload} /></Page>;
  const user = state.user;
  const masked = profile?.cedula ? '••••••' + String(profile.cedula).slice(-4) : 'No registrada';
  const ready = confirmText.trim() === 'ELIMINAR'; // HU-16 C4

  async function remove() {
    setBusy(true);
    try {
      await api.deleteMyAccount();
      clearCart();
      sessionStore.clear();
      ctx.signedOut();
      ctx.toast('Tu cuenta fue eliminada');
      ctx.go('catalogo', null, { reset: true });
    } catch (e) {
      const text = await ctx.handleError(e);
      if (mounted.current) {
        setMsg(text);
        setBusy(false);
      }
    }
  }

  return (
    <Page testID="screen-account">
      <Card>
        <Txt bold>{user.fullName}</Txt>
        <Txt muted>{user.email}</Txt>
        <Row style={{ marginTop: 8 }}><Txt muted>Celular</Txt><Txt>{profile?.phone || '—'}</Txt></Row>
        <Row><Txt muted>Cédula</Txt><Txt>{masked}</Txt></Row>
        {profile?.address ? (
          <Row gap={12}><Txt muted>Dirección</Txt><Txt small style={{ flexShrink: 1, textAlign: 'right' }}>{profile.address}</Txt></Row>
        ) : null}
      </Card>
      <List>
        <ListItem onPress={() => ctx.go('mis-pedidos', null, { reset: true })}><Txt>Mis pedidos</Txt></ListItem>
        <ListItem onPress={() => ctx.go('politica')} testID="account-policy"><Txt>Política de privacidad</Txt></ListItem>
        <ListItem onPress={() => ctx.go('cambiar-contrasena')}><Txt>Cambiar contraseña</Txt></ListItem>
      </List>
      <ContactButton />
      <Btn title="Cerrar sesión" variant="secondary" onPress={ctx.logout} testID="logout" />
      <Card style={{ marginTop: 24 }}>
        <Txt bold style={{ fontSize: 17 }}>Eliminar mi cuenta</Txt>
        <Txt muted small style={{ marginBottom: 10 }}>
          Se borran tu nombre, cédula, correo, celular, direcciones y comprobantes. Tus compras se conservan sin datos personales.
        </Txt>
        <Field label="Escribe ELIMINAR para confirmar" value={confirmText} onChangeText={setConfirmText} autoCapitalize="characters" autoCorrect={false} testID="delete-confirm" />
        {msg ? <AlertBox kind="error" testID="delete-msg">{msg}</AlertBox> : null}
        <Btn title={busy ? 'Eliminando…' : 'Confirmar'} variant="danger" onPress={remove} disabled={!ready} busy={busy} testID="delete-account" />
      </Card>
    </Page>
  );
}
