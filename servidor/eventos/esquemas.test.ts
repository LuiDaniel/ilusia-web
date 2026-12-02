import { describe, expect, it } from "vitest";
import { esquemaEventoPublico } from "./esquemas";

const sesion = "a1b2c3d4-e5f6";

describe("esquemaEventoPublico", () => {
  it("acepta un evento válido", () => {
    expect(
      esquemaEventoPublico.safeParse({ tipo: "vio_demo", producto: "flores-amarillas", sesion })
        .success,
    ).toBe(true);
    expect(esquemaEventoPublico.safeParse({ tipo: "escribio_nombre", sesion }).success).toBe(true);
  });

  it("rechaza tipos que solo registra el servidor", () => {
    expect(esquemaEventoPublico.safeParse({ tipo: "pidio", sesion }).success).toBe(false);
    expect(esquemaEventoPublico.safeParse({ tipo: "abrio_regalo", sesion }).success).toBe(false);
  });

  it("rechaza un slug o una sesión con formato raro", () => {
    expect(
      esquemaEventoPublico.safeParse({ tipo: "vio_demo", producto: "Flores Amarillas!", sesion })
        .success,
    ).toBe(false);
    expect(esquemaEventoPublico.safeParse({ tipo: "vio_demo", sesion: "corta" }).success).toBe(
      false,
    );
    expect(
      esquemaEventoPublico.safeParse({ tipo: "vio_demo", sesion: "x".repeat(65) }).success,
    ).toBe(false);
  });

  it("ignora campos extra (por ejemplo un nombre): no llegan a guardarse", () => {
    const resultado = esquemaEventoPublico.safeParse({
      tipo: "escribio_nombre",
      sesion,
      nombre: "Ana",
    });
    expect(resultado.success).toBe(true);
    expect(resultado.success && "nombre" in resultado.data).toBe(false);
  });
});
