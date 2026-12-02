import { formatearSolesCorto } from "../../lib/formatos";
import type { TarjetaProducto as DatosTarjeta } from "../../servidor/tienda/vitrina";
import { Icono } from "../comunes/Icono";
import { VistaPrevia } from "../vistas-previas/VistaPrevia";

/**
 * Tarjeta del catálogo. Toda la tarjeta es clicable, pero el elemento real es el botón
 * "Ver demo" (patrón de botón estirado con `::after`).
 */
export function TarjetaProducto({
  producto,
  visible,
  alAbrir,
}: {
  producto: DatosTarjeta;
  visible: boolean;
  alAbrir: (producto: DatosTarjeta) => void;
}) {
  const { insignia } = producto;

  return (
    <article className="producto revela" hidden={!visible}>
      {insignia && (
        <span className={`insignia${insignia.tipo === "temporada" ? " insignia--temporada" : ""}`}>
          {insignia.texto}
        </span>
      )}
      <VistaPrevia clave={producto.vistaPrevia} />
      <div className="producto__info">
        <h3>{producto.nombre}</h3>
        <p className="producto__desc">{producto.descripcionCorta}</p>
        <div className="producto__pie">
          {producto.desdeCentimos !== null && (
            <span className="precio">
              desde <strong>{formatearSolesCorto(producto.desdeCentimos)}</strong>
            </span>
          )}
          <button
            className="producto__abrir"
            type="button"
            aria-label={`Ver demo de ${producto.nombre}`}
            onClick={() => alAbrir(producto)}
          >
            Ver demo <Icono nombre="flecha" />
          </button>
        </div>
      </div>
    </article>
  );
}
