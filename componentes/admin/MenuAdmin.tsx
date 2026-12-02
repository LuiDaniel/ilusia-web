"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type ElementoMenu = {
  ruta: string;
  texto: string;
  grupo: "tienda" | "ventas" | "sistema";
  /** Contador junto al texto (por ejemplo, pedidos por confirmar). */
  contador?: number;
};

const TITULOS_GRUPO: Record<ElementoMenu["grupo"], string> = {
  ventas: "Ventas",
  tienda: "Tienda",
  sistema: "Sistema",
};

/**
 * Menú lateral (escritorio) que en el celular pasa a barra inferior desplazable.
 * Solo recibe los elementos que el rol puede ver.
 */
export function MenuAdmin({
  elementos,
  correo,
  conSalida = false,
}: {
  elementos: ElementoMenu[];
  correo: string;
  /** Muestra «Cerrar sesión» (solo cuando la sesión es la de GitHub). */
  conSalida?: boolean;
}) {
  const rutaActual = usePathname();
  const grupos = (["ventas", "tienda", "sistema"] as const)
    .map((grupo) => ({ grupo, items: elementos.filter((e) => e.grupo === grupo) }))
    .filter((g) => g.items.length > 0);

  return (
    <nav className="admin__menu" aria-label="Panel de administrador">
      <Link className="admin__marca" href="/admin">
        ilusia <span>admin</span>
      </Link>
      {grupos.map(({ grupo, items }) => (
        <div key={grupo} className="admin__grupo">
          <p className="admin__grupo-titulo">{TITULOS_GRUPO[grupo]}</p>
          <ul>
            {items.map((e) => {
              const activo =
                e.ruta === "/admin" ? rutaActual === "/admin" : rutaActual.startsWith(e.ruta);
              return (
                <li key={e.ruta}>
                  <Link href={e.ruta} aria-current={activo ? "page" : undefined}>
                    {e.texto}
                    {e.contador ? (
                      <span className="admin__contador">
                        {e.contador}
                        <span className="oculto"> por atender</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="admin__usuario" title={correo}>
        {correo}
      </p>
      {conSalida && (
        <form method="post" action="/admin/salir">
          <button className="admin__salir" type="submit">
            Cerrar sesión
          </button>
        </form>
      )}
    </nav>
  );
}
