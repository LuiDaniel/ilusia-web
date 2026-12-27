import { env } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";
import { almacen } from "../src/almacen";
import { CATEGORIAS, GRUPOS } from "../public/js/categorias.js";
// @ts-expect-error: Vite entrega el archivo como texto
import piezas from "../public/js/piezas.js?raw";
import { campoNuevo, validarDatos } from "../src/campos";
import { entrar, formulario, pagina, pedir, PNG } from "./ayuda";

let api: Awaited<ReturnType<typeof entrar>>["api"];
beforeAll(async () => { ({ api } = await entrar()); });

const crear = async (nombre: string) => (await api("POST", "", { nombre })).datos as { id: string; slug: string };
async function completo(nombre: string) {
  const { id } = await crear(nombre);
  await api("PATCH", `/${id}`, { precio: 1500 });
  await api("PUT", `/${id}/portada`, PNG);
  const r = await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("Hola {{nombre}}") }));
  expect(r.estado).toBe(201);
  return id;
}

it("empieza vacío", async () => {
  expect((await api("GET", "")).datos).toEqual({ productos: [] });
});

it("crea, edita y evita direcciones repetidas", async () => {
  const a = await crear("Canción de Año Nuevo");
  expect(a.slug).toBe("cancion-de-ano-nuevo");
  expect((await crear("Canción de Año Nuevo")).slug).toBe("cancion-de-ano-nuevo-2");
  expect((await api("POST", "", { nombre: "Z", slug: a.slug })).estado).toBe(409);
  const otro = await crear("Otro");
  expect((await api("PATCH", `/${otro.id}`, { slug: a.slug })).estado).toBe(409);
  const r = await api("PATCH", `/${otro.id}`, { categorias: ["Románticos", "Invitaciones", "Románticos"] });
  expect(r.datos).toMatchObject({ nombre: "Otro", categorias: ["Románticos", "Invitaciones"], precio: null, estado: "borrador" });
  expect((await api("PATCH", `/${otro.id}`, { descripcion: "Nueva" })).datos.categorias).toEqual(["Románticos", "Invitaciones"]);
  // Solo valen las de la lista, y hasta 8.
  for (const mal of [[""], ["Inventada"], ["romanticos"], CATEGORIAS.slice(0, 9)]) expect((await api("PATCH", `/${otro.id}`, { categorias: mal })).estado).toBe(400);
});

it("explica los datos inválidos", async () => {
  const r = await api("POST", "", { nombre: " ", slug: "Con Espacios", precio: 1.5 });
  expect(r.estado).toBe(400);
  expect(r.datos.error.detalles).toHaveLength(3);
  expect((await api("GET", "/no-existe")).estado).toBe(404);
  expect((await api("GET", "?estado=raro")).estado).toBe(400);
});

it("busca sin importar tildes ni mayúsculas", async () => {
  await crear("Álbum único");
  expect((await api("GET", "?buscar=ALBUM")).datos.productos).toHaveLength(1);
});

it("solo publica productos completos y respeta los cambios de estado", async () => {
  const { id } = await crear("Incompleto");
  const cambiar = (x: string, estado: string) => api("POST", `/${x}/estado`, { estado });
  const r = await cambiar(id, "publicado");
  expect(r.estado).toBe(409);
  expect(r.datos.error.detalles).toHaveLength(3);
  expect((await cambiar(id, "oculto")).estado).toBe(409);

  const listo = await completo("Listo");
  expect((await cambiar(listo, "publicado")).datos.estado).toBe("publicado");
  expect((await api("PATCH", `/${listo}`, { precio: null })).estado).toBe(409);
  expect((await cambiar(listo, "oculto")).estado).toBe(200);
  expect((await cambiar(listo, "archivado")).estado).toBe(200);
  expect((await cambiar(listo, "publicado")).estado).toBe(409);
  expect((await api("GET", "")).datos.productos.some((p: any) => p.id === listo)).toBe(false);
  expect((await api("GET", "?estado=archivado")).datos.productos).toHaveLength(1);
  expect((await cambiar(listo, "borrador")).datos.estado).toBe("borrador");
});

