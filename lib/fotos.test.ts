import { describe, expect, it } from "vitest";
import { detectarTipoFoto, LADO_MAXIMO_FOTO, medidasAchicadas } from "./fotos";

const bytes = (...valores: (number | string)[]) =>
  Uint8Array.from(
    valores.flatMap((v) => (typeof v === "string" ? Array.from(v, (c) => c.charCodeAt(0)) : [v])),
  );

describe("detectarTipoFoto", () => {
  it("reconoce JPEG y WebP por sus primeros bytes", () => {
    expect(detectarTipoFoto(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(detectarTipoFoto(bytes("RIFF", 0, 0, 0, 0, "WEBPVP8 "))).toBe("image/webp");
  });

  it("rechaza lo demás aunque se llame .jpg", () => {
    expect(detectarTipoFoto(bytes("<svg"))).toBeNull();
    expect(detectarTipoFoto(bytes(0x89, "PNG"))).toBeNull();
    expect(detectarTipoFoto(bytes("RIFF", 0, 0, 0, 0, "WAVE"))).toBeNull();
    expect(detectarTipoFoto(new Uint8Array())).toBeNull();
  });
});

describe("medidasAchicadas", () => {
  it("achica sin deformar y no agranda", () => {
    expect(medidasAchicadas(4000, 3000)).toEqual({ ancho: LADO_MAXIMO_FOTO, alto: 1200 });
    expect(medidasAchicadas(3000, 4000)).toEqual({ ancho: 1200, alto: LADO_MAXIMO_FOTO });
    expect(medidasAchicadas(800, 600)).toEqual({ ancho: 800, alto: 600 });
  });
});
