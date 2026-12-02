import { describe, expect, it } from "vitest";
import {
  AJUSTES_POR_DEFECTO,
  interpretarAjustesAdmin,
  leerAjustesEditables,
} from "./esquemasAdmin";

const base: Record<string, string> = {
  whatsapp: "+51 987 654 321",
  tiktok: "https://tiktok.com/@ilusia",
  instagram: "",
  mas_pedido_minimo: "10",
  vip_desde: "80",
  horas_para_pagar: "48",
  dias_vigencia_basico: "365",
};
const con = (c: Record<string, string>) => ({ ...base, ...c });
const errores = (v: Record<string, string>) => {
  const r = interpretarAjustesAdmin(v);
  return r.ok ? null : r.errores;
};

describe("interpretarAjustesAdmin", () => {
  it("acepta ajustes válidos y deja el WhatsApp solo con dígitos", () => {
    const r = interpretarAjustesAdmin(base);
    expect(r.ok && r.datos).toEqual({
      whatsapp: "51987654321",
      tiktok: "https://tiktok.com/@ilusia",
      instagram: "",
      masPedidoMinimoVentas: 10,
      vipDesdeCentimos: 8000,
      horasParaPagar: 48,
      diasVigenciaBasico: 365,
      yapeNumero: "",
      yapeTitular: "",
      plinNumero: "",
      plinTitular: "",
    });
  });

  it("Yape y Plin son opcionales, pero si hay número piden celular de 9 dígitos y titular", () => {
    const r = interpretarAjustesAdmin(
      con({ yape_numero: "+51 987 654 321", yape_titular: "Luis D." }),
    );
    expect(r.ok && [r.datos.yapeNumero, r.datos.yapeTitular]).toEqual(["987654321", "Luis D."]);
    expect(errores(con({ yape_numero: "014567890", yape_titular: "X" }))?.yape_numero).toMatch(
      /9 dígitos/,
    );
    expect(errores(con({ plin_numero: "987654321" }))?.plin_titular).toBeDefined();
    expect(errores(con({ plin_titular: "Alguien" }))?.plin_numero).toBeDefined();
  });

  it("el WhatsApp puede quedar vacío, pero si se escribe debe parecer un número", () => {
    expect(interpretarAjustesAdmin(con({ whatsapp: "" })).ok).toBe(true);
    expect(errores(con({ whatsapp: "abc" }))?.whatsapp).toMatch(/código de país/);
    expect(errores(con({ whatsapp: "123" }))?.whatsapp).toBeDefined();
  });

  it("las redes solo aceptan enlaces https (nunca javascript:)", () => {
    expect(errores(con({ tiktok: "javascript:alert(1)" }))?.tiktok).toMatch(/https/);
    expect(errores(con({ instagram: "http://instagram.com/x" }))?.instagram).toMatch(/https/);
  });

  it("valida los números y el monto del VIP en soles", () => {
    expect(errores(con({ mas_pedido_minimo: "0" }))?.mas_pedido_minimo).toBeDefined();
    expect(errores(con({ horas_para_pagar: "721" }))?.horas_para_pagar).toBeDefined();
    expect(errores(con({ dias_vigencia_basico: "-1" }))?.dias_vigencia_basico).toBeDefined();
    expect(errores(con({ vip_desde: "gratis" }))?.vip_desde).toMatch(/soles/);
    expect(errores(con({ vip_desde: "0" }))?.vip_desde).toMatch(/soles/);
    const r = interpretarAjustesAdmin(con({ vip_desde: "99.90" }));
    expect(r.ok && r.datos.vipDesdeCentimos).toBe(9990);
  });
});

describe("leerAjustesEditables", () => {
  it("sin filas devuelve los valores por defecto", () => {
    expect(leerAjustesEditables([])).toEqual(AJUSTES_POR_DEFECTO);
  });

  it("lee lo guardado e ignora valores con tipo equivocado", () => {
    const a = leerAjustesEditables([
      { clave: "whatsapp", valor: "51987654321" },
      { clave: "redes", valor: { tiktok: "https://tiktok.com/@x", instagram: 5 } },
      { clave: "mas_pedido.minimo_ventas", valor: 25 },
      { clave: "vip.desde_centimos", valor: "ochenta" },
    ]);
    expect(a).toMatchObject({
      whatsapp: "51987654321",
      tiktok: "https://tiktok.com/@x",
      instagram: "",
      masPedidoMinimoVentas: 25,
      vipDesdeCentimos: 8000,
    });
  });
});
