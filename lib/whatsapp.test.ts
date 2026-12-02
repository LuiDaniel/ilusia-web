import { describe, expect, it } from "vitest";
import { enlaceWhatsapp, mensajeLoQuiero, normalizarNumero } from "./whatsapp";

describe("whatsapp", () => {
  it("normaliza el número a solo dígitos", () => {
    expect(normalizarNumero("+51 987 654 321")).toBe("51987654321");
    expect(normalizarNumero("")).toBeNull();
    expect(normalizarNumero(null)).toBeNull();
    expect(normalizarNumero("123")).toBeNull();
  });

  it("arma el enlace con el mensaje codificado", () => {
    const url = enlaceWhatsapp("51987654321", mensajeLoQuiero("Flores amarillas", "Ana"));
    expect(url).toBe(
      "https://wa.me/51987654321?text=Hola%20Ilusia%2C%20quiero%20el%20detalle%20%22Flores%20amarillas%22%20para%20Ana.",
    );
  });

  it("puede incluir el plan elegido", () => {
    expect(mensajeLoQuiero("Flores amarillas", "Ana", "Plus")).toBe(
      'Hola Ilusia, quiero el detalle "Flores amarillas" (plan Plus) para Ana.',
    );
  });

  it("sin número abre WhatsApp sin contacto", () => {
    expect(enlaceWhatsapp(null, "Hola")).toBe("https://wa.me/?text=Hola");
  });
});
