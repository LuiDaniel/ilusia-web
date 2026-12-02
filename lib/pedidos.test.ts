import { describe, expect, it } from "vitest";
import {
  ESTADOS_PEDIDO,
  formatearNumeroPedido,
  formatearWhatsapp,
  leerNumeroPedido,
  mensajeComprobante,
  mensajeLinkEdicion,
  normalizarWhatsappPeru,
  pagoVencido,
  puede,
} from "./pedidos";

describe("número de pedido", () => {
  it("se muestra con 4 cifras y crece sin cortarse", () => {
    expect(formatearNumeroPedido(42)).toBe("ILU-0042");
    expect(formatearNumeroPedido(12345)).toBe("ILU-12345");
  });

  it("se lee de varias formas y rechaza lo demás", () => {
    expect(leerNumeroPedido("ILU-0042")).toBe(42);
    expect(leerNumeroPedido("ilu42")).toBe(42);
    expect(leerNumeroPedido(" 42 ")).toBe(42);
    expect(leerNumeroPedido("ILU-0000")).toBeNull();
    expect(leerNumeroPedido("abc")).toBeNull();
    expect(leerNumeroPedido("42; DROP")).toBeNull();
  });
});

describe("WhatsApp peruano", () => {
  it("normaliza celulares con o sin código de país", () => {
    expect(normalizarWhatsappPeru("987654321")).toBe("51987654321");
    expect(normalizarWhatsappPeru("+51 987 654 321")).toBe("51987654321");
    expect(normalizarWhatsappPeru("51-987-654-321")).toBe("51987654321");
  });

  it("rechaza fijos, números cortos y de otros países", () => {
    expect(normalizarWhatsappPeru("014567890")).toBeNull();
    expect(normalizarWhatsappPeru("98765432")).toBeNull();
    expect(normalizarWhatsappPeru("+1 987 654 3210")).toBeNull();
    expect(normalizarWhatsappPeru("")).toBeNull();
  });

  it("se muestra en grupos de tres", () => {
    expect(formatearWhatsapp("51987654321")).toBe("987 654 321");
  });
});

describe("cambios de estado", () => {
  it("solo se confirma el pago de un pedido por pagar", () => {
    expect(ESTADOS_PEDIDO.filter((e) => puede(e, "confirmar_pago"))).toEqual(["pendiente_pago"]);
  });

  it("se publica desde pagado o se vuelve a publicar", () => {
    expect(ESTADOS_PEDIDO.filter((e) => puede(e, "publicar"))).toEqual(["pagado", "publicado"]);
  });

  it("solo se cancela lo que no se pagó; lo pagado se reembolsa", () => {
    expect(ESTADOS_PEDIDO.filter((e) => puede(e, "cancelar"))).toEqual(["pendiente_pago"]);
    expect(ESTADOS_PEDIDO.filter((e) => puede(e, "reembolsar"))).toEqual(["pagado", "publicado"]);
  });

  it("un pedido por pagar vence a su hora; los demás nunca", () => {
    expect(pagoVencido({ estado: "pendiente_pago", vencePagoEnMs: 1000 }, 999)).toBe(false);
    expect(pagoVencido({ estado: "pendiente_pago", vencePagoEnMs: 1000 }, 1000)).toBe(true);
    expect(pagoVencido({ estado: "pagado", vencePagoEnMs: 1000 }, 5000)).toBe(false);
  });
});

describe("mensajes de WhatsApp", () => {
  it("el comprobante lleva número, producto, plan y monto", () => {
    expect(
      mensajeComprobante({
        numero: 42,
        producto: "Flores amarillas",
        nivel: "Plus",
        totalCentimos: 2500,
      }),
    ).toBe(
      "Hola Ilusia 👋 Pagué el pedido ILU-0042 (Flores amarillas – Plus, S/ 25). Adjunto mi comprobante.",
    );
  });

  it("el link de edición va completo", () => {
    expect(mensajeLinkEdicion("https://x.dev/editar/abc")).toContain("https://x.dev/editar/abc");
  });
});
