import Link from "next/link";
import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { NOMBRES_UBICACION } from "../../../componentes/admin/anuncios/FormularioAnuncio";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../componentes/admin/EstadoVacio";
import { estadoAnuncio } from "../../../lib/anuncios";
import { formatearFechaHoraLima } from "../../../lib/fechas";
import { alternarAnuncio } from "../../../servidor/anuncios/acciones";
import { listarAnunciosAdmin } from "../../../servidor/anuncios/consultasAdmin";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";

export const metadata = { title: "Anuncios" };

const ETIQUETAS_ESTADO = {
  vigente: "Vigente ahora",
  programado: "Programado",
  terminado: "Terminado",
  apagado: "Apagado",
};

type Parametros = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function AnunciosAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("anuncios");
  const { ok, error } = await searchParams;
  const anuncios = await listarAnunciosAdmin();
  const ahora = Date.now();

  return (
    <>
      <EncabezadoAdmin
        titulo="Anuncios"
        descripcion="Mensajes promocionales que se encienden y apagan solos según sus fechas."
        acciones={
          <Link className="btn" href="/admin/anuncios/nuevo">
            + Nuevo anuncio
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />

      {anuncios.length === 0 ? (
        <EstadoVacio
          titulo="Todavía no hay anuncios"
          texto="Un anuncio puede ser una franja arriba de toda la tienda («Envío inmediato por San Valentín»), una tarjeta bajo el hero o un mensaje en la ficha de un producto."
          accion={
            <Link className="btn" href="/admin/anuncios/nuevo">
              + Nuevo anuncio
            </Link>
          }
        />
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Anuncio</th>
                <th scope="col">Dónde</th>
                <th scope="col">Estado</th>
                <th scope="col">Fechas (hora de Lima)</th>
                <th scope="col" className="num">
                  Prioridad
                </th>
                <th scope="col">
                  <span className="oculto">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {anuncios.map((a) => {
                const estado = estadoAnuncio(
                  {
                    ubicacion: a.ubicacion,
                    activo: a.activo,
                    iniciaEnMs: a.iniciaEnMs,
                    terminaEnMs: a.terminaEnMs,
                    prioridad: a.prioridad,
                  },
                  ahora,
                );
                return (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/admin/anuncios/${a.id}`}>{a.titulo}</Link>
                    </td>
                    <td>{NOMBRES_UBICACION[a.ubicacion] ?? a.ubicacion}</td>
                    <td>
                      <span className={`estado estado--${estado}`}>{ETIQUETAS_ESTADO[estado]}</span>
                    </td>
                    <td>
                      {a.iniciaEnMs === null ? "Desde ya" : formatearFechaHoraLima(a.iniciaEnMs)}
                      {" → "}
                      {a.terminaEnMs === null ? "sin fin" : formatearFechaHoraLima(a.terminaEnMs)}
                    </td>
                    <td className="num">{a.prioridad}</td>
                    <td>
                      <div className="tabla__acciones">
                        <Link className="btn-tabla" href={`/admin/anuncios/${a.id}`}>
                          Editar
                        </Link>
                        <form action={alternarAnuncio}>
                          <input type="hidden" name="id" value={a.id} />
                          <button className="btn-tabla" type="submit">
                            {a.activo ? "Apagar" : "Encender"}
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
