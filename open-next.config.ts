import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

// Sin R2 (aún no hay tarjeta para activarlo):
// - Caché incremental en Workers KV (binding NEXT_INC_CACHE_KV). Eventualmente consistente.
//   Guarda los datos (unstable_cache) y las páginas ya armadas de la tienda (ISR).
// - Caché de etiquetas en D1 (binding NEXT_TAG_CACHE_D1, tabla "revalidations"), para
//   que revalidateTag funcione al guardar en el panel.
// - Cola en memoria: cuando una página vence (cada hora o al revalidar una etiqueta), se sirve
//   la copia anterior y el Worker se pide a sí mismo la nueva (WORKER_SELF_REFERENCE).
//   Es gratis; la cola de Durable Objects solo vale la pena con mucho tráfico.
// - Intercepción de caché: si la página ya está armada (y sus etiquetas siguen vigentes), se
//   responde sin arrancar Next.js. Es lo que deja el CPU por visita cerca de los 10 ms del plan
//   gratis. Debe apagarse si algún día se usa PPR.
//
// Decisiones 11 y 21 de docs/arquitectura.md. Para volver a R2: decisión 11.
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
  enableCacheInterception: true,
});
