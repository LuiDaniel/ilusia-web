/**
 * Tipos de las plantillas y la validación que se arma SOLA a partir de su `config.ts`
 * (docs/plantillas.md §4.1). La misma regla vale en el editor del comprador y en el servidor.
 * Archivo puro: sin base de datos, se usa también en el navegador.
 */
import { z } from "zod";

export type TipoCampo = "texto" | "texto_largo" | "fecha" | "hora" | "numero" | "opcion";

export type CampoPlantilla = {
  clave: string;
  tipo: TipoCampo;
  etiqueta: string;
  /** Caracteres máximos (texto) o valor máximo (número). */
  max?: number;
  min?: number;
  requerido?: boolean;
  opciones?: readonly string[];
  ayuda?: string;
  placeholder?: string;
};

/** Lo que la persona escribe. Siempre texto: las fechas como "2024-09-21", las horas "20:30". */
export type DatosPlantilla = Record<string, string>;

export type ConfigPlantilla = {
  slug: string;
  nombre: string;
  tipo: "ligera" | "cinematografica";
  campos: readonly CampoPlantilla[];
  /** Datos de ejemplo para la demo y la vista previa vacía. */
  demo: DatosPlantilla;
};

export type ModoPlantilla = "demo" | "editor" | "regalo";

export type PropsPlantilla = {
  datos: DatosPlantilla;
  modo: ModoPlantilla;
  /** Plan Plus: direcciones de las fotos, en orden (vacío si no hay). */
  fotos?: readonly string[];
};

const MAXIMO_TEXTO_POR_DEFECTO = 60;
const MAXIMO_TEXTO_LARGO_POR_DEFECTO = 400;

function reglaDeCampo(campo: CampoPlantilla, exigirRequeridos: boolean): z.ZodType<string, string> {
  const requerido = exigirRequeridos && campo.requerido === true;
  let base = z.string().trim();

  switch (campo.tipo) {
    case "texto":
    case "texto_largo": {
      const max =
        campo.max ??
        (campo.tipo === "texto" ? MAXIMO_TEXTO_POR_DEFECTO : MAXIMO_TEXTO_LARGO_POR_DEFECTO);
      base = base.max(max, `Máximo ${max} caracteres.`);
      break;
    }
    case "fecha":
      base = base.regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Elige una fecha válida.");
      break;
    case "hora":
      base = base.regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, "Elige una hora válida.");
      break;
    case "numero":
      base = base.regex(/^$|^-?\d{1,6}$/, "Escribe un número entero.");
      break;
    case "opcion": {
      const opciones = campo.opciones ?? [];
      base = base.refine((v) => v === "" || opciones.includes(v), "Elige una de las opciones.");
      break;
    }
  }

  let regla: z.ZodType<string, string> = base;
  if (campo.tipo === "numero" && (campo.min !== undefined || campo.max !== undefined)) {
    const { min = -999_999, max = 999_999 } = campo;
    regla = base.refine(
      (v) => v === "" || (Number(v) >= min && Number(v) <= max),
      `Escribe un número entre ${min} y ${max}.`,
    );
  }
  if (requerido) {
    regla = regla.refine((v) => v !== "", `Completa «${campo.etiqueta}».`);
  }
  return regla;
}

/**
 * Esquema Zod de los datos de una plantilla. Solo acepta las claves de su config (lo demás se
 * descarta). Con `exigirRequeridos: false` sirve para guardar un borrador a medias.
 */
export function esquemaDatosPlantilla(
  config: ConfigPlantilla,
  { exigirRequeridos }: { exigirRequeridos: boolean },
): z.ZodType<DatosPlantilla> {
  const forma: Record<string, z.ZodType<string>> = {};
  for (const campo of config.campos) {
    // Un campo que no llega (por ejemplo, uno nuevo de la plantilla) cuenta como vacío.
    forma[campo.clave] = z
      .string()
      .optional()
      .transform((v) => v ?? "")
      .pipe(reglaDeCampo(campo, exigirRequeridos));
  }
  return z.object(forma);
}

/** Lo guardado (JSON de la base) como datos de la plantilla: solo textos de sus campos. */
export function datosGuardados(config: ConfigPlantilla, guardado: unknown): DatosPlantilla {
  const datos: DatosPlantilla = {};
  const fuente =
    guardado && typeof guardado === "object" ? (guardado as Record<string, unknown>) : {};
  for (const campo of config.campos) {
    const valor = fuente[campo.clave];
    datos[campo.clave] = typeof valor === "string" ? valor : "";
  }
  return datos;
}

/**
 * Datos con los que arranca el editor: una lista desplegable obligatoria sin valor toma su primera
 * opción (es lo que la pantalla muestra elegido; sin esto se guardaría vacía).
 */
export function datosIniciales(config: ConfigPlantilla, datos: DatosPlantilla): DatosPlantilla {
  const resultado = { ...datos };
  for (const campo of config.campos) {
    if (campo.tipo === "opcion" && campo.requerido && !resultado[campo.clave]) {
      resultado[campo.clave] = campo.opciones?.[0] ?? "";
    }
  }
  return resultado;
}

/**
 * Para mostrar: el valor escrito o, si está vacío, el de la demo.
 * - demo: siempre completa con el ejemplo.
 * - editor: solo los campos requeridos (un opcional vacío tampoco saldrá en el regalo).
 * - regalo: nunca; se ve exactamente lo que se escribió.
 */
export function valorParaMostrar(
  datos: DatosPlantilla,
  config: ConfigPlantilla,
  clave: string,
  modo: ModoPlantilla,
): string {
  const escrito = datos[clave]?.trim() ?? "";
  if (escrito !== "" || modo === "regalo") return escrito;
  if (modo === "editor" && !config.campos.some((c) => c.clave === clave && c.requerido)) return "";
  return config.demo[clave] ?? "";
}

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre", // Así se escribe en Perú.
  "octubre",
  "noviembre",
  "diciembre",
];

/** "2024-09-21" → "21 de setiembre de 2024". Vacío si no es una fecha válida. */
export function fechaLarga(fecha: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) return "";
  const mes = MESES[Number(m[2]) - 1];
  const dia = Number(m[3]);
  if (!mes || dia < 1 || dia > 31) return "";
  return `${dia} de ${mes} de ${m[1]}`;
}

/** "20:30" → "8:30 p. m." (como se escribe en Perú). Vacío si no es una hora válida. */
export function horaLegible(hora: string): string {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!m) return "";
  const h = Number(m[1]);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${h < 12 ? "a. m." : "p. m."}`;
}
