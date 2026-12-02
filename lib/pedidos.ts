/**
 * Reglas puras de los pedidos (docs/flujo-de-compra.md §3.1): número visible, estados y sus
 * cambios permitidos, WhatsApp peruano y mensajes listos para enviar.
 */
import { formatearSolesCorto } from "./formatos";

export const ESTADOS_PEDIDO = [
  "pendiente_pago",
  "pagado",
  "publicado",
  "cancelado",
  "reembolsado",
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const NOMBRES_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  pendiente_pago: "Por pagar",
  pagado: "Pagado",
  publicado: "Publicado",
  cancelado: "Cancelado",
  reembolsado: "Reembolsado",
};

/** Métodos que se confirman a mano en el panel (las pasarelas llegan en la fase 6). */
export const METODOS_MANUALES = ["yape", "plin", "transferencia"] as const;
export type MetodoManual = (typeof METODOS_MANUALES)[number];
export const NOMBRES_METODO: Record<MetodoManual, string> = {
  yape: "Yape",
  plin: "Plin",
  transferencia: "Transferencia",
};

/** 42 → "ILU-0042". Desde el 10 000 crece solo: "ILU-12345". */
export function formatearNumeroPedido(numero: number): string {
  return `ILU-${String(numero).padStart(4, "0")}`;
}

/** Página del pedido para el comprador, con su token de acceso. */
export function rutaPedido(numero: number, token: string): string {
  return `/pedido/${formatearNumeroPedido(numero)}?t=${encodeURIComponent(token)}`;
}

/** "ILU-0042", "ilu-42" o "42" → 42. Null si no es un número de pedido. */
export function leerNumeroPedido(texto: string): number | null {
  const m = /^(?:ilu-?)?0*(\d{1,9})$/i.exec(texto.trim());
  if (!m?.[1]) return null;
  const n = Number(m[1]);
  return n > 0 ? n : null;
}

/**
 * WhatsApp de un celular peruano, normalizado a `51` + 9 dígitos que empiezan con 9.
 * Acepta "987 654 321", "+51 987-654-321", "51987654321". Null si no es un celular de Perú.
 */
export function normalizarWhatsappPeru(texto: string): string | null {
  let digitos = texto.replace(/\D/g, "");
  if (digitos.length === 11 && digitos.startsWith("51")) digitos = digitos.slice(2);
  return /^9\d{8}$/.test(digitos) ? `51${digitos}` : null;
}

/** "51987654321" → "987 654 321" para mostrar. */
export function formatearWhatsapp(normalizado: string): string {
  const local = normalizado.startsWith("51") ? normalizado.slice(2) : normalizado;
  return local.replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");
}

export type AccionPedido = "confirmar_pago" | "publicar" | "cancelar" | "reembolsar";

const PERMITIDAS: Record<AccionPedido, readonly EstadoPedido[]> = {
  confirmar_pago: ["pendiente_pago"],
  // Volver a publicar después de editar también vale.
  publicar: ["pagado", "publicado"],
  cancelar: ["pendiente_pago"],
  reembolsar: ["pagado", "publicado"],
};

export function puede(estado: EstadoPedido, accion: AccionPedido): boolean {
  return PERMITIDAS[accion].includes(estado);
}

/** Un pedido sin pagar vence a las `horas_para_pagar` (el cron lo cancela cada hora). */
export function pagoVencido(
  pedido: { estado: EstadoPedido; vencePagoEnMs: number },
  ahoraMs: number,
): boolean {
  return pedido.estado === "pendiente_pago" && ahoraMs >= pedido.vencePagoEnMs;
}

export type ResumenParaMensaje = {
  numero: number;
  producto: string;
  nivel: string;
  totalCentimos: number;
};

/** Lo que el comprador envía con su captura del Yape (docs/flujo-de-compra.md §3.2). */
export function mensajeComprobante(p: ResumenParaMensaje): string {
  return `Hola Ilusia 👋 Pagué el pedido ${formatearNumeroPedido(p.numero)} (${p.producto} – ${p.nivel}, ${formatearSolesCorto(p.totalCentimos)}). Adjunto mi comprobante.`;
}

/** Lo que el administrador envía al confirmar el pago. */
export function mensajeLinkEdicion(enlace: string): string {
  return `¡Gracias por tu compra! 🎈 Personaliza tu detalle aquí: ${enlace}\nGuarda este link: con él puedes editar tu regalo cuando quieras.`;
}

/** Lo que el comprador envía a quien recibe el regalo. Sin nombres: el link ya es la sorpresa. */
export function mensajeRegalo(enlace: string): string {
  return `Te preparé algo especial 💌 Ábrelo aquí: ${enlace}`;
}
