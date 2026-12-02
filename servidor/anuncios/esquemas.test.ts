import { describe, expect, it } from "vitest";
import { fechaHoraLimaAMs } from "../../lib/fechas";
import { interpretarAnuncio } from "./esquemas";

const PRODUCTOS = new Set(["prod-1"]);
const base: Record<string, string | string[]> = {
  ubicacion: "barra_superior",
  titulo: "Envío inmediato por San Valentín",
  texto: "",
  cta_texto: "",
  cta_url: "",
  producto_id: "",
  estilo: "normal",
  inicia_en: "",
  termina_en: "",
  prioridad: "",
  activo: "on",
};
const con = (c: Record<string, string>) => ({ ...base, ...c });
const errores = (v: Record<string, string | string[]>) => {
  const r = interpretarAnuncio(v, PRODUCTOS);
  return r.ok ? null : r.errores;
};

describe("interpretarAnuncio", () => {
  it("acepta un anuncio mínimo y completa los valores vacíos", () => {
    const r = interpretarAnuncio(base, PRODUCTOS);
    expect(r.ok && r.datos).toMatchObject({
      ubicacion: "barra_superior",
      texto: null,
      ctaTexto: null,
      ctaUrl: null,
      productoId: null,
      iniciaEnMs: null,
      terminaEnMs: null,
      prioridad: 0,
      activo: true,
    });
  });

  it("el botón lleva texto y enlace juntos", () => {
    expect(errores(con({ cta_texto: "Ver" }))?.cta_url).toMatch(/enlace/);
    expect(errores(con({ cta_url: "/p/x" }))?.cta_texto).toMatch(/botón/);
    expect(
      interpretarAnuncio(con({ cta_texto: "Ver", cta_url: "/?cat=pareja#detalles" }), PRODUCTOS).ok,
    ).toBe(true);
  });

  it("rechaza enlaces peligrosos o hacia otros sitios", () => {
    for (const url of ["javascript:alert(1)", "http://sitio.com", "//sitio.com", "ilusia.pe"]) {
      expect(errores(con({ cta_texto: "Ver", cta_url: url }))?.cta_url, url).toMatch(
        /ruta de la tienda/,
      );
    }
    expect(
      interpretarAnuncio(
        con({ cta_texto: "Ver", cta_url: "https://tiktok.com/@ilusia" }),
        PRODUCTOS,
      ).ok,
    ).toBe(true);
  });

  it("convierte las fechas de Lima y exige que el fin sea después del inicio", () => {
    const r = interpretarAnuncio(
      con({ inicia_en: "2027-02-01T08:00", termina_en: "2027-02-15T00:00" }),
      PRODUCTOS,
    );
    expect(r.ok && r.datos.iniciaEnMs).toBe(fechaHoraLimaAMs("2027-02-01T08:00"));
    expect(
      errores(con({ inicia_en: "2027-02-15T00:00", termina_en: "2027-02-01T08:00" }))?.termina_en,
    ).toMatch(/después/);
    expect(
      errores(con({ inicia_en: "2027-02-15T00:00", termina_en: "2027-02-15T00:00" }))?.termina_en,
    ).toMatch(/después/);
    expect(errores(con({ inicia_en: "ayer" }))?.inicia_en).toMatch(/válidas/);
  });

  it("valida la prioridad y el producto", () => {
    expect(errores(con({ prioridad: "abc" }))?.prioridad).toBeDefined();
    expect(errores(con({ prioridad: "101" }))?.prioridad).toBeDefined();
    expect(errores(con({ prioridad: "2.5" }))?.prioridad).toBeDefined();
    expect(errores(con({ producto_id: "prod-fantasma" }))?.producto_id).toMatch(/ya no existe/);
    expect(interpretarAnuncio(con({ producto_id: "prod-1", prioridad: "7" }), PRODUCTOS).ok).toBe(
      true,
    );
  });

  it("pide título y respeta ubicaciones y estilos válidos", () => {
    expect(errores(con({ titulo: " " }))?.titulo).toMatch(/título/);
    expect(errores(con({ ubicacion: "pie" }))?.ubicacion).toBeDefined();
    expect(errores(con({ estilo: "rojo" }))?.estilo).toBeDefined();
  });
});
