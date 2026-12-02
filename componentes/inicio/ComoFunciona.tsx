import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { Icono } from "../comunes/Icono";

/** "Listo en tres pasos", unidos por el hilo ondulado del globo (solo en escritorio). */
export function ComoFunciona({ pasos }: { pasos: ContenidoTienda["inicio.pasos"] }) {
  return (
    <section className="seccion seccion--continua" id="como-funciona" aria-labelledby="titulo-como">
      <div className="contenedor">
        <div className="encabezado">
          <p className="etiqueta">Cómo funciona</p>
          <h2 id="titulo-como">Listo en tres pasos</h2>
        </div>
        <div className="pasos-envoltura">
          <svg
            className="pasos__hilo"
            viewBox="0 0 1000 40"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M0 20C80 0 160 40 250 20S420 0 500 20 670 40 750 20 920 0 1000 20" />
          </svg>
          <ol className="pasos">
            {pasos.items.map((paso, indice) => (
              <li className="paso revela" key={paso.titulo}>
                <span className="paso__numero" aria-hidden="true">
                  <Icono nombre={paso.icono} />
                </span>
                <h3>
                  <span>{indice + 1}</span>
                  {paso.titulo}
                </h3>
                <p>{paso.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
