// Hace de servidor en la demo del panel. Nada de esto toca los datos reales.
const HOY = Date.now(), hace = (h) => new Date(HOY - h * 3600e3).toISOString();
const color = (a, b) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><defs><linearGradient id="g" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="90" height="120" fill="url(#g)"/></svg>`)}`;
export const PAGINA = `<!doctype html><meta charset="utf-8"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;background:linear-gradient(170deg,#e7b8c4,#7b5c9c);color:#fff;font:20px system-ui;text-align:center}h1{margin:0;font-size:52px;letter-spacing:-2px}p{margin:0}</style><h1>Ejemplo</h1><p>Aquí se ve la página del regalo.</p>`;
const campo = (nombre, etiqueta, tipo, ejemplo, limite = null, obligatorio = true) => ({ nombre, etiqueta, tipo, ejemplo, limite, obligatorio });
const CAMPOS = [campo("nombre", "Su nombre", "texto", "Mariana", 40), campo("foto", "Foto de los dos", "foto", ""), campo("mensaje", "Tu mensaje", "texto_largo", "Gracias por tanto.", 300), campo("fecha", "Fecha especial", "fecha", "2027-02-14"), campo("cancion", "Canción", "enlace", "https://example.com", null, false)];
const producto = (id, nombre, categorias, precio, estado, portada, h, completo = true) => ({ id, slug: nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-"), nombre, descripcion: completo ? "Descripción de ejemplo." : "", categorias, precio, estado, portada, actualizado_en: hace(h), version_actual: completo ? 2 : null, campos: completo ? CAMPOS : [], archivos: completo ? [{ nombre: "index.html", tam: 8400 }, { nombre: "estilos.css", tam: 3100 }, { nombre: "musica.mp3", tam: 2400000 }] : [] });
const pedido = (id, codigo, n, precio, cliente, estado, h, nota = "") => ({ id, codigo, producto_id: String(n), producto_nombre: `Ejemplo ${n}`, precio, cliente, contacto: "+000 000 000", estado, nota, creado_en: hace(h), resuelto_en: estado === "pendiente" ? null : hace(h - 1),
  pagina: { codigo: `ejemplo-${id}`, estado: estado === "pagado" ? "activa" : "pendiente", vence_en: estado === "pagado" ? hace(-24 * 365) : null, link: `https://tu-tienda/r/ejemplo-${id}`, campos: CAMPOS, datos: { nombre: "Mariana", foto: color("#e8a87c", "#c0596e"), mensaje: "Gracias por tanto.\nTe quiero.", fecha: "14 de febrero de 2027", cancion: "" } } });
let base = {
  productos: [
    producto("1", "Ejemplo 1", ["Románticos"], 2500, "publicado", color("#efc3cd", "#8a4d7d"), 2), producto("2", "Ejemplo 2 con un nombre largo", ["Cumpleaños", "Amistad"], 3000, "publicado", color("#f2d7a6", "#bf7458"), 20),
    producto("3", "Ejemplo 3", ["Invitaciones"], 3550, "publicado", color("#b9d3e8", "#4c5f9b"), 30), producto("4", "Ejemplo 4", [], null, "borrador", null, 1, false),
    producto("5", "Ejemplo 5", ["Románticos", "Invitaciones"], 2800, "oculto", color("#cfe0c8", "#4f7a6b"), 90),
  ],
  pedidos: [pedido("1", "U54G3Y", 1, 2500, "Cliente de ejemplo A", "pendiente", .4), pedido("2", "K7M2QX", 2, 3000, "Cliente de ejemplo B", "pendiente", 1.2), pedido("3", "R9TB4H", 1, 2500, "Cliente de ejemplo C", "pagado", 25), pedido("4", "W3PN8D", 3, 3550, "Cliente de ejemplo D", "pagado", 27), pedido("5", "H6XC5J", 2, 3000, "Cliente de ejemplo E", "rechazado", 75, "El comprobante no coincide.")],
};
try { base = JSON.parse(sessionStorage.getItem("demo-panel")) ?? base; } catch { /* sin memoria: cada pantalla empieza de cero */ }
const guardar = () => { try { sessionStorage.setItem("demo-panel", JSON.stringify(base)); } catch { /* igual */ } };
const plano = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const leer = (archivo) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(archivo); });

