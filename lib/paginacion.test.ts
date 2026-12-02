import { describe, expect, it } from "vitest";
import { calcularPagina, leerPagina } from "./paginacion";

describe("leerPagina", () => {
  it("lee números válidos y cae en 1 con basura", () => {
    expect(leerPagina("3")).toBe(3);
    expect(leerPagina(["4", "5"])).toBe(4);
    for (const malo of [undefined, "", "abc", "0", "-2", "NaN"])
      expect(leerPagina(malo), String(malo)).toBe(1);
  });
});

describe("calcularPagina", () => {
  it("calcula páginas y desplazamiento", () => {
    expect(calcularPagina(60, 2)).toMatchObject({
      pagina: 2,
      totalPaginas: 3,
      desplazamiento: 25,
      limite: 25,
    });
  });

  it("una lista vacía tiene una página", () => {
    expect(calcularPagina(0, 1)).toMatchObject({ pagina: 1, totalPaginas: 1, desplazamiento: 0 });
  });

  it("una página fuera de rango se acomoda a la última", () => {
    expect(calcularPagina(30, 99)).toMatchObject({
      pagina: 2,
      totalPaginas: 2,
      desplazamiento: 25,
    });
  });
});
