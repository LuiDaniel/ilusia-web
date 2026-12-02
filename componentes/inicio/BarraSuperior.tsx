import { Logo } from "../comunes/Logo";

/** Barra pegada arriba: logo, menú (solo en escritorio) y botón "Pedir". */
export function BarraSuperior() {
  return (
    <header className="barra">
      <div className="contenedor">
        <Logo />
        <nav className="menu" aria-label="Secciones">
          <a href="/#detalles">Detalles</a>
          <a href="/#como-funciona">Cómo funciona</a>
          <a href="/#planes">Planes</a>
          <a href="/#vip">VIP</a>
          <a href="/#preguntas">Preguntas</a>
        </nav>
        <a className="btn" href="/#detalles">
          Pedir
        </a>
      </div>
    </header>
  );
}
