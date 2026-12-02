import Link from "next/link";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { Paginador } from "../../../componentes/admin/Paginador";
import { formatearFechaLima } from "../../../lib/fechas";
import { formatearSolesCorto } from "../../../lib/formatos";
import { leerPagina } from "../../../lib/paginacion";
import { formatearWhatsapp } from "../../../lib/pedidos";
import { enlaceWhatsapp } from "../../../lib/whatsapp";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { listarClientes } from "../../../servidor/clientes/consultas";

export const metadata = { title: "Clientes" };

type Parametros = { searchParams: Promise<{ q?: string; pagina?: string }> };

/**
 * Quienes compraron (docs/panel-admin.md, Clientes). Se crean solos al pedir; el WhatsApp
 * identifica a cada uno. Solo lectura por ahora.
 */
export default async function ClientesAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("clientes");
  const { q, pagina } = await searchParams;
  const { filas, pagina: datosPagina } = await listarClientes({
    busqueda: q,
    pagina: leerPagina(pagina),
  });

  return (
    <>
      <EncabezadoAdmin
        titulo="Clientes"
        descripcion="Quienes te han pedido algo. Se agregan solos con cada pedido."
      />

      <form className="filtros" method="get" action="/admin/clientes">
        <div className="campo-admin">
          <label htmlFor="filtro-q">Buscar</label>
          <input
            id="filtro-q"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="Nombre o WhatsApp"
          />
        </div>
        <button className="btn-sec" type="submit">
          Buscar
        </button>
        {q && (
          <Link className="btn-tabla" href="/admin/clientes">
            Quitar búsqueda
          </Link>
        )}
      </form>

      {filas.length === 0 ? (
        q ? (
          <EstadoVacio titulo="Ningún cliente coincide" texto="Prueba con otro nombre o número." />
        ) : (
          <EstadoVacio
            titulo="Todavía no hay clientes"
            texto="Cada persona que hace un pedido aparece aquí."
          />
        )
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">WhatsApp</th>
                <th scope="col" className="num">
                  Pedidos
                </th>
                <th scope="col" className="num">
                  Comprado
                </th>
                <th scope="col">Último pedido</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/pedidos?cliente=${c.id}`}>{c.nombre}</Link>
                  </td>
                  <td>
                    <a
                      href={enlaceWhatsapp(c.whatsapp, `Hola ${c.nombre} 👋`)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {formatearWhatsapp(c.whatsapp)}
                    </a>
                  </td>
                  <td className="num">{c.pedidos}</td>
                  <td className="num">{formatearSolesCorto(c.compradoCentimos)}</td>
                  <td>{c.ultimoPedidoMs ? formatearFechaLima(c.ultimoPedidoMs) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginador datos={datosPagina} ruta="/admin/clientes" parametros={q ? { q } : {}} />
    </>
  );
}
