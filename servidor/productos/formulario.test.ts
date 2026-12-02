import { describe, expect, it } from "vitest";
import { diferencias } from "../../lib/diferencias";
import { fechaLimaAMs } from "../../lib/fechas";
import { type EntradaProducto, interpretarProducto } from "./esquemas";
import { aValoresFormulario, instantaneaProducto } from "./formulario";

const producto: EntradaProducto = {
  nombre: "Flores amarillas",
  slug: "flores-amarillas",
  descripcionCorta: "Un ramo que florece.",
  descripcion: "Larga.",
  categorias: ["cat-pareja", "cat-familia"],
  plantilla: "flores-amarillas",
  vistaPrevia: "flores",
  tipo: "ligera",
  estado: "activo",
  destacado: true,
  insigniaManual: null,
  nuevoHastaMs: fechaLimaAMs("2027-01-31"),
  seoTitulo: null,
  seoDescripcion: null,
  precios: [
    { nivel: "plus", precioCentimos: 2500, precioAntesCentimos: 3000, activo: true },
    { nivel: "basico", precioCentimos: 1200, precioAntesCentimos: null, activo: false },
  ],
};

describe("aValoresFormulario", () => {
  it("convierte el producto a los textos del formulario", () => {
    const v = aValoresFormulario(producto);
    expect(v).toMatchObject({
      nombre: "Flores amarillas",
      precio_basico: "12.00",
      antes_basico: "",
      precio_plus: "25.00",
      antes_plus: "30.00",
      activo_plus: "on",
      destacado: "on",
      nuevo_hasta: "2027-01-31",
    });
    expect(v.activo_basico).toBeUndefined();
  });

  it("ida y vuelta: el formulario de edición, sin tocar nada, da el mismo producto", () => {
    const valores = aValoresFormulario(producto);
    const resultado = interpretarProducto(valores, new Set(["cat-pareja", "cat-familia"]));
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;
    expect(
      diferencias(instantaneaProducto(producto), instantaneaProducto(resultado.datos)),
    ).toBeNull();
  });
});

describe("instantaneaProducto", () => {
  it("el orden de las categorías y de los precios no cuenta como cambio", () => {
    const otro: EntradaProducto = {
      ...producto,
      categorias: ["cat-familia", "cat-pareja"],
      precios: [...producto.precios].reverse(),
    };
    expect(diferencias(instantaneaProducto(producto), instantaneaProducto(otro))).toBeNull();
  });

  it("un cambio de precio sí aparece, solo en lo que cambió", () => {
    const otro: EntradaProducto = {
      ...producto,
      precios: [
        { nivel: "plus", precioCentimos: 2800, precioAntesCentimos: 3000, activo: true },
        ...producto.precios.slice(1),
      ],
    };
    const cambios = diferencias(instantaneaProducto(producto), instantaneaProducto(otro));
    expect(Object.keys(cambios?.despues ?? {})).toEqual(["precios"]);
  });
});
