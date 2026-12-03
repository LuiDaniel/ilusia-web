import { describe, expect, it } from "vitest";
import { fechaHoraLimaAMs } from "./fechas";
import { tiempoJuntos } from "./juntos";

const lima = (texto: string) => fechaHoraLimaAMs(texto) as number;

describe("tiempoJuntos", () => {
  it("cuenta días, meses y el resto en hora de Lima", () => {
    const t = tiempoJuntos("2026-01-14", lima("2026-12-02T10:30"));
    expect(t).toMatchObject({ meses: 10, diasDelMes: 18, horas: 10, minutos: 30 });
    expect(t?.dias).toBe(322);
    expect(t?.esMesversario).toBe(false);
  });

  it("el día del mesversario lo marca, y a las 23:59 de Lima sigue siendo ese día", () => {
    expect(tiempoJuntos("2026-01-14", lima("2026-02-14T00:00"))).toMatchObject({
      meses: 1,
      diasDelMes: 0,
      esMesversario: true,
    });
    expect(tiempoJuntos("2026-01-14", lima("2026-02-14T23:59"))?.esMesversario).toBe(true);
    expect(tiempoJuntos("2026-01-14", lima("2026-02-13T23:59"))).toMatchObject({
      meses: 0,
      diasDelMes: 30,
    });
  });

  it("del 31 al fin de un mes corto también es un mes", () => {
    expect(tiempoJuntos("2026-01-31", lima("2026-02-28T12:00"))).toMatchObject({
      meses: 1,
      esMesversario: true,
    });
    expect(tiempoJuntos("2026-01-31", lima("2026-03-30T12:00"))).toMatchObject({
      meses: 1,
      esMesversario: false,
    });
    expect(tiempoJuntos("2026-01-31", lima("2026-03-31T12:00"))?.meses).toBe(2);
  });

  it("cruza el año", () => {
    expect(tiempoJuntos("2025-11-20", lima("2027-02-14T09:00"))).toMatchObject({
      meses: 14,
      diasDelMes: 25,
    });
  });

  it("el primer día cuenta 0 meses y no es mesversario", () => {
    expect(tiempoJuntos("2026-12-02", lima("2026-12-02T08:00"))).toMatchObject({
      dias: 0,
      meses: 0,
      esMesversario: false,
    });
  });

  it("una fecha futura o inválida devuelve null", () => {
    expect(tiempoJuntos("2027-01-01", lima("2026-12-02T08:00"))).toBeNull();
    expect(tiempoJuntos("2026-02-31", lima("2026-12-02T08:00"))).toBeNull();
    expect(tiempoJuntos("", lima("2026-12-02T08:00"))).toBeNull();
  });
});
