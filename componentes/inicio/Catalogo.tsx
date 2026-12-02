"use client";

import { useState } from "react";
import type { CategoriaTienda } from "../../servidor/productos/consultas";
import type { TarjetaProducto as DatosTarjeta } from "../../servidor/tienda/vitrina";
import { TarjetaProducto } from "./TarjetaProducto";
import { VisorDemo } from "./VisorDemo";

const TODOS = "todos";

/** El catálogo: chips de filtro por ocasión, tarjetas con mini demo y el visor a pantalla completa. */
export function Catalogo({
  categorias,
  productos,
  categoriaInicial,
  numeroWhatsapp,
}: {
  categorias: CategoriaTienda[];
  productos: DatosTarjeta[];
  /** Categoría preseleccionada (por ejemplo desde `/?cat=pareja`). */
  categoriaInicial?: string;
  numeroWhatsapp: string | null;
}) {
  const inicial = categorias.some((c) => c.slug === categoriaInicial) ? categoriaInicial : TODOS;
  const [categoria, setCategoria] = useState(inicial ?? TODOS);
  const [abierto, setAbierto] = useState<DatosTarjeta | null>(null);

  return (
    <section className="seccion" id="detalles" aria-labelledby="titulo-detalles">
      <div className="contenedor">
        <div className="catalogo__cabeza">
          <div className="encabezado">
            <p className="etiqueta">Catálogo</p>
            <h2 id="titulo-detalles">Elige su detalle</h2>
            <p>Toca cualquiera para verlo en pantalla completa, ya con su nombre.</p>
          </div>
          <fieldset className="chips">
            <legend className="oculto">Filtrar por ocasión</legend>
            {[{ slug: TODOS, nombre: "Todos" }, ...categorias].map((c) => (
              <button
                key={c.slug}
                className="chip"
                type="button"
                aria-pressed={categoria === c.slug}
                onClick={() => setCategoria(c.slug)}
              >
                {c.nombre}
              </button>
            ))}
          </fieldset>
        </div>

        {productos.length === 0 && (
          <p className="catalogo__vacio">
            Estamos preparando los primeros detalles. ¡Vuelve pronto!
          </p>
        )}

        <div className="rejilla">
          {productos.map((producto) => (
            <TarjetaProducto
              key={producto.id}
              producto={producto}
              visible={categoria === TODOS || producto.categorias.includes(categoria)}
              alAbrir={setAbierto}
            />
          ))}
        </div>
      </div>

      <VisorDemo
        producto={abierto}
        numeroWhatsapp={numeroWhatsapp}
        alCerrar={() => setAbierto(null)}
      />
    </section>
  );
}
