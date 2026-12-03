import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ClaveContenido } from "../../../../lib/contenidoInicial";
import { leerTextoLegal } from "../../../../lib/textoLegal";
import { enlaceWhatsapp, MENSAJE_GENERAL } from "../../../../lib/whatsapp";
import { obtenerAjustes } from "../../../../servidor/ajustes/consultas";
import { obtenerContenido } from "../../../../servidor/contenido/consultas";
import "../../../../estilos/legal.css";

type Parametros = { params: Promise<{ pagina: string }> };

/** Dirección → clave del texto en `contenido` (se edita en el panel). */
const PAGINAS = {
  privacidad: "legal.privacidad",
  terminos: "legal.terminos",
  reembolsos: "legal.reembolsos",
} as const satisfies Record<string, ClaveContenido>;

type Pagina = keyof typeof PAGINAS;

const esPagina = (pagina: string): pagina is Pagina => Object.hasOwn(PAGINAS, pagina);

// ISR como el resto de la tienda (decisión 21): los cambios del panel llegan por etiquetas.
export const revalidate = 3600;

export function generateStaticParams(): { pagina: string }[] {
  return [];
}

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { pagina } = await params;
  if (!esPagina(pagina)) return { title: "Página no encontrada" };
  const { titulo } = (await obtenerContenido())[PAGINAS[pagina]];
  return { title: titulo, alternates: { canonical: `/legal/${pagina}` } };
}

/** Privacidad, términos y reembolsos (docs/negocio.md §1.8). */
export default async function PaginaLegal({ params }: Parametros) {
  const { pagina } = await params;
  if (!esPagina(pagina)) notFound();

  const [contenido, ajustes] = await Promise.all([obtenerContenido(), obtenerAjustes()]);
  const { titulo, actualizado, texto } = contenido[PAGINAS[pagina]];

  return (
    <main id="contenido" className="legal">
      <article className="contenedor legal__cuerpo">
        <h1>{titulo}</h1>
        <p className="legal__fecha">Última actualización: {actualizado}</p>
        {leerTextoLegal(texto).map((bloque, i) => {
          // Índice como clave: los bloques no se reordenan.
          const clave = `${bloque.tipo}-${i}`;
          if (bloque.tipo === "titulo") return <h2 key={clave}>{bloque.texto}</h2>;
          if (bloque.tipo === "lista") {
            return (
              <ul key={clave}>
                {bloque.items.map((item, j) => (
                  <li key={`${clave}-${j}`}>{item}</li>
                ))}
              </ul>
            );
          }
          return <p key={clave}>{bloque.texto}</p>;
        })}

        <aside className="legal__contacto" aria-label="Contacto">
          <p>¿Dudas o algún pedido sobre tus datos o tu compra?</p>
          <a
            className="btn-sec"
            href={enlaceWhatsapp(ajustes.whatsapp, MENSAJE_GENERAL)}
            target="_blank"
            rel="noopener"
          >
            Escríbenos por WhatsApp
          </a>
        </aside>
      </article>
    </main>
  );
}
