import type { EstadoFormulario } from "../../../servidor/comun/formularios";
import { CampoArea } from "../CampoArea";
import { CampoCasilla } from "../CampoCasilla";
import { CampoSelect } from "../CampoSelect";
import { CampoTexto } from "../CampoTexto";
import { FormularioAdmin } from "../FormularioAdmin";
import { GrupoCasillas } from "../GrupoCasillas";
import {
  OPCIONES_ESTADO,
  OPCIONES_PLANTILLA,
  OPCIONES_TIPO,
  OPCIONES_VISTA_PREVIA,
} from "./opciones";

type Valores = Record<string, string | string[]>;

const texto = (v: Valores, nombre: string) => {
  const valor = v[nombre];
  return typeof valor === "string" ? valor : "";
};

/**
 * Formulario de producto (docs/panel-admin.md, "Productos"): general, plantilla, precios,
 * vitrina, SEO y estado. Sirve para crear y para editar. Pendiente: datos de demo generados
 * desde el `config.ts` de la plantilla (fase 3) e imagen para compartir (cuando exista R2).
 */
export function FormularioProducto({
  accion,
  valores,
  categorias,
  id,
}: {
  accion: (anterior: EstadoFormulario, datos: FormData) => Promise<EstadoFormulario>;
  valores: Valores;
  categorias: { id: string; nombre: string; activa: boolean }[];
  /** Solo al editar. */
  id?: string;
}) {
  const categoriasElegidas = Array.isArray(valores.categorias)
    ? valores.categorias
    : valores.categorias
      ? [valores.categorias]
      : [];

  return (
    <FormularioAdmin
      accion={accion}
      etiquetaBoton={id ? "Guardar cambios" : "Crear producto"}
      clase="formulario--producto"
    >
      {id && <input type="hidden" name="id" value={id} />}

      <section className="formulario__seccion" aria-labelledby="sec-general">
        <h2 id="sec-general">General</h2>
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="nombre"
            etiqueta="Nombre"
            inicial={texto(valores, "nombre")}
            maximo={80}
            requerido
          />
          <CampoTexto
            nombre="slug"
            etiqueta="Enlace (/p/…)"
            inicial={texto(valores, "slug")}
            maximo={80}
            ayuda="Opcional. Si lo dejas vacío se arma solo con el nombre. Si lo cambias, el enlace anterior deja de funcionar."
          />
        </div>
        <CampoTexto
          nombre="descripcion_corta"
          etiqueta="Descripción corta (para la tarjeta)"
          inicial={texto(valores, "descripcion_corta")}
          maximo={80}
          ayuda="Una línea, máximo 80 caracteres. Obligatoria para que el producto esté activo."
        />
        <CampoArea
          nombre="descripcion"
          etiqueta="Descripción larga (para la ficha)"
          inicial={texto(valores, "descripcion")}
          maximo={1200}
          filas={5}
        />
        <GrupoCasillas
          nombre="categorias"
          leyenda="Categorías"
          iniciales={categoriasElegidas}
          opciones={categorias.map((c) => ({
            valor: c.id,
            texto: c.activa ? c.nombre : `${c.nombre} (oculta)`,
          }))}
          ayuda="Obligatoria para que el producto esté activo."
        />
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-plantilla">
        <h2 id="sec-plantilla">Plantilla y vista previa</h2>
        <div className="formulario__rejilla formulario__rejilla--3">
          <CampoSelect
            nombre="plantilla"
            etiqueta="Plantilla"
            opciones={OPCIONES_PLANTILLA}
            inicial={texto(valores, "plantilla") || OPCIONES_PLANTILLA[0]?.valor}
            ayuda="Las plantillas son código: deben existir en el repositorio."
          />
          <CampoSelect
            nombre="vista_previa"
            etiqueta="Mini demo del catálogo"
            opciones={OPCIONES_VISTA_PREVIA}
            inicial={texto(valores, "vista_previa") || OPCIONES_VISTA_PREVIA[0]?.valor}
          />
          <CampoSelect
            nombre="tipo"
            etiqueta="Tipo"
            opciones={OPCIONES_TIPO}
            inicial={texto(valores, "tipo") || "ligera"}
          />
        </div>
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-precios">
        <h2 id="sec-precios">Precios</h2>
        <p className="campo-admin__ayuda">
          Se escriben en soles (por ejemplo 12.50). El VIP se cotiza aparte, por eso no tiene precio
          aquí. «Precio de antes» es opcional y se muestra tachado.
        </p>
        {(["basico", "plus"] as const).map((nivel) => (
          <div className="precios-nivel" key={nivel}>
            <h3>{nivel === "basico" ? "Plan Básico" : "Plan Plus"}</h3>
            <div className="formulario__rejilla formulario__rejilla--3">
              <CampoTexto
                nombre={`precio_${nivel}`}
                etiqueta="Precio (S/)"
                inicial={texto(valores, `precio_${nivel}`)}
                maximo={10}
                placeholder="12.50"
              />
              <CampoTexto
                nombre={`antes_${nivel}`}
                etiqueta="Precio de antes (S/)"
                inicial={texto(valores, `antes_${nivel}`)}
                maximo={10}
                placeholder="18.00"
              />
              <CampoCasilla
                nombre={`activo_${nivel}`}
                etiqueta="Ofrecer este plan"
                inicial={valores[`activo_${nivel}`] === "on"}
              />
            </div>
          </div>
        ))}
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-vitrina">
        <h2 id="sec-vitrina">Vitrina</h2>
        <CampoCasilla
          nombre="destacado"
          etiqueta="Destacado (sale en el teléfono del inicio)"
          inicial={valores.destacado === "on"}
        />
        <div className="formulario__rejilla formulario__rejilla--2">
          <CampoTexto
            nombre="insignia_manual"
            etiqueta="Insignia manual"
            inicial={texto(valores, "insignia_manual")}
            maximo={24}
            ayuda="Ej. «Edición limitada». Si la escribes, tiene prioridad sobre las insignias automáticas."
          />
          <CampoTexto
            nombre="nuevo_hasta"
            etiqueta="«Nuevo» hasta"
            tipo="date"
            inicial={texto(valores, "nuevo_hasta")}
            ayuda="Si lo dejas vacío, al activarlo por primera vez se muestra «Nuevo» 30 días."
          />
        </div>
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-seo">
        <h2 id="sec-seo">Google y redes (SEO)</h2>
        <CampoTexto
          nombre="seo_titulo"
          etiqueta="Título"
          inicial={texto(valores, "seo_titulo")}
          maximo={70}
          ayuda="Si lo dejas vacío se usa el nombre del producto."
        />
        <CampoTexto
          nombre="seo_descripcion"
          etiqueta="Descripción"
          inicial={texto(valores, "seo_descripcion")}
          maximo={160}
          ayuda="Si la dejas vacía se usa la descripción corta."
        />
      </section>

      <section className="formulario__seccion" aria-labelledby="sec-estado">
        <h2 id="sec-estado">Estado</h2>
        <CampoSelect
          nombre="estado"
          etiqueta="Estado"
          opciones={OPCIONES_ESTADO}
          inicial={texto(valores, "estado") || "borrador"}
          ayuda="Solo los productos activos aparecen en la tienda. Para activar uno se necesita precio, categoría y descripción corta."
        />
      </section>
    </FormularioAdmin>
  );
}
