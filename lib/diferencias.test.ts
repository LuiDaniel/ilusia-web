import { describe, expect, it } from "vitest";
import { diferencias } from "./diferencias";

describe("diferencias", () => {
  it("devuelve solo los campos que cambiaron", () => {
    expect(
      diferencias(
        { nombre: "Flores", orden: 1, estado: "borrador" },
        { nombre: "Flores", orden: 2, estado: "activo" },
      ),
    ).toEqual({
      antes: { estado: "borrador", orden: 1 },
      despues: { estado: "activo", orden: 2 },
    });
  });

  it("si no cambió nada devuelve null (no se escribe auditoría vacía)", () => {
    expect(
      diferencias({ a: 1, b: [1, 2], c: { x: 1 } }, { a: 1, b: [1, 2], c: { x: 1 } }),
    ).toBeNull();
  });

  it("detecta cambios en listas y objetos", () => {
    const cambios = diferencias({ categorias: ["pareja"] }, { categorias: ["pareja", "familia"] });
    expect(cambios?.despues.categorias).toEqual(["pareja", "familia"]);
  });

  it("un campo nuevo o eliminado cuenta como cambio, con null en el lado que falta", () => {
    expect(diferencias({}, { nuevo: "x" })).toEqual({
      antes: { nuevo: null },
      despues: { nuevo: "x" },
    });
    expect(diferencias({ viejo: "x" }, {})).toEqual({
      antes: { viejo: "x" },
      despues: { viejo: null },
    });
  });
});
