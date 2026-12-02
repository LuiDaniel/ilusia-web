import { z } from "zod";

/**
 * Eventos que el navegador puede registrar. Solo dos tipos públicos en la fase 1; el resto
 * (`pidio`, `abrio_regalo`…) los registra el servidor.
 * Privacidad: nunca se envía el nombre escrito ni ningún dato personal.
 */
export const TIPOS_EVENTO_PUBLICO = ["vio_demo", "escribio_nombre"] as const;

export const esquemaEventoPublico = z.object({
  tipo: z.enum(TIPOS_EVENTO_PUBLICO),
  /** Slug del producto (solo letras minúsculas, números y guiones). */
  producto: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  /** Identificador aleatorio de la visita (no es una cookie de rastreo). */
  sesion: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
});

export type EventoPublico = z.infer<typeof esquemaEventoPublico>;
