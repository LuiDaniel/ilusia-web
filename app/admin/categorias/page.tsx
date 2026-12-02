import { AvisoPagina } from "../../../componentes/admin/AvisoPagina";
import { CampoCasilla } from "../../../componentes/admin/CampoCasilla";
import { CampoTexto } from "../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { FormularioAdmin } from "../../../componentes/admin/FormularioAdmin";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import {
  actualizarCategoria,
  alternarCategoria,
  crearCategoria,
  moverCategoria,
} from "../../../servidor/categorias/acciones";
import { listarCategoriasAdmin } from "../../../servidor/categorias/consultasAdmin";

export const metadata = { title: "Categorías" };

type Parametros = { searchParams: Promise<{ ok?: string; error?: string }> };

/** Categorías: son los chips de filtro de la tienda. Crear, renombrar, ordenar y apagar. */
export default async function CategoriasAdmin({ searchParams }: Parametros) {
  await exigirModuloEnPagina("categorias");
  const { ok, error } = await searchParams;
  const categorias = await listarCategoriasAdmin();

  return (
    <>
      <EncabezadoAdmin
        titulo="Categorías"
        descripcion="Son los botones de filtro del catálogo (Pareja, Cumpleaños…). El orden de aquí es el de la tienda."
      />
      <AvisoPagina ok={ok} error={error} />

      <section className="tarjeta-admin" aria-labelledby="titulo-nueva">
        <h2 id="titulo-nueva">Nueva categoría</h2>
        <FormularioAdmin accion={crearCategoria} etiquetaBoton="Crear categoría">
          <div className="formulario__rejilla formulario__rejilla--2">
            <CampoTexto nombre="nombre" etiqueta="Nombre" maximo={40} requerido />
            <CampoTexto
              nombre="slug"
              etiqueta="Enlace"
              maximo={80}
              ayuda="Opcional. Si lo dejas vacío se arma solo con el nombre."
            />
          </div>
          <CampoCasilla nombre="activa" etiqueta="Visible en la tienda" inicial />
        </FormularioAdmin>
      </section>

      {categorias.length === 0 ? (
        <p>Todavía no hay categorías. Crea la primera arriba.</p>
      ) : (
        categorias.map((c, indice) => (
          <section className="tarjeta-admin" key={c.id} aria-label={`Categoría ${c.nombre}`}>
            <div className="admin__encabezado">
              <div>
                <h2>{c.nombre}</h2>
                <p>
                  {c.productos} {c.productos === 1 ? "producto" : "productos"} ·{" "}
                  <span className={`estado estado--${c.activa ? "activo" : "apagado"}`}>
                    {c.activa ? "Visible" : "Oculta"}
                  </span>
                </p>
              </div>
              <div className="tabla__acciones">
                <form action={moverCategoria}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direccion" value="subir" />
                  <button className="btn-tabla" type="submit" disabled={indice === 0}>
                    ↑ Subir
                  </button>
                </form>
                <form action={moverCategoria}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="direccion" value="bajar" />
                  <button
                    className="btn-tabla"
                    type="submit"
                    disabled={indice === categorias.length - 1}
                  >
                    ↓ Bajar
                  </button>
                </form>
                <form action={alternarCategoria}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="btn-tabla" type="submit">
                    {c.activa ? "Ocultar" : "Mostrar"}
                  </button>
                </form>
              </div>
            </div>
            <FormularioAdmin accion={actualizarCategoria}>
              <input type="hidden" name="id" value={c.id} />
              <div className="formulario__rejilla formulario__rejilla--2">
                <CampoTexto
                  nombre="nombre"
                  etiqueta="Nombre"
                  inicial={c.nombre}
                  maximo={40}
                  requerido
                />
                <CampoTexto nombre="slug" etiqueta="Enlace" inicial={c.slug} maximo={80} />
              </div>
              <CampoCasilla nombre="activa" etiqueta="Visible en la tienda" inicial={c.activa} />
            </FormularioAdmin>
          </section>
        ))
      )}
    </>
  );
}
