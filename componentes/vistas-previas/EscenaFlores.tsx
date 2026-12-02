import { Nombre } from "../comunes/Nombre";
import { RamoFlores } from "./RamoFlores";

export function EscenaFlores({
  activa = true,
  completo = true,
}: {
  activa?: boolean;
  completo?: boolean;
}) {
  return (
    <div className={`escena escena--flores${activa ? " activa" : ""}`}>
      <RamoFlores completo={completo} />
      <p className="escena__script">
        Para <Nombre />
      </p>
      <p className="escena__nota">Cada día contigo florece algo nuevo</p>
    </div>
  );
}
