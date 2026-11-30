export type ActiveView = 'order' | 'read' | 'write' | 'create';

export type PaymentMethod = 'Efectivo' | 'Tarjeta' | 'Transferencia';

export type TipPercent = 10 | 15 | 20;

export interface SessionData {
  nickname: string;
  fechaTupla: [number, number, number];
  fechaTexto: string;
  bienvenida: string;
  limiteMinutos: number;
  matrizMenu: string[][];
}

export interface Dish {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  descripcion: string;
}

export interface OrderItemInput {
  platillo_id: number;
  cantidad: number;
}

export interface OrderItemDetail {
  platillo_id: number;
  nombre: string;
  precio_unitario: number;
  cantidad: number;
  importe: number;
}

export interface OrderResult {
  numero_mesa: number;
  mesero: string;
  fecha: string;
  fecha_tupla: [number, number, number];
  numero_despacho: number;
  items: OrderItemDetail[];
  subtotal: number;
  aplica_descuento: boolean;
  descuento: number;
  total_con_descuento: number;
  iva_incluido: number;
  porcentaje_propina: number;
  propina: number;
  total_pagar: number;
  forma_pago: PaymentMethod;
  ticket: string;
  archivo?: string;
  mensaje?: string;
}

export interface FileReadResult {
  nombre: string;
  contenido: string;
  lineas: number;
  bytes: number;
}

export interface BootstrapResponse {
  matriz_menu: string[][];
  platillos: Array<{id: number; nombre: string; precio: number}>;
  formas_pago: PaymentMethod[];
  limite_minutos: number;
  archivos: string[];
}
