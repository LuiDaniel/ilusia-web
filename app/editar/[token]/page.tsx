import type { Metadata } from "next";
import Link from "next/link";
import { Editor } from "../../../componentes/editor/Editor";
import { formatearFechaHoraLima, formatearFechaLima } from "../../../lib/fechas";
import { enlaceDeMusica, musicaGuardada } from "../../../lib/musica";
import { datosGuardados, datosIniciales } from "../../../lib/plantillas";
import { configDe } from "../../../plantillas";
import { urlSitio } from "../../../servidor/comun/entorno";
import { regaloPorToken } from "../../../servidor/regalos/editor";
import { listarFotos } from "../../../servidor/regalos/fotos";
import "../../../estilos/regalo.css";
import "../../../estilos/editor.css";

// Privado de cada comprador: siempre al día, nunca en caché.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Personaliza tu detalle",
  robots: { index: false, follow: false },
  // El token va en la dirección: que no viaje a otros sitios al tocar un enlace.
  referrer: "no-referrer",
};

type Parametros = { params: Promise<{ token: string }> };

/** Editor del comprador (docs/flujo-de-compra.md §3.4). El token es la única llave. */
export default async function PaginaEditor({ params }: Parametros) {
  const { token } = await params;
  const regalo = await regaloPorToken(token);

  if (!regalo) {
    return (
      <main id="contenido" className="regalo regalo--aviso">
        <div className="regalo__aviso">
          <h1>Este link no funciona</h1>
          <p>
            Puede que esté incompleto o que te hayamos enviado uno nuevo. Escríbenos por WhatsApp
            con tu número de pedido y te ayudamos.
          </p>
          <Link className="btn" href="/">
            Ir a Ilusia
          </Link>
        </div>
      </main>
    );
  }

  const config = configDe(regalo.plantilla);
  const datos = config ? datosIniciales(config, datosGuardados(config, regalo.datos)) : {};
  const publicado = regalo.estado === "publicado";
  const enlace = publicado ? `${await urlSitio()}/para/${regalo.codigo}` : null;
  const fueraDeLinea = regalo.estado === "despublicado" || regalo.estado === "vencido";

  // Extras del nivel (niveles.limites): lo que no permite, ni se muestra ni se acepta.
  const { limites } = regalo;
  const tienePlus = limites.fotos > 0 || limites.musica || limites.pregunta_secreta;
  const musica = musicaGuardada(regalo.musica);
  const plus = tienePlus
    ? {
        maximoFotos: limites.fotos,
        permitePregunta: limites.pregunta_secreta,
        permiteMusica: limites.musica,
        fotos: limites.fotos > 0 ? await listarFotos(regalo.regaloId) : [],
        pregunta: regalo.pregunta ?? "",
        tieneRespuesta: regalo.tieneRespuesta,
        musica: musica ? enlaceDeMusica(musica) : "",
      }
    : null;
  const nombreNivel = { basico: "Básico", plus: "Plus", vip: "VIP" }[regalo.nivel] ?? regalo.nivel;

  return (
    <main id="contenido" className="pagina-editor">
      <header className="pagina-editor__cabecera">
        <Link className="pagina-editor__marca" href="/">
          ilusia
        </Link>
        <h1>Personaliza tu detalle</h1>
        <p>
          {regalo.producto} · plan {nombreNivel}
          {regalo.venceEn && (
            <> · en línea hasta el {formatearFechaLima(regalo.venceEn.getTime())}</>
          )}
        </p>
        {limites.aviso_apertura && regalo.vecesAbierto > 0 && regalo.abiertoPrimeraVezEn && (
          <p className="pagina-editor__abierto" role="status">
            💌 Tu regalo fue abierto {regalo.vecesAbierto}{" "}
            {regalo.vecesAbierto === 1 ? "vez" : "veces"}. La primera vez:{" "}
            {formatearFechaHoraLima(regalo.abiertoPrimeraVezEn.getTime())}
          </p>
        )}
      </header>

      {fueraDeLinea ? (
        <p className="editor__aviso" role="status">
          Este regalo ya no está en línea. Escríbenos por WhatsApp con tu número de pedido y lo
          revisamos.
        </p>
      ) : (
        <Editor
          token={token}
          plantilla={regalo.plantilla}
          datosIniciales={datos}
          publicado={publicado}
          enlaceInicial={enlace}
          plus={plus}
        />
      )}
    </main>
  );
}
