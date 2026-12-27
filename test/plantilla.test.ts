import { expect, it } from "vitest";
import { analizar, rellenar } from "../src/plantilla";
import { pagina } from "./ayuda";

const poner = (html: string, v: Record<string, string>) => rellenar(html, v, "/archivos/x/v1/").text();
const MALO = `"><script>alert(1)</script>' onclick=x`;

it("encuentra los campos una sola vez, en texto y atributos", async () => {
  const r = await analizar(pagina("<p data-f='{{fecha}}'>{{nombre}} y {{nombre}}</p><textarea>{{mensaje}}</textarea>", "<title>{{titulo}}</title>"));
  expect(r).toEqual({ campos: ["titulo", "fecha", "nombre", "mensaje"], errores: [] });
});

it("rechaza los campos en lugares peligrosos", async () => {
  const casos: [string, RegExp][] = [
    ["<script>'{{a}}'</script>", /<script>/], ["<style>{{a}}</style>", /<style>/], ["<b onclick='{{a}}'></b>", /onclick/],
    ["<iframe srcdoc='{{a}}'></iframe>", /srcdoc/], ["<b {{a}}></b>", /valor de un atributo/], ["{{Mi Nombre}}", /no es válido/],
  ];
  for (const [html, error] of casos) expect((await analizar(pagina(html))).errores.join()).toMatch(error);
  expect((await analizar("<p>hola</p>")).errores).toEqual(["Falta la etiqueta <head>."]);
});

it("no confunde el código normal con campos", async () => {
  const html = pagina("<script>const x = {a:{b:1}}; const y = `${{c: {d: 1}}}`</script><svg><style/><text>{{nombre}}</text></svg>");
  expect(await analizar(html)).toEqual({ campos: ["nombre"], errores: [] });
  expect(await poner(html, { nombre: "Ana" })).toContain("const x = {a:{b:1}};");
});

it("nunca convierte los datos en código", async () => {
  const html = await poner(pagina(`<p>{{x}}</p><b title="{{x}}"></b><b title='{{x}}'></b><b title={{x}}></b><textarea>{{x}}</textarea>`, "<title>{{x}}</title>"), { x: MALO });
  expect(html).not.toContain("<script");
  const encontrados: string[] = [];
  await new HTMLRewriter().on("*", { element(e) { encontrados.push(e.tagName + [...e.attributes].map((a) => `[${a[0]}]`).join("")); } }).transform(new Response(html)).text();
  expect(encontrados).toEqual(["html", "head", "base[href]", "title", "body", "p", "b[title]", "b[title]", "b[title]", "textarea"]);
});

it("desactiva los enlaces con código y conserva los normales", async () => {
  const enlace = async (x: string) => /<a href="([^"]*)"/.exec(await poner(pagina('<a href="{{x}}">a</a>'), { x }))![1];
  for (const x of ["javascript:alert(1)", " JAVA\tscript:alert(1)", "data:text/html,x", "vbscript:x"]) expect(await enlace(x)).toBe("#");
  for (const x of ["https://example.com/a", "foto.png", "data:image/png;base64,AA"]) expect(await enlace(x)).toBe(x);
});

it("conserva tildes, símbolos y textos largos", async () => {
  const largo = "ñandú & 💌 ".repeat(20000);
  expect(await poner(pagina(`<p>&amp; ${largo.replaceAll("&", "&amp;")}{{x}}</p>`), { x: "José {{y}} $& $1" })).toContain("José {{y}} $&#38; $1</p>");
});

it("deja vacío un campo sin dato", async () => {
  expect(await poner(pagina("<p>[{{opcional}}]</p>"), {})).toContain("<p>[]</p>");
});
