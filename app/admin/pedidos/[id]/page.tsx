import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoPagina } from "../../../../componentes/admin/AvisoPagina";
import { CampoArea } from "../../../../componentes/admin/CampoArea";
import { CampoSelect } from "../../../../componentes/admin/CampoSelect";
import { CampoTexto } from "../../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { FormularioAdmin } from "../../../../componentes/admin/FormularioAdmin";
import { FormularioConEnlace } from "../../../../componentes/admin/pedidos/FormularioConEnlace";
import { esClienteBorrado } from "../../../../lib/clientes";
import { centimosASolesCampo } from "../../../../lib/dinero";
import { formatearFechaHoraLima, formatearFechaLima } from "../../../../lib/fechas";
import { formatearSolesCorto } from "../../../../lib/formatos";
import {
  formatearNumeroPedido,
  formatearWhatsapp,
  METODOS_MANUALES,
  NOMBRES_ESTADO_PEDIDO,
  NOMBRES_METODO,
  pagoVencido,
  puede,
} from "../../../../lib/pedidos";
import { enlaceWhatsapp } from "../../../../lib/whatsapp";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import {
  cancelarPedido,
  confirmarPago,
  guardarNotasPedido,
  reembolsarPedido,
  regenerarLinkEdicion,
} from "../../../../servidor/pedidos/acciones";
import { obtenerPedidoAdmin } from "../../../../servidor/pedidos/consultasAdmin";
import { MAXIMO_NOTAS, MAXIMO_REFERENCIA } from "../../../../servidor/pedidos/esquemas";

export const metadata = { title: "Pedido" };

type Parametros = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

const NOMBRES_REGALO: Record<string, string> = {
  borrador: "Sin publicar (el cliente lo está personalizando)",
  publicado: "Publicado",
  despublicado: "Despublicado",
  vencido: "Vencido",
};

