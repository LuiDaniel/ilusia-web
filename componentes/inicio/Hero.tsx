import Link from "next/link";
import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { enlaceSeguro } from "../../lib/enlaces";
import { partirAcento } from "../../lib/textos";
import type { AnuncioTienda } from "../../servidor/anuncios/consultas";
import { type GloboCielo, GlobosFlotantes } from "../comunes/GlobosFlotantes";
import { Icono } from "../comunes/Icono";
import { EscenasRotativas } from "./EscenasRotativas";
import { Personalizador } from "./Personalizador";

const GLOBOS: GloboCielo[] = [
  { x: 4, y: 62, s: 0.9, t: 8, o: 0.9 },
  { x: 46, y: 8, s: 0.55, t: 10, o: 0.45, b: 1, d: -3 },
  { x: 88, y: 70, s: 0.7, t: 9, o: 0.6, d: -5 },
  { x: 92, y: 6, s: 0.45, t: 11, o: 0.35, b: 1.5, d: -2, claro: true },
  { x: 28, y: 84, s: 0.4, t: 12, o: 0.3, b: 2, d: -7, claro: true },
];

type Propiedades = {
  etiqueta: ContenidoTienda["inicio.hero.etiqueta"];
  titulo: ContenidoTienda["inicio.hero.titulo"];
  bajada: ContenidoTienda["inicio.hero.bajada"];
  garantias: ContenidoTienda["inicio.garantias"];
  /** Claves de las mini demos que rotan en el teléfono. */
  escenas: string[];
  /** Anuncio de la ubicación `hero` (panel → Anuncios), si hay uno vigente. */
  anuncio?: AnuncioTienda | null;
};

/** Primera pantalla: título, "¿Para quién es?", garantías y el teléfono con demos en vivo. */
export function Hero({ etiqueta, titulo, bajada, garantias, escenas, anuncio }: Propiedades) {
  const partes = partirAcento(titulo.texto, titulo.acento);

  return (
    <section className="hero" id="hero" aria-labelledby="titulo-hero">
      <GlobosFlotantes globos={GLOBOS} />

      <div className="contenedor">
        <div className="hero__texto">
          <p className="etiqueta">{etiqueta.texto}</p>
          <h1 id="titulo-hero">
            {partes.antes}
            {partes.acento && <span className="acento">{partes.acento}</span>}
            {partes.despues}
          </h1>
          <p className="hero__bajada">{bajada.texto}</p>
          {anuncio && (
            <p className="hero__anuncio">
              <strong>{anuncio.titulo}</strong>
              {anuncio.texto && <span> {anuncio.texto}</span>}
              {anuncio.ctaTexto && anuncio.ctaUrl && (
                <Link href={enlaceSeguro(anuncio.ctaUrl, "/#detalles")}>{anuncio.ctaTexto}</Link>
              )}
            </p>
          )}

          <Personalizador idCampo="nombre-hero" />

          <ul className="garantias">
            {garantias.items.map((garantia) => (
              <li key={garantia.texto}>
                <Icono nombre={garantia.icono} />
                {garantia.texto}
              </li>
            ))}
          </ul>
        </div>

        {escenas.length > 0 && (
          <figure className="hero__vitrina">
            <div className="telefono">
              <div className="pantalla pantalla--hero">
                <EscenasRotativas claves={escenas} />
              </div>
            </div>
            <figcaption>
              <span className="punto-vivo" aria-hidden="true" />
              Vista previa en vivo con su nombre
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
