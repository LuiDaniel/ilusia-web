import Link from "next/link";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { Paginador } from "../../../componentes/admin/Paginador";
import { formatearFechaHoraLima } from "../../../lib/fechas";
import { leerPagina } from "../../../lib/paginacion";
import { listarActividad } from "../../../servidor/actividad/consultasAdmin";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";

export const metadata = { title: "Actividad" };

type Parametros = {
  searchParams: Promise<{
    actor?: string;
    accion?: string;
    desde?: string;
    hasta?: string;
    pagina?: string;
  }>;
};

/** Registro de auditoría: quién cambió qué y cuándo, con el antes y el después. */
export default async function ActividadAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("actividad");
  const { actor, accion, desde, hasta, pagina } = await searchParams;
  const { filas, pagina: datosPagina } = await listarActividad({
    actor,
    accion,
    desde,
    hasta,
    pagina: leerPagina(pagina),
  });

  const hayFiltros = Boolean(actor || accion || desde || hasta);
  const parametros: Record<string, string> = {};
  if (actor) parametros.actor = actor;
  if (accion) parametros.accion = accion;
  if (desde) parametros.desde = desde;
  if (hasta) parametros.hasta = hasta;

  return (
    <>
      <EncabezadoAdmin
        titulo="Actividad"
        descripcion="Todo cambio hecho desde el panel queda registrado: quién, qué, cuándo, y los valores de antes y después. Solo lo ve el dueño."
      />

      <form className="filtros" method="get" action="/admin/actividad">
        <div className="campo-admin">
          <label htmlFor="f-actor">Persona</label>
          <input id="f-actor" name="actor" defaultValue={actor ?? ""} placeholder="correo" />
        </div>
        <div className="campo-admin">
          <label htmlFor="f-accion">Acción</label>
          <input id="f-accion" name="accion" defaultValue={accion ?? ""} placeholder="producto." />
        </div>
        <div className="campo-admin">
          <label htmlFor="f-desde">Desde</label>
          <input id="f-desde" name="desde" type="date" defaultValue={desde ?? ""} />
        </div>
        <div className="campo-admin">
          <label htmlFor="f-hasta">Hasta</label>
          <input id="f-hasta" name="hasta" type="date" defaultValue={hasta ?? ""} />
        </div>
        <button className="btn-sec" type="submit">
          Filtrar
        </button>
        {hayFiltros && (
          <Link className="btn-tabla" href="/admin/actividad">
            Quitar filtros
          </Link>
        )}
      </form>

      {filas.length === 0 ? (
        <EstadoVacio
          titulo={hayFiltros ? "Nada coincide con esos filtros" : "Todavía no hay actividad"}
          texto={
            hayFiltros
              ? "Prueba con otras fechas o quita los filtros."
              : "Cuando alguien cree o cambie algo desde el panel, aparecerá aquí."
          }
        />
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Cuándo (Lima)</th>
                <th scope="col">Quién</th>
                <th scope="col">Qué</th>
                <th scope="col">Cambios</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const campos = f.cambios ? Object.keys(f.cambios.despues) : [];
                return (
                  <tr key={f.id}>
                    <td>{formatearFechaHoraLima(f.creadoEnMs)}</td>
                    <td>{f.actor}</td>
                    <td>
                      <strong>{f.accion}</strong>
                      <br />
                      <small>
                        {f.entidad}
                        {f.entidadId ? ` · ${f.entidadId.slice(0, 8)}` : ""}
                      </small>
                    </td>
                    <td>
                      {f.cambios ? (
                        <details>
                          <summary>{campos.length > 0 ? campos.join(", ") : "Detalle"}</summary>
                          <pre className="registro-cambios">
                            {JSON.stringify(f.cambios, null, 2)}
                          </pre>
                        </details>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Paginador datos={datosPagina} ruta="/admin/actividad" parametros={parametros} />
    </>
  );
}
