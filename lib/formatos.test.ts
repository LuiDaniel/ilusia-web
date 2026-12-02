import { describe, expect, it } from "vitest";
import { formatearSoles } from "./formatos";

describe("formatearSoles", () => {
  it("convierte céntimos a soles con dos decimales", () => {
    expect(formatearSoles(1200)).toBe("S/ 12.00");
    expect(formatearSoles(5)).toBe("S/ 0.05");
    expect(formatearSoles(0)).toBe("S/ 0.00");
  });

  it("separa los miles", () => {
    expect(formatearSoles(123456789)).toBe("S/ 1,234,567.89");
  });

  it("acepta montos negativos (reembolsos)", () => {
    expect(formatearSoles(-1550)).toBe("-S/ 15.50");
  });

  it("rechaza decimales: el dinero va en céntimos enteros", () => {
    expect(() => formatearSoles(12.5)).toThrow(RangeError);
  });
});
