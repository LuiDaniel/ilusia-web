import { env } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";
import { almacen } from "../src/almacen";
import { campoNuevo } from "../src/campos";
import { entrar, formulario, M4A, MP3, ORIGEN, pagina, pedir, PNG } from "./ayuda";

let api: Awaited<ReturnType<typeof entrar>>["api"];
let boda: string;
const HTML = pagina(`<div id="datos" data-musica="{{musica}}">{{nombre}}</div>`);
const CONFIG = { nombre: { tipo: "texto", ejemplo: "Ana" }, musica: { etiqueta: "Su canción", tipo: "audio", ejemplo: "assets/audio/musica.mp3", opcional: true } };
const carpeta = (config: unknown = CONFIG, extra: Record<string, Uint8Array> = { "assets/audio/musica.mp3": MP3 }) =>
  formulario({ "index.html": HTML, "campos.json": JSON.stringify(config), ...extra });

beforeAll(async () => {
  ({ api } = await entrar());
  boda = (await api("POST", "", { nombre: "Boda", precio: 4000 })).datos.id;
  await api("PUT", `/${boda}/portada`, PNG);
  expect((await api("POST", `/${boda}/versiones`, carpeta())).estado).toBe(201);
  expect((await api("POST", `/${boda}/estado`, { estado: "publicado" })).estado).toBe(200);
});

const datosDe = (extra: Record<string, string | Uint8Array> = {}, nombre = "Eva") => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ datos: JSON.stringify({ nombre }), cliente: "Leo", contacto: "900000001", ...extra })) {
    if (typeof v === "string") f.append(k, v); else f.append(k, new File([v], "cancion"));
  }
  return f;
};
let ip = 0;
const enviar = async (f: FormData) => {
  const r = await pedir("/api/tienda/productos/boda/pedidos", { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": `10.1.0.${++ip}` }, body: f });
  return { estado: r.status, datos: (await r.json()) as any };
};
async function comprar(extra = {}) {
  const { estado, datos } = await enviar(datosDe(extra));
  expect(estado).toBe(201);
  const conClave = (metodo: string, ruta = "", body?: FormData) =>
    pedir(`/api/editar/${datos.codigo}${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${datos.clave}` }, ...(body ? { body } : {}) });
  return { suena: async () => /data-musica="([^"]*)"/.exec(await (await conClave("GET", "/vista")).text())![1], leer: async () => (await (await conClave("GET")).json()) as any, guardar: async (f: FormData) => (await (await conClave("PUT", "", f)).json()) as any };
}
const guardados = async () => (await almacen(env).listar("paginas/")).length;
const camposDeTienda = async () => ((await (await pedir("/api/tienda/productos/boda")).json()) as any).campos.map((c: any) => c.nombre);
const recibir = async (recibe: boolean) => {
  const { campos } = (await api("GET", `/${boda}`)).datos;
  return api("PUT", `/${boda}/campos`, campos.map((c: any) => (c.tipo === "audio" ? { ...c, recibe } : c)));
};

it("la carpeta activa la música sola, con su canción por defecto", async () => {
  expect((await api("GET", `/${boda}`)).datos.campos[1]).toEqual({ nombre: "musica", etiqueta: "Su canción", tipo: "audio", obligatorio: false, limite: null, ejemplo: "assets/audio/musica.mp3", recibe: true });
  expect(await (await pedir("/api/tienda/productos/boda/demo")).text()).toContain('data-musica="assets/audio/musica.mp3"');
  expect(campoNuevo("musica")).toMatchObject({ tipo: "audio", ejemplo: "" });
  expect(campoNuevo("nombre_cancion").tipo).toBe("texto");
  expect(campoNuevo("nombre")).not.toHaveProperty("recibe");
});

