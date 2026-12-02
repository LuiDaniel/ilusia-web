import Link from "next/link";
import { EncabezadoAdmin } from "../../componentes/admin/EncabezadoAdmin";
import { formatearFechaHoraLima } from "../../lib/fechas";
import { puede } from "../../lib/permisos";
import { listarActividadReciente, obtenerResumen } from "../../servidor/admin/resumen";
import { exigirModuloEnPagina } from "../../servidor/auth/pagina";

export const metadata = { title: "Resumen" };

/** Inicio del panel. Las ventas, los pedidos y las métricas llegan en las fases 3 y 4. */
export default async function ResumenAdmin() {
  const administrador = await exigirModuloEnPagina("resumen");
  const resumen = await obtenerResumen();
  const verActividad = puede(administrador.rol, "actividad");
  const actividad = verActividad ? await listarActividadReciente() : [];

  return (
    <>
      <EncabezadoAdmin
        titulo="Resumen"
        descripcion="Lo que hay en la tienda hoy. Los cambios que hagas aquí se ven en la tienda en segundos."
      />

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
