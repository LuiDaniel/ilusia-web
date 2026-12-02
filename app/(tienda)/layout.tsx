import { BarraAnuncio } from "../../componentes/comunes/BarraAnuncio";
import { BotonWhatsApp } from "../../componentes/comunes/BotonWhatsApp";
import { NombreProvider } from "../../componentes/comunes/NombreProvider";
import { PiePagina } from "../../componentes/comunes/PiePagina";
import { Simbolos } from "../../componentes/comunes/Simbolos";
import { BarraSuperior } from "../../componentes/inicio/BarraSuperior";
import { elegirAnuncio } from "../../lib/anuncios";
import { obtenerAjustes } from "../../servidor/ajustes/consultas";
import { listarAnunciosEncendidos } from "../../servidor/anuncios/consultas";
import { obtenerContenido } from "../../servidor/contenido/consultas";
import "../../estilos/inicio.css";
import "../../estilos/escenas.css";
import "../../estilos/ficha.css";

// Las páginas de la tienda se arman en cada visita; lo costoso (consultas a D1) está en la
// caché de datos con etiquetas. Así el build nunca lee datos de una base vacía.
export const dynamic = "force-dynamic";

/** Barra, pie y elementos fijos de las páginas públicas de la tienda. */
export default async function LayoutTienda({ children }: { children: React.ReactNode }) {
  const [ajustes, contenido, anuncios] = await Promise.all([
    obtenerAjustes(),
    obtenerContenido(),
    listarAnunciosEncendidos(),
  ]);
  const anuncio = elegirAnuncio(anuncios, "barra_superior", Date.now());

  return (
    <NombreProvider>
      <Simbolos />
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      {anuncio && <BarraAnuncio anuncio={anuncio} />}
      <BarraSuperior />
      {children}
      <PiePagina
        lema={contenido["pie.lema"].texto}
        numeroWhatsapp={ajustes.whatsapp}
        tiktok={ajustes.tiktok}
        instagram={ajustes.instagram}
      />
      <BotonWhatsApp numeroWhatsapp={ajustes.whatsapp} />
    </NombreProvider>
  );
}
