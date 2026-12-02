import { describe, expect, it } from "vitest";
import { cambiosDeOrden, moverEnLista } from "./orden";

describe("moverEnLista", () => {
  const lista = ["a", "b", "c", "d"];

  it("sube y baja un elemento", () => {
    expect(moverEnLista(lista, "c", "subir")).toEqual(["a", "c", "b", "d"]);
    expect(moverEnLista(lista, "b", "bajar")).toEqual(["a", "c", "b", "d"]);
  });

  it("no mueve el primero hacia arriba ni el último hacia abajo", () => {
    expect(moverEnLista(lista, "a", "subir")).toEqual(lista);
    expect(moverEnLista(lista, "d", "bajar")).toEqual(lista);
  });

  it("un id que no existe no cambia nada y no modifica la lista original", () => {
    expect(moverEnLista(lista, "zzz", "subir")).toEqual(lista);
    moverEnLista(lista, "c", "subir");
    expect(lista).toEqual(["a", "b", "c", "d"]);
  });
});

describe("cambiosDeOrden", () => {
  it("solo incluye lo que cambió de lugar, numerado desde 1", () => {
    expect(cambiosDeOrden(["a", "b", "c", "d"], ["a", "c", "b", "d"])).toEqual([
      { id: "c", orden: 2 },
      { id: "b", orden: 3 },
    ]);
  });

  it("si no cambió nada, no hay cambios", () => {
    expect(cambiosDeOrden(["a", "b"], ["a", "b"])).toEqual([]);
  });
});
