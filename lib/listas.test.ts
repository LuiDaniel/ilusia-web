import { describe, expect, it } from "vitest";
import { esClienteBorrado, whatsappBorrado } from "./clientes";
import { enTrozos } from "./listas";

describe("enTrozos", () => {
  it("parte en trozos del tamaño pedido; el último puede ser menor", () => {
    expect(enTrozos([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(enTrozos([1, 2], 5)).toEqual([[1, 2]]);
  });

  it("una lista vacía no da trozos (no se arma ninguna consulta)", () => {
    expect(enTrozos([], 90)).toEqual([]);
  });

  it("rechaza un tamaño inválido", () => {
    expect(() => enTrozos([1], 0)).toThrow(RangeError);
  });
});

describe("cliente borrado", () => {
  it("su WhatsApp de reemplazo se reconoce y nunca parece un número", () => {
    const w = whatsappBorrado("abc-123");
    expect(esClienteBorrado(w)).toBe(true);
    expect(esClienteBorrado("51987654321")).toBe(false);
    expect(w).not.toMatch(/^\d+$/);
  });
});
