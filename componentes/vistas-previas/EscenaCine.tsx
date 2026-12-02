import { Nombre } from "../comunes/Nombre";

/** Invitación al cine. Sin marcas ni películas registradas: "Tú eliges la película". */
export function EscenaCine({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--cine${activa ? " activa" : ""}`}>
      <div className="boleto">
        <span className="boleto__etiqueta">Entrada · Admite 2</span>
        <p className="escena__script">
          ¿Vamos al cine, <Nombre />?
        </p>
        <span className="boleto__datos">Sala 3 · Fila F · 8:30 p. m.</span>
      </div>
      <p className="escena__nota">Tú eliges la película</p>
    </div>
  );
}
