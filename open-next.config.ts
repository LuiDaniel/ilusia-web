import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

// Fase 0: solo la caché incremental en R2 (bucket NEXT_INC_CACHE_R2_BUCKET).
// Fase 1: al usar revalidateTag se agregan la cola (doQueue) y la caché de etiquetas
// (d1NextTagCache o doShardedTagCache). Ver docs/arquitectura.md §2.7 y §2.11.
export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
});
