/**
 * Los enlaces que vienen de la base de datos (botones de campañas y anuncios, redes) los edita
 * el administrador. Solo se aceptan rutas internas ("/…") o enlaces https; nunca `javascript:`,
 * `data:` ni rutas protocol-relative ("//sitio.com").
 */
export function enlaceSeguro(url: string | null | undefined, respaldo = "/"): string {
  const limpio = (url ?? "").trim();
  if (/^\/(?![/\\])/.test(limpio)) return limpio;
  if (/^https:\/\/[^\s]+$/i.test(limpio)) return limpio;
  return respaldo;
}

export function esEnlaceExterno(url: string): boolean {
  return /^https:\/\//i.test(url);
}
