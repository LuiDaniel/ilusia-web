/**
 * Códigos y tokens imposibles de adivinar (docs/calidad-y-seguridad.md §11.4).
 * Siempre con `crypto.getRandomValues`, nunca con `Math.random`.
 */

/** Sin letras ni números que se confunden al dictarlos o leerlos: 0/o, 1/l/i. */
export const ALFABETO_CODIGO = "23456789abcdefghjkmnpqrstuvwxyz";
export const LARGO_CODIGO_REGALO = 9;

const ALFABETO_TOKEN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const LARGO_TOKEN = 40;

/**
 * Elige `largo` caracteres del alfabeto sin sesgo: descarta los bytes que caen fuera del último
 * múltiplo completo del alfabeto (si no, las primeras letras saldrían un poco más seguido).
 */
function aleatorio(alfabeto: string, largo: number): string {
  const limite = 256 - (256 % alfabeto.length);
  let resultado = "";
  while (resultado.length < largo) {
    const bytes = crypto.getRandomValues(new Uint8Array(largo * 2));
    for (const byte of bytes) {
      if (byte < limite) resultado += alfabeto[byte % alfabeto.length];
      if (resultado.length === largo) break;
    }
  }
  return resultado;
}

/** Código público del regalo: `/para/k7x2mq9fz` (31⁹ ≈ 2.6 × 10¹³ combinaciones). */
export function generarCodigoRegalo(): string {
  return aleatorio(ALFABETO_CODIGO, LARGO_CODIGO_REGALO);
}

/** Token secreto (240 bits) para ver el pedido o editar el regalo. Se guarda solo su hash. */
export function generarToken(): string {
  return aleatorio(ALFABETO_TOKEN, LARGO_TOKEN);
}

export function esCodigoRegaloValido(texto: string): boolean {
  return new RegExp(`^[${ALFABETO_CODIGO}]{${LARGO_CODIGO_REGALO}}$`).test(texto);
}

export function esTokenValido(texto: string): boolean {
  return new RegExp(`^[A-Za-z0-9_-]{${LARGO_TOKEN}}$`).test(texto);
}
