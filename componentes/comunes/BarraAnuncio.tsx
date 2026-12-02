import Link from "next/link";
import { enlaceSeguro } from "../../lib/enlaces";
import type { AnuncioTienda } from "../../servidor/anuncios/consultas";

/** Franja delgada arriba de todo con el anuncio de la ubicación `barra_superior`. */
export function BarraAnuncio({ anuncio }: { anuncio: AnuncioTienda }) {
  return (
    <aside className={`anuncio anuncio--${anuncio.estilo}`} aria-label="Anuncio">
      <div className="contenedor">
        <p>
          <strong>{anuncio.titulo}</strong>
          {anuncio.texto && <span> {anuncio.texto}</span>}
        </p>
        {anuncio.ctaTexto && anuncio.ctaUrl && (
          <Link href={enlaceSeguro(anuncio.ctaUrl, "/")}>{anuncio.ctaTexto}</Link>
        )}
      </div>
    </aside>
  );
}
