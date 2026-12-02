"use server";

import { eq } from "drizzle-orm";
import { clientes, pagos, pedidos, productos, regalos } from "../../db/esquema";
import { generarCodigoRegalo, generarToken } from "../../lib/codigos";
import { formatearSolesCorto } from "../../lib/formatos";
import { hashToken } from "../../lib/hash";
import {
  type EstadoPedido,
  formatearNumeroPedido,
  mensajeLinkEdicion,
  puede,
} from "../../lib/pedidos";
import { enlaceWhatsapp } from "../../lib/whatsapp";
import type { Administrador } from "../auth/access";
import { correrAccion, esChoqueUnico, validar } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { urlSitio } from "../comun/entorno";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { obtenerPimienta } from "../comun/secretos";
import { crearPedido } from "./crear";
import { esquemaConfirmarPago, esquemaMotivo, esquemaNotas, esquemaPedidoManual } from "./esquemas";

const RUTA = "/admin/pedidos";
const INTENTOS_CODIGO = 3;

/** Estado de los formularios que generan un link de edición: se muestra UNA sola vez. */
export type EstadoConEnlace = EstadoFormulario & {
  enlace?: string;
  /** wa.me al WhatsApp del cliente con el mensaje ya escrito. */
  enlaceWhatsapp?: string;
};

async function leerPedido(id: string) {
  const bd = baseDeDatos();
  const [pedido] = await bd
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      estado: pedidos.estado,
      nivel: pedidos.nivel,
      totalCentimos: pedidos.totalCentimos,
      nombrePara: pedidos.nombrePara,
      notasInternas: pedidos.notasInternas,
      plantilla: productos.plantilla,
    })
    .from(pedidos)
    .innerJoin(productos, eq(productos.id, pedidos.productoId))
    .where(eq(pedidos.id, id))
    .limit(1);
  if (!pedido) throw new ErrorNegocio("no_existe", "Ese pedido ya no existe.");
  return pedido;
}

function exigir(estado: EstadoPedido, permitido: boolean, accion: string): void {
  if (!permitido) {
    throw new ErrorNegocio(
      "estado_invalido",
      `No se puede ${accion} un pedido en estado «${estado}». Recarga la página.`,
    );
  }
}

/** Link de edición nuevo: el token va al cliente; en la base solo queda su hash. */
async function nuevoLinkEdicion(): Promise<{ token: string; hash: string; enlace: string }> {
  const token = generarToken();
  const hash = await hashToken(token, await obtenerPimienta());
  return { token, hash, enlace: `${await urlSitio()}/editar/${token}` };
}

async function whatsappDelCliente(pedidoId: string): Promise<string> {
  const bd = baseDeDatos();
  const [fila] = await bd
    .select({ whatsapp: clientes.whatsapp })
    .from(pedidos)
    .innerJoin(clientes, eq(clientes.id, pedidos.clienteId))
    .where(eq(pedidos.id, pedidoId))
    .limit(1);
  return fila?.whatsapp ?? "";
}

/**
 * Confirmar pago (docs/flujo-de-compra.md §3.2): registra el pago (el n.º de operación no se
 * puede repetir por método), pasa el pedido a `pagado`, crea el regalo en borrador y genera el
 * link de edición. Todo en un solo lote con su auditoría.
 */
export async function confirmarPago(
  _anterior: EstadoConEnlace,
  datos: FormData,
): Promise<EstadoConEnlace> {
  const valores = valoresDe(datos);
  let enlaces: Pick<EstadoConEnlace, "enlace" | "enlaceWhatsapp"> = {};

  const estado = await correrAccion("pedidos", valores, async (admin) => {
    const resultado = validar(esquemaConfirmarPago, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const { id, metodo, monto, referencia } = resultado.datos;

    const pedido = await leerPedido(id);
    exigir(pedido.estado, puede(pedido.estado, "confirmar_pago"), "confirmar el pago de");
    if (monto < pedido.totalCentimos) {
      return {
        errores: {
          monto: `Es menos que el total del pedido (${formatearSolesCorto(pedido.totalCentimos)}).`,
        },
      };
    }

    const link = await nuevoLinkEdicion();
    const ahora = new Date();
    const bd = baseDeDatos();

    for (let intento = 1; intento <= INTENTOS_CODIGO; intento++) {
      const codigo = generarCodigoRegalo();
      try {
        await ejecutarLote(bd, [
          bd.insert(pagos).values({
            pedidoId: id,
            metodo,
            montoCentimos: monto,
            estado: "aprobado",
            referencia: referencia.toUpperCase(),
            registradoPor: admin.correo,
            aprobadoEn: ahora,
          }),
          bd.insert(regalos).values({
            pedidoId: id,
            codigo,
            plantilla: pedido.plantilla,
            nivel: pedido.nivel,
            datos: pedido.nombrePara ? { para: pedido.nombrePara } : {},
          }),
          bd
            .update(pedidos)
            .set({ estado: "pagado", pagadoEn: ahora, tokenEdicionHash: link.hash })
            .where(eq(pedidos.id, id)),
          consultaAuditoria(bd, {
            actor: admin.correo,
            accion: "pedido.confirmar_pago",
            entidad: "pedido",
            entidadId: id,
            cambios: {
              antes: { estado: pedido.estado },
              despues: { estado: "pagado", metodo, monto, referencia: referencia.toUpperCase() },
            },
          }),
        ]);
        break;
      } catch (error) {
        if (esChoqueUnico(error, "pagos.metodo") || esChoqueUnico(error, "pagos.referencia")) {
          return {
            errores: { referencia: "Ese n.º de operación ya se registró en otro pago." },
          };
        }
        if (intento < INTENTOS_CODIGO && esChoqueUnico(error, "regalos.codigo")) continue;
        throw error;
      }
    }

    enlaces = await enlacesParaElCliente(id, link.enlace);
    return {
      mensaje: `Pago confirmado. El pedido ${formatearNumeroPedido(pedido.numero)} está pagado.`,
    };
  });
  return { ...estado, ...(estado.ok ? enlaces : {}) };
}

async function enlacesParaElCliente(pedidoId: string, enlace: string) {
  return {
    enlace,
    enlaceWhatsapp: enlaceWhatsapp(await whatsappDelCliente(pedidoId), mensajeLinkEdicion(enlace)),
  };
}

/**
 * Genera un link de edición nuevo (el anterior deja de funcionar). Sirve para reenviarlo:
 * como solo se guarda el hash, el link anterior no se puede volver a mostrar.
 */
export async function regenerarLinkEdicion(
  _anterior: EstadoConEnlace,
  datos: FormData,
): Promise<EstadoConEnlace> {
  const valores = valoresDe(datos);
  let enlaces: Pick<EstadoConEnlace, "enlace" | "enlaceWhatsapp"> = {};

  const estado = await correrAccion("pedidos", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const pedido = await leerPedido(id);
    exigir(
      pedido.estado,
      pedido.estado === "pagado" || pedido.estado === "publicado",
      "generar un link para",
    );

    const link = await nuevoLinkEdicion();
    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd.update(pedidos).set({ tokenEdicionHash: link.hash }).where(eq(pedidos.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pedido.regenerar_link",
        entidad: "pedido",
        entidadId: id,
        cambios: null,
      }),
    ]);
    enlaces = await enlacesParaElCliente(id, link.enlace);
    return { mensaje: "Link nuevo generado. El anterior ya no funciona." };
  });
  return { ...estado, ...(estado.ok ? enlaces : {}) };
}

