import { describe, expect, it } from "vitest";
import type { Rol } from "../../lib/permisos";
import { interpretarAdministradores } from "./administradores";
import { type DatosAcceso, decidirAcceso } from "./decision";

const admins = interpretarAdministradores(
  "dueno@ilusia.com,ana@ilusia.com",
  "dueno@ilusia.com:dueno,ana@ilusia.com:editor",
);

const base: DatosAcceso = {
  entorno: "produccion",
  host: "ilusia.pe",
  accessConfigurado: false,
  githubConfigurado: false,
  correoVerificado: null,
  administradores: admins,
};

const con = (cambios: Partial<DatosAcceso>): DatosAcceso => ({ ...base, ...cambios });

describe("con Access configurado", () => {
  it("entra quien trae un token válido y está en la lista, con su rol", () => {
    const acceso = decidirAcceso(
      con({ accessConfigurado: true, correoVerificado: "ana@ilusia.com" }),
    );
    expect(acceso).toEqual({
      permitido: true,
      correo: "ana@ilusia.com",
      rol: "editor" as Rol,
      via: "access",
    });
  });

  it("sin token válido se niega, aunque sea local", () => {
    for (const entorno of ["produccion", "preview", "local"]) {
      expect(
        decidirAcceso(con({ accessConfigurado: true, entorno, host: "localhost:8787" })),
      ).toEqual({
        permitido: false,
        motivo: "sin_sesion",
      });
    }
  });

  it("un correo con token válido pero fuera de la lista se niega", () => {
    expect(
      decidirAcceso(con({ accessConfigurado: true, correoVerificado: "intruso@x.com" })),
    ).toEqual({
      permitido: false,
      motivo: "no_autorizado",
    });
  });
});

describe("con GitHub configurado", () => {
  it("entra quien trae una sesión válida y está en la lista, con su rol", () => {
    expect(
      decidirAcceso(con({ githubConfigurado: true, correoVerificado: "ana@ilusia.com" })),
    ).toEqual({ permitido: true, correo: "ana@ilusia.com", rol: "editor", via: "github" });
  });

  it("sin sesión se niega, aunque sea local", () => {
    for (const entorno of ["produccion", "preview", "local"]) {
      expect(
        decidirAcceso(con({ githubConfigurado: true, entorno, host: "localhost:8787" })),
      ).toEqual({ permitido: false, motivo: "sin_sesion_github" });
    }
  });

  it("un correo fuera de la lista se niega", () => {
    expect(
      decidirAcceso(con({ githubConfigurado: true, correoVerificado: "intruso@x.com" })),
    ).toEqual({ permitido: false, motivo: "no_autorizado" });
  });
});

describe("sin Access ni GitHub (fallar cerrado)", () => {
  it("en producción y en preview el panel queda cerrado", () => {
    for (const entorno of ["produccion", "preview", undefined, "cualquiera"]) {
      expect(decidirAcceso(con({ entorno, host: "ilusia.pe" }))).toEqual({
        permitido: false,
        motivo: "login_no_configurado",
      });
    }
  });

  it("aunque ENTORNO diga local, si el host no es localhost se niega", () => {
    for (const host of [
      "ilusia.pe",
      "ilusia.workers.dev",
      "localhost.malo.com",
      "malo.com:3000",
      null,
    ]) {
      expect(decidirAcceso(con({ entorno: "local", host })).permitido, String(host)).toBe(false);
    }
  });

  it("en local y desde localhost entra el primer administrador de la lista", () => {
    for (const host of ["localhost:8787", "127.0.0.1:3000", "localhost"]) {
      expect(decidirAcceso(con({ entorno: "local", host }))).toEqual({
        permitido: true,
        correo: "dueno@ilusia.com",
        rol: "dueno",
        via: "local",
      });
    }
  });

  it("un correo enviado por el navegador no cambia nada en modo local", () => {
    const acceso = decidirAcceso(
      con({ entorno: "local", host: "localhost:8787", correoVerificado: "intruso@x.com" }),
    );
    expect(acceso.permitido && acceso.correo).toBe("dueno@ilusia.com");
  });
});

describe("sin administradores", () => {
  it("nadie entra, ni siquiera en local", () => {
    const vacio = interpretarAdministradores("", "");
    expect(
      decidirAcceso(con({ administradores: vacio, entorno: "local", host: "localhost" })),
    ).toEqual({
      permitido: false,
      motivo: "sin_administradores",
    });
    expect(
      decidirAcceso(
        con({ administradores: vacio, accessConfigurado: true, correoVerificado: "a@b.c" }),
      ).permitido,
    ).toBe(false);
  });
});
