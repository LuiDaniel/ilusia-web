import { describe, expect, it } from "vitest";
import { type AnuncioProgramable, anuncioVigente, elegirAnuncio } from "./anuncios";

const AHORA = 1_000;
const anuncio = (cambios: Partial<AnuncioProgramable> = {}): AnuncioProgramable => ({
  ubicacion: "barra_superior",
  activo: true,
  iniciaEnMs: null,
  terminaEnMs: null,
  prioridad: 0,
  ...cambios,
});

describe("anuncioVigente", () => {
  it("apagado nunca se muestra", () => {
    expect(anuncioVigente(anuncio({ activo: false }), AHORA)).toBe(false);
  });

  it("respeta inicio y fin (el fin es exclusivo)", () => {
    expect(anuncioVigente(anuncio({ iniciaEnMs: AHORA + 1 }), AHORA)).toBe(false);
    expect(anuncioVigente(anuncio({ iniciaEnMs: AHORA }), AHORA)).toBe(true);
    expect(anuncioVigente(anuncio({ terminaEnMs: AHORA }), AHORA)).toBe(false);
    expect(anuncioVigente(anuncio({ terminaEnMs: AHORA + 1 }), AHORA)).toBe(true);
  });

  it("sin fechas está siempre vigente mientras esté encendido", () => {
    expect(anuncioVigente(anuncio(), AHORA)).toBe(true);
  });
});

describe("elegirAnuncio", () => {
  it("solo toma los de la ubicación pedida", () => {
    const lista = [anuncio({ ubicacion: "hero" })];
    expect(elegirAnuncio(lista, "barra_superior", AHORA)).toBeNull();
    expect(elegirAnuncio(lista, "hero", AHORA)).toBe(lista[0]);
  });

  it("gana el de mayor prioridad", () => {
    const bajo = anuncio({ prioridad: 1 });
    const alto = anuncio({ prioridad: 5 });
    expect(elegirAnuncio([bajo, alto], "barra_superior", AHORA)).toBe(alto);
  });

  it("ignora los que no están vigentes", () => {
    const vencido = anuncio({ prioridad: 9, terminaEnMs: AHORA - 1 });
    const bueno = anuncio({ prioridad: 1 });
    expect(elegirAnuncio([vencido, bueno], "barra_superior", AHORA)).toBe(bueno);
  });
});
