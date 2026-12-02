import { z } from "zod";
import { solesACentimos } from "../../lib/dinero";
import { erroresDe } from "../comun/formularios";

const HORAS_PARA_PAGAR_POR_DEFECTO = 48;
const DIAS_VIGENCIA_BASICO_POR_DEFECTO = 365;

export type AjustesEditables = {
  /** Solo dígitos, o "" si no se configuró. */
  whatsapp: string;
  tiktok: string;
  instagram: string;
  masPedidoMinimoVentas: number;
  vipDesdeCentimos: number;
  horasParaPagar: number;
  diasVigenciaBasico: number;
};

export const AJUSTES_POR_DEFECTO: AjustesEditables = {
  whatsapp: "",
  tiktok: "",
  instagram: "",
  masPedidoMinimoVentas: 10,
  vipDesdeCentimos: 8000,
  horasParaPagar: HORAS_PARA_PAGAR_POR_DEFECTO,
  diasVigenciaBasico: DIAS_VIGENCIA_BASICO_POR_DEFECTO,
};

const enlaceSocial = z
  .string()
  .trim()
  .max(200, "Máximo 200 caracteres.")
  .refine(
    (v) => v === "" || /^https:\/\/[^\s]+$/i.test(v),
    "Escribe un enlace que empiece con https://",
  );

const campos = z.object({
  whatsapp: z.string().trim().max(30, "Máximo 30 caracteres."),
  tiktok: enlaceSocial,
  instagram: enlaceSocial,
  mas_pedido_minimo: z.string().trim(),
  vip_desde: z.string().trim(),
  horas_para_pagar: z.string().trim(),
  dias_vigencia_basico: z.string().trim(),
});

function entero(texto: string, minimo: number, maximo: number): number | null {
  if (!/^\d{1,6}$/.test(texto)) return null;
  const n = Number(texto);
  return n >= minimo && n <= maximo ? n : null;
}

export type ResultadoAjustes =
  | { ok: true; datos: AjustesEditables }
  | { ok: false; errores: Record<string, string> };

/** Valida el formulario de ajustes del negocio. El WhatsApp se guarda solo con dígitos. */
export function interpretarAjustesAdmin(
  valores: Record<string, string | string[]>,
): ResultadoAjustes {
  const analisis = campos.safeParse(valores);
  if (!analisis.success) return { ok: false, errores: erroresDe(analisis.error) };
  const c = analisis.data;
  const errores: Record<string, string> = {};

  const whatsapp = c.whatsapp.replace(/\D/g, "");
  if (c.whatsapp !== "" && (whatsapp.length < 8 || whatsapp.length > 15)) {
    errores.whatsapp = "Escribe el número con código de país, por ejemplo 51987654321.";
  }

  const masPedido = entero(c.mas_pedido_minimo, 1, 1000);
  if (masPedido === null) errores.mas_pedido_minimo = "Escribe un número entero de 1 a 1000.";

  const vip = solesACentimos(c.vip_desde);
  if (vip === null || vip <= 0) errores.vip_desde = "Escribe un monto en soles, por ejemplo 80.";

  const horas = entero(c.horas_para_pagar, 1, 720);
  if (horas === null) errores.horas_para_pagar = "Escribe un número entero de 1 a 720.";

  const dias = entero(c.dias_vigencia_basico, 1, 3650);
  if (dias === null) errores.dias_vigencia_basico = "Escribe un número entero de 1 a 3650.";

  if (
    Object.keys(errores).length > 0 ||
    masPedido === null ||
    vip === null ||
    horas === null ||
    dias === null
  ) {
    return { ok: false, errores };
  }

  return {
    ok: true,
    datos: {
      whatsapp,
      tiktok: c.tiktok,
      instagram: c.instagram,
      masPedidoMinimoVentas: masPedido,
      vipDesdeCentimos: vip,
      horasParaPagar: horas,
      diasVigenciaBasico: dias,
    },
  };
}

/** Lee los ajustes guardados con valores por defecto para lo que falte o no sea válido. */
export function leerAjustesEditables(
  filas: readonly { clave: string; valor: unknown }[],
): AjustesEditables {
  const por = new Map(filas.map((f) => [f.clave, f.valor]));
  const texto = (v: unknown, defecto = "") => (typeof v === "string" ? v : defecto);
  const numero = (v: unknown, defecto: number) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : defecto;
  const redes = por.get("redes");
  const dato = (clave: string) =>
    redes && typeof redes === "object" ? texto((redes as Record<string, unknown>)[clave]) : "";

  return {
    whatsapp: texto(por.get("whatsapp")).replace(/\D/g, ""),
    tiktok: dato("tiktok"),
    instagram: dato("instagram"),
    masPedidoMinimoVentas: numero(
      por.get("mas_pedido.minimo_ventas"),
      AJUSTES_POR_DEFECTO.masPedidoMinimoVentas,
    ),
    vipDesdeCentimos: numero(por.get("vip.desde_centimos"), AJUSTES_POR_DEFECTO.vipDesdeCentimos),
    horasParaPagar: numero(por.get("pedidos.horas_para_pagar"), AJUSTES_POR_DEFECTO.horasParaPagar),
    diasVigenciaBasico: numero(
      por.get("regalos.dias_vigencia_basico"),
      AJUSTES_POR_DEFECTO.diasVigenciaBasico,
    ),
  };
}
