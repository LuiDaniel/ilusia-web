// Los pedidos hechos en este dispositivo: así nadie los pierde si se sale de la página. Solo se guardan aquí, no en el servidor.
const LUGAR = "ilusia-pedidos"; // piezas.js también lo lee
const MAXIMO = 30;

export function leerPedidos() {
  try {
    const lista = JSON.parse(localStorage.getItem(LUGAR));
    return Array.isArray(lista) ? lista.filter((p) => p?.codigo && p.clave) : [];
  } catch { return []; }
}
const escribir = (lista) => {
  try {
    if (lista.length) localStorage.setItem(LUGAR, JSON.stringify(lista.slice(0, MAXIMO))); else localStorage.removeItem(LUGAR);
    return true;
  } catch { return false; } // navegación privada o sin espacio
};
/** Devuelve si se pudo guardar. El mismo pedido con un link nuevo reemplaza al anterior. */
export function recordarPedido({ codigo, clave, pedido, producto }) {
  const lista = leerPedidos(), previo = lista.find((p) => p.codigo === codigo);
  const este = { codigo, clave, pedido, producto, desde: previo?.desde ?? new Date().toISOString() };
  return escribir(previo ? lista.map((p) => (p === previo ? este : p)) : [este, ...lista]);
}
export const olvidarPedido = (codigo) => escribir(leerPedidos().filter((p) => p.codigo !== codigo));
export const linkDe = (p) => `/editar/${encodeURIComponent(p.codigo)}#${p.clave}`;
