/* ficha.json: los datos del producto que vienen en su carpeta, para no escribirlos en el panel. */
import { CATEGORIAS } from "./categorias.js";

const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/** Cada dato devuelve { valor } o { error }. */
const texto = (maximo, extra = () => null) => (v) => {
  if (typeof v !== "string") return { error: "va entre comillas" };
  const valor = v.trim();
  if (valor.length > maximo) return { error: `admite hasta ${maximo} caracteres y tiene ${valor.length}` };
  const error = extra(valor);
  return error ? { error } : { valor };
};
const DATOS = {
  nombre: ["nombre", texto(60, (v) => (v ? null : "no puede estar vacío"))],
  direccion: ["slug", texto(60, (v) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? null : "solo admite minúsculas, números y guiones, por ejemplo nuestra-cancion"))],
  descripcion: ["descripcion", texto(300)],
  categorias: ["categorias", (v) => {
    if (!Array.isArray(v) || v.some((c) => typeof c !== "string")) return { error: 'va como lista, por ejemplo ["Pareja", "Música"]' };
    const nombres = v.map((c) => [c, CATEGORIAS.find((x) => simple(x) === simple(c))]);
    const raras = nombres.filter(([, x]) => !x).map(([c]) => `"${c}"`);
    if (raras.length) return { error: `${raras.join(", ")} no está en la lista de categorías de Diluzes` };
    const valor = [...new Set(nombres.map(([, x]) => x))];
    return valor.length > 8 ? { error: "admite hasta 8" } : { valor };
  }],
  precio: ["precio", (v) => {
    if (typeof v !== "number") return { error: "va en soles y sin comillas, por ejemplo 25 o 25.50" };
    const centavos = Math.round(v * 100);
    return v < 0 || centavos > 99_999_999 || Math.abs(v * 100 - centavos) > 1e-6 ? { error: "no es un precio válido" } : { valor: centavos };
  }],
  orientacion: ["orientacion", (v) => (["vertical", "horizontal"].includes(v) ? { valor: v } : { error: 'debe ser "vertical" u "horizontal"' })],
};

/** Devuelve los datos como los usa el servidor (precio en centavos, `slug`) y qué corregir. */
export function leerFicha(contenido) {
  let ficha;
  try {
    ficha = JSON.parse(contenido);
  } catch {
    return { datos: {}, errores: ["No se pudo leer. Revisa las comas, las comillas y las llaves."] };
  }
  if (typeof ficha !== "object" || ficha === null || Array.isArray(ficha)) return { datos: {}, errores: ["Debe empezar con { y terminar con }."] };
  const datos = {}, errores = [];
  for (const [clave, v] of Object.entries(ficha)) {
    if (!Object.hasOwn(DATOS, clave)) { errores.push(`"${clave}" no se usa. Puedes poner: ${Object.keys(DATOS).join(", ")}.`); continue; }
    const [nombre, revisar] = DATOS[clave];
    const { valor, error } = revisar(v);
    if (error) errores.push(`"${clave}" ${error}.`);
    else datos[nombre] = valor;
  }
  return { datos, errores };
}
