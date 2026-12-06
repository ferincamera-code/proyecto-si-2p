// Account without a staff or customer profile, or deactivated by the administrator (HU-01).
import { Btn, Card, LinkText, Page, Txt } from '../ui/components.js';

export default function NoAccessScreen({ ctx }) {
  const user = ctx.state.user;
  const inactive = user?.active === false;
  return (
    <Page testID="screen-no-access">
      <Card>
        <Txt bold style={{ fontSize: 18, marginBottom: 6 }}>{inactive ? 'Cuenta desactivada' : `Hola${user?.fullName ? ', ' + user.fullName : ''}`}</Txt>
        <Txt>
          {inactive
            ? 'Tu cuenta está desactivada. Consulta con la administradora.'
            : 'Tu cuenta no tiene un perfil asignado en Marielisa App. Consulta con la administradora.'}
        </Txt>
      </Card>
      <LinkText title="Política de privacidad" onPress={() => ctx.go('politica')} />
      <Btn title="Cerrar sesión" variant="secondary" onPress={ctx.logout} />
    </Page>
  );
}
