// Arma la demo del panel (diseno/panel-*.html) a partir de las pantallas nuevas. Uso: node diseno/panel/crear-demo.mjs
import { build } from "esbuild";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const aqui = (r) => fileURLToPath(new URL(r, import.meta.url));
const demo = { name: "demo", setup(b) {
  b.onLoad({ filter: /[\\/]js[\\/][\w-]+\.js$/ }, async ({ path }) => {
    let s = await readFile(path, "utf8");
    if (path.endsWith("comun.js")) s = s.replace("export async function api(", 'export { api } from "../datos-de-ejemplo.js";\nimport { PAGINA } from "../datos-de-ejemplo.js";\nasync function apiReal(')
      .replace(/export const parteDeRuta = .*/, 'export const parteDeRuta = () => new URLSearchParams(location.search).get("id") ?? "1";')
      .replace("iframe.src = url;", "iframe.srcdoc = PAGINA;");
    else s = 'import { ir as irDemo } from "../datos-de-ejemplo.js";\n' + s.replace(/location\.href = (.+?);/g, "irDemo($1);").replace(/location\.replace\((.+)\);/g, "irDemo($1);");
    return { contents: s, loader: "js" };
  });
} };
const [tienda, panel, piezas] = await Promise.all(["../../public/css/tienda.css", "css/panel.css", "js/piezas.js"].map((r) => readFile(aqui(r), "utf8")));
for (const archivo of await readdir(aqui("admin"))) {
  const nombre = archivo.replace(".html", "");
  const r = await build({ entryPoints: [aqui(`js/admin-${nombre}.js`)], bundle: true, write: false, format: "esm", plugins: [demo], target: "esnext" });
  let h = await readFile(aqui(`admin/${archivo}`), "utf8");
  // Todo va dentro del archivo: el navegador de la app no carga archivos de otras carpetas.
  h = h.replace('<link rel="stylesheet" href="/css/tienda.css">', () => `<style>\n${tienda}</style>`)
    .replace('<link rel="stylesheet" href="/css/panel.css">', () => `<style>\n${panel}</style>`)
    .replace('<script src="/js/piezas.js"></script>', () => `<script>\n${piezas}</script>`)
    .replace(/href="\/" target="_blank"/, 'href="http://localhost:8787/" target="_blank"')
    .replace(/<script type="module" src="[^"]+"><\/script>/, () => `<script type="module">\n${r.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>`);
  await writeFile(aqui(`../panel-${archivo}`), h);
}
