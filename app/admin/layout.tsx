import type { Metadata } from "next";
import { AccesoDenegado } from "../../componentes/admin/AccesoDenegado";
import { ELEMENTOS_MENU } from "../../componentes/admin/elementosMenu";
import { MenuAdmin } from "../../componentes/admin/MenuAdmin";
import { puede } from "../../lib/permisos";
import { evaluarAcceso } from "../../servidor/auth/access";
import "../../estilos/admin.css";

// El panel nunca se guarda en caché ni se indexa.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel Ilusia" },
  robots: { index: false, follow: false },
};

/**
 * Primera barrera del panel: sin un administrador válido (inicio de sesión + lista de correos)
 * no se muestra nada. Cada página y cada acción vuelven a verificar el permiso de su módulo.
 */
export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const acceso = await evaluarAcceso();
  if (!acceso.permitido) return <AccesoDenegado motivo={acceso.motivo} />;

  const elementos = ELEMENTOS_MENU.filter((e) => puede(acceso.rol, e.modulo));

  return (
    <div className="admin">
      <MenuAdmin elementos={elementos} correo={acceso.correo} conSalida={acceso.via === "github"} />
      <main className="admin__contenido" id="contenido">
        {children}
      </main>
    </div>
  );
}
