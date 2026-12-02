import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoPagina } from "../../../../componentes/admin/AvisoPagina";
import { BotonConfirmar } from "../../../../componentes/admin/BotonConfirmar";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { FormularioProducto } from "../../../../componentes/admin/productos/FormularioProducto";
import { esPlantilla, PLANTILLAS } from "../../../../plantillas";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import {
  actualizarProducto,
  archivarProducto,
  restaurarProducto,
} from "../../../../servidor/productos/acciones";
import {
  listarCategoriasParaFormulario,
  obtenerProductoEditable,
} from "../../../../servidor/productos/consultasAdmin";
import { aValoresFormulario } from "../../../../servidor/productos/formulario";

type Parametros = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export const metadata = { title: "Editar producto" };

export default async function EditarProducto({ params, searchParams }: Parametros) {
  await exigirModuloEnPagina("productos");
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [producto, categorias] = await Promise.all([
    obtenerProductoEditable(id),
    listarCategoriasParaFormulario(),
  ]);
  if (!producto) notFound();

  const plantillaPendiente =
    esPlantilla(producto.plantilla) && !PLANTILLAS[producto.plantilla].completa;

  return (
    <>
      <EncabezadoAdmin
        titulo={producto.nombre}
        descripcion={`/p/${producto.slug}`}
        acciones={
          <>
            <Link className="btn-sec" href="/admin/productos">
              ← Productos
            </Link>
            {producto.estado === "activo" && (
              <Link className="btn-sec" href={`/p/${producto.slug}`} target="_blank">
                Ver en la tienda
              </Link>
            )}
            <Link className="btn-sec" href={`/demo/${producto.slug}`} target="_blank">
              Vista previa
            </Link>
          </>
        }
      />
      <AvisoPagina ok={ok} error={error} />
      {plantillaPendiente && (
        <p className="aviso aviso--ok" role="note">
          La plantilla real de este producto todavía no existe (llega en la fase 3). Mientras tanto,
          la tienda muestra la mini demo.
        </p>
      )}

      <FormularioProducto
        accion={actualizarProducto}
        valores={aValoresFormulario(producto)}
        categorias={categorias}
        id={producto.id}
      />

      <section className="tarjeta-admin" aria-labelledby="titulo-archivo">
        <h2 id="titulo-archivo">Archivo</h2>
        {producto.estado === "archivado" ? (
          <>
            <p>Este producto está archivado: no se ve en la tienda ni en la lista normal.</p>
            <form action={restaurarProducto}>
              <input type="hidden" name="id" value={producto.id} />
              <button className="btn-sec" type="submit">
                Sacar del archivo (vuelve como borrador)
              </button>
            </form>
          </>
        ) : (
          <>
            <p>
              Archivar saca el producto de la tienda sin borrar nada: lo puedes recuperar cuando
              quieras.
            </p>
            <div>
              <BotonConfirmar
                accion={archivarProducto}
                campos={{ id: producto.id }}
                texto="Archivar producto"
                titulo="¿Archivar este producto?"
                mensaje="Dejará de verse en la tienda. Podrás sacarlo del archivo después."
                textoConfirmar="Sí, archivar"
                peligro
              />
            </div>
          </>
        )}
      </section>
    </>
  );
}
