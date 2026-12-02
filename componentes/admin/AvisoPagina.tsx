/** Aviso que llega por la URL (`?error=…` o `?ok=…`) después de una acción de fila. */
export function AvisoPagina({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  const mensajeError = Array.isArray(error) ? error[0] : error;
  const mensajeOk = Array.isArray(ok) ? ok[0] : ok;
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
