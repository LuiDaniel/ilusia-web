import { z } from "zod";
import type { CLAVES_NIVEL } from "../../db/esquema/catalogo";
import { solesACentimos } from "../../lib/dinero";
import { METODOS_MANUALES, normalizarWhatsappPeru } from "../../lib/pedidos";

export const MAXIMO_NOMBRE = 60;
export const MAXIMO_NOMBRE_PARA = 30;
export const MAXIMO_REFERENCIA = 40;
export const MAXIMO_NOTAS = 1000;

const nombre = z
  .string()
  .trim()
  .min(2, "Escribe tu nombre.")
  .max(MAXIMO_NOMBRE, `Máximo ${MAXIMO_NOMBRE} caracteres.`);

const whatsapp = z
  .string()
  .trim()
  .transform((texto, ctx) => {
    const normalizado = normalizarWhatsappPeru(texto);
    if (!normalizado) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un celular de Perú de 9 dígitos, por ejemplo 987 654 321.",
      });
      return z.NEVER;
    }
    return normalizado;
  });

/** El nombre de quien recibe es opcional: se precarga en el editor. */
const nombrePara = z
  .string()
  .trim()
  .max(MAXIMO_NOMBRE_PARA, `Máximo ${MAXIMO_NOMBRE_PARA} caracteres.`)
  .transform((v) => (v === "" ? null : v))
  .default("");

const nivel = z.enum(["basico", "plus"] satisfies (typeof CLAVES_NIVEL)[number][], {
  message: "Elige un plan.",
});

/** Formulario «Pedir mi detalle» de la ficha. */
export const esquemaPedidoPublico = z.object({
  producto: z.string().trim().min(1).max(80),
  nivel,
  nombre,
  whatsapp,
  nombre_para: nombrePara,
  "cf-turnstile-response": z.string().max(2048).default(""),
  sesion: z.string().uuid().optional().catch(undefined),
});

export type EntradaPedidoPublico = z.infer<typeof esquemaPedidoPublico>;

/** Pedido manual del panel (ventas que llegan directo por WhatsApp). */
export const esquemaPedidoManual = z.object({
  producto_id: z.string().trim().min(1, "Elige un producto."),
  nivel,
  nombre,
  whatsapp,
  nombre_para: nombrePara,
});

export const esquemaConfirmarPago = z.object({
  id: z.string().min(1),
  metodo: z.enum(METODOS_MANUALES, { message: "Elige cómo pagó." }),
  monto: z
    .string()
    .trim()
    .transform((texto, ctx) => {
      const centimos = solesACentimos(texto);
      if (centimos === null || centimos <= 0) {
        ctx.addIssue({ code: "custom", message: "Escribe el monto en soles, por ejemplo 25." });
        return z.NEVER;
      }
      return centimos;
    }),
  referencia: z
    .string()
    .trim()
    .min(4, "Escribe el n.º de operación que aparece en el comprobante.")
    .max(MAXIMO_REFERENCIA, `Máximo ${MAXIMO_REFERENCIA} caracteres.`)
    .regex(/^[A-Za-z0-9-]+$/, "Solo letras, números y guiones, sin espacios."),
});

export const esquemaNotas = z.object({
  id: z.string().min(1),
  notas: z.string().trim().max(MAXIMO_NOTAS, `Máximo ${MAXIMO_NOTAS} caracteres.`),
});

export const esquemaMotivo = z.object({
  id: z.string().min(1),
  motivo: z
    .string()
    .trim()
    .min(3, "Escribe el motivo (queda en las notas del pedido).")
    .max(200, "Máximo 200 caracteres."),
});
