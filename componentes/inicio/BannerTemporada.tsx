import Link from "next/link";
import { enlaceSeguro } from "../../lib/enlaces";
import type { BannerTemporada as DatosBanner } from "../../servidor/tienda/vitrina";
import { Icono } from "../comunes/Icono";

/** Tarjeta delgada con la cuenta regresiva a la próxima fecha especial. */
export function BannerTemporada({ banner }: { banner: DatosBanner }) {
  return (
    <section className="temporada" aria-label="Próxima fecha especial">
      <div className="contenedor">
        <div className="temporada__tarjeta">
          <div className="temporada__texto">
            <span className="temporada__icono" aria-hidden="true">
              <Icono nombre="calendario" />
            </span>
            <div>
              <strong>{banner.titulo}</strong>
              <span className="temporada__sub">{banner.subtitulo}</span>
            </div>
          </div>
          <Link href={enlaceSeguro(banner.ctaUrl, "/#detalles")}>
            {banner.ctaTexto} <Icono nombre="flecha" />
          </Link>
        </div>
      </div>
    </section>
  );
}
