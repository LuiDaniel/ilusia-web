/** Paginación en el servidor: 25 por página, con la página en la URL (docs/panel-admin.md §9.4). */

export const POR_PAGINA = 25;

export type Pagina = {
  pagina: number;
  totalPaginas: number;
  total: number;
  desplazamiento: number;
  limite: number;
};

/** Convierte el `?pagina=` de la URL en un número válido (mínimo 1). */
export function leerPagina(valor: string | string[] | undefined): number {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  const numero = Number.parseInt(texto ?? "1", 10);
  return Number.isFinite(numero) && numero >= 1 ? Math.min(numero, 100_000) : 1;
}

export function calcularPagina(
  total: number,
  paginaPedida: number,
  porPagina = POR_PAGINA,
): Pagina {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(Math.max(1, paginaPedida), totalPaginas);
  return {
    pagina,
    totalPaginas,
    total,
    desplazamiento: (pagina - 1) * porPagina,
    limite: porPagina,
  };
}
