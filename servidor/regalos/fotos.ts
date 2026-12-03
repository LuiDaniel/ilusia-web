import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, asc, count, eq, max, notInArray } from "drizzle-orm";
import { medios, regaloMedios, regalos } from "../../db/esquema";
import type { TipoFoto } from "../../lib/fotos";
import { hashToken } from "../../lib/hash";
import { baseDeDatos, ejecutarLote } from "../comun/auditoria";
import { ErrorNegocio } from "../comun/errores";
import { obtenerPimienta } from "../comun/secretos";

/**
 * Fotos de regalos guardadas en Workers KV mientras no haya R2 (decisión 26 de arquitectura.md).
 * Cada foto se entrega por `/api/fotos/<id>?f=<firma>`: la firma (HMAC con la pimienta) solo la
 * conoce quien ya puede ver el regalo (el editor o quien respondió la pregunta secreta), así que
 * el id solo no alcanza para ver una foto.
 */

export type FotoRegalo = { id: string; url: string };

const claveKv = (id: string) => `foto/${id}`;

async function kv(): Promise<KVNamespace> {
  const { env } = await getCloudflareContext({ async: true });
  if (!env.MEDIOS_KV) throw new ErrorNegocio("sin_kv", "Las fotos no están disponibles todavía.");
  return env.MEDIOS_KV;
}

export async function firmaFoto(id: string): Promise<string> {
  return (await hashToken(`foto:${id}`, await obtenerPimienta())).slice(0, 32);
}

async function urlFoto(id: string): Promise<string> {
  return `/api/fotos/${id}?f=${await firmaFoto(id)}`;
}

/** Fotos del regalo en orden, con su dirección firmada. */
export async function listarFotos(regaloId: string): Promise<FotoRegalo[]> {
  const filas = await baseDeDatos()
    .select({ id: medios.id })
    .from(regaloMedios)
    .innerJoin(medios, eq(medios.id, regaloMedios.medioId))
    .where(eq(regaloMedios.regaloId, regaloId))
    .orderBy(asc(regaloMedios.orden), asc(medios.creadoEn));
  return Promise.all(filas.map(async (f) => ({ id: f.id, url: await urlFoto(f.id) })));
}

export async function contarFotos(regaloId: string): Promise<number> {
  const [fila] = await baseDeDatos()
    .select({ n: count() })
    .from(regaloMedios)
    .where(eq(regaloMedios.regaloId, regaloId));
  return fila?.n ?? 0;
}

/** Guarda la foto en KV y luego su fila; si la base falla, la borra de KV. */
export async function guardarFoto(entrada: {
  regaloId: string;
  bytes: Uint8Array;
  tipo: TipoFoto;
  ancho: number | null;
  alto: number | null;
}): Promise<FotoRegalo> {
  const id = crypto.randomUUID();
  const almacen = await kv();
  // `creado`: la limpieza diaria solo borra huérfanas de más de un día (no las recién subidas).
  await almacen.put(claveKv(id), entrada.bytes, {
    metadata: { tipo: entrada.tipo, creado: Date.now() },
  });

  try {
    const bd = baseDeDatos();
    const [ultimo] = await bd
      .select({ orden: max(regaloMedios.orden) })
      .from(regaloMedios)
      .where(eq(regaloMedios.regaloId, entrada.regaloId));
    await ejecutarLote(bd, [
      bd.insert(medios).values({
        id,
        bucket: "kv",
        clave: claveKv(id),
        tipoMime: entrada.tipo,
        bytes: entrada.bytes.byteLength,
        ancho: entrada.ancho,
        alto: entrada.alto,
        dueno: "regalo",
      }),
      bd.insert(regaloMedios).values({
        regaloId: entrada.regaloId,
        medioId: id,
        orden: (ultimo?.orden ?? -1) + 1,
      }),
    ]);
  } catch (error) {
    await almacen.delete(claveKv(id)).catch(() => undefined);
    throw error;
  }
  return { id, url: await urlFoto(id) };
}

/** Quita una foto del regalo (solo si es de ese regalo). */
export async function quitarFoto(regaloId: string, medioId: string): Promise<void> {
  const bd = baseDeDatos();
  const [fila] = await bd
    .select({ clave: medios.clave })
    .from(regaloMedios)
    .innerJoin(medios, eq(medios.id, regaloMedios.medioId))
    .where(and(eq(regaloMedios.regaloId, regaloId), eq(regaloMedios.medioId, medioId)))
    .limit(1);
  if (!fila) return;
  await ejecutarLote(bd, [
    bd
      .delete(regaloMedios)
      .where(and(eq(regaloMedios.regaloId, regaloId), eq(regaloMedios.medioId, medioId))),
    bd.delete(medios).where(eq(medios.id, medioId)),
  ]);
  // Si esto falla, la limpieza diaria la borra (tareas/limpieza.ts).
  await (await kv()).delete(fila.clave).catch(() => undefined);
}

/**
 * Los bytes de una foto para entregarla, o null. No se entrega si su regalo fue despublicado
 * (por ejemplo, ante un reclamo).
 */
export async function leerFoto(
  id: string,
  firma: string,
): Promise<{ bytes: ArrayBuffer; tipo: string } | null> {
  if (!/^[0-9a-f-]{36}$/.test(id) || firma !== (await firmaFoto(id))) return null;
  const [fila] = await baseDeDatos()
    .select({ clave: medios.clave, tipo: medios.tipoMime })
    .from(medios)
    .innerJoin(regaloMedios, eq(regaloMedios.medioId, medios.id))
    .innerJoin(regalos, eq(regalos.id, regaloMedios.regaloId))
    .where(
      and(eq(medios.id, id), eq(medios.bucket, "kv"), notInArray(regalos.estado, ["despublicado"])),
    )
    .limit(1);
  if (!fila) return null;
  const bytes = await (await kv()).get(fila.clave, "arrayBuffer");
  return bytes ? { bytes, tipo: fila.tipo } : null;
}
