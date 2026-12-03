import { describe, expect, it } from "vitest";
import { mezclarOpciones } from "./opciones";

describe("mezclarOpciones", () => {
  it("tiene una sola correcta y siempre el mismo orden para los mismos textos", () => {
    const a = mezclarOpciones("En el malecón", ["En el cine", "En una pollería"]);
    expect(a).toHaveLength(3);
    expect(a.filter((o) => o.correcta)).toEqual([{ texto: "En el malecón", correcta: true }]);
    expect(mezclarOpciones("En el malecón", ["En el cine", "En una pollería"])).toEqual(a);
  });

  it("quita vacías y repetidas (sin importar tildes ni mayúsculas)", () => {
    const opciones = mezclarOpciones("Malecón", ["malecon", "", "  Cine "]);
    expect(opciones.map((o) => o.texto).sort()).toEqual(["Cine", "Malecón"]);
    expect(opciones.find((o) => o.texto === "Malecón")?.correcta).toBe(true);
  });

  it("la correcta no siempre sale primera", () => {
    const posiciones = new Set(
      ["Lima", "Cusco", "Arequipa", "Piura", "Tacna", "Puno"].map((r) =>
        mezclarOpciones(r, ["Ica", "Tumbes"]).findIndex((o) => o.correcta),
      ),
    );
    expect(posiciones.size).toBeGreaterThan(1);
  });
});
