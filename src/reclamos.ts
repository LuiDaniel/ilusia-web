import { Hono } from "hono";
import { z } from "zod";
import { ErrorPanel, noEncontrado } from "./errores";
import { contarEnvio } from "./limite";
import { leerJson, validar } from "./util";

const PLAZO = 15; // días hábiles para responder, sin prórroga
const DIA = 24 * 60 * 60 * 1000;
const LIMA = -5 * 60 * 60 * 1000; // Perú no cambia de hora

type Fila = { numero: number; tipo: string; datos: string; creado_en: string; respuesta: string | null; respondido_en: string | null };

/** Último día para responder. No conoce los feriados: si hay alguno, la fecha real es posterior, nunca anterior. */
export function limiteDeRespuesta(desde: string) {
  const d = new Date(Date.parse(desde) + LIMA);
  for (let faltan = PLAZO; faltan > 0;) {
    d.setTime(d.getTime() + DIA);
    if (d.getUTCDay() % 6 !== 0) faltan--;
  }
  return d.toISOString().slice(0, 10);
}

const presentar = (r: Fila) => ({
  ...(JSON.parse(r.datos) as z.output<typeof esquema>),
  id: r.numero, tipo: r.tipo,
  numero: `${String(r.numero).padStart(6, "0")}-${new Date(Date.parse(r.creado_en) + LIMA).getUTCFullYear()}`,
  creado_en: r.creado_en, responder_hasta: limiteDeRespuesta(r.creado_en), respuesta: r.respuesta, respondido_en: r.respondido_en,
});

const texto = (falta: string, maximo: number) => z.string(falta).trim().min(1, falta).max(maximo, `Usa hasta ${maximo} caracteres.`);
const opcional = (maximo: number) => z.string().trim().max(maximo, `Usa hasta ${maximo} caracteres.`).default("");
const telefono = (t: string) => /^\+?\d{7,15}$/.test(t.replace(/[\s().-]/g, ""));
const correo = (t: string) => z.email().safeParse(t).success;
const DOCUMENTOS: Record<string, [RegExp, string]> = {
  DNI: [/^\d{8}$/, "El DNI tiene 8 números."],
  RUC: [/^\d{11}$/, "El RUC tiene 11 números."],
  "Carné de extranjería": [/^[a-z0-9]{6,15}$/i, "Revisa el número de tu carné."],
  Pasaporte: [/^[a-z0-9]{5,15}$/i, "Revisa el número de tu pasaporte."],
};

// Lo mínimo que pide el Anexo 1 del Reglamento del Libro de Reclamaciones (D.S. 011-2011-PCM).
const esquema = z.object({
  tipo: z.enum(["reclamo", "queja"], "Elige si es un reclamo o una queja."),
  nombre: texto("Escribe tu nombre completo.", 100),
  documento_tipo: z.enum(Object.keys(DOCUMENTOS), "Elige tu documento."),
  documento: texto("Escribe el número de tu documento.", 15),
  domicilio: texto("Escribe tu domicilio.", 200),
  telefono: texto("Escribe tu teléfono.", 25).refine(telefono, "Escribe un teléfono válido."),
  correo: texto("Escribe tu correo: ahí te responderemos.", 120).refine(correo, "Revisa tu correo."),
  menor: z.boolean().default(false),
  apoderado_nombre: opcional(100),
  apoderado_domicilio: opcional(200),
  apoderado_telefono: opcional(25),
  apoderado_correo: opcional(120),
  bien: z.enum(["producto", "servicio"], "Elige producto o servicio."),
  pedido: opcional(20),
  monto: opcional(12).refine((t) => /^(\d{1,6}([.,]\d{1,2})?)?$/.test(t), "Escribe solo el monto, por ejemplo 22.50.").transform((t) => t.replace(",", ".")),
  descripcion: texto("Cuéntanos qué compraste.", 500),
  detalle: texto("Cuéntanos qué pasó.", 3000),
  solicitud: texto("Escribe qué solución pides.", 1000),
  copia: z.boolean().default(false),
  conforme: z.literal(true, "Marca la casilla para confirmar tu hoja."),
}).superRefine((d, c) => {
  const mal = (campo: string, message: string) => c.addIssue({ code: "custom", path: [campo], message });
  const [forma, aviso] = DOCUMENTOS[d.documento_tipo]!;
  if (!forma.test(d.documento)) mal("documento", aviso);
  if (!d.menor) return;
  if (!d.apoderado_nombre) mal("apoderado_nombre", "Escribe el nombre de tu madre, padre o apoderado.");
  if (!d.apoderado_domicilio) mal("apoderado_domicilio", "Escribe su domicilio.");
  if (!telefono(d.apoderado_telefono)) mal("apoderado_telefono", "Escribe un teléfono válido.");
  if (!correo(d.apoderado_correo)) mal("apoderado_correo", "Revisa su correo.");
});

/* ---------- Lo que envía el cliente ---------- */

export const libro = new Hono<{ Bindings: Env }>();

libro.post("/", async (c) => {
  const r = esquema.safeParse(await leerJson(c.req));
  if (!r.success) {
    const campos: Record<string, string> = {};
    for (const i of r.error.issues) campos[String(i.path[0])] ??= i.message;
    throw new ErrorPanel(400, "datos", "Revisa los datos marcados.", [], campos);
  }
  await contarEnvio(c.env, `reclamo:${c.req.header("CF-Connecting-IP") ?? "local"}`, "Recibimos muchas hojas seguidas desde tu conexión. Vuelve a probar en una hora o escríbenos por WhatsApp.");
  const fila = await c.env.DB.prepare("INSERT INTO reclamos (tipo, datos, creado_en) VALUES (?, ?, ?) RETURNING *")
    .bind(r.data.tipo, JSON.stringify(r.data), new Date().toISOString()).first<Fila>();
  return c.json(presentar(fila!), 201);
});

/* ---------- Panel ---------- */

export const reclamos = new Hono<{ Bindings: Env }>();

async function buscar(env: Env, id: string) {
  const r = await env.DB.prepare("SELECT * FROM reclamos WHERE numero = ?").bind(Number(id) || 0).first<Fila>();
  if (!r) throw noEncontrado("Esa hoja");
  return presentar(r);
}

/** Primero las que faltan responder, de la más antigua a la más nueva. */
reclamos.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(`SELECT * FROM reclamos WHERE ?1 = '' OR respondido_en IS NULL
    ORDER BY respondido_en IS NOT NULL, CASE WHEN respondido_en IS NULL THEN numero ELSE -numero END LIMIT 200`)
    .bind(c.req.query("estado") === "pendiente" ? "pendiente" : "").all<Fila>();
  return c.json({ reclamos: results.map(presentar) });
});

reclamos.get("/:id", async (c) => c.json(await buscar(c.env, c.req.param("id"))));

/** Se responde una sola vez: la hoja queda como constancia. */
reclamos.post("/:id/responder", async (c) => {
  const { respuesta } = validar(z.object({ respuesta: texto("Escribe tu respuesta.", 3000) }), await leerJson(c.req));
  const { id } = await buscar(c.env, c.req.param("id"));
  const r = await c.env.DB.prepare("UPDATE reclamos SET respuesta = ?, respondido_en = ? WHERE numero = ? AND respondido_en IS NULL")
    .bind(respuesta, new Date().toISOString(), id).run();
  if (!r.meta.changes) throw new ErrorPanel(409, "cambio_no_permitido", "Esta hoja ya tiene una respuesta guardada.");
  return c.json(await buscar(c.env, String(id)));
});
