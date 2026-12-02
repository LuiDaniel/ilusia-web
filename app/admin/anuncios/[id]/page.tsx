import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoPagina } from "../../../../componentes/admin/AvisoPagina";
import { FormularioAnuncio } from "../../../../componentes/admin/anuncios/FormularioAnuncio";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { actualizarAnuncio } from "../../../../servidor/anuncios/acciones";
import { obtenerAnuncioAdmin } from "../../../../servidor/anuncios/consultasAdmin";
import { aValoresFormularioAnuncio } from "../../../../servidor/anuncios/formulario";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { listarProductosParaElegir } from "../../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Editar anuncio" };

type Parametros = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function EditarAnuncio({ params, searchParams }: Parametros) {
  await exigirModuloEnPagina("anuncios");
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [anuncio, productos] = await Promise.all([
    obtenerAnuncioAdmin(id),
    listarProductosParaElegir(),
  ]);
  if (!anuncio) notFound();

  return (
    <>
      <EncabezadoAdmin
        titulo={anuncio.titulo}
        acciones={
          <Link className="btn-sec" href="/admin/anuncios">
            ← Volver a anuncios
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />
      <FormularioAnuncio
        accion={actualizarAnuncio}
        valores={aValoresFormularioAnuncio(anuncio)}
        productos={productos}
        id={anuncio.id}
      />
    </>
  );
}
