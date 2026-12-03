import Link from "next/link";
import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { BotonConfirmar } from "../../../componentes/admin/BotonConfirmar";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { Paginador } from "../../../componentes/admin/Paginador";
import { esClienteBorrado } from "../../../lib/clientes";
import { formatearFechaLima } from "../../../lib/fechas";
import { formatearSolesCorto } from "../../../lib/formatos";
import { leerPagina } from "../../../lib/paginacion";
import { formatearWhatsapp } from "../../../lib/pedidos";
import { enlaceWhatsapp } from "../../../lib/whatsapp";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { borrarCliente } from "../../../servidor/clientes/acciones";
import { listarClientes } from "../../../servidor/clientes/consultas";

export const metadata = { title: "Clientes" };

type Parametros = {
  searchParams: Promise<{ q?: string; pagina?: string; ok?: string; error?: string }>;
};

/**
 * Quienes compraron (docs/panel-admin.md, Clientes). Se crean solos al pedir; el WhatsApp
 * identifica a cada uno. El dueño puede borrar los datos personales de un cliente que lo pida
 * (Ley 29733): se anonimizan, ver servidor/clientes/borrar.ts.
 */
export default async function ClientesAdmin({ searchParams }: Parametros) {
  const admin = await exigirModuloEnPagina("clientes");
  const esDueno = admin.rol === "dueno";
  const { q, pagina, ok, error } = await searchParams;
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
      <AvisoPagina ok={ok} error={error} />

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
                {esDueno && (
                  <th scope="col">
                    <span className="oculto">Acciones</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filas.map((c) => {
                const borrado = esClienteBorrado(c.whatsapp);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/pedidos?cliente=${c.id}`}>{c.nombre}</Link>
                    </td>
                    <td>
                      {borrado ? (
                        "—"
                      ) : (
                        <a
                          href={enlaceWhatsapp(c.whatsapp, `Hola ${c.nombre} 👋`)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {formatearWhatsapp(c.whatsapp)}
                        </a>
                      )}
                    </td>
                    <td className="num">{c.pedidos}</td>
                    <td className="num">{formatearSolesCorto(c.compradoCentimos)}</td>
                    <td>{c.ultimoPedidoMs ? formatearFechaLima(c.ultimoPedidoMs) : "—"}</td>
                    {esDueno && (
                      <td>
                        {!borrado && (
                          <BotonConfirmar
                            accion={borrarCliente}
                            campos={{ id: c.id }}
                            texto="Borrar datos"
                            titulo={`¿Borrar los datos de ${c.nombre}?`}
                            mensaje="Se borran su nombre, WhatsApp, notas y lo que escribió en sus regalos, con sus fotos. Sus regalos dejan de verse y sus links dejan de funcionar. Los montos de sus pedidos se conservan para las cuentas. No se puede deshacer."
                            textoConfirmar="Sí, borrar sus datos"
                            peligro
                          />
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Paginador datos={datosPagina} ruta="/admin/clientes" parametros={q ? { q } : {}} />
    </>
  );
}
