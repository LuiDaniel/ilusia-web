import Link from "next/link";
import { formatearSolesCorto } from "../../lib/formatos";
import type { TarjetaProducto } from "../../servidor/tienda/vitrina";
import { VistaPrevia } from "../vistas-previas/VistaPrevia";

/** "También te puede gustar": enlaza a la ficha del otro producto. */
export function TarjetaRelacionada({ producto }: { producto: TarjetaProducto }) {
  return (
    <article className="producto">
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
          <Link className="producto__abrir" href={`/p/${producto.slug}`}>
            Ver detalle
          </Link>
        </div>
      </div>
    </article>
  );
}