export async function api(metodo, ruta, { json, cuerpo } = {}) {
  await new Promise((r) => setTimeout(r, 60));
  const url = new URL(ruta, "http://demo"), [, , tipo, id, accion] = url.pathname.split("/");
  const estado = url.searchParams.get("estado"), buscar = plano(url.searchParams.get("buscar") ?? "");
  if (tipo === "productos") {
    if (!id && metodo === "GET") return structuredClone({ productos: base.productos.filter((p) => (estado ? p.estado === estado : p.estado !== "archivado") && plano(p.nombre).includes(buscar)) });
    if (!id) { const p = producto(String(base.productos.length + 1), json.nombre, [], null, "borrador", null, 0, false); base.productos.unshift(p); guardar(); return { id: p.id }; }
    const p = base.productos.find((x) => x.id === id) ?? base.productos[0];
    if (metodo === "DELETE") base.productos = base.productos.filter((x) => x !== p);
    if (metodo === "PATCH") Object.assign(p, json);
    if (accion === "campos") p.campos = json;
    if (accion === "estado") p.estado = json.estado;
    if (accion === "portada") p.portada = await leer(cuerpo);
    if (accion === "versiones") {
      if (url.searchParams.has("simular")) return { diferencias: { agregados: [], quitados: [] } };
      p.archivos = p.archivos.filter((a) => a.nombre !== cuerpo.get("quitar"));
      for (const a of cuerpo.getAll("archivos")) p.archivos = [...p.archivos.filter((x) => x.nombre !== a.name), { nombre: a.name, tam: a.size }];
      p.version_actual = (p.version_actual ?? 0) + 1;
      if (!p.campos.length) p.campos = CAMPOS;
    }
    guardar();
    return structuredClone({ ...p, faltantes: [p.precio === null && "Pon el precio.", !p.portada && "Sube la portada.", p.version_actual === null && "Sube el archivo index.html."].filter(Boolean) });
  }
  if (tipo === "pedidos") {
    if (!id) return structuredClone({ pedidos: base.pedidos.filter((p) => (!estado || p.estado === estado) && [p.codigo, p.cliente, p.contacto].some((t) => plano(t).includes(buscar))) });
    const p = base.pedidos.find((x) => x.id === id) ?? base.pedidos[0], g = p.pagina;
    if (accion === "clave") return { link_editar: `https://tu-tienda/editar/${g.codigo}#ejemplo` };
    if (accion === "confirmar") { Object.assign(p, { estado: "pagado", nota: "", resuelto_en: new Date().toISOString() }); Object.assign(g, { estado: "activa", vence_en: hace(-24 * 365) }); }
    if (accion === "rechazar") Object.assign(p, { estado: "rechazado", nota: json.nota, resuelto_en: new Date().toISOString() });
    if (accion === "pagina") g.estado = json.estado;
    if (accion === "renovar") g.vence_en = new Date(Date.parse(g.vence_en) + 365 * 864e5).toISOString();
    guardar();
    return structuredClone(p);
  }
  return {};
}
/** Las direcciones del panel real, llevadas a los archivos de la demo. */
export function ir(url) {
  const [, tipo, id, q] = /^\/admin\/(\w+)(?:\/([\w-]+))?(\?.*)?$/.exec(url) ?? [];
  location.href = tipo === "entrar" ? "panel-entrar.html" : tipo ? (id ? `panel-${tipo.slice(0, -1)}.html?id=${id}` : `panel-${tipo}.html`) : "inicio-animacion.html";
}
document.addEventListener("click", (e) => {
  const h = e.target.closest?.("a")?.getAttribute("href");
  if (h?.startsWith("/") && !e.target.closest("[target]")) { e.preventDefault(); ir(h); }
});
history.replaceState = () => {}; // un archivo suelto no puede cambiar su dirección
