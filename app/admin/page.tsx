import Link from "next/link";
import { EncabezadoAdmin } from "../../componentes/admin/EncabezadoAdmin";
import { formatearFechaHoraLima } from "../../lib/fechas";
import { formatearSolesCorto } from "../../lib/formatos";
import { puede } from "../../lib/permisos";
import { listarActividadReciente, obtenerResumen } from "../../servidor/admin/resumen";
import { exigirModuloEnPagina } from "../../servidor/auth/pagina";
import { contarPorConfirmar } from "../../servidor/pedidos/consultasAdmin";
import { obtenerVentas } from "../../servidor/pedidos/ventas";

export const metadata = { title: "Resumen" };

/** Inicio del panel: ventas (solo para quien ve pedidos), contadores de la tienda y actividad. */
export default async function ResumenAdmin() {
  const administrador = await exigirModuloEnPagina("resumen");
  const resumen = await obtenerResumen();
  const verActividad = puede(administrador.rol, "actividad");
  const actividad = verActividad ? await listarActividadReciente() : [];
  const verVentas = puede(administrador.rol, "pedidos");
  const [ventas, porConfirmar] = verVentas
    ? await Promise.all([obtenerVentas(Date.now()), contarPorConfirmar()])
    : [null, 0];

  return (
    <>
      <EncabezadoAdmin
        titulo="Resumen"
        descripcion="Lo que hay en la tienda hoy. Los cambios que hagas aquí se ven en la tienda en segundos."
      />

      {ventas && (
        <>
          <section className="resumen" aria-label="Ventas">
            <Link className="resumen__dato" href="/admin/pedidos?estado=pendiente_pago">
              <strong>{porConfirmar}</strong>
              <span>Pedidos por confirmar pago</span>
            </Link>
            <div className="resumen__dato">
              <strong>{formatearSolesCorto(ventas.hoy.totalCentimos)}</strong>
              <span>
                Vendido hoy · {ventas.hoy.pedidos} {ventas.hoy.pedidos === 1 ? "pedido" : "pedidos"}
              </span>
            </div>
            <div className="resumen__dato">
              <strong>{formatearSolesCorto(ventas.semana.totalCentimos)}</strong>
              <span>
                Esta semana · {ventas.semana.pedidos}{" "}
                {ventas.semana.pedidos === 1 ? "pedido" : "pedidos"}
              </span>
            </div>
            <div className="resumen__dato">
              <strong>{formatearSolesCorto(ventas.mes.totalCentimos)}</strong>
              <span>
                Este mes · {ventas.mes.pedidos} {ventas.mes.pedidos === 1 ? "pedido" : "pedidos"}
              </span>
            </div>
          </section>
          {ventas.masVendidos.length > 0 && (
            <section className="tarjeta-admin" aria-labelledby="titulo-mas-vendidos">
              <h2 id="titulo-mas-vendidos">Lo más vendido este mes</h2>
              <ol className="lista-simple">
                {ventas.masVendidos.map((v) => (
                  <li key={v.producto}>
                    <strong>{v.producto}</strong> · {v.pedidos}{" "}
                    {v.pedidos === 1 ? "pedido" : "pedidos"}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}

      <section className="resumen" aria-label="Contadores">
        <Link className="resumen__dato" href="/admin/productos?estado=activo">
          <strong>{resumen.productosActivos}</strong>
          <span>Productos activos en la tienda</span>
        </Link>
        <Link className="resumen__dato" href="/admin/productos?estado=borrador">
          <strong>{resumen.productosBorrador}</strong>
          <span>Productos en borrador</span>
        </Link>
        <Link className="resumen__dato" href="/admin/campanas">
          <strong>{resumen.campanasActivas}</strong>
          <span>Campañas encendidas</span>
        </Link>
        <Link className="resumen__dato" href="/admin/anuncios">
          <strong>{resumen.anunciosEncendidos}</strong>
          <span>Anuncios encendidos</span>
        </Link>
        <Link className="resumen__dato" href="/admin/preguntas">
          <strong>{resumen.preguntasActivas}</strong>
          <span>Preguntas frecuentes visibles</span>
        </Link>
      </section>

      {verActividad && (
        <section className="tarjeta-admin" aria-labelledby="titulo-actividad">
          <h2 id="titulo-actividad">Actividad reciente</h2>
          {actividad.length === 0 ? (
            <p>Todavía no hay cambios registrados.</p>
          ) : (
            <ul className="lista-simple">
              {actividad.map((a) => (
                <li key={a.id}>
                  <strong>{a.accion}</strong> · {a.actor} · {formatearFechaHoraLima(a.creadoEnMs)}
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/actividad">Ver toda la actividad →</Link>
        </section>
      )}
    </>
  );
}
