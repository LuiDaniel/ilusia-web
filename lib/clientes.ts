/**
 * Clientes cuyos datos personales se borraron a su pedido (Ley 29733, docs/panel-admin.md).
 * La fila queda (los pedidos y las ventas siguen sumando) pero sin nada que identifique a nadie.
 * El WhatsApp es único y obligatorio, así que se reemplaza por `borrado-<id>`.
 */
export const NOMBRE_CLIENTE_BORRADO = "Cliente borrado";
const PREFIJO_BORRADO = "borrado-";

export const whatsappBorrado = (clienteId: string) => `${PREFIJO_BORRADO}${clienteId}`;

export const esClienteBorrado = (whatsapp: string) => whatsapp.startsWith(PREFIJO_BORRADO);
