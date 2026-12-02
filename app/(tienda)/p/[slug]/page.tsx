import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FichaProducto } from "../../../../componentes/ficha/FichaProducto";
import { TarjetaRelacionada } from "../../../../componentes/ficha/TarjetaRelacionada";
import { enlaceSeguro } from "../../../../lib/enlaces";
import { obtenerProductoActivo } from "../../../../servidor/productos/consultas";
import { obtenerDatosFicha } from "../../../../servidor/tienda/ficha";

type Parametros = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const producto = await obtenerProductoActivo(slug);
  if (!producto) return { title: "Detalle no encontrado" };

  const titulo = producto.seoTitulo ?? producto.nombre;
  const descripcion = producto.seoDescripcion ?? producto.descripcionCorta;
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: `/p/${producto.slug}` },
    openGraph: { title: titulo, description: descripcion, url: `/p/${producto.slug}` },
  };
}

/** Ficha de producto (docs/pagina-de-ventas.md §6.10). */
export default async function FichaDeProducto({ params }: Parametros) {
  const { slug } = await params;
  const datos = await obtenerDatosFicha(slug, Date.now());
  if (!datos) notFound();

  const { producto, niveles, relacionados, ajustes, anuncio } = datos;

  return (
    <main id="contenido" className="ficha">
      <div className="contenedor">
        <nav className="ficha__migas" aria-label="Ruta">
          <Link href="/#detalles">← Todos los detalles</Link>
        </nav>

        {anuncio && (
          <aside className="ficha__anuncio" aria-label="Anuncio">
            <strong>{anuncio.titulo}</strong>
            {anuncio.texto && <span> {anuncio.texto}</span>}
            {anuncio.ctaTexto && anuncio.ctaUrl && (
              <Link href={enlaceSeguro(anuncio.ctaUrl, "/#detalles")}>{anuncio.ctaTexto}</Link>
            )}
          </aside>
        )}

        <FichaProducto producto={producto} niveles={niveles} numeroWhatsapp={ajustes.whatsapp} />

        {relacionados.length > 0 && (
          <section className="ficha__relacionados" aria-labelledby="titulo-relacionados">
            <h2 id="titulo-relacionados">También te puede gustar</h2>
            <div className="rejilla rejilla--tres">
              {relacionados.map((r) => (
                <TarjetaRelacionada key={r.id} producto={r} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