function conMotivo(notas: string | null, motivo: string, admin: Administrador): string {
  const linea = `[${new Date().toISOString().slice(0, 10)} · ${admin.correo}] ${motivo}`;
  return notas ? `${notas}\n${linea}` : linea;
}

/** Cancelar un pedido sin pagar (con motivo, que queda en las notas). */
export async function cancelarPedido(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("pedidos", valores, async (admin) => {
    const resultado = validar(esquemaMotivo, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const { id, motivo } = resultado.datos;
    const pedido = await leerPedido(id);
    exigir(pedido.estado, puede(pedido.estado, "cancelar"), "cancelar");

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd
        .update(pedidos)
        .set({
          estado: "cancelado",
          canceladoEn: new Date(),
          notasInternas: conMotivo(pedido.notasInternas, `Cancelado: ${motivo}`, admin),
        })
        .where(eq(pedidos.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pedido.cancelar",
        entidad: "pedido",
        entidadId: id,
        cambios: { antes: { estado: pedido.estado }, despues: { estado: "cancelado", motivo } },
      }),
    ]);
    return { redirigirA: `${RUTA}/${id}?ok=${encodeURIComponent("Pedido cancelado.")}` };
  });
}

/** Marcar reembolsado un pedido pagado: su regalo deja de verse (queda despublicado). */
export async function reembolsarPedido(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("pedidos", valores, async (admin) => {
    const resultado = validar(esquemaMotivo, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const { id, motivo } = resultado.datos;
    const pedido = await leerPedido(id);
    exigir(pedido.estado, puede(pedido.estado, "reembolsar"), "reembolsar");

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd
        .update(pedidos)
        .set({
          estado: "reembolsado",
          // Sin link de edición: el comprador ya no puede cambiar ni volver a publicar.
          tokenEdicionHash: null,
          notasInternas: conMotivo(pedido.notasInternas, `Reembolsado: ${motivo}`, admin),
        })
        .where(eq(pedidos.id, id)),
      bd.update(regalos).set({ estado: "despublicado" }).where(eq(regalos.pedidoId, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pedido.reembolsar",
        entidad: "pedido",
        entidadId: id,
        cambios: { antes: { estado: pedido.estado }, despues: { estado: "reembolsado", motivo } },
      }),
    ]);
    return {
      redirigirA: `${RUTA}/${id}?ok=${encodeURIComponent("Pedido marcado como reembolsado.")}`,
    };
  });
}

export async function guardarNotasPedido(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("pedidos", valores, async (admin) => {
    const resultado = validar(esquemaNotas, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const { id, notas } = resultado.datos;
    const pedido = await leerPedido(id);
    if ((pedido.notasInternas ?? "") === notas) return { mensaje: "No había cambios." };

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd
        .update(pedidos)
        .set({ notasInternas: notas === "" ? null : notas })
        .where(eq(pedidos.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pedido.notas",
        entidad: "pedido",
        entidadId: id,
        // Las notas pueden tener datos del cliente: no se copian a la auditoría.
        cambios: null,
      }),
    ]);
    return { mensaje: "Notas guardadas." };
  });
}

/** Pedido manual para ventas que llegan directo por WhatsApp. Luego se confirma su pago. */
export async function crearPedidoManual(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("pedidos", valores, async (admin) => {
    const resultado = validar(esquemaPedidoManual, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const d = resultado.datos;
    const pedido = await crearPedido({
      producto: { id: d.producto_id },
      nivel: d.nivel,
      nombre: d.nombre,
      whatsapp: d.whatsapp,
      nombrePara: d.nombre_para,
      creadoPor: admin.correo,
    });
    return {
      redirigirA: `${RUTA}/${pedido.id}?ok=${encodeURIComponent(
        `Pedido ${formatearNumeroPedido(pedido.numero)} creado. Confirma su pago cuando llegue.`,
      )}`,
    };
  });
}
