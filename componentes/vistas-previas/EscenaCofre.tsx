import { Nombre } from "../comunes/Nombre";

export function EscenaCofre({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--cofre${activa ? " activa" : ""}`}>
      <div className="candado" aria-hidden="true">
        <svg aria-hidden="true" focusable="false">
          <use href="#i-candado" />
        </svg>
      </div>
      <p className="escena__script">
        Solo para <Nombre />
      </p>
      <p className="cofre__pregunta">¿Dónde fue nuestra primera cita?</p>
      <div className="cofre__campo" aria-hidden="true">
        Tu respuesta
        <span className="cursor" />
      </div>
    </div>
  );
}
