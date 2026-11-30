import type {
  BootstrapResponse,
  FileReadResult,
  OrderItemInput,
  OrderResult,
  PaymentMethod,
  SessionData,
  TipPercent,
} from '../types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.detail === 'string'
        ? data.detail
        : 'Ocurrio un error al comunicarse con el servidor Python';
    throw new Error(message);
  }
  return data as T;
}

export async function fetchBootstrap(): Promise<BootstrapResponse> {
  return requestJson<BootstrapResponse>('/api/bootstrap');
}

export async function loginSession(nickname: string, fecha: string): Promise<SessionData> {
  const res = await requestJson<{
    nickname: string;
    fecha_tupla: [number, number, number];
    fecha_texto: string;
    bienvenida: string;
    limite_minutos: number;
    matriz_menu: string[][];
  }>('/api/session/login', {
    method: 'POST',
    body: JSON.stringify({nickname, fecha}),
  });

  return {
    nickname: res.nickname,
    fechaTupla: res.fecha_tupla,
    fechaTexto: res.fecha_texto,
    bienvenida: res.bienvenida,
    limiteMinutos: res.limite_minutos,
    matrizMenu: res.matriz_menu,
  };
}

export async function listFiles(): Promise<string[]> {
  const res = await requestJson<{archivos: string[]}>('/api/files');
  return res.archivos;
}

export async function readFile(nombre: string): Promise<FileReadResult> {
  const params = new URLSearchParams({nombre});
  return requestJson<FileReadResult>(`/api/files/read?${params.toString()}`);
}

export async function writeFile(payload: {
  nombre: string;
  texto: string;
  nickname: string;
  fecha: string;
}): Promise<{nombre: string; linea_agregada: string; contenido: string; mensaje: string}> {
  return requestJson('/api/files/write', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createFile(payload: {
  nombre: string;
  texto: string;
  nickname: string;
  fecha: string;
}): Promise<{nombre: string; contenido: string; mensaje: string}> {
  return requestJson('/api/files/create', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function previewOrder(payload: {
  numero_mesa: number;
  items: OrderItemInput[];
  porcentaje_propina: TipPercent;
  forma_pago: PaymentMethod;
  nickname: string;
  fecha: string;
}): Promise<OrderResult> {
  return requestJson<OrderResult>('/api/orders/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitOrder(payload: {
  numero_mesa: number;
  items: OrderItemInput[];
  porcentaje_propina: TipPercent;
  forma_pago: PaymentMethod;
  nickname: string;
  fecha: string;
}): Promise<OrderResult> {
  return requestJson<OrderResult>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
