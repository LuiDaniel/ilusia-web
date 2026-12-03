import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AbrirRegalo } from "../../../componentes/regalo/AbrirRegalo";
import { PreguntaSecreta } from "../../../componentes/regalo/PreguntaSecreta";
import { enlaceWhatsapp } from "../../../lib/whatsapp";
import { cargadorDe } from "../../../plantillas";
import { obtenerAjustes } from "../../../servidor/ajustes/consultas";
import { obtenerRegaloPublico } from "../../../servidor/regalos/consultas";
import { listarFotos } from "../../../servidor/regalos/fotos";
import "../../../estilos/regalo.css";

// Cada visita lee el estado real (publicado, vencido, editado hace un momento): sin caché.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Un detalle para ti",
  description: "Alguien preparó un detalle especial para ti.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Parametros = { params: Promise<{ codigo: string }> };

function Aviso({
  titulo,
  texto,
  children,
}: {
  titulo: string;
  texto: string;
  children?: ReactNode;
}) {
  return (
    <main id="contenido" className="regalo regalo--aviso">
      <div className="regalo__aviso">
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {children}
        <Link className="btn" href="/">
          Ver detalles de Ilusia
        </Link>
      </div>
    </main>
  );
}

const PREPARANDO = {
  titulo: "Este regalo se está preparando 🎁",
  texto: "Todavía no está listo. Vuelve a abrir el link en un rato.",
};

/** El regalo que recibe la persona (docs/flujo-de-compra.md §3.5). Fuera del diseño de la tienda. */
export default async function PaginaRegalo({ params }: Parametros) {
  const { codigo } = await params;
  const regalo = await obtenerRegaloPublico(codigo, Date.now());

  if (regalo.estado === "no_existe") {
    return (
      <Aviso
        titulo="Este regalo no existe"
        texto="Revisa que el link esté completo, tal como te lo enviaron."
      />
    );
  }
  if (regalo.estado === "preparando") return <Aviso {...PREPARANDO} />;
  if (regalo.estado === "no_disponible") {
    const { whatsapp } = await obtenerAjustes();
    return (
      <Aviso
        titulo="Este regalo ya no está disponible"
        texto="Si tú lo regalaste y quieres que vuelva a estar en línea, escríbenos."
      >
        {whatsapp && (
          <a
            className="btn-sec"
            href={enlaceWhatsapp(whatsapp, "Hola Ilusia, quiero renovar un regalo.")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Renovarlo por WhatsApp
          </a>
        )}
      </Aviso>
    );
  }

  if (regalo.estado === "pregunta") {
    return (
      <main id="contenido" className="regalo">
        <PreguntaSecreta codigo={codigo} pregunta={regalo.pregunta} />
      </main>
    );
  }

  const cargar = cargadorDe(regalo.plantilla);
  if (!cargar) return <Aviso {...PREPARANDO} />;
  const [{ default: Plantilla }, fotos] = await Promise.all([
    cargar(),
    listarFotos(regalo.regaloId),
  ]);

  return (
    <main id="contenido" className="regalo">
      <AbrirRegalo codigo={codigo} para={regalo.datos.para ?? ""} musica={regalo.musica}>
        <Plantilla datos={regalo.datos} modo="regalo" fotos={fotos.map((f) => f.url)} />
        <footer className="regalo__pie">
          Hecho con 🎈 ilusia · <Link href="/">Crea el tuyo</Link>
        </footer>
      </AbrirRegalo>
    </main>
  );
}
