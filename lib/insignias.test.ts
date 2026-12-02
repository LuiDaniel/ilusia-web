import { describe, expect, it } from "vitest";
import { calcularInsignia, idsMasPedidos, type ProductoParaInsignia } from "./insignias";

const base: ProductoParaInsignia = {
  id: "a",
  insigniaManual: null,
  nuevoHastaMs: null,
  ventas30d: 0,
};
const AHORA = 1_000_000;
const sinContexto = { ahoraMs: AHORA, temporada: null, masPedidos: new Set<string>() };

describe("calcularInsignia", () => {
  it("sin datos reales no hay insignia", () => {
    expect(calcularInsignia(base, sinContexto)).toBeNull();
  });

  it("Nuevo se muestra hasta nuevo_hasta, inclusive", () => {
    expect(calcularInsignia({ ...base, nuevoHastaMs: AHORA }, sinContexto)?.texto).toBe("Nuevo");
    expect(calcularInsignia({ ...base, nuevoHastaMs: AHORA - 1 }, sinContexto)).toBeNull();
  });

  it("Más pedido solo si el producto está en la lista calculada", () => {
    const ctx = { ...sinContexto, masPedidos: new Set(["a"]) };
    expect(calcularInsignia(base, ctx)?.tipo).toBe("mas_pedido");
  });

  it("prioridad: manual > temporada > más pedido > nuevo", () => {
    const p = { ...base, nuevoHastaMs: AHORA + 1, insigniaManual: "Edición limitada" };
    const ctx = { ahoraMs: AHORA, temporada: "San Valentín", masPedidos: new Set(["a"]) };
    expect(calcularInsignia(p, ctx)?.texto).toBe("Edición limitada");
    expect(calcularInsignia({ ...p, insigniaManual: null }, ctx)?.texto).toBe("San Valentín");
    expect(
      calcularInsignia({ ...p, insigniaManual: null }, { ...ctx, temporada: null })?.tipo,
    ).toBe("mas_pedido");
    expect(
      calcularInsignia(
        { ...p, insigniaManual: null },
        { ...ctx, temporada: null, masPedidos: new Set() },
      )?.tipo,
    ).toBe("nuevo");
  });

  it("una insignia manual vacía se ignora", () => {
    expect(calcularInsignia({ ...base, insigniaManual: "   " }, sinContexto)).toBeNull();
  });
});

describe("idsMasPedidos", () => {
  const productos = (ventas: number[]): ProductoParaInsignia[] =>
    ventas.map((v, i) => ({ ...base, id: `p${i}`, ventas30d: v }));

  it("toma los 3 con más ventas que lleguen al mínimo", () => {
    expect([...idsMasPedidos(productos([12, 30, 5, 20, 11]), 10)]).toEqual(["p1", "p3", "p0"]);
  });

  it("si ninguno llega al mínimo, no hay ninguno (no se inventan)", () => {
    expect(idsMasPedidos(productos([9, 3, 0]), 10).size).toBe(0);
  });

  it("con cero ventas nunca califica, aunque el mínimo sea 0", () => {
    expect(idsMasPedidos(productos([0, 0]), 0).size).toBe(0);
  });
});
