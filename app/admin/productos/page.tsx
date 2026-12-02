import Link from "next/link";
import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { BotonConfirmar } from "../../../componentes/admin/BotonConfirmar";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { Paginador } from "../../../componentes/admin/Paginador";
import { ETIQUETAS_ESTADO, OPCIONES_ESTADO } from "../../../componentes/admin/productos/opciones";
import { formatearSolesCorto } from "../../../lib/formatos";
import { leerPagina } from "../../../lib/paginacion";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { archivarProducto, moverProducto } from "../../../servidor/productos/acciones";
import { listarProductosAdmin } from "../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Productos" };

type Parametros = {
  searchParams: Promise<{
    ok?: string;
    error?: string;
    estado?: string;
    q?: string;
    pagina?: string;
  }>;
};

/** Lista de productos con filtros (estado y búsqueda) guardados en la URL. */
export default async function ProductosAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("productos");
  const { ok, error, estado, q, pagina } = await searchParams;
  const { filas, pagina: datosPagina } = await listarProductosAdmin({
    estado,
    busqueda: q,
    pagina: leerPagina(pagina),
  });

  const hayFiltros = Boolean(estado || q);
  const parametros: Record<string, string> = {};
  if (estado) parametros.estado = estado;
  if (q) parametros.q = q;

  return (
    <>
      <EncabezadoAdmin
        titulo="Productos"
        descripcion="Lo que se vende en la tienda. Solo los productos activos se ven; el orden de aquí es el del catálogo."
        acciones={
          <Link className="btn" href="/admin/productos/nuevo">
            + Nuevo producto
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />

      <form className="filtros" method="get" action="/admin/productos">
        <div className="campo-admin">
          <label htmlFor="filtro-q">Buscar</label>
          <input
            id="filtro-q"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="Nombre o enlace"
          />
        </div>
        <div className="campo-admin">
          <label htmlFor="filtro-estado">Estado</label>
          <select id="filtro-estado" name="estado" defaultValue={estado ?? ""}>
            <option value="">Todos (menos archivados)</option>
            {OPCIONES_ESTADO.map((o) => (
              <option key={o.valor} value={o.valor}>
                {ETIQUETAS_ESTADO[o.valor]}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-sec" type="submit">
          Filtrar
        </button>
        {hayFiltros && (
          <Link className="btn-tabla" href="/admin/productos">
            Quitar filtros
          </Link>
        )}
      </form>

      {filas.length === 0 ? (
        hayFiltros ? (
          <EstadoVacio
            titulo="Ningún producto coincide"
            texto="Prueba con otra búsqueda o quita los filtros."
          />
        ) : (
          <EstadoVacio
            titulo="Todavía no hay productos"
            texto="Cada producto es un detalle del catálogo (una plantilla con su precio y descripción). Crea el primero."
            accion={
              <Link className="btn" href="/admin/productos/nuevo">
                + Nuevo producto
              </Link>
            }
          />
        )
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">
                  Básico
                </th>
                <th scope="col" className="num">
                  Plus
                </th>
                <th scope="col" className="num">
                  Ventas 30 d
                </th>
                <th scope="col">
                  <span className="oculto">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((p, indice) => (
                <tr key={p.id}>
                  <td>
                    <div className="celda-vista">
                      <Link href={`/admin/productos/${p.id}`}>{p.nombre}</Link>
                      <small>
                        /p/{p.slug} · demo «{p.vistaPrevia}»{p.destacado ? " · ★ destacado" : ""}
                      </small>
                    </div>
                  </td>
                  <td>
                    <span className={`estado estado--${p.estado}`}>
                      {ETIQUETAS_ESTADO[p.estado] ?? p.estado}
                    </span>
                  </td>
                  {(["basico", "plus"] as const).map((nivel) => {
                    const precio = p.precios[nivel];
                    return (
                      <td className="num" key={nivel}>
                        {precio ? (
                          <span title={precio.activo ? undefined : "No se ofrece"}>
                            {formatearSolesCorto(precio.centimos)}
                            {precio.activo ? "" : " (apagado)"}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    );
                  })}
                  <td className="num">{p.ventas30d}</td>
                  <td>
                    <div className="tabla__acciones">
                      <form action={moverProducto}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="direccion" value="subir" />
                        <button
                          className="btn-tabla"
                          type="submit"
                          aria-label={`Subir ${p.nombre}`}
                          disabled={indice === 0 && datosPagina.pagina === 1}
                        >
                          ↑
                        </button>
                      </form>
                      <form action={moverProducto}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="direccion" value="bajar" />
                        <button
                          className="btn-tabla"
                          type="submit"
                          aria-label={`Bajar ${p.nombre}`}
                        >
                          ↓
                        </button>
                      </form>
                      <Link className="btn-tabla" href={`/admin/productos/${p.id}`}>
                        Editar
                      </Link>
                      {p.estado !== "archivado" && (
                        <BotonConfirmar
                          accion={archivarProducto}
                          campos={{ id: p.id }}
                          texto="Archivar"
                          titulo={`¿Archivar «${p.nombre}»?`}
                          mensaje="Dejará de verse en la tienda. Podrás sacarlo del archivo después."
                          textoConfirmar="Sí, archivar"
                          peligro
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Paginador datos={datosPagina} ruta="/admin/productos" parametros={parametros} />
    </>
  );
}
