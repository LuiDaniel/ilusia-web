// Dónde viven las fotos, los videos y los HTML. Se usa R2; si no está conectado en wrangler.jsonc, KV (el almacén anterior).
// Cada archivo se guarda una sola vez con una clave única y nunca se reescribe: por eso las demoras de KV no se notan.

export type Tramo = { offset: number; length: number };
type Contenido = ArrayBuffer | Blob | ReadableStream;
/** `tramo` es null si se pidió una parte que no existe; ahí `cuerpo` también lo es. */
export type Leido = { tam: number; etag: string; tramo: Tramo | null | undefined; cuerpo: ReadableStream | ArrayBuffer | null };

export type Listado = { clave: string; subido: number; tam: number };

export interface Almacen {
  /** Tamaño real, o null si el archivo no existe. */
  tam(clave: string): Promise<number | null>;
  /** `elegir` recibe el tamaño y dice qué parte se quiere. */
  leer(clave: string, elegir?: (tam: number) => Tramo | null | undefined): Promise<Leido | null>;
  guardar(clave: string, contenido: Contenido): Promise<void>;
  borrar(claves: string[]): Promise<void>;
  listar(prefijo: string): Promise<Listado[]>;
}

const enR2 = (r2: R2Bucket): Almacen => ({
  tam: async (clave) => (await r2.head(clave))?.size ?? null,
  async leer(clave, elegir) {
    const info = elegir ? await r2.head(clave) : null;
    const tramo = elegir && info ? elegir(info.size) : undefined;
    if (info && tramo === null) return { tam: info.size, etag: info.httpEtag, tramo, cuerpo: null };
    const o = await r2.get(clave, tramo ? { range: tramo } : undefined);
    return o && { tam: o.size, etag: o.httpEtag, tramo, cuerpo: o.body };
  },
  guardar: async (clave, contenido) => { await r2.put(clave, contenido); },
  async borrar(claves) {
    for (let i = 0; i < claves.length; i += 1000) await r2.delete(claves.slice(i, i + 1000));
  },
  async listar(prefix) {
    const todos: Listado[] = [];
    let cursor: string | undefined;
    do {
      const lote = await r2.list({ prefix, ...(cursor ? { cursor } : {}) });
      todos.push(...lote.objects.map((o) => ({ clave: o.key, subido: o.uploaded.getTime(), tam: o.size })));
      cursor = lote.truncated ? lote.cursor : undefined;
    } while (cursor);
    return todos;
  },
});

/** KV no informa el tamaño ni la fecha: se guardan junto a cada archivo. */
type Ficha = { tam: number; subido: number };

const enKV = (kv: KVNamespace): Almacen => ({
  async tam(clave) {
    const { value, metadata } = await kv.getWithMetadata<Ficha>(clave, "stream");
    await value?.cancel();
    return value && metadata ? metadata.tam : null;
  },
  async leer(clave, elegir) {
    const { value, metadata } = await kv.getWithMetadata<Ficha>(clave, "stream");
    if (!value || !metadata) return null;
    const { tam } = metadata;
    const tramo = elegir?.(tam);
    const datos = { tam, etag: `"${clave.slice(clave.lastIndexOf("/") + 1)}"`, tramo };
    if (tramo === null) { await value.cancel(); return { ...datos, cuerpo: null }; }
    // KV entrega siempre el archivo entero: si se pide una parte, se recorta aquí.
    if (tramo && tramo.length < tam) {
      return { ...datos, cuerpo: (await new Response(value).arrayBuffer()).slice(tramo.offset, tramo.offset + tramo.length) };
    }
    return { ...datos, cuerpo: value.pipeThrough(new FixedLengthStream(tam)) };
  },
  async guardar(clave, contenido) {
    const datos = contenido instanceof ArrayBuffer ? contenido : await new Response(contenido).arrayBuffer();
    const metadata: Ficha = { tam: datos.byteLength, subido: Date.now() };
    await kv.put(clave, datos, { metadata });
  },
  borrar: async (claves) => { await Promise.all(claves.map((c) => kv.delete(c))); },
  async listar(prefix) {
    const todos: Listado[] = [];
    let cursor: string | undefined;
    do {
      const lote = await kv.list<Ficha>({ prefix, ...(cursor ? { cursor } : {}) });
      todos.push(...lote.keys.map((k) => ({ clave: k.name, subido: k.metadata?.subido ?? 0, tam: k.metadata?.tam ?? 0 })));
      cursor = lote.list_complete ? undefined : lote.cursor;
    } while (cursor);
    return todos;
  },
});

export function almacen(env: Env): Almacen {
  const { ARCHIVOS, ARCHIVOS_KV } = env as { ARCHIVOS?: R2Bucket; ARCHIVOS_KV?: KVNamespace };
  if (ARCHIVOS) return enR2(ARCHIVOS);
  if (ARCHIVOS_KV) return enKV(ARCHIVOS_KV);
  throw new Error("Falta conectar R2 (ARCHIVOS) o KV (ARCHIVOS_KV) en wrangler.jsonc.");
}
