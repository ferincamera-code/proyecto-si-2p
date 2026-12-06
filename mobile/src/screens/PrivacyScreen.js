// P3 · Política de privacidad (HU-15). The text is in src/content/privacyPolicy.js (the same as the public
// page web/privacidad.html). On the first login, staff and customers must accept it (C2).
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { CONFIG } from '../config.js';
import { formatDateTime } from '../core/format.js';
import { PRIVACY_POLICY } from '../content/privacyPolicy.js';
import { AlertBox, Badge, Btn, Card, Check, LinkText, Page, Row, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';

function PolicyText() {
  return (
    <Card testID="policy-text">
      {PRIVACY_POLICY.map((block, i) => {
        const parts = block.parts.map((p, j) => (
          <Txt key={j} bold={p.bold} style={p.todo ? { backgroundColor: '#fff3cd' } : null}>
            {p.text}
          </Txt>
        ));
        if (block.type === 'meta') return <Txt key={i} muted small style={{ marginBottom: 8 }}>{parts}</Txt>;
        if (block.type === 'h') return <Txt key={i} bold style={{ fontSize: 17, marginTop: 14, marginBottom: 4 }} accessibilityRole="header">{parts}</Txt>;
        if (block.type === 'li') {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
              <Txt style={{ color: colors.brand }}>•</Txt>
              <Txt style={{ flex: 1, fontSize: 15 }}>{parts}</Txt>
            </View>
          );
        }
        return <Txt key={i} style={{ fontSize: 15, marginBottom: 6 }}>{parts}</Txt>;
      })}
    </Card>
  );
}

export default function PrivacyScreen({ ctx }) {
  const { api, state } = ctx;
  const accepting = ctx.route === 'aceptar-politica';
  const version = state.settings?.privacyVersion || '1.0';
  const user = state.user;
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function accept() {
    setBusy(true);
    try {
      await api.acceptPrivacy(version);
      await ctx.onLogin();
    } catch (e) {
      setError(await ctx.handleError(e));
      setBusy(false);
    }
  }

  return (
    <Page testID="screen-privacy">
      <Row style={{ marginBottom: 8 }}>
        <Txt muted>Versión {version}</Txt>
        {!accepting && user?.privacyAcceptedAt ? <Badge kind="ok">Aceptada el {formatDateTime(user.privacyAcceptedAt)}</Badge> : null}
      </Row>
      <PolicyText />
      {CONFIG.PRIVACY_URL ? <LinkText title="Abrir la versión publicada en la web" onPress={() => Linking.openURL(CONFIG.PRIVACY_URL)} /> : null}
      {accepting ? (
        <Card>
          <Check checked={checked} onChange={setChecked} testID="privacy-accept">
            He leído y acepto la política de privacidad (versión {version}).
          </Check>
          {error ? <AlertBox kind="error">{error}</AlertBox> : null}
          <Btn title="Aceptar y continuar" onPress={accept} disabled={!checked} busy={busy} testID="privacy-continue" />
          <Btn title="Cerrar sesión" variant="ghost" onPress={ctx.logout} />
        </Card>
      ) : null}
    </Page>
  );
}
