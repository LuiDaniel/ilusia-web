/**
 * Punto de entrada del Worker (wrangler.jsonc → "main"). Reutiliza el manejador `fetch` que
 * genera OpenNext y agrega el `scheduled` de las tareas programadas (docs/infraestructura.md).
 * Patrón oficial: https://opennext.js.org/cloudflare/howtos/custom-worker
 * No se reexportan clases Durable Object: la caché usa KV + D1 y memoryQueue (decisión 11).
 */
// @ts-expect-error `.open-next/worker.js` se genera en el build de OpenNext.
import { default as manejador } from "./.open-next/worker.js";
import { correrDiarias } from "./tareas/diarias";
import { vencerPendientes } from "./tareas/vencerPedidos";

/** Debe coincidir con "triggers.crons" de wrangler.jsonc; cualquier otro es el de cada hora. */
const CRON_DIARIO = "0 8 * * *";

export default {
  fetch: manejador.fetch,

  async scheduled(controlador, env, ctx) {
    const tarea =
      controlador.cron === CRON_DIARIO
        ? correrDiarias(env.DB, env.MEDIOS_KV, controlador.scheduledTime).then((r) =>
            console.log("Tareas diarias", r),
          )
        : vencerPendientes(env.DB, controlador.scheduledTime).then((r) =>
            console.log("Vencimientos", r),
          );
    ctx.waitUntil(
      tarea.catch((error) => console.error(`Falló el cron ${controlador.cron}`, error)),
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