/** Detalle de un pedido con sus acciones según el estado (docs/panel-admin.md §9.3). */
export default async function PedidoAdmin({ params, searchParams }: Parametros) {
  await exigirModuloEnPagina("pedidos");
  const { id } = await params;
  const { ok, error } = await searchParams;
  const p = await obtenerPedidoAdmin(id);
  if (!p) notFound();

  const vencido = pagoVencido(p, Date.now());
  const titulo = formatearNumeroPedido(p.numero);

  return (
    <>
      <EncabezadoAdmin
        titulo={`Pedido ${titulo}`}
        descripcion={`${p.producto} · plan ${p.nivel} · ${formatearSolesCorto(p.totalCentimos)}`}
        acciones={
          <Link className="btn-tabla" href="/admin/pedidos">
            ← Todos los pedidos
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />

      <section className="tarjeta-admin" aria-labelledby="titulo-datos">
        <h2 id="titulo-datos">Datos</h2>
        <dl className="datos">
          <dt>Estado</dt>
          <dd>
            <span className={`estado estado--${vencido ? "vencido" : p.estado}`}>
              {vencido ? "Venció sin pagar" : NOMBRES_ESTADO_PEDIDO[p.estado]}
            </span>
          </dd>
          <dt>Cliente</dt>
          <dd>
            {esClienteBorrado(p.whatsapp) ? (
              // Datos borrados a pedido del cliente: no hay a quién escribir.
              p.cliente
            ) : (
              <>
                {p.cliente} ·{" "}
                <a
                  href={enlaceWhatsapp(
                    p.whatsapp,
                    `Hola ${p.cliente}, te escribe Ilusia sobre tu pedido ${titulo}.`,
                  )}
                  target="_blank"
                  rel="noopener"
                >
                  WhatsApp {formatearWhatsapp(p.whatsapp)}
                </a>
              </>
            )}
          </dd>
          <dt>Para</dt>
          <dd>{p.nombrePara ?? "—"}</dd>
          <dt>Creado</dt>
          <dd>{formatearFechaHoraLima(p.creadoEnMs)}</dd>
          {p.estado === "pendiente_pago" && (
            <>
              <dt>Vence el pago</dt>
              <dd>{formatearFechaHoraLima(p.vencePagoEnMs)}</dd>
            </>
          )}
          {p.pagadoEnMs !== null && (
            <>
              <dt>Pagado</dt>
              <dd>{formatearFechaHoraLima(p.pagadoEnMs)}</dd>
            </>
          )}
          {p.canceladoEnMs !== null && (
            <>
              <dt>Cancelado</dt>
              <dd>{formatearFechaHoraLima(p.canceladoEnMs)}</dd>
            </>
          )}
          {p.regalo && (
            <>
              <dt>Regalo</dt>
              <dd>
                {NOMBRES_REGALO[p.regalo.estado] ?? p.regalo.estado}
                {p.regalo.estado === "publicado" && (
                  <>
                    {" · "}
                    <a href={`/para/${p.regalo.codigo}`} target="_blank" rel="noopener">
                      Ver como lo ve quien lo recibe
                    </a>
                    {` · abierto ${p.regalo.vecesAbierto} ${p.regalo.vecesAbierto === 1 ? "vez" : "veces"}`}
                    {p.regalo.venceEnMs !== null &&
                      ` · vence el ${formatearFechaLima(p.regalo.venceEnMs)}`}
                  </>
                )}
              </dd>
            </>
          )}
        </dl>
      </section>

      {puede(p.estado, "confirmar_pago") && (
        <section className="tarjeta-admin" aria-labelledby="titulo-confirmar">
          <h2 id="titulo-confirmar">Confirmar pago</h2>
          <p className="formulario__nota">
            Revisa el pago en tu app antes de confirmar. Al confirmar se crea el link para que el
            cliente personalice su detalle.
          </p>
          <FormularioConEnlace accion={confirmarPago} etiquetaBoton="Confirmar pago">
            <input type="hidden" name="id" value={p.id} />
            <div className="formulario__rejilla formulario__rejilla--2">
              <CampoSelect
                nombre="metodo"
                etiqueta="Pagó con"
                opciones={METODOS_MANUALES.map((m) => ({ valor: m, texto: NOMBRES_METODO[m] }))}
                inicial="yape"
              />
              <CampoTexto
                nombre="monto"
                etiqueta="Monto recibido (S/)"
                inicial={centimosASolesCampo(p.totalCentimos)}
                maximo={10}
                requerido
              />
            </div>
            <CampoTexto
              nombre="referencia"
              etiqueta="N.º de operación"
              maximo={MAXIMO_REFERENCIA}
              ayuda="El que aparece en el comprobante. No se puede registrar dos veces."
              requerido
            />
          </FormularioConEnlace>
        </section>
      )}

      {(p.estado === "pagado" || p.estado === "publicado") && (
        <section className="tarjeta-admin" aria-labelledby="titulo-link">
          <h2 id="titulo-link">Link de edición</h2>
          <p className="formulario__nota">
            Por seguridad el link no se guarda: si el cliente lo perdió, genera uno nuevo y
            envíaselo. El anterior deja de funcionar.
          </p>
          <FormularioConEnlace
            accion={regenerarLinkEdicion}
            etiquetaBoton="Generar link nuevo"
            etiquetaPendiente="Generando…"
          >
            <input type="hidden" name="id" value={p.id} />
          </FormularioConEnlace>
        </section>
      )}

      <section className="tarjeta-admin" aria-labelledby="titulo-pagos">
        <h2 id="titulo-pagos">Pagos</h2>
        {p.pagos.length === 0 ? (
          <p>Todavía no hay pagos registrados.</p>
        ) : (
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Método</th>
                  <th scope="col" className="num">
                    Monto
                  </th>
                  <th scope="col">N.º de operación</th>
                  <th scope="col">Registró</th>
                </tr>
              </thead>
              <tbody>
                {p.pagos.map((g) => (
                  <tr key={g.id}>
                    <td>{formatearFechaHoraLima(g.creadoEnMs)}</td>
                    <td>{NOMBRES_METODO[g.metodo as keyof typeof NOMBRES_METODO] ?? g.metodo}</td>
                    <td className="num">{formatearSolesCorto(g.montoCentimos)}</td>
                    <td>{g.referencia ?? "—"}</td>
                    <td>{g.registradoPor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta-admin" aria-labelledby="titulo-notas">
        <h2 id="titulo-notas">Notas internas</h2>
        <FormularioAdmin accion={guardarNotasPedido} etiquetaBoton="Guardar notas">
          <input type="hidden" name="id" value={p.id} />
          <CampoArea
            nombre="notas"
            etiqueta="Solo las ve el equipo"
            inicial={p.notasInternas ?? ""}
            maximo={MAXIMO_NOTAS}
            filas={4}
          />
        </FormularioAdmin>
      </section>

      {puede(p.estado, "cancelar") && (
        <section className="tarjeta-admin" aria-labelledby="titulo-cancelar">
          <h2 id="titulo-cancelar">Cancelar pedido</h2>
          <FormularioAdmin
            accion={cancelarPedido}
            etiquetaBoton="Cancelar pedido"
            etiquetaPendiente="Cancelando…"
          >
            <input type="hidden" name="id" value={p.id} />
            <CampoTexto
              nombre="motivo"
              etiqueta="Motivo"
              maximo={200}
              placeholder="No pagó / pidió cancelar"
              requerido
            />
          </FormularioAdmin>
        </section>
      )}

      {puede(p.estado, "reembolsar") && (
        <section className="tarjeta-admin" aria-labelledby="titulo-reembolso">
          <h2 id="titulo-reembolso">Marcar como reembolsado</h2>
          <p className="formulario__nota">
            Solo regístralo después de devolver el dinero. El regalo deja de verse y el link de
            edición deja de funcionar.
          </p>
          <FormularioAdmin
            accion={reembolsarPedido}
            etiquetaBoton="Marcar reembolsado"
            etiquetaPendiente="Guardando…"
          >
            <input type="hidden" name="id" value={p.id} />
            <CampoTexto nombre="motivo" etiqueta="Motivo" maximo={200} requerido />
          </FormularioAdmin>
        </section>
      )}
    </>
  );
}
