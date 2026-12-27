// Arma diseno/inicio-chat.html, con todo incluido. Uso: node diseno/chat/crear.mjs
import { readFile, writeFile } from "node:fs/promises";
const leer = (r) => readFile(new URL(r, import.meta.url), "utf8");
let [h, css, piezas, celular, chatCss, js] = await Promise.all(["../../public/index.html", "../../public/css/tienda.css", "../../public/js/piezas.js", "celular.html", "chat.css", "chat.js"].map(leer));
export const LAZO = "M62 140 C78 118 92 92 100 66 C70 4 8 4 20 46 C30 80 74 70 100 66 C126 70 170 80 180 46 C192 4 130 4 100 66 C108 92 122 118 138 140";
const PALOMAS = '<svg class="palomas" viewBox="0 0 16 11" aria-hidden="true"><path d="m1 6 3 3.500L10.500 1.500"/><path d="m7.500 9.500L14.500 1.500"/></svg>';
export const celularListo = celular.replaceAll("<LAZO>", LAZO).replaceAll("<MA>", '<span class="meta"><span class="h"></span></span>').replaceAll("<MM>", `<span class="meta"><span class="h"></span>${PALOMAS}</span>`).trim();
const corte = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`No encuentro ${a} … ${b}`); return [s.slice(0, i), s.slice(i, j), s.slice(j)]; };
export const ICONOS_NUEVOS = `  volver: '<path d="m15 18-6-6 6-6"/>',
  video: '<path d="m16 10 6-3.500v11L16 14"/><rect x="2" y="6" width="14" height="12" rx="2.500"/>',
  llamar: '<path d="M22 16.900v3a2 2 0 0 1-2.200 2A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.200a2 2 0 0 1 2.100-.5c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z"/>',
  camara: '<path d="M14.500 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  carita: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.500 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  voz: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  linterna: '<path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12zM6 6h12M12 12h.01"/>',
`;
{
  const [a, , c] = corte(h, '<div class="celular">', '<div class="nota vidrio">'); h = a + celularListo + "\n\n        " + c;
  h = h.replace(/(<li><button type="button" value="2">.*?<\/li>)/s, `$1\n            <li><button type="button" value="3"><svg class="ico" aria-hidden="true"><use href="#i-corazon"/></svg>Te responde</button></li>`);
}
export const cssListo = (() => { const [a, , c] = corte(css, ".notificacion {", "/* Una página real dentro"); return a + chatCss.trim() + "\n\n" + c; })();
export const piezasListo = piezas.includes("  linterna:") ? piezas : piezas.replace("  sigue: '", () => ICONOS_NUEVOS + "  sigue: '");
export const paginaLista = h, jsListo = js;
if (!process.argv.includes("--solo-datos")) await writeFile(new URL("../inicio-chat.html", import.meta.url), h
  .replace('<link rel="stylesheet" href="/css/tienda.css">', () => `<style>\n${cssListo}</style>`)
  .replace('<script src="/js/piezas.js"></script>', () => `<script>\n${piezasListo}</script>`)
  .replace(/<script type="module" src="[^"]+"><\/script>/, () => `<script type="module">\nconst $ = (id) => document.getElementById(id);\n${js}</script>`)
  .replaceAll('href="/regalos"', 'href="http://localhost:8787/regalos"'));
