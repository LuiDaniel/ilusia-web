import { describe, expect, it } from "vitest";
import { esClaveVistaPrevia } from "../../componentes/vistas-previas/VistaPrevia";
import { ESQUEMAS_CONTENIDO } from "../../servidor/contenido/esquemas";
import { generarSql } from "../semilla";
import { ajustes, campanas, categorias, contenido, niveles, productos } from "./datos";

describe("datos de la semilla", () => {
  it("cada producto apunta a una mini demo que existe", () => {
    for (const producto of productos) {
      expect(esClaveVistaPrevia(producto.vistaPrevia), producto.slug).toBe(true);
    }
  });

  it("los slugs e ids no se repiten", () => {
    const slugs = productos.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(productos.map((p) => p.id)).size).toBe(productos.length);
  });

  it("cada producto tiene al menos una categoría que existe", () => {
    const ids = new Set<string>(categorias.map((c) => c.id));
    for (const producto of productos) {
      expect(producto.categorias.length, producto.slug).toBeGreaterThan(0);
      for (const categoria of producto.categorias) expect(ids.has(categoria), categoria).toBe(true);
    }
  });

  it("las campañas solo destacan productos que existen y muestran antes del evento", () => {
    const ids = new Set(productos.map((p) => p.id));
    for (const campana of campanas) {
      expect(campana.mostrarDesde.getTime(), campana.slug).toBeLessThan(
        campana.fechaEvento.getTime(),
      );
      for (const id of campana.productos) expect(ids.has(id), id).toBe(true);
    }
  });

  it("los precios son enteros positivos en céntimos", () => {
    for (const producto of productos) {
      expect(Number.isInteger(producto.basicoCentimos), producto.slug).toBe(true);
      expect(producto.basicoCentimos, producto.slug).toBeGreaterThan(0);
    }
  });

  it("los textos de contenido pasan sus esquemas Zod", () => {
    for (const [clave, valor] of Object.entries(contenido)) {
      const esquema = ESQUEMAS_CONTENIDO[clave as keyof typeof ESQUEMAS_CONTENIDO];
      expect(esquema, clave).toBeDefined();
      expect(esquema.safeParse(valor).success, clave).toBe(true);
    }
  });

  it("hay un solo nivel recomendado y el WhatsApp queda vacío (no se inventa)", () => {
    expect(niveles.filter((n) => n.recomendado)).toHaveLength(1);
    expect(ajustes.whatsapp).toBe("");
  });
});

describe("generarSql", () => {
  const sql = generarSql();

  it("es seguro de repetir: nunca pisa datos existentes", () => {
    const insertar = sql.split("\n").filter((l) => l.startsWith("insert into"));
    expect(insertar.length).toBeGreaterThan(50);
    expect(insertar.every((l) => l.includes("on conflict do nothing"))).toBe(true);
  });

  it("escapa las comillas de los textos", () => {
    expect(sql).not.toMatch(/values \([^)]*[^'] ' [^']/);
    expect(sql).toContain("¿Quieres ser mi enamorada?");
  });

  it("no guarda secretos ni números de WhatsApp reales", () => {
    expect(sql).not.toMatch(/\b51\d{9}\b/);
  });
});
