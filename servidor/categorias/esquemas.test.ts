import { describe, expect, it } from "vitest";
import { esquemaCategoria } from "./esquemas";

describe("esquemaCategoria", () => {
  it("genera el slug desde el nombre si no se escribe", () => {
    const r = esquemaCategoria.safeParse({ nombre: "Mamá y papá", slug: "", activa: "on" });
    expect(r.success && r.data).toEqual({
      nombre: "Mamá y papá",
      slug: "mama-y-papa",
      activa: true,
    });
  });

  it("respeta un slug válido y trata la casilla sin marcar como apagada", () => {
    const r = esquemaCategoria.safeParse({ nombre: "Pareja", slug: "pareja-2" });
    expect(r.success && r.data).toEqual({ nombre: "Pareja", slug: "pareja-2", activa: false });
  });

  it("pide un nombre y respeta el máximo", () => {
    const vacio = esquemaCategoria.safeParse({ nombre: "  ", slug: "" });
    expect(!vacio.success && vacio.error.issues[0]?.message).toBe(
      "Escribe el nombre de la categoría.",
    );
    expect(esquemaCategoria.safeParse({ nombre: "a".repeat(41), slug: "" }).success).toBe(false);
  });

  it("rechaza un slug con mayúsculas, tildes o espacios, indicando el campo", () => {
    for (const slug of ["Mamá", "con espacio", "-x"]) {
      const r = esquemaCategoria.safeParse({ nombre: "X", slug });
      expect(r.success, slug).toBe(false);
      expect(!r.success && r.error.issues[0]?.path).toEqual(["slug"]);
    }
  });
});
