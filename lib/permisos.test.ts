import { describe, expect, it } from "vitest";
import { esRol, MODULOS, modulosPermitidos, puede } from "./permisos";

describe("permisos por rol", () => {
  it("el dueño puede todo", () => {
    for (const modulo of MODULOS) expect(puede("dueno", modulo), modulo).toBe(true);
  });

  it("el editor maneja la tienda pero no ajustes, actividad ni ventas", () => {
    for (const ok of [
      "productos",
      "categorias",
      "anuncios",
      "campanas",
      "contenido",
      "preguntas",
    ] as const) {
      expect(puede("editor", ok), ok).toBe(true);
    }
    for (const no of ["ajustes", "actividad", "pedidos", "clientes", "regalos", "vip"] as const) {
      expect(puede("editor", no), no).toBe(false);
    }
  });

  it("ventas maneja pedidos y clientes pero no el contenido de la tienda", () => {
    for (const ok of ["pedidos", "regalos", "clientes", "vip"] as const) {
      expect(puede("ventas", ok), ok).toBe(true);
    }
    for (const no of ["productos", "anuncios", "contenido", "ajustes", "actividad"] as const) {
      expect(puede("ventas", no), no).toBe(false);
    }
  });

  it("todos ven el resumen", () => {
    for (const rol of ["dueno", "editor", "ventas"] as const)
      expect(puede(rol, "resumen")).toBe(true);
    expect(modulosPermitidos("ventas")).toContain("resumen");
  });

  it("esRol reconoce solo los roles definidos", () => {
    expect(esRol("dueno")).toBe(true);
    expect(esRol("admin")).toBe(false);
    expect(esRol("")).toBe(false);
  });
});
