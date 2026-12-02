import { Nombre } from "../comunes/Nombre";

export function EscenaCumpleanos({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--cumple${activa ? " activa" : ""}`}>
      <p className="cumple__titulo">¡Feliz cumpleaños!</p>
      <p className="escena__script">
        <Nombre />
      </p>
      <div className="torta" aria-hidden="true">
        <div className="velas">
          <span className="vela" />
          <span className="vela" />
          <span className="vela" />
        </div>
        <div className="torta__piso torta__piso--arriba" />
        <div className="torta__piso" />
        <div className="torta__plato" />
      </div>
      <p className="escena__nota">Sopla las velas</p>
    </div>
  );
}
