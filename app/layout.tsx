import type { Metadata, Viewport } from "next";
import { Great_Vibes, Inter, Sora } from "next/font/google";
import "../estilos/base.css";

const sora = Sora({ subsets: ["latin"], variable: "--tipo-sora", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--tipo-inter", display: "swap" });
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--tipo-great-vibes",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Ilusia · Detalles digitales personalizados", template: "%s · Ilusia" },
  description:
    "Tarjetas animadas, invitaciones y sorpresas personalizadas para cumpleaños, aniversarios y fechas especiales. Hecho en Perú.",
  applicationName: "Ilusia",
};

export const viewport: Viewport = {
  // Mismo valor que --marino (los metadatos no pueden leer variables CSS).
  themeColor: "#14213d",
  colorScheme: "dark",
};

export default function LayoutRaiz({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-PE" className={`${sora.variable} ${inter.variable} ${greatVibes.variable}`}>
      <body>{children}</body>
    </html>
  );
}
