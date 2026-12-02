import Link from "next/link";
import { FormularioCampana } from "../../../../componentes/admin/campanas/FormularioCampana";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { crearCampana } from "../../../../servidor/campanas/acciones";
import { listarProductosParaElegir } from "../../../../servidor/productos/consultasAdmin";

export const metadata = { title: "Nueva campaña" };

export default async function NuevaCampana() {
  await exigirModuloEnPagina("campanas");
  const productos = await listarProductosParaElegir();

  return (
    <>
      <EncabezadoAdmin
        titulo="Nueva campaña"
        acciones={
          <Link className="btn-sec" href="/admin/campanas">
            ← Volver a campañas
          </Link>
        }
      />
      <FormularioCampana accion={crearCampana} valores={{ activa: "on" }} productos={productos} />
    </>
  );
}
