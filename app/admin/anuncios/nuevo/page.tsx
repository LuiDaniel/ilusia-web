import Link from "next/link";
import { FormularioAnuncio } from "../../../../componentes/admin/anuncios/FormularioAnuncio";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { crearAnuncio } from "../../../../servidor/anuncios/acciones";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { listarProductosParaElegir } from "../../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Nuevo anuncio" };

export default async function NuevoAnuncio() {
  await exigirModuloEnPagina("anuncios");
  const productos = await listarProductosParaElegir();

  return (
    <>
      <EncabezadoAdmin
        titulo="Nuevo anuncio"
        acciones={
          <Link className="btn-sec" href="/admin/anuncios">
            ← Volver a anuncios
          </Link>
        }
      />
      <FormularioAnuncio
        accion={crearAnuncio}
        valores={{ ubicacion: "barra_superior", estilo: "normal", prioridad: "0", activo: "on" }}
        productos={productos}
      />
    </>
  );
}
