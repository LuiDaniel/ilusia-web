import { describe, expect, it } from "vitest";
import { fechaLimaAMs } from "../../lib/fechas";
import { interpretarProducto } from "./esquemas";

const CATEGORIAS = new Set(["cat-pareja", "cat-familia"]);

const base: Record<string, string | string[]> = {
  nombre: "Flores del jardín",
  slug: "",
  descripcion_corta: "Un ramo que florece.",
  descripcion: "Descripción larga.",
  categorias: ["cat-pareja"],
  plantilla: "flores-amarillas",
  vista_previa: "flores",
  tipo: "ligera",
  estado: "activo",
  insignia_manual: "",
  nuevo_hasta: "",
  seo_titulo: "",
  seo_descripcion: "",
  precio_basico: "12.50",
  antes_basico: "",
  activo_basico: "on",
  precio_plus: "",
  antes_plus: "",
};

const con = (cambios: Record<string, string | string[]>) => ({ ...base, ...cambios });
const errores = (valores: Record<string, string | string[]>) => {
  const r = interpretarProducto(valores, CATEGORIAS);
  return r.ok ? null : r.errores;
};

describe("interpretarProducto", () => {
  it("acepta un producto activo completo y arma los datos", () => {
    const r = interpretarProducto(con({ nuevo_hasta: "2027-01-31", destacado: "on" }), CATEGORIAS);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos).toMatchObject({
      nombre: "Flores del jardín",
      slug: "flores-del-jardin",
      destacado: true,
      insigniaManual: null,
      nuevoHastaMs: fechaLimaAMs("2027-01-31"),
      precios: [{ nivel: "basico", precioCentimos: 1250, precioAntesCentimos: null, activo: true }],
    });
  });

  it("pide nombre, plantilla y mini demo válidos", () => {
    expect(errores(con({ nombre: " " }))?.nombre).toMatch(/nombre/);
    expect(errores(con({ plantilla: "inventada" }))?.plantilla).toMatch(/plantilla/);
    expect(errores(con({ vista_previa: "otra" }))?.vista_previa).toMatch(/mini demo/);
    expect(errores(con({ estado: "publicado" }))?.estado).toBeDefined();
  });

  it("un producto activo necesita categoría, descripción corta y un precio activo", () => {
    expect(errores(con({ categorias: [] }))?.categorias).toMatch(/categoría/);
    expect(errores(con({ descripcion_corta: "" }))?.descripcion_corta).toMatch(/descripción corta/);
    expect(errores(con({ precio_basico: "", activo_basico: "" }))?.precio_basico).toMatch(
      /precio activo/,
    );
  });

  it("un borrador puede estar incompleto", () => {
    const r = interpretarProducto(
      con({
        estado: "borrador",
        categorias: [],
        descripcion_corta: "",
        precio_basico: "",
        activo_basico: "",
      }),
      CATEGORIAS,
    );
    expect(r.ok).toBe(true);
  });

  it("valida los montos en soles y el precio de antes", () => {
    expect(errores(con({ precio_basico: "abc" }))?.precio_basico).toMatch(/soles/);
    expect(errores(con({ precio_basico: "0" }))?.precio_basico).toMatch(/soles/);
    expect(errores(con({ antes_basico: "10" }))?.antes_basico).toMatch(/mayor/);
    expect(errores(con({ antes_basico: "x" }))?.antes_basico).toMatch(/soles/);
    const r = interpretarProducto(con({ antes_basico: "18" }), CATEGORIAS);
    expect(r.ok && r.datos.precios[0]?.precioAntesCentimos).toBe(1800);
  });

  it("un nivel marcado como ofrecido sin precio da error en ese nivel", () => {
    expect(errores(con({ activo_plus: "on", precio_plus: "" }))?.precio_plus).toMatch(/precio/);
  });

  it("guarda el precio de un nivel apagado sin ofrecerlo", () => {
    const r = interpretarProducto(con({ precio_plus: "25", activo_plus: "" }), CATEGORIAS);
    expect(r.ok && r.datos.precios.find((p) => p.nivel === "plus")).toMatchObject({
      precioCentimos: 2500,
      activo: false,
    });
  });

  it("rechaza slugs inválidos y categorías que no existen", () => {
    expect(errores(con({ slug: "Con Mayúsculas" }))?.slug).toMatch(/minúsculas/);
    expect(errores(con({ categorias: ["cat-fantasma"] }))?.categorias).toMatch(/ya no existe/);
  });

  it("respeta los máximos (descripción corta 80, insignia 24)", () => {
    expect(errores(con({ descripcion_corta: "x".repeat(81) }))?.descripcion_corta).toMatch(/80/);
    expect(errores(con({ insignia_manual: "x".repeat(25) }))?.insignia_manual).toMatch(/24/);
  });

  it("una fecha 'Nuevo hasta' imposible da error", () => {
    expect(errores(con({ nuevo_hasta: "2027-02-30" }))?.nuevo_hasta).toMatch(/fecha/);
  });

  it("una sola categoría llega como texto y se trata como lista", () => {
    const r = interpretarProducto(con({ categorias: "cat-familia" }), CATEGORIAS);
    expect(r.ok && r.datos.categorias).toEqual(["cat-familia"]);
  });
});
