import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

// Sin R2 (aún no hay tarjeta para activarlo):
// - Caché incremental en Workers KV (binding NEXT_INC_CACHE_KV). Eventualmente consistente.
// - Caché de etiquetas en D1 (binding NEXT_TAG_CACHE_D1, tabla "revalidations"), para
//   que revalidateTag funcione al guardar en el panel.
// - Sin cola: solo hace falta con revalidación por tiempo (`revalidate: N`), que no usamos.
//   Toda la revalidación de Ilusia es por etiquetas (docs/arquitectura.md §2.7).
//
// Para volver a R2 cuando esté activo: ver docs/arquitectura.md, decisión 11.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
});
