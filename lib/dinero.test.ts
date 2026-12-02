import { describe, expect, it } from "vitest";
import { centimosASolesCampo, solesACentimos } from "./dinero";

describe("solesACentimos", () => {
  it("convierte montos válidos sin errores de redondeo", () => {
    expect(solesACentimos("12")).toBe(1200);
    expect(solesACentimos("12.5")).toBe(1250);
    expect(solesACentimos("12.50")).toBe(1250);
    expect(solesACentimos("12,50")).toBe(1250);
    expect(solesACentimos("0.05")).toBe(5);
    expect(solesACentimos("19.99")).toBe(1999);
    expect(solesACentimos(" S/ 25 ")).toBe(2500);
  });

  it("rechaza lo que no es un monto", () => {
    for (const malo of ["", "abc", "-5", "12.505", "1e3", "12.", ".5", "1 2", "99999999"]) {
      expect(solesACentimos(malo), malo).toBeNull();
    }
  });
});

describe("centimosASolesCampo", () => {
  it("formatea para el campo del formulario", () => {
    expect(centimosASolesCampo(1250)).toBe("12.50");
    expect(centimosASolesCampo(5)).toBe("0.05");
    expect(centimosASolesCampo(8000)).toBe("80.00");
  });

  it("va y vuelve sin perder nada", () => {
    for (const c of [0, 1, 99, 100, 1999, 123456]) {
      expect(solesACentimos(centimosASolesCampo(c))).toBe(c);
    }
  });

  it("rechaza montos que no son enteros no negativos", () => {
    expect(() => centimosASolesCampo(12.5)).toThrow(RangeError);
    expect(() => centimosASolesCampo(-1)).toThrow(RangeError);
  });
});