it("conserva las versiones anteriores y comparte los archivos sin cambios", async () => {
  const { id } = await crear("Versiones");
  const uno = await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("{{nombre}} {{fecha}}"), "a.css": "uno", "b.css": "b" }));
  expect(uno.datos).toMatchObject({ version_actual: 1, diferencias: { agregados: ["nombre", "fecha"], quitados: [] } });

  const cambio = () => formulario({ "index.html": pagina("{{nombre}} {{foto}}"), "a.css": "dos" }, ["b.css"]);
  const simulado = await api("POST", `/${id}/versiones?simular=1`, cambio());
  expect(simulado.datos).toEqual({ diferencias: { agregados: ["foto"], quitados: ["fecha"] } });
  expect((await api("GET", `/${id}`)).datos.version_actual).toBe(1);

  const dos = await api("POST", `/${id}/versiones`, cambio());
  expect(dos.datos.version_actual).toBe(2);
  expect(dos.datos.archivos.map((a: any) => a.nombre).sort()).toEqual(["a.css", "index.html"]);
  const leer = async (r: string) => { const x = await pedir(`/archivos/${id}/${r}`); return x.ok ? x.text() : (await x.text(), x.status); };
  expect(await leer("v1/a.css")).toBe("uno");
  expect(await leer("v2/a.css")).toBe("dos");
  expect(await leer("v1/b.css")).toBe("b");
  expect(await leer("v2/b.css")).toBe(404);
  expect(await leer("v1/index.html")).toBe(404);

  await api("POST", `/${id}/versiones`, formulario({ "c.css": "c" }));
  expect((await almacen(env).listar(`productos/${id}/`))).toHaveLength(6);
});

it("rechaza subidas inválidas sin guardar nada", async () => {
  const { id } = await crear("Malos");
  const casos: [FormData, RegExp][] = [
    [formulario({ "a.css": "x" }), /Falta el archivo index/],
    [formulario({ "index.html": pagina("x"), "virus.exe": "x" }), /no se admite/],
    [formulario({ "index.html": pagina("x"), "a%2fb.css": "x" }), /cambia el nombre/],
    [formulario({ "index.html": new Uint8Array([0x3c, 0xff, 0xfe]) }), /UTF-8/],
    [formulario({ "index.html": pagina("<script>let a='{{nombre}}'</script>") }), /<script>/],
    [formulario({ "index.html": pagina("x"), "g.mp3": new Uint8Array(1), "a//b.css": "x" }), /cambia el nombre/],
    [formulario({ "index.html": pagina("x"), "../b.css": "x" }), /cambia el nombre/],
  ];
  for (const [f, mensaje] of casos) {
    const r = await api("POST", `/${id}/versiones`, f);
    expect(r.estado).toBe(400);
    expect(r.datos.error.detalles.join()).toMatch(mensaje);
  }
  const enorme = Object.fromEntries(["a", "b", "c", "d"].map((n) => [`${n}.mp3`, new Uint8Array(4.5 * 1024 * 1024)]));
  expect((await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("x"), ...enorme }))).estado).toBe(413);
  expect((await almacen(env).listar(`productos/${id}/`))).toHaveLength(0);
});

it("arma una carpeta con videos subidos uno por uno", async () => {
  const { id } = await crear("Carpeta");
  const subir = (nombre: string, cuerpo: Uint8Array) => api("POST", `/${id}/archivos?nombre=${encodeURIComponent(nombre)}`, cuerpo);
  const conLista = (subidos: unknown, extra: Record<string, string> = { "index.html": pagina("{{nombre}}") }) => { const f = formulario(extra); f.append("subidos", JSON.stringify(subidos)); return f; };
  const video = new TextEncoder().encode("0123456789");

  // Antes de subir nada se revisa la lista completa.
  const revisar = (subidos: unknown) => api("POST", `/${id}/versiones?simular=1`, conLista(subidos));
  expect((await revisar([{ nombre: "assets/a.mp4", tam: 9_000_000 }])).datos.diferencias.agregados).toEqual(["nombre"]);
  expect((await revisar([{ nombre: "a.exe", tam: 1 }])).datos.error.detalles.join()).toMatch(/no se admite/);
  expect((await revisar([{ nombre: "a.mp4", tam: 16 * 1024 * 1024 }])).datos.error.detalles.join()).toMatch(/más de 15 MB/);
  expect((await revisar(["a", "b", "c"].map((n) => ({ nombre: `${n}.mp4`, tam: 14 * 1024 * 1024 })))).datos.error.detalles.join()).toMatch(/más de 40 MB/);
  expect((await revisar([{ nombre: "index.html", tam: 1 }])).estado).toBe(400);
  expect((await revisar("x")).estado).toBe(400);

  const uno = await subir("assets/video/fondo.mp4", video);
  expect(uno.estado).toBe(201);
  expect((await subir("a.exe", video)).estado).toBe(400);
  expect((await subir("../a.mp4", video)).estado).toBe(400);
  expect((await subir("a.mp4", new Uint8Array(15 * 1024 * 1024 + 1))).estado).toBe(400);
  expect((await pedir(`/api/admin/productos/${id}/archivos?nombre=a.mp4`, { method: "POST", body: video })).status).toBe(401);

  // Un id que no existe, o de otro producto, no sirve.
  const otro = await crear("Otra carpeta");
  const ajeno = conLista([{ nombre: "a.mp4", tam: 10, id: uno.datos.id }]);
  expect((await api("POST", `/${otro.id}/versiones`, ajeno)).datos.error.detalles.join()).toMatch(/no terminó de subir/);
  expect((await api("POST", `/${id}/versiones`, conLista([{ nombre: "a.mp4", tam: 1 }]))).estado).toBe(400);

  const r = await api("POST", `/${id}/versiones`, conLista([{ nombre: "assets/video/fondo.mp4", tam: 1, id: uno.datos.id }]));
  expect(r.datos.archivos).toContainEqual({ nombre: "assets/video/fondo.mp4", tam: 10 });
  const v = await pedir(`/archivos/${id}/v1/assets/video/fondo.mp4`, { headers: { Range: "bytes=0-3" } });
  expect([v.status, v.headers.get("Content-Type"), await v.text()]).toEqual([206, "video/mp4", "0123"]);
  expect((await pedir(`/archivos/${id}/v1/video/fondo.mp4`)).status).toBe(404);

  // Se conserva en la versión siguiente aunque no se vuelva a enviar.
  const dos = await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("x") }));
  expect(dos.datos.archivos).toHaveLength(2);
});

