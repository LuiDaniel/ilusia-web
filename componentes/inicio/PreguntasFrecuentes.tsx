import type { PreguntaTienda } from "../../servidor/preguntas/consultas";
import { Icono } from "../comunes/Icono";

/** Acordeón con `<details>` nativo; la primera pregunta empieza abierta. */
export function PreguntasFrecuentes({ preguntas }: { preguntas: PreguntaTienda[] }) {
  if (preguntas.length === 0) return null;

  return (
    <section
      className="seccion preguntas seccion--continua"
      id="preguntas"
      aria-labelledby="titulo-preguntas"
    >
      <div className="contenedor">
        <div className="encabezado">
          <p className="etiqueta">Preguntas frecuentes</p>
          <h2 id="titulo-preguntas">Lo que todos preguntan</h2>
          <p>¿Te queda otra duda? Escríbenos por WhatsApp y te respondemos.</p>
        </div>
        <div className="acordeon">
          {preguntas.map((p, indice) => (
            <details key={p.id} open={indice === 0}>
              <summary>
                {p.pregunta} <Icono nombre="mas" />
              </summary>
              <p>{p.respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
