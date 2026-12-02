import { Nombre } from "../comunes/Nombre";

export function EscenaCarta({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--carta${activa ? " activa" : ""}`}>
      <div className="sobre" aria-hidden="true">
        <div className="sobre__fondo" />
        <div className="sobre__carta">
          <span className="escena__script">
            Para <Nombre />
          </span>
          <span className="sobre__lineas" />
        </div>
        <div className="sobre__frente" />
        <div className="sobre__solapa">
          <span className="sobre__sello" />
        </div>
      </div>
      <p className="escena__nota">Tu carta se escribe sola</p>
    </div>
  );
}
