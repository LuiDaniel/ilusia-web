import { Icono } from "../comunes/Icono";

/**
 * Pagos, privacidad y entrega. Sin testimonios ni cifras: solo se mostrarán cuando haya
 * reacciones reales con permiso y un número significativo de regalos abiertos.
 */
export function Confianza() {
  return (
    <section className="seccion" aria-labelledby="titulo-confianza">
      <div className="contenedor">
        <div className="encabezado">
          <p className="etiqueta">Compra tranquilo</p>
          <h2 id="titulo-confianza">Simple, seguro y privado</h2>
        </div>
        <div className="confianza">
          <article className="revela">
            <Icono nombre="billetera" />
            <h3>Pagas como siempre</h3>
            <p>Yapeas o plineas, nos envías tu comprobante y listo.</p>
            <div className="medios">
              <span>Yape</span>
              <span>Plin</span>
              <span>Transferencia</span>
            </div>
          </article>
          <article className="revela">
            <Icono nombre="candado" />
            <h3>Solo lo ve quien debe</h3>
            <p>
              Cada regalo tiene un link único. Con Plus, además, una pregunta secreta que solo
              ustedes saben.
            </p>
          </article>
          <article className="revela">
            <Icono nombre="reloj" />
            <h3>Listo en minutos</h3>
            <p>
              En cuanto confirmamos tu pago recibes tu link para personalizarlo. Puedes corregirlo
              cuando quieras.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
