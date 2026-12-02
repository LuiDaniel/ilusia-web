import { describe, expect, it } from "vitest";
import { partirAcento } from "./textos";

describe("partirAcento", () => {
  it("separa la palabra resaltada", () => {
    expect(partirAcento("Regala una ilusión.", "ilusión")).toEqual({
      antes: "Regala una ",
      acento: "ilusión",
      despues: ".",
    });
  });

  it("si el acento no está en el texto, no resalta nada", () => {
    expect(partirAcento("Regala una sonrisa.", "ilusión")).toEqual({
      antes: "Regala una sonrisa.",
      acento: "",
      despues: "",
    });
  });

  it("un acento vacío no resalta nada", () => {
    expect(partirAcento("Hola", "").acento).toBe("");
  });
});
