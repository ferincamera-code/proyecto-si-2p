// P14 · Crear cuenta (HU-02, HU-15): the account is created as "clienta" and accepts the policy.
import { useState } from 'react';
import { validateRegistration } from '../core/validate.js';
import { sessionStore } from '../services/storage.js';
import { AlertBox, Btn, Check, Field, LinkText, Page, Txt } from '../ui/components.js';

const EMPTY = { fullName: '', email: '', phone: '', cedula: '', password: '' };
const DRAFT = 'register-draft'; // kept while reading the policy (never the password)

export default function RegisterScreen({ ctx }) {
  const { api, state } = ctx;
  const [data, setData] = useState(() => ({ ...EMPTY, ...sessionStore.get(DRAFT, {}) }));
  const [privacy, setPrivacy] = useState(false);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) =>
    setData((d) => {
      const next = { ...d, [key]: value };
      sessionStore.set(DRAFT, { ...next, password: '' });
      return next;
    });

  // HU-02 C3: the cédula is checked as soon as the field is left.
  const checkCedula = () => {
    const e = validateRegistration({ fullName: 'x', email: 'a@b.ec', phone: '0900000000', cedula: data.cedula, password: '12345678', acceptedPrivacy: true });
    setErrors((prev) => ({ ...prev, cedula: e.cedula }));
  };

  async function submit() {
    setMsg(null);
    const input = {
      fullName: data.fullName,
      email: data.email,
      phone: data.phone.trim(),
      cedula: data.cedula.trim(),
      password: data.password,
      acceptedPrivacy: privacy,
      privacyVersion: state.settings?.privacyVersion || '1.0',
    };
    const found = validateRegistration(input);
    setErrors(found);
    if (Object.keys(found).length) {
      setMsg({ kind: 'error', text: Object.values(found)[0] });
      return;
    }
    setBusy(true);
    try {
      await api.register(input);
      sessionStore.remove(DRAFT);
      ctx.toast('¡Bienvenida! Tu cuenta está lista');
      await ctx.onLogin();
    } catch (e) {
      if (e.field === 'email') setErrors((prev) => ({ ...prev, email: e.message }));
      setMsg(e.code === 'confirm' ? { kind: 'info', text: e.message } : { kind: 'error', text: await ctx.handleError(e) });
      setBusy(false);
    }
  }

  return (
    <Page testID="screen-register">
      <Txt style={{ marginBottom: 12 }}>Crea tu cuenta para comprar desde la app, subir tu comprobante y seguir tus pedidos.</Txt>
      <Field label="Nombre y apellido *" value={data.fullName} onChangeText={set('fullName')} maxLength={80} autoComplete="name" error={errors.fullName} testID="reg-name" />
      <Field label="Correo *" value={data.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} testID="reg-email" />
      <Field label="Celular *" value={data.phone} onChangeText={set('phone')} keyboardType="number-pad" maxLength={10} placeholder="09…" error={errors.phone} testID="reg-phone" />
      <Field
        label="Cédula (opcional, solo si deseas factura a tu nombre)"
        value={data.cedula}
        onChangeText={set('cedula')}
        onBlur={checkCedula}
        keyboardType="number-pad"
        maxLength={10}
        error={errors.cedula}
        testID="reg-cedula"
      />
      <Field label="Contraseña *" value={data.password} onChangeText={set('password')} secureTextEntry hint="Mínimo 8 caracteres." error={errors.password} testID="reg-password" />
      <Check checked={privacy} onChange={setPrivacy} testID="reg-privacy">
        He leído y acepto la política de privacidad.
      </Check>
      <LinkText title="Leer la política de privacidad" onPress={() => ctx.go('politica')} center={false} />
      {msg ? <AlertBox kind={msg.kind} testID="reg-msg">{msg.text}</AlertBox> : null}
      {/* HU-02 C5: the button stays disabled until the policy is accepted. */}
      <Btn title={busy ? 'Creando cuenta…' : 'Crear cuenta'} onPress={submit} disabled={!privacy} busy={busy} testID="reg-submit" />
      <LinkText title="¿Ya tienes cuenta? Inicia sesión" onPress={() => ctx.go('login')} />
    </Page>
  );
}
