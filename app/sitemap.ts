import type { MetadataRoute } from "next";
import { urlSitio } from "../servidor/comun/entorno";
import { listarProductosActivos } from "../servidor/productos/consultas";

// Se arma en cada petición (y sale de la caché con etiquetas): el build no tiene datos reales.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await urlSitio();
  const productos = await listarProductosActivos();

  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...productos.map((p) => ({
      url: `${base}/p/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...["privacidad", "terminos", "reembolsos"].map((pagina) => ({
      url: `${base}/legal/${pagina}`,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];
}
