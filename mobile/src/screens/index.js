// Screen of each route (names as in src/navigation/routes.js and docs/mapa-pantallas.md).
import AccountScreen from './AccountScreen.js';
import AlertsScreen from './AlertsScreen.js';
import AssistantScreen from './AssistantScreen.js';
import CartScreen from './CartScreen.js';
import CustomerAssistantScreen from './CustomerAssistantScreen.js';
import HomeScreen from './HomeScreen.js';
import InventoryScreen from './InventoryScreen.js';
import LoginScreen from './LoginScreen.js';
import MoreScreen from './MoreScreen.js';
import MovementScreen from './MovementScreen.js';
import MyOrdersScreen from './MyOrdersScreen.js';
import NewSaleScreen from './NewSaleScreen.js';
import NoAccessScreen from './NoAccessScreen.js';
import OrderDetailScreen from './OrderDetailScreen.js';
import OrderScreen from './OrderScreen.js';
import OrdersScreen from './OrdersScreen.js';
import PasswordScreen from './PasswordScreen.js';
import PrivacyScreen from './PrivacyScreen.js';
import ProductFormScreen from './ProductFormScreen.js';
import ProductScreen from './ProductScreen.js';
import RecoverScreen from './RecoverScreen.js';
import RegisterScreen from './RegisterScreen.js';
import SalesScreen from './SalesScreen.js';
import ShopProductScreen from './ShopProductScreen.js';
import ShopScreen from './ShopScreen.js';

export const SCREENS = {
  login: LoginScreen, // P1
  recuperar: RecoverScreen, // P2
  'aceptar-politica': PrivacyScreen, // P3
  politica: PrivacyScreen, // P3
  inicio: HomeScreen, // P4
  ventas: SalesScreen, // P5
  'nueva-venta': NewSaleScreen, // P6 and P7
  inventario: InventoryScreen, // P8
  prenda: ProductScreen, // P8 (detail)
  'prenda-nueva': ProductFormScreen, // P9
  'prenda-editar': ProductFormScreen, // P9
  movimiento: MovementScreen, // P10
  alertas: AlertsScreen, // P11
  asistente: AssistantScreen, // P12
  mas: MoreScreen, // P13
  registro: RegisterScreen, // P14
  catalogo: ShopScreen, // P15
  'tienda-prenda': ShopProductScreen, // P16
  carrito: CartScreen, // P17
  pedido: OrderScreen, // P18
  'mis-pedidos': MyOrdersScreen, // P19
  cuenta: AccountScreen, // P20
  pedidos: OrdersScreen, // P21
  'gestion-pedido': OrderDetailScreen, // P22
  'asistente-clienta': CustomerAssistantScreen, // P23 (HU-21)
  'sin-acceso': NoAccessScreen,
  'cambiar-contrasena': PasswordScreen,
};
