import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const URL_POR_DEFECTO = "http://localhost:3000";

/**
 * URL pública del sitio (variable `URL_SITIO` de wrangler.jsonc) para enlaces absolutos,
 * metadatos y sitemap. Si no hay contexto de Cloudflare (por ejemplo durante `next build`),
 * usa la variable de entorno o localhost.
 */
export async function urlSitio(): Promise<string> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.URL_SITIO) return env.URL_SITIO;
  } catch {
    // Sin contexto de Cloudflare: se usa el respaldo.
  }
  return process.env.URL_SITIO ?? URL_POR_DEFECTO;
}
