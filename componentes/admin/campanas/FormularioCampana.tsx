import type { EstadoFormulario } from "../../../servidor/comun/formularios";
import { CampoCasilla } from "../CampoCasilla";
import { CampoTexto } from "../CampoTexto";
import { FormularioAdmin } from "../FormularioAdmin";
import { GrupoCasillas } from "../GrupoCasillas";

type Valores = Record<string, string | string[]>;

const texto = (v: Valores, nombre: string) => {
  const valor = v[nombre];
  return typeof valor === "string" ? valor : "";
};

/** Formulario de campaña: fecha, banner con cuenta regresiva, botón y productos con insignia. */
export function FormularioCampana({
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
  const elegidos = Array.isArray(valores.productos)
    ? valores.productos
    : valores.productos
      ? [valores.productos]
      : [];

  return (
    <FormularioAdmin accion={accion} etiquetaBoton={id ? "Guardar cambios" : "Crear campaña"}>
      {id && <input type="hidden" name="id" value={id} />}

      <section className="formulario__seccion" aria-labelledby="sec-fiesta">
        <h2 id="sec-fiesta">La fiesta</h2>
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="nombre"
            etiqueta="Nombre"
            inicial={texto(valores, "nombre")}
            maximo={60}
            requerido
            ayuda="Se usa en «Faltan N días para …». Si hace falta, incluye el artículo: «el Día de la Madre»."
          />
          <CampoTexto
            nombre="slug"
            etiqueta="Enlace interno"
            inicial={texto(valores, "slug")}
            maximo={80}
            ayuda="Opcional. Si lo dejas vacío se arma con el nombre. Ej. san-valentin-2027."
          />
        </div>
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="fecha_evento"
            etiqueta="Fecha de la fiesta"
            tipo="date"
            inicial={texto(valores, "fecha_evento")}
            requerido
          />
          <CampoTexto
            nombre="mostrar_desde"
            etiqueta="Mostrar el banner desde"
            tipo="date"
            inicial={texto(valores, "mostrar_desde")}
            ayuda="Si lo dejas vacío, 30 días antes. El banner desaparece al día siguiente de la fiesta."
          />
        </div>
        <CampoCasilla
          nombre="activa"
          etiqueta="Campaña encendida"
          inicial={valores.activa === "on"}
          ayuda="Apagada, nunca se muestra."
        />
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-banner">
        <h2 id="sec-banner">Banner de temporada</h2>
        <CampoTexto
          nombre="texto_banner"
          etiqueta="Texto"
          inicial={texto(valores, "texto_banner")}
          maximo={120}
          requerido
          ayuda="Va debajo de «Faltan N días para …»."
        />
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="cta_texto"
            etiqueta="Texto del botón"
            inicial={texto(valores, "cta_texto")}
            maximo={40}
            requerido
          />
          <CampoTexto
            nombre="cta_url"
            etiqueta="Enlace del botón"
            inicial={texto(valores, "cta_url")}
            maximo={300}
            requerido
            ayuda="Por ejemplo /?cat=pareja#detalles o un enlace https://…"
          />
        </div>
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-productos">
        <h2 id="sec-productos">Productos de la campaña</h2>
        <GrupoCasillas
          nombre="productos"
          leyenda="Llevan la insignia de temporada mientras la campaña esté visible"
          iniciales={elegidos}
          opciones={productos.map((p) => ({ valor: p.id, texto: p.nombre }))}
        />
      </section>
    </FormularioAdmin>
  );
}