it("el cliente sube su canción, la cambia y la quita", async () => {
  const antes = await guardados();
  const v = await comprar({ "audio:musica": MP3 });
  const una = await v.suena();
  expect(una).toMatch(/^\/fotos\/[^/]+\/[0-9a-f-]+\.mp3$/);
  const r = await pedir(una!, { headers: { Range: "bytes=0-2" } });
  expect([r.status, r.headers.get("Content-Type"), await r.text()]).toEqual([206, "audio/mpeg", "ID3"]);

  expect((await v.guardar(datosDe({}, "Otra"))).datos.musica).toBe(una); // cambiar un texto no la toca
  expect((await v.guardar(datosDe({ "audio:musica": M4A }))).datos.musica).toMatch(/\.m4a$/);
  expect((await pedir(una!)).status).toBe(404);
  expect(await guardados()).toBe(antes + 1);
  expect((await v.guardar(datosDe({ quitar: "musica" }))).datos.musica).toBe("");
  expect(await guardados()).toBe(antes);
  expect(await v.suena()).toBe("assets/audio/musica.mp3");
});

it("sin canción del cliente suena la del producto", async () => {
  const v = await comprar();
  expect(await v.suena()).toBe("assets/audio/musica.mp3");
  expect((await v.leer()).datos.musica).toBe("");
});

it("rechaza lo que no es una canción o pesa demasiado", async () => {
  const antes = await guardados();
  const error = async (audio: Uint8Array) => (await enviar(datosDe({ "audio:musica": audio }))).datos.error;
  expect((await error(PNG)).campos.musica).toMatch(/MP3 o M4A/);
  expect((await error(new TextEncoder().encode("\0\0\0\0ftypheic"))).campos.musica).toMatch(/MP3 o M4A/);
  const grande = new Uint8Array(10 * 1024 * 1024 + 1);
  grande.set(MP3);
  expect((await error(grande)).campos.musica).toMatch(/10 MB/);
  expect((await error(new Uint8Array(16 * 1024 * 1024))).mensaje).toMatch(/15 MB/);
  expect(await guardados()).toBe(antes);
});

it("si el panel lo apaga, no se pide ni se acepta, y lo ya vendido conserva la suya", async () => {
  const vendida = await comprar({ "audio:musica": MP3 });
  const suya = await vendida.suena();
  expect((await recibir(false)).datos.campos[1].recibe).toBe(false);
  expect(await camposDeTienda()).toEqual(["nombre"]);
  const antes = await guardados();
  const nueva = await comprar({ "audio:musica": MP3 });
  expect(await guardados()).toBe(antes);
  expect(await nueva.suena()).toBe("assets/audio/musica.mp3");
  await vendida.guardar(datosDe({ quitar: "musica" }));
  expect(await vendida.suena()).toBe(suya);
  // Volver a subir la misma carpeta respeta lo elegido en el panel.
  expect((await api("POST", `/${boda}/versiones`, carpeta())).datos.campos[1].recibe).toBe(false);
  await recibir(true);
  expect(await camposDeTienda()).toEqual(["nombre", "musica"]);
});

it("puede ser obligatoria", async () => {
  const { campos } = (await api("GET", `/${boda}`)).datos;
  const poner = (obligatorio: boolean) => api("PUT", `/${boda}/campos`, campos.map((c: any) => ({ ...c, obligatorio })));
  await poner(true);
  expect((await enviar(datosDe())).datos.error.campos.musica).toBe("Sube una canción.");
  await poner(false);
});

it("avisa si falta la canción por defecto", async () => {
  const { id } = (await api("POST", "", { nombre: "Sin archivo" })).datos;
  const error = (r: any) => r.datos.error.detalles.join();
  expect(error(await api("POST", `/${id}/versiones?simular=1`, carpeta(CONFIG, {})))).toMatch(/Falta assets\/audio\/musica\.mp3/);
  expect(error(await api("POST", `/${id}/versiones`, carpeta({ ...CONFIG, musica: { tipo: "audio", ejemplo: "https://x.com/a" } })))).toMatch(/\.mp3 o \.m4a/);
  const sin = await api("POST", `/${id}/versiones`, carpeta({ ...CONFIG, musica: { tipo: "audio", opcional: true } }, {}));
  expect(sin.datos.campos[1].ejemplo).toBe("");
  expect(error(await api("PUT", `/${id}/campos`, sin.datos.campos.map((c: any) => (c.tipo === "audio" ? { ...c, ejemplo: "otra.mp3" } : c))))).toMatch(/Falta otra\.mp3/);
  expect(error(await api("POST", `/${boda}/versiones`, formulario({}, ["assets/audio/musica.mp3"])))).toMatch(/canción por defecto/);
});
