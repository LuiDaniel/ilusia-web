import { describe, expect, it } from "vitest";
import { construirProductos, type FilaPrecio, type FilaProducto } from "./mapeo";

const producto = (id: string, orden: number, nombre = id): FilaProducto => ({
  id,
  slug: id,
  vistaPrevia: "flores",
  nombre,
  descripcionCorta: "corta",
  descripcion: "larga",
  destacado: false,
  insigniaManual: null,
  nuevoHastaMs: null,
  orden,
  ventas30d: 0,
  seoTitulo: null,
  seoDescripcion: null,
});

const precio = (
  productoId: string,
  nivel: FilaPrecio["nivel"],
  centimos: number,
  activo = true,
): FilaPrecio => ({
  productoId,
  nivel,
  precioCentimos: centimos,
  precioAntesCentimos: null,
  activo,
});

describe("construirProductos", () => {
  it("ordena por `orden` y luego por nombre", () => {
    const lista = construirProductos(
      [producto("c", 2, "Cofre"), producto("b", 1, "Beso"), producto("a", 1, "Abrazo")],
      [],
      [],
    );
    expect(lista.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  it("calcula el precio 'desde' con el más bajo de los niveles activos", () => {
    const [p] = construirProductos(
      [producto("a", 1)],
      [precio("a", "plus", 2500), precio("a", "basico", 1200), precio("a", "vip", 500, false)],
      [],
    );
    expect(p?.desdeCentimos).toBe(1200);
    expect(p?.precios.vip).toBeUndefined();
    expect(p?.precios.plus?.centimos).toBe(2500);
  });

  it("un producto sin precios activos no tiene 'desde'", () => {
    const [p] = construirProductos([producto("a", 1)], [precio("a", "basico", 1200, false)], []);
    expect(p?.desdeCentimos).toBeNull();
  });

  it("une cada producto solo con sus categorías", () => {
    const lista = construirProductos(
      [producto("a", 1), producto("b", 2)],
      [],
      [
        { productoId: "a", categoriaSlug: "pareja" },
        { productoId: "a", categoriaSlug: "familia" },
        { productoId: "b", categoriaSlug: "cumpleanos" },
      ],
    );
    expect(lista[0]?.categorias).toEqual(["pareja", "familia"]);
    expect(lista[1]?.categorias).toEqual(["cumpleanos"]);
  });
});
