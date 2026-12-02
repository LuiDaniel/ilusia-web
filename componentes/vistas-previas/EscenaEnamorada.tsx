import { Nombre } from "../comunes/Nombre";

export function EscenaEnamorada({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--enamorada${activa ? " activa" : ""}`}>
      <svg className="corazon" aria-hidden="true" focusable="false">
        <use href="#corazon" />
      </svg>
      <p className="enamorada__pregunta">¿Quieres ser mi enamorada,</p>
      <p className="escena__script">
        <Nombre />?
      </p>
      <div className="enamorada__botones" aria-hidden="true">
        <span className="enamorada__si">Sí</span>
        <span className="enamorada__no">No</span>
      </div>
    </div>
  );
}
