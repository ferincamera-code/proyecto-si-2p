// P1 · Inicio de sesión (HU-01, HU-15: link to the privacy policy).
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ROLE_LABELS } from '../core/catalog.js';
import { DEMO_PASSWORD, DEMO_USERS } from '../services/seed.js';
import { AlertBox, Btn, Chip, Chips, Field, LinkText, Page, Txt } from '../ui/components.js';
import { colors } from '../ui/theme.js';

export default function LoginScreen({ ctx }) {
  const { api } = ctx;
  const demo = api.mode === 'demo';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError('');
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña');
      return;
    }
    setBusy(true);
    try {
      await api.login(email.trim(), password);
      await ctx.onLogin();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Page testID="screen-login">
      <View style={styles.hero}>
        <View style={styles.mark}>
          <Text style={styles.letter}>M</Text>
        </View>
        <Txt bold style={{ fontSize: 24 }}>Marielisa</Txt>
        <Txt muted>Taller de Modas</Txt>
      </View>
      <Field
        label="Correo"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        placeholder="nombre@correo.com"
        testID="login-email"
      />
      <Field
        label="Contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        textContentType="password"
        onSubmitEditing={submit}
        testID="login-password"
      />
      {error ? <AlertBox kind="error" testID="login-error">{error}</AlertBox> : null}
      <Btn title={busy ? 'Ingresando…' : 'Ingresar'} onPress={submit} busy={busy} testID="login-submit" />
      <LinkText title="¿Olvidaste tu contraseña?" onPress={() => ctx.go('recuperar')} testID="go-recover" />
      <Btn title="Crear cuenta de clienta" variant="secondary" onPress={() => ctx.go('registro')} testID="go-register" />
      <LinkText title="Ver el catálogo sin iniciar sesión" onPress={() => ctx.go('catalogo', null, { reset: true })} />
      {demo ? (
        <View style={styles.demoBox} testID="demo-box">
          <Txt>
            <Txt bold>Modo demostración.</Txt> Datos ficticios guardados solo en este teléfono. Toca un perfil para llenar el
            correo (contraseña {DEMO_PASSWORD}):
          </Txt>
          <Chips label="Perfiles de demostración">
            {DEMO_USERS.map((u) => (
              <Chip
                key={u.id}
                label={`${ROLE_LABELS[u.role]}${u.id.endsWith('2') ? ' 2' : ''}`}
                testID={`demo-${u.id}`}
                onPress={() => {
                  setEmail(u.email);
                  setPassword(DEMO_PASSWORD);
                }}
              />
            ))}
          </Chips>
        </View>
      ) : null}
      <LinkText title="Política de privacidad" onPress={() => ctx.go('politica')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginVertical: 18 },
  mark: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  letter: { color: '#fff', fontSize: 30, fontWeight: '800' },
  demoBox: { backgroundColor: colors.warnSoft, borderRadius: 12, padding: 12, marginTop: 14 },
});
