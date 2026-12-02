/** Enlaces de WhatsApp. El número vive en `ajustes` (panel → Ajustes), nunca en el código. */

/** Deja solo dígitos. Devuelve null si no parece un número (menos de 8 dígitos). */
export function normalizarNumero(numero: string | null | undefined): string | null {
  const digitos = (numero ?? "").replace(/\D/g, "");
  return digitos.length >= 8 ? digitos : null;
}

/** `https://wa.me/<número>?text=…`. Sin número configurado abre WhatsApp para elegir el contacto. */
export function enlaceWhatsapp(numero: string | null | undefined, mensaje: string): string {
  const base = normalizarNumero(numero);
  return `https://wa.me/${base ?? ""}?text=${encodeURIComponent(mensaje)}`;
}

export function mensajeLoQuiero(
  nombreProducto: string,
  nombrePara: string,
  nombreNivel?: string,
): string {
  const plan = nombreNivel ? ` (plan ${nombreNivel})` : "";
  return `Hola Ilusia, quiero el detalle "${nombreProducto}"${plan} para ${nombrePara}.`;
}

export const MENSAJE_GENERAL = "Hola Ilusia, quiero un detalle.";
export const MENSAJE_VIP = "Hola Ilusia, quiero cotizar un detalle VIP.";
