/* Lee carpetas y archivos elegidos o arrastrados, y los prepara para subirlos. */
const TIPOS = /\.(html|css|js|webp|jpe?g|png|svg|gif|mp3|m4a|mp4|webm|woff2?)$/i;
const FICHA = "ficha.json";
const admitido = (nombre) => nombre === "campos.json" || TIPOS.test(nombre);

/** Lo elegido con un <input>: [{ ruta, archivo }]. La ruta incluye la carpeta, si la hay. */
export const deInput = (input) => [...input.files].map((archivo) => ({ ruta: archivo.webkitRelativePath || archivo.name, archivo }));

/** Lo que se soltó con el mouse, entrando en las carpetas. */
export async function deArrastre(transferencia) {
  const lista = [];
  const recorrer = async (entrada) => {
    if (entrada.name.startsWith(".")) return; // .git y otros archivos ocultos
    if (entrada.isFile) {
      lista.push({ ruta: entrada.fullPath.slice(1), archivo: await new Promise((si, no) => entrada.file(si, no)) });
      return;
    }
    const lector = entrada.createReader();
    for (;;) { // entrega de a 100
      const parte = await new Promise((si, no) => lector.readEntries(si, no));
      if (!parte.length) return;
      for (const e of parte) await recorrer(e);
    }
  };
  // Se leen todas antes de esperar: después el navegador las olvida.
  const entradas = [...transferencia.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  for (const e of entradas) await recorrer(e);
  return lista;
}

/**
 * Decide con qué nombre queda cada archivo dentro del producto.
 * - Una carpeta reemplaza todo: su raíz es donde está el index.html.
 * - Un archivo suelto ocupa el lugar del que ya existe con ese nombre, aunque esté en una carpeta.
 * `ficha` (ficha.json) y `portada` van aparte: junto al index.html o una carpeta más arriba.
 */
export function preparar(elegidos, actuales) {
  const visibles = elegidos.filter((e) => !e.ruta.split("/").some((parte) => parte.startsWith(".")));
  if (!visibles.some((e) => e.ruta.includes("/"))) {
    const ficha = visibles.find((e) => e.ruta === FICHA)?.archivo;
    const archivos = visibles.filter((e) => e.ruta !== FICHA).map(({ ruta, archivo }) => {
      const iguales = actuales.filter((n) => n === ruta || n.endsWith(`/${ruta}`));
      if (iguales.length > 1 && !iguales.includes(ruta)) throw new Error(`Hay varios archivos llamados ${ruta}. Sube la carpeta completa para saber cuál cambiar.`);
      return { nombre: iguales.includes(ruta) ? ruta : iguales[0] ?? ruta, archivo };
    });
    return { archivos, quitar: [], omitidos: [], ficha };
  }
  const hondo = (r) => r.split("/").length;
  const [indice, otro] = visibles.map((e) => e.ruta).filter((r) => /(^|\/)index\.html$/.test(r)).sort((a, b) => hondo(a) - hondo(b));
  if (!indice) throw new Error("Esa carpeta no tiene un index.html.");
  if (otro && hondo(otro) === hondo(indice)) throw new Error("Ahí hay más de un regalo. Elige la carpeta de uno solo.");
  const raiz = indice.slice(0, -"index.html".length);
  const dentro = visibles.filter((e) => e.ruta.startsWith(raiz)).map(({ ruta, archivo }) => ({ nombre: ruta.slice(raiz.length), archivo }));
  const archivos = dentro.filter((e) => admitido(e.nombre));
  const nombres = new Set(archivos.map((e) => e.nombre));
  const arriba = raiz.replace(/[^/]*\/$/, "");
  const aparte = (patron) => [arriba, raiz].map((lugar) => visibles.find((e) => e.ruta.startsWith(lugar) && patron.test(e.ruta.slice(lugar.length)))?.archivo).find(Boolean);
  return {
    archivos, quitar: actuales.filter((n) => !nombres.has(n)), omitidos: dentro.filter((e) => !admitido(e.nombre) && e.nombre !== FICHA).map((e) => e.nombre),
    ficha: aparte(/^ficha\.json$/), portada: aparte(/^portada\.(jpe?g|png|webp)$/i),
  };
}
