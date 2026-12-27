import { z } from "zod";

const TIPOS = ["texto", "texto_largo", "fecha", "hora", "foto", "audio", "color", "enlace", "whatsapp"] as const;

const formato: Partial<Record<(typeof TIPOS)[number], [(v: string) => boolean, string]>> = {
  fecha: [(v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v, "debe ser una fecha AAAA-MM-DD"],
  hora: [(v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "debe ser una hora HH:MM"],
  color: [(v) => /^#[0-9a-f]{6}$/i.test(v), "debe ser un color como #6b1d4a"],
  enlace: [(v) => v.startsWith("https://") && URL.canParse(v), "debe ser un enlace que empiece con https://"],
  whatsapp: [(v) => /^\d{8,15}$/.test(v), "debe ser un WhatsApp con código de país, solo números"],
};

/** Devuelve qué está mal en un valor ya escrito, o null si sirve. */
export function errorDeFormato(tipo: (typeof TIPOS)[number], valor: string): string | null {
  const [valido, mensaje] = formato[tipo] ?? [];
  return valido && !valido(valor) ? mensaje! : null;
}

export const esquemaCampo = z.object({
  nombre: z.string(),
  etiqueta: z.string().trim().min(1, "Escribe la etiqueta.").max(60, "La etiqueta admite hasta 60 caracteres."),
  tipo: z.enum(TIPOS, "Elige un tipo de campo válido."),
  obligatorio: z.boolean("Indica si es obligatorio."),
  limite: z.int("El límite debe ser un número entero.").min(1, "El límite mínimo es 1.").max(5000, "El límite máximo es 5000.").nullable(),
  /** En un audio es la canción por defecto: un archivo del producto, o vacío. */
  ejemplo: z.string("Escribe un ejemplo."),
  /** Solo en audios: false si suena siempre la canción por defecto y al cliente no se le pide la suya. */
  recibe: z.boolean("Indica si el cliente puede poner su canción.").optional(),
}).superRefine((c, ctx) => {
  const mal = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (c.tipo === "foto") return;
  if (c.tipo === "audio") {
    if (c.ejemplo && !/\.(mp3|m4a)$/i.test(c.ejemplo)) mal("ejemplo", `La canción por defecto de {{${c.nombre}}} debe ser un archivo .mp3 o .m4a del producto.`);
    return;
  }
  if (!c.ejemplo.trim()) return mal("ejemplo", `Escribe un ejemplo para {{${c.nombre}}}.`);
  const error = errorDeFormato(c.tipo, c.ejemplo);
  if (error) mal("ejemplo", `El ejemplo de {{${c.nombre}}} ${error}.`);
  if (c.tipo.startsWith("texto")) {
    if (c.limite === null) mal("limite", `Pon el máximo de caracteres de {{${c.nombre}}}.`);
    else if (c.ejemplo.length > c.limite) mal("ejemplo", `El ejemplo de {{${c.nombre}}} pasa de ${c.limite} caracteres.`);
  }
}).transform(({ recibe, ...c }) => ({
  ...c, limite: c.tipo.startsWith("texto") ? c.limite : null, ejemplo: c.tipo === "foto" ? "" : c.ejemplo,
  ...(c.tipo === "audio" ? { recibe: recibe !== false } : {}),
}));

export type Campo = z.output<typeof esquemaCampo>;

/** Los campos que se le piden al cliente. */
export const paraCliente = (campos: Campo[]) => campos.filter((c) => c.recibe !== false);

/** La canción por defecto debe estar entre los archivos del producto. */
export const erroresDeAudio = (campos: Campo[], archivos: { nombre: string }[]) =>
  campos.filter((c) => c.tipo === "audio" && c.ejemplo && !archivos.some((a) => a.nombre === c.ejemplo))
    .map((c) => `Falta ${c.ejemplo}, la canción por defecto de {{${c.nombre}}}. Agrega ese archivo, o deja el campo sin canción por defecto.`);

/** Configuración inicial según el nombre del campo. Lo que diga campos.json manda. */
export function campoNuevo(nombre: string, propio: Propio = {}): Campo {
  const tipo = propio.tipo ?? (/whatsapp/.test(nombre) ? "whatsapp" : /foto|imagen/.test(nombre) ? "foto" : /^(musica|cancion|audio)(_\d+)?$/.test(nombre) ? "audio" : /fecha/.test(nombre) ? "fecha" : /hora/.test(nombre) ? "hora"
    : /color/.test(nombre) ? "color" : /enlace|link|url/.test(nombre) ? "enlace"
    : /mensaje|carta|texto/.test(nombre) ? "texto_largo" : "texto");
  const palabras = nombre.replaceAll("_", " ").trim() || nombre;
  const etiqueta = propio.etiqueta ?? palabras.charAt(0).toUpperCase() + palabras.slice(1);
  const ejemplos: Partial<Record<Campo["tipo"], string>> = {
    foto: "", audio: "", fecha: new Date().toISOString().slice(0, 10), hora: "20:00", color: "#6b1d4a", enlace: "https://example.com", whatsapp: "51900000000",
  };
  return {
    nombre, etiqueta, tipo, obligatorio: !propio.opcional,
    limite: tipo === "texto_largo" ? propio.limite ?? 300 : tipo === "texto" ? propio.limite ?? 40 : null,
    ejemplo: tipo === "foto" ? "" : propio.ejemplo ?? ejemplos[tipo] ?? etiqueta,
    ...(tipo === "audio" ? { recibe: true } : {}),
  };
}

/* ---------- campos.json: la configuración que viene dentro de la carpeta ---------- */

type Propio = { etiqueta?: string; ejemplo?: string; tipo?: Campo["tipo"]; opcional?: boolean; limite?: number };
const CLAVES: Record<keyof Propio, string> = { etiqueta: "string", ejemplo: "string", tipo: "string", opcional: "boolean", limite: "number" };
const COMO = { string: "va entre comillas", boolean: "debe ser true o false, sin comillas", number: "debe ser un número, sin comillas" } as Record<string, string>;

/** Lee el archivo y dice qué corregir. `nombres` son los campos del index.html. */
export function leerConfiguracion(texto: string, nombres: string[]) {
  const config = new Map<string, Propio>();
  const errores: string[] = [];
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { config, errores: ["no se pudo leer. Revisa las comas, las comillas y las llaves."] };
  }
  const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!esObjeto(datos)) return { config, errores: ['debe empezar con { y tener los campos, por ejemplo { "nombre": { "etiqueta": "¿Para quién es?" } }.'] };
  for (const [nombre, propio] of Object.entries(datos)) {
    if (!nombres.includes(nombre)) { errores.push(`"${nombre}" no está en tu index.html como {{${nombre}}}.`); continue; }
    if (!esObjeto(propio)) { errores.push(`"${nombre}" debe llevar sus datos entre llaves { }.`); continue; }
    const antes = errores.length;
    for (const [clave, valor] of Object.entries(propio)) {
      const tipo = Object.hasOwn(CLAVES, clave) ? CLAVES[clave as keyof Propio] : null;
      if (!tipo) errores.push(`"${nombre}" tiene "${clave}", que no se usa. Puedes poner: ${Object.keys(CLAVES).join(", ")}.`);
      else if (typeof valor !== tipo) errores.push(`"${nombre}": ${clave} ${COMO[tipo]}.`);
    }
    if (errores.length > antes) continue;
    const r = esquemaCampo.safeParse(campoNuevo(nombre, propio as Propio));
    if (r.success) config.set(nombre, propio as Propio);
    else errores.push(...r.error.issues.map((i) => `"${nombre}": ${i.message}`));
  }
  return { config, errores };
}

/**
 * Une los campos del index.html con lo ya configurado en el panel y lo que dice campos.json.
 * Lo cambiado en el panel se respeta, salvo en los campos que cambiaron dentro del archivo desde la vez anterior.
 */
export function unirCampos(nombres: string[], antes: Campo[], config: Map<string, Propio>, previa: Map<string, Propio>): Campo[] {
  const igual = (n: string) => JSON.stringify(config.get(n)) === JSON.stringify(previa.get(n));
  const lista = [
    ...antes.filter((c) => nombres.includes(c.nombre)).map((c) => (!config.has(c.nombre) || igual(c.nombre) ? c : campoNuevo(c.nombre, config.get(c.nombre)))),
    ...nombres.filter((n) => !antes.some((c) => c.nombre === n)).map((n) => campoNuevo(n, config.get(n))),
  ];
  const orden = [...config.keys()];
  if (orden.join() === [...previa.keys()].join()) return lista;
  const lugar = (c: Campo) => (config.has(c.nombre) ? orden.indexOf(c.nombre) : orden.length);
  return lista.sort((a, b) => lugar(a) - lugar(b));
}

const FOTO = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#d9cedb"/><text x="400" y="315" text-anchor="middle" font-family="sans-serif" font-size="40" fill="#4c3d4d">Foto del cliente</text></svg>');

/** El #campo al final de cada foto permite al navegador cambiarla por la del cliente sin subirla. */
export const valoresDeEjemplo = (campos: Campo[]) =>
  Object.fromEntries(campos.map((c) => [c.nombre, c.tipo === "foto" ? `${FOTO}#${c.nombre}` : c.ejemplo]));

export type ErrorDeCampo = { campo: string; mensaje: string; completo: string };

/** `mensaje` va junto al campo; `completo` lleva la etiqueta, para listas de errores. */
export function errorDeCampo(c: Campo, texto: string): ErrorDeCampo {
  const mensaje = `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`;
  return { campo: c.nombre, mensaje, completo: /[?!:.]$/.test(c.etiqueta) ? `${c.etiqueta} ${mensaje}` : `${c.etiqueta}: ${texto}.` };
}

/**
 * Revisa lo que escribió el cliente. Las fotos y audios se tratan aparte: aquí solo se comprueba que estén.
 * `archivos` son los campos de foto o audio que ya tienen el suyo.
 */
export function validarDatos(campos: Campo[], datos: unknown, archivos: Set<string>) {
  const entrada = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>;
  const valores: Record<string, string> = {};
  const errores: ErrorDeCampo[] = [];
  for (const c of paraCliente(campos)) {
    const mal = (mensaje: string) => errores.push(errorDeCampo(c, mensaje));
    if (c.tipo === "foto" || c.tipo === "audio") {
      if (c.obligatorio && !archivos.has(c.nombre)) mal(c.tipo === "foto" ? "sube una foto" : "sube una canción");
      continue;
    }
    const crudo = Object.hasOwn(entrada, c.nombre) ? entrada[c.nombre] : "";
    if (typeof crudo !== "string") { mal("debe ser texto"); continue; }
    const valor = crudo.replaceAll("\r\n", "\n").trim();
    if (!valor) { if (c.obligatorio) mal("completa este dato"); continue; }
    const error = errorDeFormato(c.tipo, valor);
    if (error) mal(error);
    else if (valor.length > (c.limite ?? 2000)) mal(`usa hasta ${c.limite ?? 2000} caracteres`);
    else valores[c.nombre] = valor;
  }
  return { valores, errores };
}
