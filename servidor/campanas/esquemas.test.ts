import { describe, expect, it } from "vitest";
import { fechaLimaAMs, msAFechaLima } from "../../lib/fechas";
import { duplicarParaElAnioSiguiente, slugDelAnioSiguiente } from "./duplicar";
import { interpretarCampana } from "./esquemas";

const PRODUCTOS = new Set(["p1", "p2"]);
const base: Record<string, string | string[]> = {
  nombre: "San Valentín",
  slug: "",
  fecha_evento: "2027-02-14",
  mostrar_desde: "",
  texto_banner: "Pide hoy y lo tienes listo en minutos.",
  cta_texto: "Ver detalles de San Valentín",
  cta_url: "/?cat=pareja#detalles",
  activa: "on",
  productos: ["p1"],
};
const con = (c: Record<string, string | string[]>) => ({ ...base, ...c });
const errores = (v: Record<string, string | string[]>) => {
  const r = interpretarCampana(v, PRODUCTOS);
  return r.ok ? null : r.errores;
};

describe("interpretarCampana", () => {
  it("sin «mostrar desde» se muestra 30 días antes y el slug sale del nombre", () => {
    const r = interpretarCampana(base, PRODUCTOS);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.slug).toBe("san-valentin");
    expect(msAFechaLima(r.datos.fechaEventoMs)).toBe("2027-02-14");
    expect(msAFechaLima(r.datos.mostrarDesdeMs)).toBe("2027-01-15");
    expect(r.datos.activa).toBe(true);
    expect(r.datos.productos).toEqual(["p1"]);
  });

  it("respeta «mostrar desde» y exige que sea antes de la fiesta", () => {
    const r = interpretarCampana(con({ mostrar_desde: "2027-02-01" }), PRODUCTOS);
    expect(r.ok && r.datos.mostrarDesdeMs).toBe(fechaLimaAMs("2027-02-01"));
    expect(errores(con({ mostrar_desde: "2027-03-01" }))?.mostrar_desde).toMatch(/antes/);
    expect(interpretarCampana(con({ mostrar_desde: "2027-02-14" }), PRODUCTOS).ok).toBe(true);
  });

  it("pide los campos obligatorios y fechas válidas", () => {
    expect(errores(con({ nombre: "" }))?.nombre).toMatch(/nombre/);
    expect(errores(con({ fecha_evento: "" }))?.fecha_evento).toMatch(/fecha/);
    expect(errores(con({ fecha_evento: "2027-02-30" }))?.fecha_evento).toMatch(/válida/);
    expect(errores(con({ texto_banner: "" }))?.texto_banner).toBeDefined();
    expect(errores(con({ cta_texto: "" }))?.cta_texto).toBeDefined();
    expect(errores(con({ cta_url: "" }))?.cta_url).toBeDefined();
  });

  it("rechaza enlaces peligrosos y productos que no existen", () => {
    expect(errores(con({ cta_url: "javascript:alert(1)" }))?.cta_url).toMatch(/ruta de la tienda/);
    expect(errores(con({ productos: ["p1", "fantasma"] }))?.productos).toMatch(/ya no existe/);
  });

  it("un solo producto llega como texto y una campaña sin productos es válida", () => {
    expect(interpretarCampana(con({ productos: "p2" }), PRODUCTOS).ok).toBe(true);
    const sin = { ...base };
    sin.productos = [];
    expect(interpretarCampana(sin, PRODUCTOS).ok).toBe(true);
  });
});

describe("duplicar campaña", () => {
  it("el slug pasa al año siguiente o recibe «-copia»", () => {
    expect(slugDelAnioSiguiente("san-valentin-2027")).toBe("san-valentin-2028");
    expect(slugDelAnioSiguiente("navidad")).toBe("navidad-copia");
  });

  it("copia todo con las fechas un año después y queda apagada", () => {
    const r = interpretarCampana(
      con({ nombre: "San Valentín 2027", slug: "san-valentin-2027", productos: ["p1", "p2"] }),
      PRODUCTOS,
    );
    if (!r.ok) throw new Error("debería ser válida");
    const copia = duplicarParaElAnioSiguiente(r.datos);
    expect(copia.nombre).toBe("San Valentín 2028");
    expect(copia.slug).toBe("san-valentin-2028");
    expect(msAFechaLima(copia.fechaEventoMs)).toBe("2028-02-14");
    expect(msAFechaLima(copia.mostrarDesdeMs)).toBe("2028-01-15");
    expect(copia.activa).toBe(false);
    expect(copia.productos).toEqual(["p1", "p2"]);
    expect(copia.textoBanner).toBe(r.datos.textoBanner);
  });
});
