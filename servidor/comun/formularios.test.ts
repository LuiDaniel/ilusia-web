import { describe, expect, it } from "vitest";
import { z } from "zod";
import { comoLista, erroresDe, esInterrupcionDeNext, marcada, valoresDe } from "./formularios";

describe("valoresDe", () => {
  it("lee texto y agrupa los campos repetidos en una lista", () => {
    const datos = new FormData();
    datos.append("nombre", "Flores");
    datos.append("categorias", "pareja");
    datos.append("categorias", "familia");
    datos.append("$ACTION_ID_abc", "interno");
    expect(valoresDe(datos)).toEqual({ nombre: "Flores", categorias: ["pareja", "familia"] });
  });

  it("ignora archivos (llegan con R2)", () => {
    const datos = new FormData();
    datos.append("foto", new File(["x"], "a.png"));
    expect(valoresDe(datos)).toEqual({});
  });
});

describe("erroresDe", () => {
  it("deja un mensaje por campo, el primero", () => {
    const esquema = z.object({
      nombre: z.string().min(1, "Escribe el nombre."),
      precio: z.string().min(1, "Falta el precio.").regex(/^\d+$/, "Solo números."),
    });
    const resultado = esquema.safeParse({ nombre: "", precio: "" });
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(erroresDe(resultado.error)).toEqual({
        nombre: "Escribe el nombre.",
        precio: "Falta el precio.",
      });
    }
  });
});

describe("casillas y listas", () => {
  it("marcada reconoce 'on'", () => {
    expect(marcada("on")).toBe(true);
    expect(marcada(["x", "on"])).toBe(true);
    expect(marcada(undefined)).toBe(false);
    expect(marcada("")).toBe(false);
  });

  it("comoLista siempre devuelve lista", () => {
    expect(comoLista(undefined)).toEqual([]);
    expect(comoLista("a")).toEqual(["a"]);
    expect(comoLista(["a", "b"])).toEqual(["a", "b"]);
  });
});

describe("esInterrupcionDeNext", () => {
  it("reconoce las redirecciones y los 404 de Next.js", () => {
    expect(esInterrupcionDeNext({ digest: "NEXT_REDIRECT;replace;/admin;307;" })).toBe(true);
    expect(esInterrupcionDeNext({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" })).toBe(true);
    expect(esInterrupcionDeNext({ digest: "NEXT_NOT_FOUND" })).toBe(true);
  });

  it("no confunde errores comunes", () => {
    expect(esInterrupcionDeNext(new Error("x"))).toBe(false);
    expect(esInterrupcionDeNext(null)).toBe(false);
    expect(esInterrupcionDeNext({ digest: "otro" })).toBe(false);
  });
});
