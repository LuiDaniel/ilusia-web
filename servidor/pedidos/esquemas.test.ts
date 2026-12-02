import { describe, expect, it } from "vitest";
import { esquemaConfirmarPago, esquemaPedidoPublico } from "./esquemas";

const pedido = {
  producto: "flores-amarillas",
  nivel: "plus",
  nombre: "Luis",
  whatsapp: "987 654 321",
  nombre_para: "  Ana ",
};

describe("pedido público", () => {
  it("normaliza el WhatsApp y limpia el nombre de quien recibe", () => {
    const r = esquemaPedidoPublico.parse(pedido);
    expect(r.whatsapp).toBe("51987654321");
    expect(r.nombre_para).toBe("Ana");
  });

  it("el nombre de quien recibe es opcional", () => {
    expect(esquemaPedidoPublico.parse({ ...pedido, nombre_para: "" }).nombre_para).toBeNull();
  });

  it("rechaza un WhatsApp que no es celular peruano y el plan VIP", () => {
    expect(esquemaPedidoPublico.safeParse({ ...pedido, whatsapp: "123" }).success).toBe(false);
    expect(esquemaPedidoPublico.safeParse({ ...pedido, nivel: "vip" }).success).toBe(false);
  });

  it("una sesión rara no rompe el pedido: se ignora", () => {
    expect(esquemaPedidoPublico.parse({ ...pedido, sesion: "<script>" }).sesion).toBeUndefined();
  });
});

describe("confirmar pago", () => {
  const base = { id: "p1", metodo: "yape", monto: "25", referencia: "12345678" };

  it("convierte el monto a céntimos", () => {
    expect(esquemaConfirmarPago.parse(base).monto).toBe(2500);
    expect(esquemaConfirmarPago.parse({ ...base, monto: "25,50" }).monto).toBe(2550);
  });

  it("exige un n.º de operación sin espacios y un método conocido", () => {
    expect(esquemaConfirmarPago.safeParse({ ...base, referencia: "12 34" }).success).toBe(false);
    expect(esquemaConfirmarPago.safeParse({ ...base, referencia: "" }).success).toBe(false);
    expect(esquemaConfirmarPago.safeParse({ ...base, metodo: "culqi" }).success).toBe(false);
    expect(esquemaConfirmarPago.safeParse({ ...base, monto: "0" }).success).toBe(false);
  });
});
