/**
 * Protección CSRF para rutas de API que cambian datos: el encabezado `Origin` debe ser el
 * mismo sitio que recibe la petición (docs/calidad-y-seguridad.md §11.4).
 */
export function origenPermitido(origen: string | null, host: string | null): boolean {
  if (!origen || !host) return false;
  try {
    return new URL(origen).host === host;
  } catch {
    return false;
  }
}
