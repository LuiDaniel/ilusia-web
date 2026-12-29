import { env } from "cloudflare:workers";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { entrar, formulario, ORIGEN, pagina, pedir, PNG } from "./ayuda";

// Los servicios de avisos, de mentira: guardan lo que reciben. Ninguna prueba sale a internet.
type Envio = { url: URL; cabeceras: Headers; cuerpo: Uint8Array<ArrayBuffer> };
let envios: Envio[], responder: (url: URL) => Response;
let api: Awaited<ReturnType<typeof entrar>>["api"];
const SERVICIO = "https://avisos.test/dispositivo/";

beforeAll(async () => {
  ({ api } = await entrar());
  const { id } = (await api("POST", "", { nombre: "Luna", precio: 1500 })).datos;
  await api("PUT", `/${id}/portada`, PNG);
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("<h1>{{nombre}}</h1>") }));
  expect((await api("POST", `/${id}/estado`, { estado: "publicado" })).estado).toBe(200);
});
beforeEach(async () => {
  envios = [];
  responder = () => new Response(null, { status: 201 });
  await env.DB.prepare("DELETE FROM avisos").run();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, o) => {
    envios.push({ url: new URL(String(url)), cabeceras: new Headers(o?.headers), cuerpo: new Uint8Array(await new Response(o?.body).arrayBuffer()) });
    return responder(new URL(String(url)));
  });
});
afterEach(() => vi.restoreAllMocks());

const de64 = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const a64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const texto = (t: string) => new TextEncoder().encode(t);

/** Lo que hace un navegador al recibir un aviso (RFC 8291). */
async function descifrar(cuerpo: Uint8Array, jwk: { x: string; y: string; d: string }, auth: string) {
  const curva = { name: "ECDH", namedCurve: "P-256" };
  const sal = cuerpo.slice(0, 16), largo = cuerpo[20]!, suya = cuerpo.slice(21, 21 + largo);
  const mia = new Uint8Array([4, ...de64(jwk.x), ...de64(jwk.y)]);
  const privada = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", ...jwk }, curva, false, ["deriveBits"]);
  const publica = await crypto.subtle.importKey("raw", suya, curva, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: publica } as any, privada, 256));
  const hkdf = async (salt: Uint8Array, origen: Uint8Array, info: Uint8Array, n: number) =>
    new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", origen, "HKDF", false, ["deriveBits"]), n * 8));
  const base = await hkdf(de64(auth), compartido, new Uint8Array([...texto("WebPush: info\0"), ...mia, ...suya]), 32);
  const llave = await crypto.subtle.importKey("raw", await hkdf(sal, base, texto("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
  const claro = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: await hkdf(sal, base, texto("Content-Encoding: nonce\0"), 12) }, llave, cuerpo.slice(21 + largo)));
  expect(claro.at(-1)).toBe(2); // marca del final
  return new TextDecoder().decode(claro.slice(0, -1));
}

async function navegador(nombre: string) {
  const par = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const { x, y, d } = (await crypto.subtle.exportKey("jwk", par.privateKey)) as { x: string; y: string; d: string };
  const auth = a64(crypto.getRandomValues(new Uint8Array(16)));
  const suscripcion = { endpoint: SERVICIO + nombre, expirationTime: null, keys: { p256dh: a64(new Uint8Array([4, ...de64(x), ...de64(y)])), auth } };
  return {
    suscripcion, activar: () => api("POST", "avisos/navegador", suscripcion),
    leer: async (e: Envio) => JSON.parse(await descifrar(e.cuerpo, { x, y, d }, auth)),
  };
}

