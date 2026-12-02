import { beforeAll, describe, expect, it } from "vitest";
import { type ClaveJwk, crearObtenerClavesAccess, verificarJwtAccess } from "./jwt";

const DOMINIO = "https://ilusia.cloudflareaccess.com";
const AUD = "aud-de-prueba-123";
const AHORA_MS = Date.UTC(2026, 11, 1, 12, 0, 0);
const AHORA_S = Math.floor(AHORA_MS / 1000);

const ALGORITMO = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" } as const;

function base64Url(datos: ArrayBuffer | string): string {
  const bytes = typeof datos === "string" ? new TextEncoder().encode(datos) : new Uint8Array(datos);
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

let parDeClaves: CryptoKeyPair;
let claveOtra: CryptoKeyPair;
let clavePublica: ClaveJwk;

async function firmar(
  carga: Record<string, unknown>,
  { kid = "k1", alg = "RS256", par = parDeClaves } = {},
): Promise<string> {
  const cabecera = base64Url(JSON.stringify({ alg, kid, typ: "JWT" }));
  const cuerpo = base64Url(JSON.stringify(carga));
  const firma = await crypto.subtle.sign(
    ALGORITMO,
    par.privateKey,
    new TextEncoder().encode(`${cabecera}.${cuerpo}`),
  );
  return `${cabecera}.${cuerpo}.${base64Url(firma)}`;
}

const cargaValida = () => ({
  iss: DOMINIO,
  aud: [AUD],
  email: "Dueno@Ilusia.com",
  exp: AHORA_S + 3600,
  nbf: AHORA_S - 10,
});

const opciones = (claves: () => ClaveJwk[] = () => [clavePublica]) => ({
  dominioEquipo: DOMINIO,
  aud: AUD,
  ahoraMs: AHORA_MS,
  obtenerClaves: async () => claves(),
});

beforeAll(async () => {
  parDeClaves = (await crypto.subtle.generateKey(
    { ...ALGORITMO, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  claveOtra = (await crypto.subtle.generateKey(
    { ...ALGORITMO, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  clavePublica = { ...(await crypto.subtle.exportKey("jwk", parDeClaves.publicKey)), kid: "k1" };
});

describe("verificarJwtAccess", () => {
  it("acepta un token válido y devuelve el correo en minúsculas", async () => {
    const token = await firmar(cargaValida());
    await expect(verificarJwtAccess(token, opciones())).resolves.toEqual({
      correo: "dueno@ilusia.com",
    });
  });

  it("acepta aud como texto y como lista", async () => {
    const token = await firmar({ ...cargaValida(), aud: AUD });
    await expect(verificarJwtAccess(token, opciones())).resolves.toBeDefined();
  });

  it("rechaza una firma hecha con otra clave", async () => {
    const token = await firmar(cargaValida(), { par: claveOtra });
    await expect(verificarJwtAccess(token, opciones())).rejects.toThrow();
  });

  it("rechaza un token alterado después de firmarlo", async () => {
    const token = await firmar(cargaValida());
    const [c, , f] = token.split(".");
    const alterado = `${c}.${base64Url(JSON.stringify({ ...cargaValida(), email: "intruso@x.com" }))}.${f}`;
    await expect(verificarJwtAccess(alterado, opciones())).rejects.toThrow();
  });

  it("rechaza audiencia o emisor equivocados", async () => {
    await expect(
      verificarJwtAccess(await firmar({ ...cargaValida(), aud: ["otra"] }), opciones()),
    ).rejects.toThrow();
    await expect(
      verificarJwtAccess(
        await firmar({ ...cargaValida(), iss: "https://otro.cloudflareaccess.com" }),
        opciones(),
      ),
    ).rejects.toThrow();
  });

  it("rechaza tokens vencidos o que todavía no valen, con 60 s de tolerancia", async () => {
    await expect(
      verificarJwtAccess(await firmar({ ...cargaValida(), exp: AHORA_S - 120 }), opciones()),
    ).rejects.toThrow();
    await expect(
      verificarJwtAccess(await firmar({ ...cargaValida(), exp: AHORA_S - 30 }), opciones()),
    ).resolves.toBeDefined();
    await expect(
      verificarJwtAccess(await firmar({ ...cargaValida(), nbf: AHORA_S + 600 }), opciones()),
    ).rejects.toThrow();
  });

  it("rechaza algoritmos distintos de RS256 (por ejemplo 'none')", async () => {
    const sinFirma = `${base64Url(JSON.stringify({ alg: "none", kid: "k1" }))}.${base64Url(JSON.stringify(cargaValida()))}.`;
    await expect(verificarJwtAccess(sinFirma, opciones())).rejects.toThrow();
    await expect(
      verificarJwtAccess(await firmar(cargaValida(), { alg: "HS256" }), opciones()),
    ).rejects.toThrow();
  });

  it("rechaza si no hay correo, si el kid no existe o si el texto no es un token", async () => {
    const { email: _quitado, ...sinCorreo } = cargaValida();
    await expect(verificarJwtAccess(await firmar(sinCorreo), opciones())).rejects.toThrow();
    await expect(
      verificarJwtAccess(await firmar(cargaValida(), { kid: "desconocida" }), opciones()),
    ).rejects.toThrow();
    for (const basura of ["", "abc", "a.b", "a.b.c", "..."]) {
      await expect(verificarJwtAccess(basura, opciones()), basura).rejects.toThrow();
    }
  });

  it("si la clave no está en la caché, la vuelve a pedir una vez (clave rotada)", async () => {
    const pedidas: boolean[] = [];
    const token = await firmar(cargaValida());
    await verificarJwtAccess(token, {
      ...opciones(),
      obtenerClaves: async (forzar) => {
        pedidas.push(forzar);
        return forzar ? [clavePublica] : [];
      },
    });
    expect(pedidas).toEqual([false, true]);
  });
});

describe("crearObtenerClavesAccess", () => {
  const respuesta = (cuerpo: unknown, ok = true) => ({ ok, json: async () => cuerpo }) as Response;

  it("descarga las claves y las guarda en caché", async () => {
    let descargas = 0;
    const obtener = crearObtenerClavesAccess(
      "https://prueba-cache.cloudflareaccess.com/",
      (async () => {
        descargas++;
        return respuesta({ keys: [{ kid: "k1" }] });
      }) as typeof fetch,
      () => 0,
    );
    expect(await obtener(false)).toEqual([{ kid: "k1" }]);
    await obtener(false);
    expect(descargas).toBe(1);
    await obtener(true);
    expect(descargas).toBe(2);
  });

  it("no descarga de dominios que no son de Access", async () => {
    let llamado = false;
    const obtener = crearObtenerClavesAccess("https://sitio-malo.example.com", (async () => {
      llamado = true;
      return respuesta({ keys: [] });
    }) as typeof fetch);
    await expect(obtener(true)).rejects.toThrow();
    expect(llamado).toBe(false);
  });

  it("falla si Cloudflare responde con error", async () => {
    const obtener = crearObtenerClavesAccess(
      "https://prueba-error.cloudflareaccess.com",
      (async () => respuesta({}, false)) as typeof fetch,
    );
    await expect(obtener(true)).rejects.toThrow();
  });
});
