import { describe, expect, it } from "vitest";
import { type ClaveContenido, CONTENIDO_INICIAL } from "../../lib/contenidoInicial";
import { aplicarValores, camposDe, TITULOS_CONTENIDO, valoresIniciales } from "./campos";
import { CLAVES_CONTENIDO, ESQUEMAS_CONTENIDO } from "./esquemas";

describe("campos de contenido", () => {
  it("cada clave tiene título y campos, y los límites coinciden con los del esquema", () => {
    for (const clave of CLAVES_CONTENIDO) {
      expect(TITULOS_CONTENIDO[clave].titulo, clave).toBeTruthy();
      const campos = camposDe(clave, CONTENIDO_INICIAL[clave] as never);
      expect(campos.length, clave).toBeGreaterThan(0);

      // Un texto del largo máximo pasa; uno de más no (el resto de campos queda como estaba).
      const iniciales = valoresIniciales(campos, CONTENIDO_INICIAL[clave]);
      for (const campo of campos) {
        const justo = aplicarValores(CONTENIDO_INICIAL[clave], campos, {
          ...iniciales,
          [campo.ruta]: "x".repeat(campo.maximo),
        });
        const largo = aplicarValores(CONTENIDO_INICIAL[clave], campos, {
          ...iniciales,
          [campo.ruta]: "x".repeat(campo.maximo + 1),
        });
        expect(
          ESQUEMAS_CONTENIDO[clave as ClaveContenido].safeParse(justo).success,
          `${clave}.${campo.ruta} justo`,
        ).toBe(true);
        expect(
          ESQUEMAS_CONTENIDO[clave as ClaveContenido].safeParse(largo).success,
          `${clave}.${campo.ruta} largo`,
        ).toBe(false);
      }
    }
  });

  it("valoresIniciales lee los textos actuales, también dentro de listas", () => {
    const campos = camposDe("inicio.pasos", CONTENIDO_INICIAL["inicio.pasos"]);
    const v = valoresIniciales(campos, CONTENIDO_INICIAL["inicio.pasos"]);
    expect(v["items.0.titulo"]).toBe("Elige tu detalle");
    expect(v["items.2.texto"]).toContain("WhatsApp");
  });

  it("aplicarValores cambia solo los textos y no toca los íconos ni el original", () => {
    const original = CONTENIDO_INICIAL["inicio.garantias"];
    const campos = camposDe("inicio.garantias", original);
    const nuevo = aplicarValores(original, campos, {
      "items.0.texto": "Yape, Plin o transferencia",
      "items.1.texto": original.items[1]?.texto ?? "",
      "items.2.texto": original.items[2]?.texto ?? "",
    });
    expect(nuevo.items[0]?.texto).toBe("Yape, Plin o transferencia");
    expect(nuevo.items[0]?.icono).toBe("billetera");
    expect(original.items[0]?.texto).toBe("Yape o Plin");
  });

  it("un campo que no llega en el formulario queda vacío y falla la validación (no se conserva a escondidas)", () => {
    const original = CONTENIDO_INICIAL["pie.lema"];
    const nuevo = aplicarValores(original, camposDe("pie.lema", original), {});
    expect(ESQUEMAS_CONTENIDO["pie.lema"].safeParse(nuevo).success).toBe(false);
  });
});
