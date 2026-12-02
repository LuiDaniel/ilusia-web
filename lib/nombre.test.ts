import { describe, expect, it } from "vitest";
import { factorInflado, limpiarNombre, nombreAMostrar } from "./nombre";

describe("nombre", () => {
  it("limpia espacios y recorta a 20 caracteres", () => {
    expect(limpiarNombre("  Ana   María ")).toBe("Ana María ");
    expect(limpiarNombre("a".repeat(30))).toHaveLength(20);
  });

  it("usa Ana cuando no hay nombre", () => {
    expect(nombreAMostrar("")).toBe("Ana");
    expect(nombreAMostrar("   ")).toBe("Ana");
    expect(nombreAMostrar("Lucía")).toBe("Lucía");
  });

  it("el globo se infla hasta las 12 letras", () => {
    expect(factorInflado("")).toBe(1);
    expect(factorInflado("Ana")).toBe(1.135);
    expect(factorInflado("a".repeat(12))).toBe(1.54);
    expect(factorInflado("a".repeat(20))).toBe(1.54);
  });
});
