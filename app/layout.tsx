import type { Metadata, Viewport } from "next";
import { Great_Vibes, Inter, Sora } from "next/font/google";
import { urlSitio } from "../servidor/comun/entorno";
import "../estilos/base.css";

const sora = Sora({ subsets: ["latin"], variable: "--tipo-sora", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--tipo-inter", display: "swap" });
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--tipo-great-vibes",
  display: "swap",
});

const TITULO = "Ilusia · Detalles digitales personalizados para sorprender";
const DESCRIPCION =
  "Regala flores, cartas, invitaciones y sorpresas animadas con su nombre. Personalízalo en minutos y envíalo por WhatsApp. Hecho en Perú.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(await urlSitio()),
    title: { default: TITULO, template: "%s · Ilusia" },
    description: DESCRIPCION,
    applicationName: "Ilusia",
    openGraph: {
      type: "website",
      locale: "es_PE",
      siteName: "Ilusia",
      title: TITULO,
      description: DESCRIPCION,
      // Pendiente: versión 1200 × 630 (la portada actual es 1600 × 900). Ver docs/diseno-ui.md §7.8.
      images: [
        {
          url: "/marca/logo/ilusia-portada-atardecer.png",
          width: 1600,
          height: 900,
          alt: "Ilusia, detalles digitales personalizados",
        },
      ],
    },
    twitter: { card: "summary_large_image", title: TITULO, description: DESCRIPCION },
  };
}

export const viewport: Viewport = {
  // Mismo valor que --marino (los metadatos no pueden leer variables CSS).
  themeColor: "#14213d",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function LayoutRaiz({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-PE" className={`${sora.variable} ${inter.variable} ${greatVibes.variable}`}>
      <body>{children}</body>
    </html>
  );
}
