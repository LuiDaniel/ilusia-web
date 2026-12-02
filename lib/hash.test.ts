import { describe, expect, it } from "vitest";
import { hashToken } from "./hash";

const PIMIENTA = "una-pimienta-de-prueba-de-32-letras-o-mas";

describe("hashToken", () => {
  it("es estable para el mismo token y pimienta", async () => {
    const a = await hashToken("token-1", PIMIENTA);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashToken("token-1", PIMIENTA)).toBe(a);
  });

  it("cambia con otro token o con otra pimienta", async () => {
    const base = await hashToken("token-1", PIMIENTA);
    expect(await hashToken("token-2", PIMIENTA)).not.toBe(base);
    expect(await hashToken("token-1", `${PIMIENTA}x`)).not.toBe(base);
  });

  it("no acepta una pimienta corta", async () => {
    await expect(hashToken("token", "corta")).rejects.toThrow();
  });
});
