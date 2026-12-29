// Lee y rellena los index.html que sube el administrador.
// Revisar y rellenar usan el mismo lector, así coinciden en qué es texto y qué es código.

const MARCA = /\{\{([^{}]*)\}\}/g;
const NOMBRE = /^[a-z0-9_]{1,40}$/;
const CON_ENLACE = new Set(["href", "src", "action", "formaction", "poster", "data", "xlink:href", "background"]);

export const escapar = (texto: string) => texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Avisa cuándo el lector está dentro de <script> o <style>. */
function seguirCodigo() {
  const lugar = { codigo: "" };
  const alEntrar = (el: Element) => {
    lugar.codigo = el.tagName.toLowerCase();
    try {
      el.onEndTag(() => { lugar.codigo = ""; });
    } catch {
      lugar.codigo = ""; // Etiqueta sin cierre dentro de un SVG: <style/>
    }
  };
  return { lugar, alEntrar };
}

export async function analizar(html: string) {
  const campos = new Set<string>();
  const errores = new Set<string>();
  const { lugar, alEntrar } = seguirCodigo();
  let tieneHead = false;
  let texto = "";

  const revisar = (contenido: string, prohibido = "") => {
    for (const [marca, nombre = ""] of contenido.matchAll(MARCA)) {
      const valido = NOMBRE.test(nombre);
      if (prohibido) {
        if (valido) errores.add(`${marca} no puede estar dentro de ${prohibido}.`);
      } else if (valido) campos.add(nombre);
      else errores.add(`${marca} no es válido: usa solo minúsculas, números y guion bajo.`);
    }
  };

  try {
    await new HTMLRewriter()
      .on("head", { element() { tieneHead = true; } })
      .on("script, style", { element: alEntrar })
      .on("*", {
        element(el) {
          for (const [nombre = "", valor = ""] of el.attributes) {
            if (nombre.includes("{{")) errores.add(`<${el.tagName}>: un campo solo puede ir en el valor de un atributo.`);
            const prohibido = nombre.startsWith("on") || nombre === "srcdoc" ? `el atributo ${nombre}` : "";
            revisar(valor, prohibido);
          }
        },
      })
      .onDocument({
        text(t) {
          texto += t.text;
          if (!t.lastInTextNode) return;
          revisar(texto, lugar.codigo && `<${lugar.codigo}>`);
          texto = "";
        },
      })
      .transform(new Response(html)).arrayBuffer();
  } catch (e) {
    console.warn("index.html ilegible", e);
    errores.add("No se pudo leer el HTML. Revisa que todas las etiquetas estén bien cerradas.");
  }
  if (!tieneHead) errores.add("Falta la etiqueta <head>.");
  return { campos: [...campos], errores: [...errores] };
}

/** Un dato del cliente no puede convertir un enlace en código (javascript:...). */
function enlaceSeguro(valor: string) {
  const esquema = /^([a-z][a-z0-9+.-]*):/i.exec(valor.replace(/[\u0000-\u0020]/g, ""))?.[1]?.toLowerCase();
  if (!esquema || ["http", "https", "mailto", "tel"].includes(esquema)) return true;
  return esquema === "data" && /^\s*data:image\//i.test(valor);
}

const TIENDA = "Diluzes";
/**
 * Va encima de todo y en el centro, para que no se pueda recortar de una grabación de pantalla.
 * `all:initial` y los !important evitan que los estilos del producto la escondan; los toques la atraviesan.
 */
const MARCA_DE_AGUA = `<div aria-hidden="true" style="all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;display:flex!important;align-items:center!important;justify-content:center!important;pointer-events:none!important;user-select:none!important;overflow:hidden!important">`
  + `<span style="all:initial!important;display:block!important;text-align:center!important;white-space:nowrap!important;pointer-events:none!important;transform:rotate(-24deg)!important;opacity:.46!important;font:800 ${Math.min(26, Math.round(150 / TIENDA.length))}vmin/1 system-ui,sans-serif!important;letter-spacing:-.03em!important;color:#fff!important;-webkit-text-stroke:.016em rgb(0 0 0/.75)!important;text-shadow:0 0 .1em rgb(0 0 0/.8)!important">${TIENDA}`
  + `<span style="all:initial!important;display:block!important;text-align:center!important;pointer-events:none!important;margin-top:.7em!important;font:700 5.4vmin/1 system-ui,sans-serif!important;letter-spacing:.3em!important;text-indent:.3em!important;color:#fff!important;text-shadow:0 0 .25em rgb(0 0 0/.9)!important">VISTA PREVIA</span></span></div>`;

export function rellenar(html: string, valores: Record<string, string>, base: string, { marcaDeAgua = false } = {}): Response {
  const { lugar, alEntrar } = seguirCodigo();
  const poner = (texto: string) =>
    texto.replace(MARCA, (marca, nombre: string) => (Object.hasOwn(valores, nombre) ? escapar(valores[nombre]!) : NOMBRE.test(nombre) ? "" : marca));
  let conBase = false;
  let texto = "";

  const respuesta = new HTMLRewriter()
    .on("script, style", { element: alEntrar })
    .on("*", {
      element(el) {
        for (const [nombre = "", valor = ""] of [...el.attributes]) {
          if (!valor.includes("{{") || nombre.startsWith("on") || nombre === "srcdoc") continue;
          const nuevo = poner(valor);
          el.setAttribute(nombre, CON_ENLACE.has(nombre) && !enlaceSeguro(nuevo) ? "#" : nuevo);
        }
      },
    })
    .on("head", {
      element(el) {
        if (!conBase) el.prepend(`<base href="${escapar(base)}">`, { html: true });
        conBase = true;
      },
    })
    .onDocument({
      text(t) {
        if (lugar.codigo) return;
        texto += t.text;
        if (!t.lastInTextNode) { t.remove(); return; }
        t.replace(poner(texto), { html: true });
        texto = "";
      },
      end(fin) {
        if (marcaDeAgua) fin.append(MARCA_DE_AGUA, { html: true });
      },
    })
    .transform(new Response(html));

  return new Response(respuesta.body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `${AISLAMIENTO}; frame-ancestors 'self'`,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Sin allow-same-origin: el código de un producto no puede usar la sesión del panel.
 * Los enlaces que abren otra pestaña (WhatsApp, YouTube) salen del aislamiento y funcionan normal.
 */
export const AISLAMIENTO = "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads";
