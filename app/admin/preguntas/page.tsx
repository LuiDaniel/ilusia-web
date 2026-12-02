import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { CampoArea } from "../../../componentes/admin/CampoArea";
import { CampoCasilla } from "../../../componentes/admin/CampoCasilla";
import { CampoTexto } from "../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { FormularioAdmin } from "../../../componentes/admin/FormularioAdmin";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import {
  actualizarPregunta,
  alternarPregunta,
  crearPregunta,
  moverPregunta,
} from "../../../servidor/preguntas/acciones";
import { listarPreguntasAdmin } from "../../../servidor/preguntas/consultasAdmin";
import { MAXIMO_PREGUNTA, MAXIMO_RESPUESTA } from "../../../servidor/preguntas/esquemas";

export const metadata = { title: "Preguntas frecuentes" };

type Parametros = { searchParams: Promise<{ ok?: string; error?: string }> };

/** Preguntas frecuentes de la tienda: crear, editar, ordenar y encender o apagar. */
export default async function PreguntasAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("preguntas");
  const { ok, error } = await searchParams;
  const preguntas = await listarPreguntasAdmin();

  return (
    <>
      <EncabezadoAdmin
        titulo="Preguntas frecuentes"
        descripcion="Aparecen en el acordeón de la tienda. La primera se muestra abierta."
      />
      <AvisoPagina ok={ok} error={error} />

      <section className="tarjeta-admin" aria-labelledby="titulo-nueva">
        <h2 id="titulo-nueva">Nueva pregunta</h2>
        <FormularioAdmin accion={crearPregunta} etiquetaBoton="Crear pregunta">
          <CampoTexto nombre="pregunta" etiqueta="Pregunta" maximo={MAXIMO_PREGUNTA} requerido />
          <CampoArea
            nombre="respuesta"
            etiqueta="Respuesta"
            maximo={MAXIMO_RESPUESTA}
            filas={3}
            requerido
          />
          <CampoCasilla nombre="activa" etiqueta="Visible en la tienda" inicial />
        </FormularioAdmin>
      </section>

      {preguntas.length === 0 && <p>Todavía no hay preguntas. Crea la primera arriba.</p>}

      {preguntas.map((p, indice) => (
        <section className="tarjeta-admin" key={p.id} aria-label={`Pregunta ${p.pregunta}`}>
          <div className="admin__encabezado">
            <span className={`estado estado--${p.activa ? "activo" : "apagado"}`}>
              {p.activa ? "Visible" : "Oculta"}
            </span>
            <div className="tabla__acciones">
              <form action={moverPregunta}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="direccion" value="subir" />
                <button className="btn-tabla" type="submit" disabled={indice === 0}>
                  ↑ Subir
                </button>
              </form>
              <form action={moverPregunta}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="direccion" value="bajar" />
                <button
                  className="btn-tabla"
                  type="submit"
                  disabled={indice === preguntas.length - 1}
                >
                  ↓ Bajar
                </button>
              </form>
              <form action={alternarPregunta}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn-tabla" type="submit">
                  {p.activa ? "Ocultar" : "Mostrar"}
                </button>
              </form>
            </div>
          </div>
          <FormularioAdmin accion={actualizarPregunta}>
            <input type="hidden" name="id" value={p.id} />
            <CampoTexto
              nombre="pregunta"
              etiqueta="Pregunta"
              inicial={p.pregunta}
              maximo={MAXIMO_PREGUNTA}
              requerido
            />
            <CampoArea
              nombre="respuesta"
              etiqueta="Respuesta"
              inicial={p.respuesta}
              maximo={MAXIMO_RESPUESTA}
              filas={3}
              requerido
            />
            <CampoCasilla nombre="activa" etiqueta="Visible en la tienda" inicial={p.activa} />
          </FormularioAdmin>
        </section>
      ))}
    </>
  );
}
