import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VistaPrevia } from "../../../../componentes/vistas-previas/VistaPrevia";
import { obtenerProductoActivo } from "../../../../servidor/productos/consultas";

type Parametros = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { slug } = await params;
  const producto = await obtenerProductoActivo(slug);
  return {
    title: producto ? `Demo de ${producto.nombre}` : "Demo no encontrada",
    // La demo es una vista de la ficha: que Google indexe la ficha, no esta pantalla.
    robots: { index: false },
  };
}

/** Demo a pantalla completa con marca de agua "Vista previa" (docs/arquitectura.md §2.5). */
export default async function DemoDeProducto({ params }: Parametros) {
  const { slug } = await params;
  const producto = await obtenerProductoActivo(slug);
  if (!producto) notFound();

  return (
    <main id="contenido" className="demo">
      <div className="demo__telefono">
        <div className="telefono">
          <div className="pantalla">
            <VistaPrevia clave={producto.vistaPrevia} />
          </div>
        </div>
        <p className="demo__marca">Vista previa</p>
      </div>
      <div className="demo__acciones">
        <Link className="btn" href={`/p/${producto.slug}`}>
          Lo quiero
        </Link>
        <Link className="btn-sec" href="/#detalles">
          Seguir viendo
        </Link>
      </div>
    </main>
  );
}
