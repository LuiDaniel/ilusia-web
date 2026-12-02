/**
 * Punto de entrada del Worker (wrangler.jsonc → "main"). Reutiliza el manejador `fetch` que
 * genera OpenNext y agrega el `scheduled` de las tareas programadas (docs/infraestructura.md).
 * Patrón oficial: https://opennext.js.org/cloudflare/howtos/custom-worker
 * No se reexportan clases Durable Object: la caché usa KV + D1 y memoryQueue (decisión 11).
 */
// @ts-expect-error `.open-next/worker.js` se genera en el build de OpenNext.
import { default as manejador } from "./.open-next/worker.js";
import { vencerPendientes } from "./tareas/vencerPedidos";

export default {
  fetch: manejador.fetch,

  async scheduled(controlador, env, ctx) {
    ctx.waitUntil(
      vencerPendientes(env.DB, controlador.scheduledTime).then(
        (r) => console.log("Vencimientos", r),
        (error) => console.error("Falló la tarea de vencimientos", error),
      ),
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
