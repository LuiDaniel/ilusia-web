import { enlaceWhatsapp, MENSAJE_GENERAL } from "../../lib/whatsapp";
import { LogoSvg } from "./LogoSvg";

/**
 * Pie de página, con los enlaces legales. El Libro de Reclamaciones se agrega con la
 * formalización (fase 6).
 */
export function PiePagina({
  lema,
  numeroWhatsapp,
  tiktok,
  instagram,
}: {
  lema: string;
  numeroWhatsapp: string | null;
  tiktok: string | null;
  instagram: string | null;
}) {
  return (
    <footer className="pie">
      <div className="contenedor">
        <div className="pie__marca">
          <LogoSvg className="pie__logo" />
          <p>{lema}</p>
        </div>
        <div>
          <h3>Ilusia</h3>
          <ul>
            <li>
              <a href="/#detalles">Detalles</a>
            </li>
            <li>
              <a href="/#vip">VIP</a>
            </li>
            <li>
              <a href="/#preguntas">Preguntas</a>
            </li>
          </ul>
        </div>
        <div>
          <h3>Síguenos</h3>
          <ul>
            {tiktok && (
              <li>
                <a href={tiktok} target="_blank" rel="noopener noreferrer">
                  TikTok
                </a>
              </li>
            )}
            {instagram && (
              <li>
                <a href={instagram} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              </li>
            )}
            <li>
              <a
                href={enlaceWhatsapp(numeroWhatsapp, MENSAJE_GENERAL)}
                target="_blank"
                rel="noopener"
              >
                WhatsApp
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h3>Legal</h3>
          <ul>
            <li>
              <a href="/legal/privacidad">Privacidad</a>
            </li>
            <li>
              <a href="/legal/terminos">Términos</a>
            </li>
            <li>
              <a href="/legal/reembolsos">Reembolsos</a>
            </li>
          </ul>
        </div>
        <p className="pie__legal">© {new Date().getFullYear()} Ilusia. Hecho en Perú.</p>
      </div>
    </footer>
  );
}
