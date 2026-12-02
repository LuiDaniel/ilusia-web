import Link from "next/link";
import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { Paginador } from "../../../componentes/admin/Paginador";
import { formatearFechaHoraLima } from "../../../lib/fechas";
import { formatearSolesCorto } from "../../../lib/formatos";
import { leerPagina } from "../../../lib/paginacion";
import {
  ESTADOS_PEDIDO,
  formatearNumeroPedido,
  NOMBRES_ESTADO_PEDIDO,
  pagoVencido,
} from "../../../lib/pedidos";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { listarPedidosAdmin } from "../../../servidor/pedidos/consultasAdmin";

export const metadata = { title: "Pedidos" };

type Parametros = {
  searchParams: Promise<{
    ok?: string;
    error?: string;
    estado?: string;
    q?: string;
    cliente?: string;
    pagina?: string;
  }>;
};

/** Pedidos de la tienda, del más nuevo al más antiguo (docs/panel-admin.md §9.3, Pedidos). */
export default async function PedidosAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("pedidos");
  const { ok, error, estado, q, cliente, pagina } = await searchParams;
  const { filas, pagina: datosPagina } = await listarPedidosAdmin({
    estado,
    busqueda: q,
    cliente,
    pagina: leerPagina(pagina),
  });
  const ahora = Date.now();

  const hayFiltros = Boolean(estado || q || cliente);
  const parametros: Record<string, string> = {};
  if (estado) parametros.estado = estado;
  if (q) parametros.q = q;
  if (cliente) parametros.cliente = cliente;

  return (
    <>
      <EncabezadoAdmin
        titulo="Pedidos"
        descripcion="Confirma los pagos, envía los links y sigue cada pedido."
        acciones={
          <Link className="btn" href="/admin/pedidos/nuevo">
            + Pedido manual
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />

      <form className="filtros" method="get" action="/admin/pedidos">
        {cliente && <input type="hidden" name="cliente" value={cliente} />}
        <div className="campo-admin">
          <label htmlFor="filtro-q">Buscar</label>
          <input
            id="filtro-q"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="ILU-0042, nombre o WhatsApp"
          />
        </div>
        <div className="campo-admin">
          <label htmlFor="filtro-estado">Estado</label>
          <select id="filtro-estado" name="estado" defaultValue={estado ?? ""}>
            <option value="">Todos</option>
            {ESTADOS_PEDIDO.map((e) => (
              <option key={e} value={e}>
                {NOMBRES_ESTADO_PEDIDO[e]}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-sec" type="submit">
          Filtrar
        </button>
        {hayFiltros && (
          <Link className="btn-tabla" href="/admin/pedidos">
            Quitar filtros
          </Link>
        )}
      </form>

      {filas.length === 0 ? (
        hayFiltros ? (
          <EstadoVacio
            titulo="Ningún pedido coincide"
            texto="Prueba con otra búsqueda o quita los filtros."
          />
        ) : (
          <EstadoVacio
            titulo="Todavía no hay pedidos"
            texto="Aquí aparecen los pedidos de la tienda. Si una venta llega directo por WhatsApp, créala a mano."
            accion={
              <Link className="btn" href="/admin/pedidos/nuevo">
                + Pedido manual
              </Link>
            }
          />
        )
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Estado</th>
                <th scope="col">Cliente</th>
                <th scope="col">Detalle</th>
                <th scope="col" className="num">
                  Total
                </th>
                <th scope="col">Creado</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((p) => {
                const vencido = pagoVencido(p, ahora);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/admin/pedidos/${p.id}`}>{formatearNumeroPedido(p.numero)}</Link>
                    </td>
                    <td>
                      <span className={`estado estado--${vencido ? "vencido" : p.estado}`}>
                        {vencido ? "Venció sin pagar" : NOMBRES_ESTADO_PEDIDO[p.estado]}
                      </span>
                    </td>
                    <td>{p.cliente}</td>
                    <td>
                      {p.producto} · {p.nivel}
                    </td>
                    <td className="num">{formatearSolesCorto(p.totalCentimos)}</td>
                    <td>{formatearFechaHoraLima(p.creadoEnMs)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Paginador datos={datosPagina} ruta="/admin/pedidos" parametros={parametros} />
    </>
  );
}
