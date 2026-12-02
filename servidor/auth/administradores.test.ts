import { describe, expect, it } from "vitest";
import { interpretarAdministradores } from "./administradores";

describe("interpretarAdministradores", () => {
  it("sin roles declarados, todos los de la lista son dueño (estado inicial)", () => {
    const mapa = interpretarAdministradores("Yo@Correo.com, otra@correo.com", "");
    expect(mapa.get("yo@correo.com")).toBe("dueno");
    expect(mapa.get("otra@correo.com")).toBe("dueno");
  });

  it("con roles declarados, cada uno tiene el suyo", () => {
    const mapa = interpretarAdministradores(
      "yo@c.com,ana@c.com,beto@c.com",
      "yo@c.com:dueno, ana@c.com:editor , beto@c.com:ventas",
    );
    expect(mapa.get("yo@c.com")).toBe("dueno");
    expect(mapa.get("ana@c.com")).toBe("editor");
    expect(mapa.get("beto@c.com")).toBe("ventas");
  });

  it("con roles declarados, quien no tiene rol queda fuera (no se le da dueño por defecto)", () => {
    const mapa = interpretarAdministradores("yo@c.com,ana@c.com", "yo@c.com:dueno");
    expect(mapa.has("ana@c.com")).toBe(false);
  });

  it("un rol inválido, o un correo con rol pero fuera de ADMIN_EMAILS, no da acceso", () => {
    const mapa = interpretarAdministradores("yo@c.com", "yo@c.com:superjefe,intruso@c.com:dueno");
    expect(mapa.size).toBe(0);
  });

  it("sin nada configurado nadie entra", () => {
    expect(interpretarAdministradores(undefined, undefined).size).toBe(0);
    expect(interpretarAdministradores("", "").size).toBe(0);
  });
});
