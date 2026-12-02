import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisoPagina } from "../../../../componentes/admin/AvisoPagina";
import { FormularioCampana } from "../../../../componentes/admin/campanas/FormularioCampana";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { actualizarCampana } from "../../../../servidor/campanas/acciones";
import { obtenerCampanaAdmin } from "../../../../servidor/campanas/consultasAdmin";
import { aValoresFormularioCampana } from "../../../../servidor/campanas/formulario";
import { listarProductosParaElegir } from "../../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Editar campaña" };

type Parametros = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
};

export default async function EditarCampana({ params, searchParams }: Parametros) {
  await exigirModuloEnPagina("campanas");
  const { id } = await params;
  const { ok, error } = await searchParams;
  const [campana, productos] = await Promise.all([
    obtenerCampanaAdmin(id),
    listarProductosParaElegir(),
  ]);
  if (!campana) notFound();

  return (
    <>
      <EncabezadoAdmin
        titulo={campana.nombre}
        acciones={
          <Link className="btn-sec" href="/admin/campanas">
            ← Volver a campañas
          </Link>
        }
      />
      <AvisoPagina ok={ok} error={error} />
      <FormularioCampana
        accion={actualizarCampana}
        valores={aValoresFormularioCampana(campana)}
        productos={productos}
        id={campana.id}
      />
    </>
  );
}
