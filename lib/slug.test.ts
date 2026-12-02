import { describe, expect, it } from "vitest";
import { esSlugValido, generarSlug } from "./slug";

describe("generarSlug", () => {
  it("quita tildes, signos y espacios", () => {
    expect(generarSlug("¿Quieres ser mi enamorada?")).toBe("quieres-ser-mi-enamorada");
    expect(generarSlug("Cumpleaños feliz")).toBe("cumpleanos-feliz");
    expect(generarSlug("  Flores   amarillas  ")).toBe("flores-amarillas");
    expect(generarSlug("Mamá & Papá")).toBe("mama-papa");
  });

  it("no deja guiones al inicio ni al final y respeta el máximo", () => {
    expect(generarSlug("---hola---")).toBe("hola");
    const largo = generarSlug("a".repeat(200));
    expect(largo.length).toBeLessThanOrEqual(80);
    expect(generarSlug("¡¡¡")).toBe("");
  });
});

describe("esSlugValido", () => {
  it("acepta slugs correctos", () => {
    for (const ok of ["flores-amarillas", "a", "mesversario-2027"])
      expect(esSlugValido(ok), ok).toBe(true);
  });

  it("rechaza mayúsculas, espacios, tildes y guiones mal puestos", () => {
    for (const mal of [
      "",
      "Flores",
      "con espacio",
      "tilde-é",
      "-inicio",
      "fin-",
      "doble--guion",
      "a".repeat(81),
    ]) {
      expect(esSlugValido(mal), mal).toBe(false);
    }
  });
});
