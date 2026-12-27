import { expect, it, vi } from "vitest";
import { entrar, ORIGEN, pedir } from "./ayuda";

const probar = (clave: unknown, ip: string) =>
  pedir("/api/admin/entrar", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: JSON.stringify({ clave }) });

it("no deja ver ni cambiar productos sin sesión", async () => {
  expect((await pedir("/api/admin/productos")).status).toBe(401);
  expect((await pedir("/api/admin/productos/x")).status).toBe(401);
  expect((await pedir("/api/admin/productos", { method: "POST", body: "{}" })).status).toBe(401);
});

it("abre la sesión con una cookie protegida", async () => {
  const r = await probar("clave-solo-para-pruebas", "1.1.1.1");
  expect(r.status).toBe(200);
  const cookie = r.headers.get("Set-Cookie")!;
  for (const parte of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/"]) expect(cookie).toContain(parte);
  const sesion = await pedir("/api/admin/sesion", { headers: { Cookie: cookie.split(";")[0]! } });
  expect(await sesion.json()).toEqual({ activa: true });
});

it("rechaza una cookie alterada o vencida", async () => {
  const { cookie } = await entrar();
  const [nombre, valor] = [cookie.slice(0, cookie.indexOf("=")), cookie.slice(cookie.indexOf("=") + 1)];
  const [vence, firma] = decodeURIComponent(valor).split(".");
  for (const falsa of [`${Number(vence) + 1}.${firma}`, `${vence}.AAAA`, `${vence}.%%%`, "x", `1.${firma}`]) {
    const r = await pedir("/api/admin/productos", { headers: { Cookie: `${nombre}=${encodeURIComponent(falsa)}` } });
    expect(r.status).toBe(401);
  }
  vi.useFakeTimers({ now: Date.now() + 8 * 24 * 3600 * 1000, toFake: ["Date"] });
  try {
    expect((await pedir("/api/admin/productos", { headers: { Cookie: cookie } })).status).toBe(401);
  } finally {
    vi.useRealTimers();
  }
});

it("bloquea tras 5 fallos, solo a esa IP, y libera a los 15 minutos", async () => {
  for (let i = 0; i < 4; i++) expect((await probar("mala", "2.2.2.2")).status).toBe(401);
  expect((await probar("mala", "2.2.2.2")).status).toBe(429);
  expect((await probar("clave-solo-para-pruebas", "2.2.2.2")).status).toBe(429);
  expect((await probar("clave-solo-para-pruebas", "3.3.3.3")).status).toBe(200);
  vi.useFakeTimers({ now: Date.now() + 16 * 60 * 1000, toFake: ["Date"] });
  try {
    expect((await probar("mala", "2.2.2.2")).status).toBe(401);
    expect((await probar("clave-solo-para-pruebas", "2.2.2.2")).status).toBe(200);
  } finally {
    vi.useRealTimers();
  }
});

it("rechaza cuerpos mal formados y peticiones de otra web", async () => {
  expect((await probar(undefined, "4.4.4.4")).status).toBe(400);
  expect((await probar({ a: 1 }, "4.4.4.4")).status).toBe(400);
  const { cookie } = await entrar();
  for (const Origin of ["https://otra.test", "null"]) {
    const r = await pedir("/api/admin/productos", { method: "POST", headers: { Cookie: cookie, Origin }, body: JSON.stringify({ nombre: "x" }) });
    expect(r.status).toBe(403);
  }
  expect(ORIGEN).toMatch(/^https/);
});
