import { env } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";
import { limpiar } from "../src/limpieza";
import { limiteDeRespuesta } from "../src/reclamos";
import { entrar, ORIGEN, pedir } from "./ayuda";

let api: Awaited<ReturnType<typeof entrar>>["api"];
beforeAll(async () => { ({ api } = await entrar()); });

const HOJA = {
  tipo: "reclamo", nombre: "Persona de Prueba", documento_tipo: "DNI", documento: "00000000", domicilio: "Calle Uno 123",
  telefono: "+51900000001", correo: "prueba@example.com", bien: "producto", monto: "22,50", descripcion: "Un regalo",
  detalle: "No abre", solicitud: "Que lo arreglen", conforme: true,
};
let ip = 0;
const enviar = async (cambios: object = {}, IP = `10.1.0.${++ip}`) => {
  const r = await pedir("/api/libro", { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": IP }, body: JSON.stringify({ ...HOJA, ...cambios }) });
  return { estado: r.status, datos: (await r.json()) as any };
};

it("numera las hojas en orden y devuelve la constancia", async () => {
  const a = await enviar(), b = await enviar({ tipo: "queja" });
  expect(a.estado).toBe(201);
  expect(a.datos).toMatchObject({ nombre: HOJA.nombre, monto: "22.50", respuesta: null });
  expect(a.datos.numero).toMatch(/^\d{6}-\d{4}$/);
  expect(b.datos.id).toBe(a.datos.id + 1);
  expect(b.datos.tipo).toBe("queja");
});

it("dice qué corregir en cada campo", async () => {
  const r = await enviar({ documento: "123", correo: "nada", monto: "mucho", conforme: false, detalle: " " });
  expect(r.estado).toBe(400);
  expect(Object.keys(r.datos.error.campos).sort()).toEqual(["conforme", "correo", "detalle", "monto"]);
  expect((await enviar({ documento: "123" })).datos.error.campos).toEqual({ documento: "El DNI tiene 8 números." });
});

it("si es menor de edad pide los datos de su apoderado", async () => {
  const r = await enviar({ menor: true });
  expect(Object.keys(r.datos.error.campos)).toHaveLength(4);
  const apoderado = { apoderado_nombre: "Otra Persona", apoderado_domicilio: "Calle Uno 123", apoderado_telefono: "900000002", apoderado_correo: "otra@example.com" };
  expect((await enviar({ menor: true, ...apoderado })).datos.apoderado_nombre).toBe("Otra Persona");
});

it("frena los envíos en cadena sin afectar los pedidos", async () => {
  for (let i = 0; i < 10; i++) expect((await enviar({}, "10.2.0.1")).estado).toBe(201);
  expect((await enviar({}, "10.2.0.1")).estado).toBe(429);
  expect(await env.DB.prepare("SELECT 1 FROM limite_pedidos WHERE ip = '10.2.0.1'").first()).toBeNull();
});

it("solo el panel las lee, y se responden una sola vez", async () => {
  const { id } = (await enviar()).datos;
  expect((await pedir("/api/admin/reclamos")).status).toBe(401);
  expect((await pedir(`/api/admin/reclamos/${id}`)).status).toBe(401);
  expect((await api("POST", `reclamos/${id}/responder`, { respuesta: " " })).estado).toBe(400);
  expect((await api("POST", `reclamos/${id}/responder`, { respuesta: "Ya funciona" })).datos).toMatchObject({ respuesta: "Ya funciona" });
  expect((await api("POST", `reclamos/${id}/responder`, { respuesta: "Otra" })).estado).toBe(409);
  const ids = async (q = "") => (await api("GET", `reclamos${q}`)).datos.reclamos.map((r: any) => r.id);
  expect(await ids("?estado=pendiente")).not.toContain(id);
  expect((await ids()).at(-1)).toBe(id);
  expect((await api("GET", "reclamos/999999")).estado).toBe(404);
});

it("cuenta 15 días hábiles desde el día siguiente, con la hora de Perú", () => {
  expect(limiteDeRespuesta("2026-12-07T15:00:00Z")).toBe("2026-12-28"); // lunes
  expect(limiteDeRespuesta("2026-12-08T03:00:00Z")).toBe("2026-12-28"); // todavía lunes en Lima
  expect(limiteDeRespuesta("2026-12-12T15:00:00Z")).toBe("2027-01-01"); // sábado
});

it("la limpieza guarda las hojas dos años y nunca borra una sin responder", async () => {
  const [vieja, sinResponder, reciente] = [(await enviar()).datos.id, (await enviar()).datos.id, (await enviar()).datos.id];
  for (const id of [vieja, reciente]) await api("POST", `reclamos/${id}/responder`, { respuesta: "Listo" });
  await env.DB.prepare("UPDATE reclamos SET creado_en = '2020-01-01T00:00:00.000Z' WHERE numero IN (?, ?)").bind(vieja, sinResponder).run();
  await limpiar(env);
  expect((await api("GET", `reclamos/${vieja}`)).estado).toBe(404);
  for (const id of [sinResponder, reciente]) expect((await api("GET", `reclamos/${id}`)).estado).toBe(200);
});
