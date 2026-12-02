import Link from "next/link";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { FormularioProducto } from "../../../../componentes/admin/productos/FormularioProducto";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { crearProducto } from "../../../../servidor/productos/acciones";
import { listarCategoriasParaFormulario } from "../../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Nuevo producto" };

/** Valores con los que empieza un producto nuevo: borrador y ofreciendo el plan Básico. */
const VALORES_NUEVO = {
  estado: "borrador",
  tipo: "ligera",
  activo_basico: "on",
};

export default async function NuevoProducto() {
  await exigirModuloEnPagina("productos");
  const categorias = await listarCategoriasParaFormulario();

  return (
    <>
      <EncabezadoAdmin
        titulo="Nuevo producto"
        descripcion="Empieza como borrador: no se ve en la tienda hasta que lo actives."
        acciones={
          <Link className="btn-sec" href="/admin/productos">
            ← Volver a productos
          </Link>
        }
      />
      <FormularioProducto accion={crearProducto} valores={VALORES_NUEVO} categorias={categorias} />
    </>
  );
}
