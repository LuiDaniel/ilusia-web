import type { ClaveContenido, ContenidoTienda } from "../../lib/contenidoInicial";

/**
 * Cómo se edita cada texto de la tienda en el panel (docs/panel-admin.md, "Contenido"):
 * qué campos tiene, su etiqueta y su límite de caracteres. Los límites coinciden con los de
 * `esquemas.ts` (que es quien valida de verdad); aquí sirven para que el formulario los muestre.
 */
export type CampoContenido = {
  /** Ruta dentro del valor: `texto`, `acento`, `items.0.titulo`… También es el nombre del campo. */
  ruta: string;
  etiqueta: string;
  maximo: number;
  area?: boolean;
  /** Alto del área de texto, en líneas. */
  filas?: number;
};

const AYUDA_LEGAL =
  "Una línea que empieza con «## » es un subtítulo; con «- », un punto de lista. Deja una línea vacía entre párrafos. Al cambiar algo importante, actualiza la fecha.";

export const TITULOS_CONTENIDO: Record<ClaveContenido, { titulo: string; ayuda: string }> = {
  "inicio.hero.etiqueta": {
    titulo: "Inicio · Etiqueta",
    ayuda: "La frase pequeña sobre el título.",
  },
  "inicio.hero.titulo": {
    titulo: "Inicio · Título",
    ayuda: "La palabra resaltada debe aparecer tal cual dentro del título (se pone en coral).",
  },
  "inicio.hero.bajada": { titulo: "Inicio · Bajada", ayuda: "El texto bajo el título." },
  "inicio.garantias": {
    titulo: "Inicio · Garantías",
    ayuda: "Las tres frases con ícono bajo el campo de nombre.",
  },
  "inicio.pasos": { titulo: "Cómo funciona · Pasos", ayuda: "Los pasos de «Listo en tres pasos»." },
  "inicio.vip.titulo": { titulo: "VIP · Título", ayuda: "Título de la sección VIP." },
  "inicio.vip.bajada": { titulo: "VIP · Texto", ayuda: "Texto de la sección VIP." },
  "inicio.final.titulo": {
    titulo: "Llamado final · Título",
    ayuda: "La pregunta antes del campo de nombre final.",
  },
  "pie.lema": { titulo: "Pie de página · Lema", ayuda: "La frase bajo el logo del pie." },
  "legal.privacidad": { titulo: "Legal · Privacidad", ayuda: AYUDA_LEGAL },
  "legal.terminos": { titulo: "Legal · Términos y condiciones", ayuda: AYUDA_LEGAL },
  "legal.reembolsos": { titulo: "Legal · Reembolsos", ayuda: AYUDA_LEGAL },
};

export function camposDe<K extends ClaveContenido>(
  clave: K,
  valor: ContenidoTienda[K],
): CampoContenido[] {
  switch (clave) {
    case "inicio.hero.etiqueta":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 60 }];
    case "inicio.hero.titulo":
      return [
        { ruta: "texto", etiqueta: "Título", maximo: 60 },
        { ruta: "acento", etiqueta: "Palabra resaltada", maximo: 30 },
      ];
    case "inicio.hero.bajada":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 220, area: true }];
    case "inicio.garantias": {
      const v = valor as ContenidoTienda["inicio.garantias"];
      return v.items.map((_, i) => ({
        ruta: `items.${i}.texto`,
        etiqueta: `Garantía ${i + 1}`,
        maximo: 48,
      }));
    }
    case "inicio.pasos": {
      const v = valor as ContenidoTienda["inicio.pasos"];
      return v.items.flatMap((_, i) => [
        { ruta: `items.${i}.titulo`, etiqueta: `Paso ${i + 1}: título`, maximo: 40 },
        { ruta: `items.${i}.texto`, etiqueta: `Paso ${i + 1}: texto`, maximo: 120, area: true },
      ]);
    }
    case "inicio.vip.titulo":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 60 }];
    case "inicio.vip.bajada":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 260, area: true }];
    case "inicio.final.titulo":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 70 }];
    case "pie.lema":
      return [{ ruta: "texto", etiqueta: "Texto", maximo: 100 }];
    case "legal.privacidad":
    case "legal.terminos":
    case "legal.reembolsos":
      return [
        { ruta: "titulo", etiqueta: "Título", maximo: 60 },
        { ruta: "actualizado", etiqueta: "Última actualización", maximo: 40 },
        { ruta: "texto", etiqueta: "Texto", maximo: 12_000, area: true, filas: 18 },
      ];
    default:
      return [];
  }
}

function leerRuta(objeto: unknown, ruta: string): unknown {
  let actual: unknown = objeto;
  for (const parte of ruta.split(".")) {
    if (actual === null || typeof actual !== "object") return undefined;
    actual = (actual as Record<string, unknown>)[parte];
  }
  return actual;
}

function escribirRuta(objeto: unknown, ruta: string, texto: string): void {
  const partes = ruta.split(".");
  let actual = objeto as Record<string, unknown>;
  for (const parte of partes.slice(0, -1)) {
    const siguiente = actual[parte];
    if (siguiente === null || typeof siguiente !== "object") return; // No se crean estructuras nuevas.
    actual = siguiente as Record<string, unknown>;
  }
  const ultima = partes.at(-1);
  if (ultima !== undefined && ultima in actual) actual[ultima] = texto;
}

/** Los valores actuales de los campos, como texto, para llenar el formulario. */
export function valoresIniciales(campos: CampoContenido[], valor: unknown): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const campo of campos) {
    const v = leerRuta(valor, campo.ruta);
    resultado[campo.ruta] = typeof v === "string" ? v : "";
  }
  return resultado;
}

/**
 * Aplica lo escrito en el formulario sobre una copia del valor actual. Solo cambia textos que ya
 * existen (los íconos y la cantidad de elementos no se tocan desde el formulario).
 */
export function aplicarValores<T>(
  actual: T,
  campos: CampoContenido[],
  valores: Record<string, string | string[]>,
): T {
  const copia = structuredClone(actual);
  for (const campo of campos) {
    const nuevo = valores[campo.ruta];
    escribirRuta(copia, campo.ruta, typeof nuevo === "string" ? nuevo : "");
  }
  return copia;
}