it("toma la configuración de campos.json sin pisar lo cambiado en el panel", async () => {
  const { id } = await crear("Con configuración");
  const subir = (json: unknown, html = "{{fecha}} {{nombre}} {{sala}}") => api("POST", `/${id}/versiones`,
    formulario({ ...(html ? { "index.html": pagina(html) } : {}), ...(json === null ? {} : { "campos.json": typeof json === "string" ? json : JSON.stringify(json) }) }));
  const config = { nombre: { etiqueta: "¿A quién invitas?", ejemplo: "Ana", limite: 30 }, sala: { opcional: true, ejemplo: "4" } };

  const uno = (await subir(config)).datos;
  expect(uno.campos.map((c: any) => [c.nombre, c.etiqueta, c.ejemplo, c.obligatorio, c.limite]).slice(0, 2)).toEqual([["nombre", "¿A quién invitas?", "Ana", true, 30], ["sala", "Sala", "4", false, 40]]);
  expect(uno.campos[2]).toMatchObject({ nombre: "fecha", tipo: "fecha" }); // lo que no se nombra va al final, como siempre
  expect((await pedir(`/archivos/${id}/v1/campos.json`)).status).toBe(404);

  // Cambios en el panel: otra etiqueta y otro orden.
  await api("PUT", `/${id}/campos`, [uno.campos[2], { ...uno.campos[0], etiqueta: "Del panel" }, uno.campos[1]]);
  const resumen = (r: any) => r.datos.campos.map((c: any) => `${c.nombre}:${c.etiqueta}`);
  expect(resumen(await subir(config))).toEqual(["fecha:Fecha", "nombre:Del panel", "sala:Sala"]);
  // Solo cambia lo que cambió en el archivo.
  expect(resumen(await subir({ ...config, sala: { etiqueta: "Número de sala" } }, ""))).toEqual(["fecha:Fecha", "nombre:Del panel", "sala:Número de sala"]);
  // Un campo nuevo del index.html usa el archivo que ya estaba; uno que se quita no molesta.
  expect(resumen(await subir(null, "{{nombre}} {{cine}}"))).toEqual(["nombre:Del panel", "cine:Cine"]);
  expect(resumen(await subir(null, "{{nombre}} {{sala}}"))).toEqual(["nombre:Del panel", "sala:Número de sala"]);

  for (const [malo, mensaje] of [
    ["{ nombre: }", /no se pudo leer/], ["[]", /debe empezar con/], [{ nombr: {} }, /no está en tu index/], [{ nombre: "Ana" }, /entre llaves/],
    [{ nombre: { opcional: "si" } }, /true o false/], [{ nombre: { label: "x" } }, /no se usa/], [{ nombre: { tipo: "numero" } }, /tipo de campo válido/],
    [{ nombre: { limite: 2, ejemplo: "Ana" } }, /pasa de 2/], [{ fecha: { ejemplo: "mañana" } }, /AAAA-MM-DD/],
  ] as [unknown, RegExp][]) {
    const r = await subir(malo);
    expect([r.estado, r.datos.error?.detalles.join()]).toEqual([400, expect.stringMatching(mensaje)]);
  }
});