let ip = 0;
async function comprar() {
  const f = new FormData();
  for (const [k, v] of Object.entries({ datos: '{"nombre":"Ana"}', cliente: "Leonor Quispe", contacto: "987654321" })) f.append(k, v);
  const r = await pedir("/api/tienda/productos/luna/pedidos", { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": `10.3.0.${++ip}` }, body: f });
  expect(r.status).toBe(201);
  return ((await r.json()) as { pedido: string }).pedido;
}
const guardados = async () => (await env.DB.prepare("SELECT destino FROM avisos").all<{ destino: string }>()).results.map((r) => r.destino);

it("el descifrado de estas pruebas cumple el ejemplo oficial de la RFC 8291", async () => {
  const oficial = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";
  const p = de64("BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4");
  const jwk = { x: a64(p.slice(1, 33)), y: a64(p.slice(33)), d: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94" };
  expect(await descifrar(de64(oficial), jwk, "BTBZMqHH6r4Tts7J_aSIgg")).toBe("When I grow up, I want to be a watermelon");
});

it("el panel de avisos pide contraseña", async () => {
  for (const [metodo, ruta] of [["GET", ""], ["POST", "/navegador"], ["POST", "/telegram/enlace"], ["POST", "/telegram/conectar"], ["POST", "/prueba"]]) {
    expect((await pedir(`/api/admin/avisos${ruta}`, { method: metodo })).status, ruta).toBe(401);
  }
  const hoja = await (await env.ASSETS.fetch(`${ORIGEN}/admin/avisos`)).text();
  expect(hoja).toContain("/js/admin-avisos.js");
  expect((await env.ASSETS.fetch(`${ORIGEN}/admin/sw.js`)).headers.get("Content-Type")).toMatch(/javascript/);
  expect(((await (await env.ASSETS.fetch(`${ORIGEN}/admin/panel.webmanifest`)).json()) as any).scope).toBe("/admin/");
});

it("notifica cada pedido al navegador, cifrado, firmado y sin datos del cliente", async () => {
  const celular = await navegador("celular");
  expect((await celular.activar()).estado).toBe(200);
  expect(await celular.leer(envios[0]!)).toMatchObject({ titulo: "Avisos activados" });
  await celular.activar(); // al volver a abrir el panel no se repite la bienvenida
  expect(envios).toHaveLength(1);

  const pedido = await comprar();
  await vi.waitFor(() => expect(envios).toHaveLength(2));
  const aviso = await celular.leer(envios[1]!);
  expect(aviso).toEqual({ titulo: "Nuevo pedido: S/ 15.00", texto: `Luna, código ${pedido}. Falta el pago.`, ruta: expect.stringMatching(/^\/admin\/pedidos\/[0-9a-f-]{36}$/) });
  expect(JSON.stringify(aviso)).not.toMatch(/Leonor|987654321/);

  const { llave, navegadores } = (await api("GET", "avisos")).datos;
  expect(navegadores).toBe(1);
  const [, t, k] = envios[1]!.cabeceras.get("Authorization")!.match(/^vapid t=(.+), k=(.+)$/)!;
  expect(k).toBe(llave);
  const [cabeza, datos, firma] = t!.split(".");
  const publica = await crypto.subtle.importKey("raw", de64(llave), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, publica, de64(firma!), texto(`${cabeza}.${datos}`))).toBe(true);
  const pase = JSON.parse(new TextDecoder().decode(de64(datos!)));
  expect(pase).toMatchObject({ aud: "https://avisos.test", sub: ORIGEN });
  expect(pase.exp - Date.now() / 1000).toBeLessThan(24 * 60 * 60);
});

it("olvida los navegadores que quitaron el permiso y conserva los demás", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const n of ["a", "b", "c"]) await (await navegador(n)).activar();
  responder = (url) => new Response(null, { status: url.pathname.endsWith("a") ? 410 : url.pathname.endsWith("b") ? 500 : 201 });
  expect((await api("POST", "avisos/prueba")).datos).toEqual({ enviados: 1, fallidos: 2 });
  expect(await guardados()).toEqual([`${SERVICIO}b`, `${SERVICIO}c`]);
  await api("POST", "avisos/navegador/quitar", { endpoint: `${SERVICIO}c` });
  expect(await guardados()).toEqual([`${SERVICIO}b`]);

  const roto = await navegador("roto");
  responder = () => new Response(null, { status: 403 });
  expect((await roto.activar()).estado).toBe(502);
  expect((await api("POST", "avisos/navegador", { ...roto.suscripcion, endpoint: "http://avisos.test/x" })).estado).toBe(400);
  expect(await guardados()).toEqual([`${SERVICIO}b`]);
});

it("un pedido se guarda aunque los avisos fallen", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await (await navegador("a")).activar();
  responder = () => { throw new Error("sin internet"); };
  await comprar();
  await vi.waitFor(() => expect(envios).toHaveLength(2)); // la bienvenida y el que falló
  expect(await guardados()).toHaveLength(1);
});

it("conecta Telegram solo con el chat que trae el código del panel", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  let chats: object[] = [], envio = 200;
  responder = ({ pathname }) => {
    expect(pathname).toMatch(/^\/botbot-solo-para-pruebas\//);
    return pathname.endsWith("/getMe") ? Response.json({ ok: true, result: { username: "diluzes_bot" } })
      : pathname.endsWith("/getUpdates") ? Response.json({ ok: true, result: chats }) : Response.json({ ok: envio === 200 }, { status: envio });
  };
  const mensaje = (id: number, text: string, type = "private") => ({ update_id: id, message: { text, chat: { id, type } } });
  expect((await api("GET", "avisos")).datos.telegram).toBe("sin_conectar");
  chats = [mensaje(5, "/start undefined"), mensaje(6, "/start null"), mensaje(7, "/start ")];
  expect((await api("POST", "avisos/telegram/conectar")).estado).toBe(409); // aún no hay código

  const { url } = (await api("POST", "avisos/telegram/enlace")).datos;
  const codigo = url.match(/^https:\/\/t\.me\/diluzes_bot\?start=(\w{24})$/)[1];
  chats = [mensaje(5, "/start"), mensaje(6, "/start otro"), mensaje(-8, `/start ${codigo}`, "group")];
  expect((await api("POST", "avisos/telegram/conectar")).datos.error.codigo).toBe("sin_mensaje");
  chats.push(mensaje(9, `/start ${codigo}`));
  expect((await api("POST", "avisos/telegram/conectar")).estado).toBe(200);
  expect(await guardados()).toEqual(["9"]);
  expect((await api("GET", "avisos")).datos.telegram).toBe("conectado");
  expect((await api("POST", "avisos/telegram/conectar")).estado).toBe(409); // el código sirve una sola vez

  envios = [];
  const pedido = await comprar();
  await vi.waitFor(() => expect(envios).toHaveLength(1));
  expect(JSON.parse(new TextDecoder().decode(envios[0]!.cuerpo))).toMatchObject({ chat_id: "9", text: expect.stringContaining(`Luna, código ${pedido}. Falta el pago.\n${ORIGEN}/admin/pedidos/`) });
  envio = 403; // bloqueó el bot
  await api("POST", "avisos/prueba");
  expect(await guardados()).toEqual([]);
});

it("explica si la clave del bot está mal", async () => {
  responder = () => Response.json({ ok: false }, { status: 401 });
  expect((await api("POST", "avisos/telegram/enlace")).datos.error).toMatchObject({ codigo: "bot" });
});
