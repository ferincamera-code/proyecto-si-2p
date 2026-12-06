// P2 · Recuperar contraseña (HU-01 C4). Supabase sends a 6-digit code by email; the user types it here
// with the new password (Expo Go cannot open the link of the web version).
import { useState } from 'react';
import { DEMO_RECOVERY_CODE } from '../services/local.js';
import { AlertBox, Btn, Field, LinkText, Page, Txt } from '../ui/components.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RecoverScreen({ ctx }) {
  const { api } = ctx;
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    if (!EMAIL_RE.test(email.trim())) {
      setMsg({ kind: 'error', text: 'Escribe un correo válido' });
      return;
    }
    setBusy(true);
    try {
      await api.requestPasswordReset(email.trim());
      setMsg({
        kind: 'ok',
        text: `✓ Si el correo está registrado, recibirás un código de 6 dígitos en unos minutos.${
          api.mode === 'demo' ? ` (Modo demostración: no se envían correos; el código es ${DEMO_RECOVERY_CODE}.)` : ''
        }`,
      });
      setStep('code');
    } catch (e) {
      setMsg({ kind: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!/^\d{6}$/.test(code.trim())) return setMsg({ kind: 'error', text: 'Escribe el código de 6 dígitos del correo' });
    if (pw1.length < 8) return setMsg({ kind: 'error', text: 'La contraseña debe tener al menos 8 caracteres' });
    if (pw1 !== pw2) return setMsg({ kind: 'error', text: 'Las contraseñas no coinciden' });
    setBusy(true);
    try {
      await api.resetPasswordWithCode(email.trim(), code.trim(), pw1);
      ctx.toast('Contraseña actualizada');
      await ctx.onLogin();
    } catch (e) {
      setMsg({ kind: 'error', text: e.message });
      setBusy(false);
    }
  }

  return (
    <Page testID="screen-recover">
      {step === 'email' ? (
        <>
          <Txt style={{ marginBottom: 12 }}>Escribe tu correo y te enviaremos un código para crear una contraseña nueva.</Txt>
          <Field label="Correo" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="nombre@correo.com" testID="recover-email" />
          <Btn title="Enviar código" onPress={sendCode} busy={busy} testID="recover-send" />
        </>
      ) : (
        <>
          <Txt style={{ marginBottom: 12 }}>Escribe el código que llegó a {email.trim()} y tu nueva contraseña.</Txt>
          <Field label="Código de 6 dígitos" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} testID="recover-code" />
          <Field label="Nueva contraseña" value={pw1} onChangeText={setPw1} secureTextEntry hint="Mínimo 8 caracteres." testID="recover-pw1" />
          <Field label="Repite la contraseña" value={pw2} onChangeText={setPw2} secureTextEntry testID="recover-pw2" />
        </>
      )}
      {msg ? <AlertBox kind={msg.kind} testID="recover-msg">{msg.text}</AlertBox> : null}
      {step === 'code' ? (
        <>
          <Btn title="Guardar contraseña" onPress={save} busy={busy} testID="recover-save" />
          <LinkText title="Pedir otro código" onPress={() => { setStep('email'); setMsg(null); }} />
        </>
      ) : null}
      <LinkText title="Volver a iniciar sesión" onPress={() => ctx.go('login', null, { reset: true })} />
    </Page>
  );
}
