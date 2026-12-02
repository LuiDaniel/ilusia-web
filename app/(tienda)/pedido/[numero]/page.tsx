import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icono } from "../../../../componentes/comunes/Icono";
import { formatearFechaHoraLima } from "../../../../lib/fechas";
import { formatearSolesCorto } from "../../../../lib/formatos";
import {
  formatearNumeroPedido,
  formatearWhatsapp,
  leerNumeroPedido,
  mensajeComprobante,
  pagoVencido,
} from "../../../../lib/pedidos";
import { enlaceWhatsapp } from "../../../../lib/whatsapp";
import { obtenerPedidoComprador } from "../../../../servidor/pedidos/consultas";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
  // El token va en la dirección: que no viaje a otros sitios al tocar un enlace.
  referrer: "no-referrer",
};

type Parametros = {
  params: Promise<{ numero: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
};

const NOMBRES_METODO = { yape: "Yape", plin: "Plin" } as const;

/** «Paga con Yape» y estado del pedido (docs/flujo-de-compra.md §3.2). Requiere el token. */
export default async function PaginaPedido({ params, searchParams }: Parametros) {
  const numero = leerNumeroPedido((await params).numero);
  const { t } = await searchParams;
  if (numero === null || typeof t !== "string") notFound();

  const pedido = await obtenerPedidoComprador(numero, t);
  if (!pedido) notFound();

  const vencido = pagoVencido(pedido, Date.now());
  const estado = vencido ? "cancelado" : pedido.estado;
  const mensaje = mensajeComprobante(pedido);

  return (
    <main id="contenido" className="pedido">
      <div className="contenedor pedido__caja">
        <p className="etiqueta">Pedido {formatearNumeroPedido(pedido.numero)}</p>

        {estado === "pendiente_pago" && (
          <>
            <h1>Paga {formatearSolesCorto(pedido.totalCentimos)} y lo preparamos</h1>
            <p className="pedido__resumen">
              {pedido.producto} · plan {pedido.nivel}
            </p>

            {pedido.pagos.length > 0 ? (
              <ol className="pedido__pasos">
                <li>
                  <strong>Paga con</strong>
                  <ul className="pedido__metodos">
                    {pedido.pagos.map((p) => (
                      <li key={p.metodo} className="pedido__metodo">
                        <span>{NOMBRES_METODO[p.metodo]}</span>
                        <strong className="pedido__numero">
                          {formatearWhatsapp(`51${p.numero}`)}
                        </strong>
                        <small>a nombre de {p.titular}</small>
                      </li>
                    ))}
                  </ul>
                </li>
                <li>
                  <strong>Envíanos la captura</strong> por WhatsApp con el botón de abajo. El
                  mensaje ya va escrito.
                </li>
                <li>
                  <strong>Te mandamos tu link</strong> para personalizarlo, apenas confirmemos el
                  pago.
                </li>
              </ol>
            ) : (
              <p>Te escribimos por WhatsApp con los datos para pagar.</p>
            )}

            <a
              className="btn"
              href={enlaceWhatsapp(pedido.whatsappTienda, mensaje)}
              target="_blank"
              rel="noopener"
            >
              <Icono nombre="chat" />
              Enviar comprobante por WhatsApp
            </a>
            <p className="pedido__nota">
              Tienes hasta el {formatearFechaHoraLima(pedido.vencePagoEnMs)} para pagar. Guarda esta
              página: con ella puedes volver a ver tu pedido.
            </p>
          </>
        )}

        {estado === "pagado" && (
          <>
            <h1>¡Pago confirmado! 🎈</h1>
            <p>
              Te enviamos por WhatsApp el link para personalizar tu {pedido.producto}. Si no lo ves,
              escríbenos con tu número de pedido.
            </p>
          </>
        )}

        {estado === "publicado" && (
          <>
            <h1>Tu detalle ya está listo 💌</h1>
            <p>Puedes editarlo cuando quieras con el link que te enviamos por WhatsApp.</p>
          </>
        )}

        {(estado === "cancelado" || estado === "reembolsado") && (
          <>
            <h1>Este pedido ya no está activo</h1>
            <p>
              {vencido
                ? "Pasó el tiempo para pagarlo. Si igual lo quieres, haz un pedido nuevo o escríbenos."
                : "Si tienes dudas, escríbenos por WhatsApp con tu número de pedido."}
            </p>
            <a className="btn-sec" href="/#detalles">
              Ver los detalles
            </a>
          </>
        )}
      </div>
    </main>
  );
}
