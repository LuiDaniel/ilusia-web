import { describe, expect, it } from "vitest";
import { interpretarAjustes } from "./interpretar";

describe("interpretarAjustes", () => {
  it("sin filas usa valores por defecto y no inventa WhatsApp ni redes", () => {
    expect(interpretarAjustes([])).toEqual({
      whatsapp: null,
      tiktok: null,
      instagram: null,
      vipDesdeCentimos: 8000,
      masPedidoMinimoVentas: 10,
      pagos: [],
      horasParaPagar: 48,
      diasVigenciaBasico: 365,
    });
  });

  it("solo ofrece los métodos de pago con número válido y titular", () => {
    const { pagos } = interpretarAjustes([
      { clave: "pago.yape", valor: { numero: "987654321", titular: "Luis D." } },
      { clave: "pago.plin", valor: { numero: "", titular: "" } },
    ]);
    expect(pagos).toEqual([{ metodo: "yape", numero: "987654321", titular: "Luis D." }]);
  });

  it("normaliza el WhatsApp a dígitos y descarta lo que no parece un número", () => {
    expect(interpretarAjustes([{ clave: "whatsapp", valor: "+51 987 654 321" }]).whatsapp).toBe(
      "51987654321",
    );
    expect(interpretarAjustes([{ clave: "whatsapp", valor: "abc" }]).whatsapp).toBeNull();
    expect(interpretarAjustes([{ clave: "whatsapp", valor: 51987654321 }]).whatsapp).toBeNull();
  });

  it("solo acepta enlaces https en las redes", () => {
    const buenas = interpretarAjustes([
      { clave: "redes", valor: { tiktok: "https://tiktok.com/@ilusia", instagram: "" } },
    ]);
    expect(buenas.tiktok).toBe("https://tiktok.com/@ilusia");
    expect(buenas.instagram).toBeNull();

    const malas = interpretarAjustes([
      { clave: "redes", valor: { tiktok: "javascript:alert(1)", instagram: "" } },
    ]);
    expect(malas.tiktok).toBeNull();
  });

  it("los números inválidos vuelven al valor por defecto", () => {
    const ajustes = interpretarAjustes([
      { clave: "vip.desde_centimos", valor: -5 },
      { clave: "mas_pedido.minimo_ventas", valor: "diez" },
    ]);
    expect(ajustes.vipDesdeCentimos).toBe(8000);
    expect(ajustes.masPedidoMinimoVentas).toBe(10);
  });

  it("respeta valores válidos del panel", () => {
    const ajustes = interpretarAjustes([
      { clave: "vip.desde_centimos", valor: 10000 },
      { clave: "mas_pedido.minimo_ventas", valor: 25 },
    ]);
    expect(ajustes.vipDesdeCentimos).toBe(10000);
    expect(ajustes.masPedidoMinimoVentas).toBe(25);
  });
});
