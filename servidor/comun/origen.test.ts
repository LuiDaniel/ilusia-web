import { describe, expect, it } from "vitest";
import { origenPermitido } from "./origen";

describe("origenPermitido", () => {
  it("acepta el mismo sitio", () => {
    expect(origenPermitido("https://ilusia.pe", "ilusia.pe")).toBe(true);
    expect(origenPermitido("http://localhost:8787", "localhost:8787")).toBe(true);
  });

  it("rechaza otro sitio, otro puerto o un origen ausente o inválido", () => {
    expect(origenPermitido("https://malo.com", "ilusia.pe")).toBe(false);
    expect(origenPermitido("https://ilusia.pe.malo.com", "ilusia.pe")).toBe(false);
    expect(origenPermitido("http://localhost:3000", "localhost:8787")).toBe(false);
    expect(origenPermitido(null, "ilusia.pe")).toBe(false);
    expect(origenPermitido("no es una url", "ilusia.pe")).toBe(false);
    expect(origenPermitido("https://ilusia.pe", null)).toBe(false);
  });
});
