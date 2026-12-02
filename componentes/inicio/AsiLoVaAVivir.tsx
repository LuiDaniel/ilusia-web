import { Icono } from "../comunes/Icono";
import { Nombre } from "../comunes/Nombre";
import { RamoFlores } from "../vistas-previas/RamoFlores";

/** "Así lo va a vivir": la experiencia de quien recibe el regalo, en un teléfono de 3 cuadros. */
export function AsiLoVaAVivir() {
  return (
    <section className="seccion vivir seccion--continua" aria-labelledby="titulo-vivir">
      <div className="contenedor">
        <div className="revela">
          <div className="encabezado">
            <p className="etiqueta">Del otro lado del link</p>
            <h2 id="titulo-vivir">Así lo va a vivir</h2>
          </div>
          <ol className="vivir__lista">
            <li>
              <b>1</b>
              <div>
                <strong>Le llega tu mensaje</strong>
                <span>Un link con su nombre, sin apps ni descargas.</span>
              </div>
            </li>
            <li>
              <b>2</b>
              <div>
                <strong>Toca para abrir</strong>
                <span>Sube el volumen: la sorpresa empieza con música.</span>
              </div>
            </li>
            <li>
              <b>3</b>
              <div>
                <strong>Aparece la magia</strong>
                <span>Su nombre, tu mensaje y la animación que elegiste.</span>
              </div>
            </li>
          </ol>
          <p className="vivir__aviso">
            <Icono nombre="ojo" />
            Con el plan Plus sabrás cuándo lo abrió por primera vez.
          </p>
        </div>

        <div
          className="telefono"
          role="img"
          aria-label="Animación: llega el mensaje, se toca para abrir y aparece el ramo con su nombre"
        >
          <div className="pantalla">
            <div className="marco marco--1">
              <div className="chat__cabeza">
                <span className="chat__avatar">L</span>
                <p>
                  Luis<small>en línea</small>
                </p>
              </div>
              <div className="chat__cuerpo">
                <div className="burbuja">
                  Te preparé algo. Ábrelo con volumen<time>9:12 p. m.</time>
                </div>
                <div className="burbuja burbuja--enlace">
                  <div className="vista">
                    Para <Nombre />
                  </div>
                  <p>Alguien preparó algo especial para ti</p>
                  <small>ilusia.pe/para/k7x2mq9f</small>
                </div>
              </div>
            </div>
            <div className="marco marco--2">
              <svg aria-hidden="true" focusable="false">
                <use href="#corazon" />
              </svg>
              <p className="escena__script">
                Para <Nombre />
              </p>
              <span className="toque">Toca para abrir</span>
              <small>Sube el volumen</small>
            </div>
            <div className="marco marco--3 escena escena--flores activa">
              <RamoFlores completo={false} />
              <p className="escena__script">
                Para <Nombre />
              </p>
              <p className="escena__nota">Cada día contigo florece algo nuevo</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
