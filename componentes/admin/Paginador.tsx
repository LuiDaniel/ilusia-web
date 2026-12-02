import Link from "next/link";
import type { Pagina } from "../../lib/paginacion";

/** Anterior / Siguiente que conservan los filtros de la URL. */
export function Paginador({
  datos,
  ruta,
  parametros = {},
}: {
  datos: Pagina;
  ruta: string;
  /** Filtros actuales de la URL (sin `pagina`). */
  parametros?: Record<string, string>;
}) {
  if (datos.totalPaginas <= 1) return null;

  const enlace = (pagina: number) => {
    const consulta = new URLSearchParams({ ...parametros, pagina: String(pagina) });
    return `${ruta}?${consulta.toString()}`;
  };

  return (
    <nav className="paginador" aria-label="Páginas">
      {datos.pagina > 1 ? (
        <Link href={enlace(datos.pagina - 1)}>← Anterior</Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <span>
        Página {datos.pagina} de {datos.totalPaginas} · {datos.total} en total
      </span>
      {datos.pagina < datos.totalPaginas ? (
        <Link href={enlace(datos.pagina + 1)}>Siguiente →</Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}
