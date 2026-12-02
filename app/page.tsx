import Image from "next/image";
import "../estilos/proximamente.css";

export default function Proximamente() {
  return (
    <main className="proximamente">
      <div className="proximamente__contenido">
        <Image
          className="proximamente__logo"
          src="/marca/logo/ilusia-logo-crema.svg"
          alt="Ilusia"
          width={268}
          height={160}
          priority
          unoptimized
        />
        <p className="proximamente__etiqueta">Muy pronto</p>
        <h1 className="proximamente__titulo">
          Estamos preparando una <span className="proximamente__acento">ilusión</span> para ti
        </h1>
        <p className="proximamente__texto">
          Detalles digitales personalizados para cumpleaños, aniversarios y fechas especiales.
        </p>
        <p className="proximamente__pie">Hecho en Perú</p>
      </div>
    </main>
  );
}
