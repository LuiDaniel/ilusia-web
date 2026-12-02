import type { EstadoFormulario } from "../../../servidor/comun/formularios";
import { CampoCasilla } from "../CampoCasilla";
import { CampoSelect } from "../CampoSelect";
import { CampoTexto } from "../CampoTexto";
import { FormularioAdmin } from "../FormularioAdmin";

type Valores = Record<string, string | string[]>;

const texto = (v: Valores, nombre: string) => {
  const valor = v[nombre];
  return typeof valor === "string" ? valor : "";
};

export const OPCIONES_UBICACION = [
  { valor: "barra_superior", texto: "Barra superior (franja delgada arriba de todo)" },
  { valor: "banner_inicio", texto: "Banner del inicio (tarjeta bajo el hero)" },
  { valor: "hero", texto: "Hero (mensaje destacado del inicio)" },
  { valor: "ficha_producto", texto: "Ficha de producto" },
];

export const NOMBRES_UBICACION: Record<string, string> = {
  barra_superior: "Barra superior",
  banner_inicio: "Banner del inicio",
  hero: "Hero",
  ficha_producto: "Ficha de producto",
};

const OPCIONES_ESTILO = [
  { valor: "normal", texto: "Normal" },
  { valor: "acento", texto: "Acento (coral)" },
  { valor: "oscuro", texto: "Oscuro" },
];

/** Formulario de anuncio: contenido, botón, programación por fechas y prioridad. */
export function FormularioAnuncio({
  accion,
  valores,
  productos,
  id,
}: {
  accion: (anterior: EstadoFormulario, datos: FormData) => Promise<EstadoFormulario>;
  valores: Valores;
  productos: { id: string; nombre: string }[];
  id?: string;
}) {
  return (
    <FormularioAdmin accion={accion} etiquetaBoton={id ? "Guardar cambios" : "Crear anuncio"}>
      {id && <input type="hidden" name="id" value={id} />}

      <section className="formulario__seccion" aria-labelledby="sec-contenido">
        <h2 id="sec-contenido">Contenido</h2>
        <CampoSelect
          nombre="ubicacion"
          etiqueta="Dónde se muestra"
          opciones={OPCIONES_UBICACION}
          inicial={texto(valores, "ubicacion") || "barra_superior"}
        />
        <CampoTexto
          nombre="titulo"
          etiqueta="Título"
          inicial={texto(valores, "titulo")}
          maximo={80}
          requerido
        />
        <CampoTexto
          nombre="texto"
          etiqueta="Texto (opcional)"
          inicial={texto(valores, "texto")}
          maximo={160}
        />
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="cta_texto"
            etiqueta="Texto del botón (opcional)"
            inicial={texto(valores, "cta_texto")}
            maximo={30}
          />
          <CampoTexto
            nombre="cta_url"
            etiqueta="Enlace del botón"
            inicial={texto(valores, "cta_url")}
            maximo={300}
            ayuda="Una ruta de la tienda (/p/flores-amarillas, /?cat=pareja#detalles) o un enlace https://…"
          />
        </div>
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoSelect
            nombre="producto_id"
            etiqueta="Producto que promociona (opcional)"
            vacio="Ninguno"
            opciones={productos.map((p) => ({ valor: p.id, texto: p.nombre }))}
            inicial={texto(valores, "producto_id")}
          />
          <CampoSelect
            nombre="estilo"
            etiqueta="Estilo"
            opciones={OPCIONES_ESTILO}
            inicial={texto(valores, "estilo") || "normal"}
          />
        </div>
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-programacion">
        <h2 id="sec-programacion">Programación</h2>
        <p className="campo-admin__ayuda">
          Las fechas son en hora de Lima. Sin fechas, el anuncio se muestra mientras esté encendido.
        </p>
        <div className="formulario__rejilla formulario__rejilla--3">
          <CampoTexto
            nombre="inicia_en"
            etiqueta="Empieza"
            tipo="datetime-local"
            inicial={texto(valores, "inicia_en")}
          />
          <CampoTexto
            nombre="termina_en"
            etiqueta="Termina"
            tipo="datetime-local"
            inicial={texto(valores, "termina_en")}
          />
          <CampoTexto
            nombre="prioridad"
            etiqueta="Prioridad (0 a 100)"
            tipo="number"
            minimo="0"
            paso="1"
            inicial={texto(valores, "prioridad") || "0"}
            ayuda="Si hay varios en el mismo lugar, gana el de mayor prioridad."
          />
        </div>
        <CampoCasilla
          nombre="activo"
          etiqueta="Encendido"
          inicial={valores.activo === "on"}
          ayuda="Interruptor manual: apagado, nunca se muestra."
        />
      </section>
    </FormularioAdmin>
  );
}
