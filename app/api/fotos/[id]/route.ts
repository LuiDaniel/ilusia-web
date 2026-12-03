import { leerFoto } from "../../../../servidor/regalos/fotos";

export const dynamic = "force-dynamic";

/**
 * Entrega una foto de regalo guardada en KV. Necesita la firma `?f=` que solo reciben el editor
 * y quien ya puede ver el regalo (servidor/regalos/fotos.ts). Privada: no la guardan cachés
 * compartidas; el navegador sí, porque una foto nunca cambia (un cambio es una foto nueva).
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const firma = new URL(request.url).searchParams.get("f") ?? "";
  const foto = await leerFoto(id, firma);
  if (!foto) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });

  return new Response(foto.bytes, {
    headers: {
      "Content-Type": foto.tipo,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
