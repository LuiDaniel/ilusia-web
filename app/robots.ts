import type { MetadataRoute } from "next";
import { urlSitio } from "../servidor/comun/entorno";

export const dynamic = "force-dynamic";

/** Los regalos, el editor, los pedidos, el panel y la API no deben aparecer en Google. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await urlSitio();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/para", "/editar", "/pedido", "/admin", "/api"] },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
