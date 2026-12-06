// Cambiar contraseña (staff from Más, customers from Mi cuenta).
import { useState } from 'react';
import { AlertBox, Btn, Field, Page, Txt } from '../ui/components.js';

export default function PasswordScreen({ ctx }) {
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (pw1.length < 8) return setError('La contraseña debe tener al menos 8 caracteres');
    if (pw1 !== pw2) return setError('Las contraseñas no coinciden');
    setBusy(true);
    try {
      await ctx.api.updatePassword(pw1);
      ctx.toast('Contraseña actualizada');
      if (!ctx.goBack()) ctx.go('catalogo', null, { reset: true });
    } catch (e) {
      setError(await ctx.handleError(e));
      setBusy(false);
    }
  }

  return (
    <Page testID="screen-password">
      <Txt style={{ marginBottom: 12 }}>Escribe tu nueva contraseña.</Txt>
      <Field label="Nueva contraseña" value={pw1} onChangeText={setPw1} secureTextEntry hint="Mínimo 8 caracteres." testID="pw1" />
      <Field label="Repite la contraseña" value={pw2} onChangeText={setPw2} secureTextEntry testID="pw2" />
      {error ? <AlertBox kind="error">{error}</AlertBox> : null}
      <Btn title="Guardar contraseña" onPress={save} busy={busy} testID="pw-save" />
    </Page>
  );
}
