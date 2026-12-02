import { describe, expect, it } from "vitest";
import { codificarBase64Url } from "./base64url";
import { crearEstadoOauth, firmarSesion, textosIguales, verificarSesion } from "./sesion";

const SECRETO = "un-secreto-de-prueba-bien-largo-1234567890";
const AHORA = 1_800_000_000_000;

describe("sesión firmada", () => {
  it("una sesión recién firmada se acepta y devuelve el correo en minúsculas", async () => {
    const token = await firmarSesion(
      { correo: "Dueno@Ilusia.com", expiraMs: AHORA + 1000 },
      SECRETO,
    );
    expect(await verificarSesion(token, SECRETO, AHORA)).toBe("dueno@ilusia.com");
  });

  it("vencida se rechaza", async () => {
    const token = await firmarSesion({ correo: "a@b.com", expiraMs: AHORA - 1 }, SECRETO);
    expect(await verificarSesion(token, SECRETO, AHORA)).toBeNull();
  });

  it("con otro secreto se rechaza", async () => {
    const token = await firmarSesion({ correo: "a@b.com", expiraMs: AHORA + 1000 }, SECRETO);
    expect(await verificarSesion(token, `${SECRETO}x`, AHORA)).toBeNull();
  });

  it("si cambian el correo dentro de la cookie, la firma ya no coincide", async () => {
    const token = await firmarSesion({ correo: "a@b.com", expiraMs: AHORA + 1000 }, SECRETO);
    const [, firma] = token.split(".");
    const falsa = codificarBase64Url(
      new TextEncoder().encode(JSON.stringify({ correo: "intruso@x.com", expiraMs: AHORA + 1000 })),
    );
    expect(await verificarSesion(`${falsa}.${firma}`, SECRETO, AHORA)).toBeNull();
  });

  it("basura, vacío o sin secreto largo se rechaza", async () => {
    expect(await verificarSesion(undefined, SECRETO, AHORA)).toBeNull();
    expect(await verificarSesion("", SECRETO, AHORA)).toBeNull();
    expect(await verificarSesion("a.b.c", SECRETO, AHORA)).toBeNull();
    expect(await verificarSesion("no-es-un-token", SECRETO, AHORA)).toBeNull();
    const token = await firmarSesion({ correo: "a@b.com", expiraMs: AHORA + 1000 }, "corto");
    expect(await verificarSesion(token, "corto", AHORA)).toBeNull();
  });
});

describe("estado de OAuth y comparación", () => {
  it("el estado es distinto cada vez y largo", () => {
    const a = crearEstadoOauth();
    expect(a.length).toBeGreaterThanOrEqual(30);
    expect(a).not.toBe(crearEstadoOauth());
  });

  it("textosIguales compara de verdad", () => {
    expect(textosIguales("abc", "abc")).toBe(true);
    expect(textosIguales("abc", "abd")).toBe(false);
    expect(textosIguales("abc", "abcd")).toBe(false);
    expect(textosIguales("", "a")).toBe(false);
  });
});
