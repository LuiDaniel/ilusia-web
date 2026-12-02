/**
 * Eventos de analítica propia (docs/pagina-de-ventas.md §6.1). Privacidad: solo viajan el
 * tipo de evento, el slug del producto y un identificador aleatorio de la visita.
 * Nunca se envía el nombre que la persona escribe.
 */

type TipoEvento = "vio_demo" | "escribio_nombre";

const CLAVE_SESION = "ilusia-sesion";

export function obtenerSesion(): string {
  try {
    const guardada = sessionStorage.getItem(CLAVE_SESION);
    if (guardada) return guardada;
    const nueva = crypto.randomUUID();
    sessionStorage.setItem(CLAVE_SESION, nueva);
    return nueva;
  } catch {
    return crypto.randomUUID();
  }
}

/** Cada evento (por tipo y producto) se envía una sola vez por visita. */
export function registrarEvento(tipo: TipoEvento, producto?: string): void {
  const marca = `ilusia-evento:${tipo}:${producto ?? ""}`;
  try {
    if (sessionStorage.getItem(marca)) return;
    sessionStorage.setItem(marca, "1");
  } catch {
    // Sin almacenamiento: se envía igual (el servidor tolera repetidos).
  }

  fetch("/api/eventos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tipo, producto, sesion: obtenerSesion() }),
    keepalive: true,
  }).catch(() => {
    // La analítica nunca debe romper ni demorar la tienda.
  });
}
