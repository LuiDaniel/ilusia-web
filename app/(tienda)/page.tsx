import Link from "next/link";
import { AsiLoVaAVivir } from "../../componentes/inicio/AsiLoVaAVivir";
import { BannerTemporada } from "../../componentes/inicio/BannerTemporada";
import { BarraInferiorMovil } from "../../componentes/inicio/BarraInferiorMovil";
import { Catalogo } from "../../componentes/inicio/Catalogo";
import { ComoFunciona } from "../../componentes/inicio/ComoFunciona";
import { Confianza } from "../../componentes/inicio/Confianza";
import { Hero } from "../../componentes/inicio/Hero";
import { LlamadoFinal } from "../../componentes/inicio/LlamadoFinal";
import { Planes } from "../../componentes/inicio/Planes";
import { PreguntasFrecuentes } from "../../componentes/inicio/PreguntasFrecuentes";
import { SeccionVip } from "../../componentes/inicio/SeccionVip";
import { enlaceSeguro } from "../../lib/enlaces";
import { obtenerDatosInicio } from "../../servidor/tienda/inicio";

const ESCENAS_EN_EL_TELEFONO = 3;

/** Inicio: la tienda y la vitrina de Ilusia (docs/pagina-de-ventas.md). */
export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string | string[] }>;
}) {
  const { cat } = await searchParams;
  const datos = await obtenerDatosInicio(Date.now());
  const { contenido, ajustes } = datos;

  // El teléfono muestra los productos destacados; si no hay, los primeros del catálogo.
  const paraElTelefono = datos.destacados.length > 0 ? datos.destacados : datos.tarjetas;
  const escenas = paraElTelefono.slice(0, ESCENAS_EN_EL_TELEFONO).map((t) => t.vistaPrevia);
  const anuncio = datos.anuncioBanner;

  return (
    <>
      <main id="contenido">
        <Hero
          etiqueta={contenido["inicio.hero.etiqueta"]}
          titulo={contenido["inicio.hero.titulo"]}
          bajada={contenido["inicio.hero.bajada"]}
          garantias={contenido["inicio.garantias"]}
          escenas={escenas}
          anuncio={datos.anuncioHero}
        />
        {/* El banner del inicio reemplaza al de temporada mientras esté vigente. */}
        {!anuncio && datos.banner && <BannerTemporada banner={datos.banner} />}
        {anuncio && (
          <section className="temporada" aria-label="Anuncio">
            <div className="contenedor">
              <div className="temporada__tarjeta">
                <div className="temporada__texto">
                  <div>
                    <strong>{anuncio.titulo}</strong>
                    {anuncio.texto && <span className="temporada__sub">{anuncio.texto}</span>}
                  </div>
                </div>
                {anuncio.ctaTexto && anuncio.ctaUrl && (
                  <Link href={enlaceSeguro(anuncio.ctaUrl, "/#detalles")}>{anuncio.ctaTexto}</Link>
                )}
              </div>
            </div>
          </section>
        )}
        <Catalogo
          categorias={datos.categorias}
          productos={datos.tarjetas}
          categoriaInicial={typeof cat === "string" ? cat : undefined}
          numeroWhatsapp={ajustes.whatsapp}
        />
        <ComoFunciona pasos={contenido["inicio.pasos"]} />
        <AsiLoVaAVivir />
        <Planes planes={datos.planes} numeroWhatsapp={ajustes.whatsapp} />
        <SeccionVip
          titulo={contenido["inicio.vip.titulo"]}
          bajada={contenido["inicio.vip.bajada"]}
          numeroWhatsapp={ajustes.whatsapp}
        />
        <Confianza />
        <PreguntasFrecuentes preguntas={datos.preguntas} />
        <LlamadoFinal titulo={contenido["inicio.final.titulo"]} />
      </main>
      <BarraInferiorMovil numeroWhatsapp={ajustes.whatsapp} />
    </>
  );
}
