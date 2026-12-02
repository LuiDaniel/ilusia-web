import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { enlaceWhatsapp, MENSAJE_VIP } from "../../lib/whatsapp";
import { Icono } from "../comunes/Icono";

const ESCENAS_EJEMPLO = [
  { numero: 1, titulo: "Cómo nos conocimos" },
  { numero: 2, titulo: "Nuestro primer viaje" },
  { numero: 3, titulo: "La pregunta" },
];

const PROCESO = [
  { titulo: "Nos cuentas tu historia", texto: "Fotos, fechas, canciones y recuerdos." },
  { titulo: "Te enviamos la propuesta", texto: "Idea, precio y fecha de entrega." },
  { titulo: "Lo creamos", texto: "Con una ronda de cambios incluida." },
  { titulo: "Lo sorprendes", texto: "Recibes tu link listo para enviar." },
];

/** "Tu historia, hecha película": bloque cinematográfico del servicio VIP. */
export function SeccionVip({
  titulo,
  bajada,
  numeroWhatsapp,
}: {
  titulo: ContenidoTienda["inicio.vip.titulo"];
  bajada: ContenidoTienda["inicio.vip.bajada"];
  numeroWhatsapp: string | null;
}) {
  return (
    <section className="seccion vip" id="vip" aria-labelledby="titulo-vip">
      <div className="contenedor">
        <div className="vip__cabeza revela">
          <p className="etiqueta">Servicio VIP</p>
          <h2 id="titulo-vip">{titulo.texto}</h2>
          <p className="vip__bajada">{bajada.texto}</p>
        </div>
        <div>
          <ul className="pelicula" aria-label="Ejemplo de escenas de un proyecto VIP">
            {ESCENAS_EJEMPLO.map((escena) => (
              <li key={escena.numero}>
                <figure className="cuadro">
                  <figcaption>
                    <small>Escena {escena.numero}</small>
                    <strong>{escena.titulo}</strong>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
          <p className="vip__nota">
            Ejemplo de estructura. Aquí irán proyectos reales, solo con permiso del cliente.
          </p>
        </div>
        <ol className="proceso">
          {PROCESO.map((paso) => (
            <li key={paso.titulo}>
              <strong>{paso.titulo}</strong>
              <span>{paso.texto}</span>
            </li>
          ))}
        </ol>
        <div>
          <a
            className="btn"
            href={enlaceWhatsapp(numeroWhatsapp, MENSAJE_VIP)}
            target="_blank"
            rel="noopener"
          >
            <Icono nombre="chat" />
            Cotizar mi VIP
          </a>
        </div>
      </div>
    </section>
  );
}
