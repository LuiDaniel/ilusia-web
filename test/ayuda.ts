import { exports } from "cloudflare:workers";

export const ORIGEN = "https://ilusia.test";
export const pedir = (ruta: string, opciones: RequestInit = {}) =>
  (exports as unknown as { default: Fetcher }).default.fetch(ORIGEN + ruta, opciones);

export async function entrar() {
  const r = await pedir("/api/admin/entrar", { method: "POST", body: JSON.stringify({ clave: "clave-solo-para-pruebas" }) });
  const cookie = r.headers.get("Set-Cookie")!.split(";")[0]!;
  const api = async (metodo: string, ruta: string, cuerpo?: unknown) => {
    const crudo = cuerpo instanceof FormData || cuerpo instanceof Uint8Array;
    const respuesta = await pedir(`/api/admin/${/^(pedidos|reclamos|avisos|resumen|yape)/.test(ruta) ? ruta : `productos${ruta}`}`, {
      method: metodo,
      headers: { Cookie: cookie, Origin: ORIGEN },
      ...(cuerpo === undefined ? {} : { body: crudo ? (cuerpo as BodyInit) : JSON.stringify(cuerpo) }),
    });
    const esJson = respuesta.headers.get("Content-Type")?.includes("json");
    return { estado: respuesta.status, cabeceras: respuesta.headers, datos: (esJson ? await respuesta.json() : await respuesta.text()) as any };
  };
  return { cookie, api };
}

export function formulario(archivos: Record<string, string | Uint8Array>, quitar: string[] = []) {
  const f = new FormData();
  for (const [nombre, contenido] of Object.entries(archivos)) f.append("archivos", new File([contenido], nombre));
  for (const n of quitar) f.append("quitar", n);
  return f;
}

export const pagina = (cuerpo: string, head = "") => `<!doctype html><html><head>${head}</head><body>${cuerpo}</body></html>`;
export const MP3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3]);
export const M4A = new Uint8Array([0, 0, 0, 0x1c, ...new TextEncoder().encode("ftypM4A "), 0, 0, 2, 0]);
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 1, 2, 3]);
