import { describe, expect, it } from "vitest";
import {
  fechaHoraLimaAMs,
  fechaLimaAMs,
  msAFechaHoraLima,
  msAFechaLima,
  sumarAnios,
  sumarDias,
} from "./fechas";

describe("fechas en hora de Lima", () => {
  it("las 20:30 de Lima son las 01:30 del día siguiente en UTC", () => {
    expect(fechaHoraLimaAMs("2027-02-14T20:30")).toBe(Date.UTC(2027, 1, 15, 1, 30));
  });

  it("una fecha sola es la medianoche de Lima", () => {
    expect(fechaLimaAMs("2027-02-14")).toBe(Date.UTC(2027, 1, 14, 5, 0));
  });

  it("va y vuelve sin cambiar", () => {
    for (const texto of ["2027-02-14T00:00", "2026-12-31T23:59", "2027-03-01T08:05"]) {
      const ms = fechaHoraLimaAMs(texto);
      expect(ms).not.toBeNull();
      expect(msAFechaHoraLima(ms as number)).toBe(texto);
    }
    expect(msAFechaLima(fechaLimaAMs("2027-05-09") as number)).toBe("2027-05-09");
  });

  it("rechaza texto vacío, mal formado o fechas imposibles", () => {
    for (const malo of [
      "",
      "hoy",
      "2027-02-30T10:00",
      "2027-13-01T10:00",
      "2027-02-14T25:00",
      "2027-02-14",
    ]) {
      expect(fechaHoraLimaAMs(malo), malo).toBeNull();
    }
    expect(fechaLimaAMs("2027-02-30")).toBeNull();
    expect(fechaLimaAMs("14/02/2027")).toBeNull();
  });

  it("suma días y años en calendario de Lima", () => {
    const sanValentin = fechaLimaAMs("2027-02-14") as number;
    expect(msAFechaLima(sumarDias(sanValentin, -30))).toBe("2027-01-15");
    expect(msAFechaLima(sumarAnios(sanValentin, 1))).toBe("2028-02-14");
    expect(msAFechaLima(sumarAnios(sanValentin, -1))).toBe("2026-02-14");
  });
});
