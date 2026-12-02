/**
 * Carga los datos iniciales de la tienda (db/semilla/datos.ts) en una base D1.
 *
 *   npm run db:semilla:local     → D1 local (.wrangler/state)
 *   npm run db:semilla:preview   → D1 remota de preview
 *   npm run db:semilla:remoto    → D1 remota de producción
 *
 * Es segura de repetir: usa INSERT … ON CONFLICT DO NOTHING, así que no pisa lo que ya se
 * editó desde el panel. Genera un archivo .sql en .wrangler/ y lo ejecuta con Wrangler.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/d1";
import * as esquema from "./esquema";
import * as datos from "./semilla/datos";

type Destino = "local" | "preview" | "remoto";

const ARGUMENTOS_WRANGLER: Record<Destino, string[]> = {
  local: ["--local"],
  preview: ["--remote", "--env", "preview"],
  remoto: ["--remote"],
};

type Sentencia = { sql: string; params: unknown[] };

/** Escribe un valor como literal SQL. Solo se usa con datos de la propia semilla. */
function literal(valor: unknown): string {
  if (valor === null || valor === undefined) return "NULL";
  if (typeof valor === "number") return String(valor);
  if (typeof valor === "boolean") return valor ? "1" : "0";
  if (valor instanceof Date) return String(valor.getTime());
  return `'${String(valor).replace(/'/g, "''")}'`;
}

function enLinea({ sql, params }: Sentencia): string {
  let i = 0;
  return `${sql.replace(/\?/g, () => literal(params[i++]))};`;
}

export function generarSql(): string {
  // Base "de mentira": solo sirve para que Drizzle arme el SQL, no se conecta a nada.
  // `toSQL()` no ejecuta nada, así que alcanza con un objeto vacío en lugar de D1.
  const bd = drizzle({} as unknown as D1Database, { schema: esquema });
  const sentencias: Sentencia[] = [];
  const ahora = datos.productosFecha.activadoEn;

  const agregar = (consulta: { toSQL: () => Sentencia }) => sentencias.push(consulta.toSQL());

  for (const c of datos.categorias) {
    agregar(bd.insert(esquema.categorias).values(c).onConflictDoNothing());
  }

  for (const n of datos.niveles) {
    agregar(bd.insert(esquema.niveles).values(n).onConflictDoNothing());
  }

  datos.productos.forEach((p, indice) => {
    agregar(
      bd
        .insert(esquema.productos)
        .values({
          id: p.id,
          slug: p.slug,
          plantilla: p.slug,
          vistaPrevia: p.vistaPrevia,
          nombre: p.nombre,
          descripcion: p.descripcion,
          descripcionCorta: p.descripcionCorta,
          estado: "activo",
          destacado: p.destacado ?? false,
          nuevoHasta: p.nuevoHasta ?? null,
          orden: indice + 1,
          activadoEn: ahora,
        })
        .onConflictDoNothing(),
    );
    for (const categoriaId of p.categorias) {
      agregar(
        bd
          .insert(esquema.productoCategorias)
          .values({ productoId: p.id, categoriaId })
          .onConflictDoNothing(),
      );
    }
    for (const [nivel, precio] of [
      ["basico", p.basicoCentimos],
      ["plus", p.basicoCentimos + datos.PRECIO_PLUS_EXTRA_CENTIMOS],
    ] as const) {
      agregar(
        bd
          .insert(esquema.productoPrecios)
          .values({ productoId: p.id, nivel, precioCentimos: precio })
          .onConflictDoNothing(),
      );
    }
  });

  for (const c of datos.campanas) {
    agregar(
      bd
        .insert(esquema.campanas)
        .values({
          id: c.id,
          slug: c.slug,
          nombre: c.nombre,
          fechaEvento: c.fechaEvento,
          mostrarDesde: c.mostrarDesde,
          textoBanner: "Pide hoy y lo tienes listo en minutos.",
          ctaTexto: c.ctaTexto,
          ctaUrl: c.ctaUrl,
        })
        .onConflictDoNothing(),
    );
    c.productos.forEach((productoId, orden) => {
      agregar(
        bd
          .insert(esquema.campanaProductos)
          .values({ campanaId: c.id, productoId, orden })
          .onConflictDoNothing(),
      );
    });
  }

  for (const [clave, valor] of Object.entries(datos.contenido)) {
    agregar(bd.insert(esquema.contenido).values({ clave, valor }).onConflictDoNothing());
  }

  datos.preguntas.forEach((q, i) => {
    agregar(
      bd
        .insert(esquema.preguntas)
        .values({ id: `preg-${i + 1}`, ...q, orden: i + 1 })
        .onConflictDoNothing(),
    );
  });

  for (const [clave, valor] of Object.entries(datos.ajustes)) {
    agregar(bd.insert(esquema.ajustes).values({ clave, valor }).onConflictDoNothing());
  }

  return `${sentencias.map(enLinea).join("\n")}\n`;
}

function main() {
  const destino = process.argv[2] as Destino | undefined;
  if (!destino || !(destino in ARGUMENTOS_WRANGLER)) {
    console.error("Uso: tsx db/semilla.ts <local|preview|remoto>");
    process.exit(1);
  }

  mkdirSync(".wrangler", { recursive: true });
  const archivo = `.wrangler/semilla-${destino}.sql`;
  writeFileSync(archivo, generarSql(), "utf8");
  console.log(`SQL generado en ${archivo}`);

  const resultado = spawnSync(
    "npx",
    ["wrangler", "d1", "execute", "DB", ...ARGUMENTOS_WRANGLER[destino], "--file", archivo],
    { stdio: "inherit", shell: true },
  );
  process.exit(resultado.status ?? 1);
}

// Solo se ejecuta al correr el archivo directamente (no al importarlo en las pruebas).
if (process.argv[1]?.replace(/\\/g, "/").endsWith("db/semilla.ts")) main();
