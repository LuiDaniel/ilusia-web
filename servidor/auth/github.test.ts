import { describe, expect, it } from "vitest";
import {
  type CorreoGithub,
  elegirCorreo,
  obtenerCorreosDeGithub,
  rutaRetornoGithub,
  urlDeAutorizacion,
} from "./github";

const esAdmin = (c: string) => c === "dueno@ilusia.com";

describe("elegirCorreo", () => {
  const correos: CorreoGithub[] = [
    { email: "otro@gmail.com", primary: true, verified: true },
    { email: "Dueno@Ilusia.com", primary: false, verified: true },
    { email: "falso@ilusia.com", primary: false, verified: false },
  ];

  it("prefiere el verificado que está en la lista de administradores", () => {
    expect(elegirCorreo(correos, esAdmin)).toBe("dueno@ilusia.com");
  });

  it("nunca usa un correo sin verificar, aunque esté en la lista", () => {
    const sinVerificar: CorreoGithub[] = [
      { email: "dueno@ilusia.com", primary: true, verified: false },
    ];
    expect(elegirCorreo(sinVerificar, esAdmin)).toBeNull();
  });

  it("si ninguno es administrador devuelve el principal verificado", () => {
    expect(elegirCorreo(correos, () => false)).toBe("otro@gmail.com");
  });

  it("sin correos verificados devuelve null", () => {
    expect(elegirCorreo([], esAdmin)).toBeNull();
  });
});

describe("direcciones de GitHub", () => {
  it("la ruta de retorno no duplica la barra", () => {
    expect(rutaRetornoGithub("https://x.workers.dev/")).toBe(
      "https://x.workers.dev/admin/github/retorno",
    );
  });

  it("la URL de autorización lleva cliente, retorno, permiso mínimo y estado", () => {
    const url = new URL(urlDeAutorizacion("abc", "https://x.dev", "estado123"));
    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe("abc");
    expect(url.searchParams.get("redirect_uri")).toBe("https://x.dev/admin/github/retorno");
    expect(url.searchParams.get("scope")).toBe("user:email");
    expect(url.searchParams.get("state")).toBe("estado123");
  });
});

describe("obtenerCorreosDeGithub", () => {
  const credenciales = { idCliente: "id", secretoCliente: "sec", urlSitio: "https://x.dev" };
  const respuesta = (cuerpo: unknown, ok = true) =>
    ({ ok, json: async () => cuerpo }) as unknown as Response;

  it("cambia el código por token y devuelve los correos", async () => {
    const llamadas: string[] = [];
    const descargar = (async (url: string, opciones?: RequestInit) => {
      llamadas.push(url);
      if (url.includes("access_token")) {
        expect(JSON.parse(String(opciones?.body)).code).toBe("el-codigo");
        return respuesta({ access_token: "tok" });
      }
      expect(((opciones?.headers ?? {}) as Record<string, string>).authorization).toBe(
        "Bearer tok",
      );
      return respuesta([{ email: "a@b.com", primary: true, verified: true }]);
    }) as unknown as typeof fetch;
    const correos = await obtenerCorreosDeGithub("el-codigo", credenciales, descargar);
    expect(correos).toEqual([{ email: "a@b.com", primary: true, verified: true }]);
    expect(llamadas).toHaveLength(2);
  });

  it("si GitHub no entrega token, falla", async () => {
    const descargar = (async () =>
      respuesta({ error: "bad_verification_code" })) as unknown as typeof fetch;
    await expect(obtenerCorreosDeGithub("x", credenciales, descargar)).rejects.toThrow();
  });

  it("si la lista de correos falla, falla", async () => {
    let n = 0;
    const descargar = (async () =>
      n++ === 0
        ? respuesta({ access_token: "t" })
        : respuesta({}, false)) as unknown as typeof fetch;
    await expect(obtenerCorreosDeGithub("x", credenciales, descargar)).rejects.toThrow();
  });
});
