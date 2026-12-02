import { describe, expect, it } from "vitest";
import {
  campanaVisible,
  diasHasta,
  elegirCampana,
  fechaLimaMs,
  inicioDiaLima,
  nombreCorto,
  textoCuentaRegresiva,
} from "./temporada";

const sanValentin = {
  nombre: "San Valentín",
  fechaEventoMs: fechaLimaMs(2027, 2, 14),
  mostrarDesdeMs: fechaLimaMs(2027, 1, 15),
  activa: true,
};
const madre = {
  nombre: "el Día de la Madre",
  fechaEventoMs: fechaLimaMs(2027, 5, 9),
  mostrarDesdeMs: fechaLimaMs(2027, 4, 9),
  activa: true,
};

describe("días en hora de Lima", () => {
  it("las 23:30 de Lima del 13/2 todavía son 13/2 (aunque en UTC ya sea 14/2)", () => {
    const ahora = Date.UTC(2027, 1, 14, 4, 30); // 23:30 del 13 en Lima
    expect(inicioDiaLima(ahora)).toBe(fechaLimaMs(2027, 2, 13));
    expect(diasHasta(sanValentin.fechaEventoMs, ahora)).toBe(1);
  });

  it("cuenta días completos de calendario", () => {
    expect(diasHasta(sanValentin.fechaEventoMs, fechaLimaMs(2027, 2, 2) + 3 * 3600_000)).toBe(12);
    expect(diasHasta(sanValentin.fechaEventoMs, fechaLimaMs(2027, 2, 14) + 3600_000)).toBe(0);
    expect(diasHasta(sanValentin.fechaEventoMs, fechaLimaMs(2027, 2, 15))).toBe(-1);
  });
});

describe("visibilidad de la campaña", () => {
  it("no se muestra antes de mostrarDesde", () => {
    expect(campanaVisible(sanValentin, fechaLimaMs(2027, 1, 14))).toBe(false);
  });

  it("se muestra desde mostrarDesde hasta el final del día del evento", () => {
    expect(campanaVisible(sanValentin, fechaLimaMs(2027, 1, 15))).toBe(true);
    expect(campanaVisible(sanValentin, fechaLimaMs(2027, 2, 14) + 20 * 3600_000)).toBe(true);
  });

  it("desaparece al día siguiente", () => {
    expect(campanaVisible(sanValentin, fechaLimaMs(2027, 2, 15))).toBe(false);
  });

  it("una campaña apagada nunca se muestra", () => {
    expect(campanaVisible({ ...sanValentin, activa: false }, fechaLimaMs(2027, 2, 1))).toBe(false);
  });
});

describe("elegirCampana", () => {
  it("devuelve null si no hay ninguna visible", () => {
    expect(elegirCampana([sanValentin, madre], fechaLimaMs(2027, 3, 1))).toBeNull();
  });

  it("elige la de evento más cercano entre las visibles", () => {
    const solapadas = { ...madre, mostrarDesdeMs: fechaLimaMs(2027, 2, 1) };
    expect(elegirCampana([solapadas, sanValentin], fechaLimaMs(2027, 2, 5))?.nombre).toBe(
      "San Valentín",
    );
  });
});

describe("textos", () => {
  it("cuenta regresiva en singular, plural y el mismo día", () => {
    expect(textoCuentaRegresiva("Navidad", 24)).toBe("Faltan 24 días para Navidad");
    expect(textoCuentaRegresiva("Navidad", 1)).toBe("Falta 1 día para Navidad");
    expect(textoCuentaRegresiva("Navidad", 0)).toBe("¡Hoy es Navidad!");
  });

  it("nombreCorto quita el artículo", () => {
    expect(nombreCorto("el Día de la Madre")).toBe("Día de la Madre");
    expect(nombreCorto("San Valentín")).toBe("San Valentín");
  });
});
