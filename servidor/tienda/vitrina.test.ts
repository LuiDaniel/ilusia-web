import { describe, expect, it } from "vitest";
import { fechaLimaMs } from "../../lib/temporada";
import type { CampanaTienda } from "../campanas/consultas";
import type { ProductoTienda } from "../productos/mapeo";
import { prepararVitrina } from "./vitrina";

const producto = (id: string, cambios: Partial<ProductoTienda> = {}): ProductoTienda => ({
  id,
  slug: id,
  vistaPrevia: "flores",
  nombre: id,
  descripcionCorta: "",
  descripcion: "",
  destacado: false,
  insigniaManual: null,
  nuevoHastaMs: null,
  orden: 1,
  ventas30d: 0,
  seoTitulo: null,
  seoDescripcion: null,
  categorias: [],
  precios: {},
  desdeCentimos: null,
  ...cambios,
});

const campana = (
  nombre: string,
  evento: [number, number, number],
  desde: [number, number, number],
  productoIds: string[] = [],
): CampanaTienda => ({
  id: nombre,
  nombre,
  fechaEventoMs: fechaLimaMs(...evento),
  mostrarDesdeMs: fechaLimaMs(...desde),
  activa: true,
  textoBanner: "Pide hoy y lo tienes listo en minutos.",
  ctaTexto: "Ver detalles",
  ctaUrl: "/#detalles",
  productoIds,
});

const HOY = fechaLimaMs(2026, 12, 1) + 10 * 3600_000;
const navidad = campana("Navidad", [2026, 12, 25], [2026, 11, 25]);
const sanValentin = campana("San Valentín", [2027, 2, 14], [2027, 1, 15], ["carta"]);

describe("prepararVitrina", () => {
  it("el banner cuenta los días hasta la campaña visible (Navidad el 1 de diciembre)", () => {
    const { banner } = prepararVitrina({
      productos: [],
      campanas: [sanValentin, navidad],
      minimoMasPedido: 10,
      ahoraMs: HOY,
    });
    expect(banner?.titulo).toBe("Faltan 24 días para Navidad");
    expect(banner?.subtitulo).toBe("Pide hoy y lo tienes listo en minutos.");
  });

  it("sin campañas visibles no hay banner", () => {
    const { banner } = prepararVitrina({
      productos: [],
      campanas: [sanValentin],
      minimoMasPedido: 10,
      ahoraMs: HOY,
    });
    expect(banner).toBeNull();
  });

  it("la insignia de temporada aparece solo mientras la campaña está visible", () => {
    const antes = prepararVitrina({
      productos: [producto("carta")],
      campanas: [sanValentin],
      minimoMasPedido: 10,
      ahoraMs: HOY,
    });
    expect(antes.tarjetas[0]?.insignia).toBeNull();

    const durante = prepararVitrina({
      productos: [producto("carta")],
      campanas: [sanValentin],
      minimoMasPedido: 10,
      ahoraMs: fechaLimaMs(2027, 2, 1),
    });
    expect(durante.tarjetas[0]?.insignia).toEqual({ tipo: "temporada", texto: "San Valentín" });
  });

  it("'Nuevo' desaparece pasada la fecha y no se inventa 'Más pedido' sin ventas", () => {
    const nuevoHastaMs = fechaLimaMs(2026, 12, 31);
    const productos = [producto("a", { nuevoHastaMs })];
    const hoy = prepararVitrina({ productos, campanas: [], minimoMasPedido: 10, ahoraMs: HOY });
    expect(hoy.tarjetas[0]?.insignia).toEqual({ tipo: "nuevo", texto: "Nuevo" });

    const luego = prepararVitrina({
      productos,
      campanas: [],
      minimoMasPedido: 10,
      ahoraMs: fechaLimaMs(2027, 1, 5),
    });
    expect(luego.tarjetas[0]?.insignia).toBeNull();
  });

  it("'Más pedido' solo con ventas reales por encima del mínimo", () => {
    const productos = [producto("a", { ventas30d: 12 }), producto("b", { ventas30d: 9 })];
    const { tarjetas } = prepararVitrina({
      productos,
      campanas: [],
      minimoMasPedido: 10,
      ahoraMs: HOY,
    });
    expect(tarjetas[0]?.insignia?.tipo).toBe("mas_pedido");
    expect(tarjetas[1]?.insignia).toBeNull();
  });
});
