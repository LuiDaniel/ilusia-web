import Link from "next/link";
import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { formatearFechaLima } from "../../../lib/fechas";
import { campanaVisible, diasHasta } from "../../../lib/temporada";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { alternarCampana, duplicarCampana } from "../../../servidor/campanas/acciones";
import { listarCampanasAdmin } from "../../../servidor/campanas/consultasAdmin";

export const metadata = { title: "Campañas" };

type Parametros = { searchParams: Promise<{ ok?: string; error?: string }> };

/** Estado de una campaña para mostrarlo en el panel. */
function estadoCampana(
  c: { activa: boolean; fechaEventoMs: number; mostrarDesdeMs: number },
  ahora: number,
): { clave: string; texto: string } {
  if (!c.activa) return { clave: "apagado", texto: "Apagada" };
  if (campanaVisible({ nombre: "", ...c }, ahora))
    return { clave: "vigente", texto: "Visible ahora" };
  return diasHasta(c.fechaEventoMs, ahora) < 0
    ? { clave: "terminado", texto: "Pasada" }
    : { clave: "programado", texto: "Programada" };
}

export default async function CampanasAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("campanas");
  const { ok, error } = await searchParams;
  const campanas = await listarCampanasAdmin();
  const ahora = Date.now();

  return (
    <>
      <EncabezadoAdmin
        titulo="Campañas"
        descripcion="Fechas especiales con cuenta regresiva (San Valentín, Día de la Madre…). El banner aparece solo y desaparece al día siguiente."
        acciones={
          <Link className="btn" href="/admin/campanas/nueva">
            + Nueva campaña
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />

      {campanas.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay campañas"
          texto="Una campaña es una fecha fuerte del año con su banner y los productos que se destacan."
          accion={
            <Link className="btn" href="/admin/campanas/nueva">
              + Nueva campaña
            </Link>
          }
        />
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Campaña</th>
                <th scope="col">Fiesta</th>
                <th scope="col">Banner desde</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">
                  Productos
                </th>
                <th scope="col">
                  <span className="oculto">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {campanas.map((c) => {
                const estado = estadoCampana(c, ahora);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/campanas/${c.id}`}>{c.nombre}</Link>
                    </td>
                    <td>{formatearFechaLima(c.fechaEventoMs)}</td>
                    <td>{formatearFechaLima(c.mostrarDesdeMs)}</td>
                    <td>
                      <span className={`estado estado--${estado.clave}`}>{estado.texto}</span>
                    </td>
                    <td className="num">{c.productos.length}</td>
                    <td>
                      <div className="tabla__acciones">
                        <Link className="btn-tabla" href={`/admin/campanas/${c.id}`}>
                          Editar
                        </Link>
                        <form action={alternarCampana}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="btn-tabla" type="submit">
                            {c.activa ? "Apagar" : "Encender"}
                          </button>
                        </form>
                        <form action={duplicarCampana}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="btn-tabla" type="submit">
                            Duplicar para el año siguiente
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
