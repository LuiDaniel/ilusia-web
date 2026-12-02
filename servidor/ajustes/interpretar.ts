import { z } from "zod";

export type FilaAjuste = { clave: string; valor: unknown };

export type AjustesTienda = {
  /** Número de WhatsApp en dígitos, o null si todavía no se configuró en el panel. */
  whatsapp: string | null;
  tiktok: string | null;
  instagram: string | null;
  /** Precio "desde" del VIP, en céntimos. */
  vipDesdeCentimos: number;
  masPedidoMinimoVentas: number;
};

const VIP_DESDE_POR_DEFECTO_CENTIMOS = 8000;
const MAS_PEDIDO_MINIMO_POR_DEFECTO = 10;

/** Solo enlaces https (nunca `javascript:` ni otros esquemas) o vacío. */
const enlaceSocial = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Debe ser un enlace https.")
  .default("");

const esquemaRedes = z.object({ tiktok: enlaceSocial, instagram: enlaceSocial });
const esquemaNumero = z.number().int().nonnegative();

function vacioANulo(valor: string): string | null {
  return valor === "" ? null : valor;
}

/** Junta las filas de `ajustes` en un objeto con valores seguros (y por defecto si algo falla). */
export function interpretarAjustes(filas: readonly FilaAjuste[]): AjustesTienda {
  const porClave = new Map(filas.map((f) => [f.clave, f.valor]));

  const whatsapp = z.string().safeParse(porClave.get("whatsapp"));
  const digitos = whatsapp.success ? whatsapp.data.replace(/\D/g, "") : "";
  const redes = esquemaRedes.safeParse(porClave.get("redes"));
  const vip = esquemaNumero.safeParse(porClave.get("vip.desde_centimos"));
  const minimo = esquemaNumero.safeParse(porClave.get("mas_pedido.minimo_ventas"));

  return {
    whatsapp: digitos.length >= 8 ? digitos : null,
    tiktok: redes.success ? vacioANulo(redes.data.tiktok) : null,
    instagram: redes.success ? vacioANulo(redes.data.instagram) : null,
    vipDesdeCentimos: vip.success ? vip.data : VIP_DESDE_POR_DEFECTO_CENTIMOS,
    masPedidoMinimoVentas: minimo.success ? minimo.data : MAS_PEDIDO_MINIMO_POR_DEFECTO,
  };
}
