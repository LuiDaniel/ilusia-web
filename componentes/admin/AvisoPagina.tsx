/** Aviso que llega por la URL (`?error=…` o `?ok=…`) después de una acción de fila. */
export function AvisoPagina({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  // El texto viene de la URL: se limita el largo (React ya lo escapa, no puede ejecutar nada).
  const recortar = (v: string | undefined) => v?.slice(0, 200);
  const mensajeError = recortar(Array.isArray(error) ? error[0] : error);
  const mensajeOk = recortar(Array.isArray(ok) ? ok[0] : ok);
  if (!mensajeError && !mensajeOk) return null;
  return (
    <div
      className={`aviso ${mensajeError ? "aviso--error" : "aviso--ok"}`}
      role={mensajeError ? "alert" : "status"}
    >
      {mensajeError ?? mensajeOk}
    </div>
  );
}