it("configura y ordena los campos", async () => {
  const id = await completo("Campos");
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("{{nombre}} {{enlace}}") }));
  const { campos } = (await api("GET", `/${id}`)).datos;
  const r = await api("PUT", `/${id}/campos`, [{ ...campos[1], ejemplo: "https://example.com/a" }, { ...campos[0], etiqueta: "¿Para quién?" }]);
  expect(r.datos.campos.map((x: any) => x.etiqueta)).toEqual(["Enlace", "¿Para quién?"]);
  expect((await api("PUT", `/${id}/campos`, [campos[0]])).estado).toBe(409);
  expect((await api("PUT", `/${id}/campos`, [campos[0], campos[0]])).estado).toBe(409);
  expect((await api("PUT", `/${id}/campos`, [campos[0], { ...campos[1], ejemplo: "javascript:alert(1)" }])).estado).toBe(400);
  expect((await api("PUT", `/${id}/campos`, [{ ...campos[0], limite: 2 }, campos[1]])).estado).toBe(400);
});

it("cambia la portada y rechaza lo que no es imagen", async () => {
  const { id } = await crear("Portada");
  const uno = (await api("PUT", `/${id}/portada`, PNG)).datos.portada;
  const dos = (await api("PUT", `/${id}/portada`, PNG)).datos.portada;
  const estados = await Promise.all([uno, dos].map(async (x) => { const r = await pedir(x); await r.arrayBuffer(); return r.status; }));
  expect(estados).toEqual([404, 200]);
  expect((await api("PUT", `/${id}/portada`, new TextEncoder().encode("<svg onload=alert(1)>"))).estado).toBe(415);
  expect((await api("PUT", `/${id}/portada`, new Uint8Array(2 * 1024 * 1024 + 1))).estado).toBe(413);
});

it("entrega el audio por partes y aislado", async () => {
  const { id } = await crear("Audio");
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("x"), "mi canción.mp3": "0123456789" }));
  const parte = async (Range: string) => {
    const r = await pedir(`/archivos/${id}/v1/${encodeURIComponent("mi canción.mp3")}`, { headers: { Range } });
    return [r.status, r.headers.get("Content-Range"), await r.text(), r.headers.get("Content-Security-Policy")];
  };
  const csp = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads";
  expect(await parte("bytes=0-1")).toEqual([206, "bytes 0-1/10", "01", csp]);
  expect(await parte("bytes=7-")).toEqual([206, "bytes 7-9/10", "789", csp]);
  expect(await parte("bytes=-3")).toEqual([206, "bytes 7-9/10", "789", csp]);
  expect(await parte("bytes=20-")).toEqual([416, "bytes */10", "", null]);
});

it("borra el producto con sus versiones y archivos", async () => {
  const id = await completo("Borrar");
  expect((await api("DELETE", `/${id}`)).estado).toBe(200);
  expect((await api("GET", `/${id}`)).estado).toBe(404);
  expect((await almacen(env).listar(`productos/${id}/`))).toHaveLength(0);
  expect(await env.DB.prepare("SELECT COUNT(*) n FROM versiones WHERE producto_id = ?").bind(id).first("n")).toBe(0);
});

it("muestra la vista previa con los ejemplos y aislada", async () => {
  const { id } = await crear("Vista");
  expect((await api("GET", `/${id}/vista`)).estado).toBe(404);
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("<h1>{{nombre}}</h1><img src='{{foto}}'>") }));
  const r = await api("GET", `/${id}/vista`);
  expect(r.datos).toContain(`<base href="/archivos/${id}/v1/">`);
  expect(r.datos).toContain("<h1>Nombre</h1>");
  expect(r.datos).toContain('src="data:image/svg+xml,');
  expect(r.cabeceras.get("Content-Security-Policy")).toContain("sandbox allow-scripts allow-popups");
  expect(r.cabeceras.get("Content-Security-Policy")).not.toContain("allow-same-origin");
});

it("un campo de WhatsApp pide el número con código de país", async () => {
  const [c] = [campoNuevo("tu_whatsapp")];
  expect(c).toMatchObject({ tipo: "whatsapp", ejemplo: "51900000000", limite: null });
  const revisar = (v: string) => validarDatos([c!], { tu_whatsapp: v }, new Set());
  expect(revisar("51900000001").valores).toEqual({ tu_whatsapp: "51900000001" });
  for (const malo of ["+51900000001", "900", "abc", "5190000000100000"]) expect(revisar(malo).errores).toHaveLength(1);
});

it("cada categoría aparece una sola vez, y su icono y su tono existen", async () => {
  const estilos = await (await env.ASSETS.fetch("https://x/css/tienda.css")).text();
  const todas = GRUPOS.flatMap((g) => g.categorias);
  expect(todas.length).toBe(CATEGORIAS.length);
  for (const [nombre, dibujo, tono] of todas) {
    expect(piezas, `${nombre}: ${dibujo}`).toContain(`\n  ${dibujo}: '<`);
    expect(estilos, `${nombre}: ${tono}`).toContain(`[data-tono="${tono}"] { --h:`);
  }
});
