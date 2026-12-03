import { describe, expect, it } from "vitest";
import { hashRespuesta, normalizarRespuesta, verificarRespuesta } from "./clave";

const PIMIENTA = "pimienta-de-prueba-con-mas-de-32-caracteres";

describe("normalizarRespuesta", () => {
  it("ignora mayúsculas, tildes, signos y espacios de más", () => {
    expect(normalizarRespuesta("  ¡En el Parque  Kennedy! ")).toBe("en el parque kennedy");
    expect(normalizarRespuesta("Ñuñoa, ÁVILA")).toBe("nunoa avila");
    expect(normalizarRespuesta("14/02")).toBe("14 02");
  });
});

describe("hashRespuesta y verificarRespuesta", () => {
  it("acepta la respuesta escrita de otra forma y rechaza otra", async () => {
    const guardado = await hashRespuesta("Parque Kennedy", PIMIENTA);
    expect(guardado).toMatch(/^pbkdf2-sha256\$10000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(guardado).not.toContain("kennedy");
    expect(await verificarRespuesta("parque kennedy!", guardado, PIMIENTA)).toBe(true);
    expect(await verificarRespuesta("parque", guardado, PIMIENTA)).toBe(false);
  });

  it("depende de la pimienta y de la sal", async () => {
    const a = await hashRespuesta("luna", PIMIENTA);
    const b = await hashRespuesta("luna", PIMIENTA);
    expect(a).not.toBe(b);
    expect(await verificarRespuesta("luna", a, `${PIMIENTA}x`)).toBe(false);
  });

  it("un hash con formato raro nunca coincide", async () => {
    for (const raro of [
      "",
      "x",
      "pbkdf2-sha256$10$aa$bb",
      "md5$10000$aa$bb",
      "pbkdf2-sha256$999999$aa$bb",
    ]) {
      expect(await verificarRespuesta("luna", raro, PIMIENTA)).toBe(false);
    }
  });
});
