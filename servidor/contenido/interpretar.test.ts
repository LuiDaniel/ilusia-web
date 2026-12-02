import { describe, expect, it, vi } from "vitest";
import { CONTENIDO_INICIAL } from "../../lib/contenidoInicial";
import { ESQUEMAS_CONTENIDO } from "./esquemas";
import { interpretarContenido } from "./interpretar";

describe("interpretarContenido", () => {
  it("sin filas devuelve los textos iniciales", () => {
    expect(interpretarContenido([])).toEqual(CONTENIDO_INICIAL);
  });

  it("usa el valor guardado cuando es válido", () => {
    const resultado = interpretarContenido([
      { clave: "pie.lema", valor: { texto: "Un lema nuevo" } },
    ]);
    expect(resultado["pie.lema"].texto).toBe("Un lema nuevo");
    expect(resultado["inicio.final.titulo"]).toEqual(CONTENIDO_INICIAL["inicio.final.titulo"]);
  });

  it("si el valor no es válido, vuelve al inicial y avisa", () => {
    const avisar = vi.fn();
    const resultado = interpretarContenido(
      [{ clave: "inicio.hero.bajada", valor: { texto: "x".repeat(500) } }],
      avisar,
    );
    expect(resultado["inicio.hero.bajada"]).toEqual(CONTENIDO_INICIAL["inicio.hero.bajada"]);
    expect(avisar).toHaveBeenCalledOnce();
  });

  it("los textos iniciales cumplen sus propios esquemas", () => {
    for (const [clave, esquema] of Object.entries(ESQUEMAS_CONTENIDO)) {
      const valor = CONTENIDO_INICIAL[clave as keyof typeof CONTENIDO_INICIAL];
      expect(esquema.safeParse(valor).success, clave).toBe(true);
    }
  });
});
