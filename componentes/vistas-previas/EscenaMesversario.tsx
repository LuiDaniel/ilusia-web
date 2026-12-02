import { Nombre } from "../comunes/Nombre";

export function EscenaMesversario({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--mes${activa ? " activa" : ""}`}>
      <div className="burbujas" aria-hidden="true">
        <svg aria-hidden="true" focusable="false">
          <use href="#corazon" />
        </svg>
        <svg aria-hidden="true" focusable="false">
          <use href="#corazon" />
        </svg>
        <svg aria-hidden="true" focusable="false">
          <use href="#corazon" />
        </svg>
      </div>
      <p className="escena__script">
        <Nombre /> y yo
      </p>
      <p className="mes__numero">334</p>
      <p className="mes__etiqueta">días juntos</p>
      <p className="mes__detalle">11 meses · 8,016 horas</p>
    </div>
  );
}
