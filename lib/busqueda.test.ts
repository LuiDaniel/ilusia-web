import { describe, expect, it } from "vitest";
import { patronLike } from "./busqueda";

describe("patronLike", () => {
  it("rodea el texto con comodines", () => {
    expect(patronLike("flores")).toBe("%flores%");
    expect(patronLike("  flores  ")).toBe("%flores%");
  });

  it("escapa los comodines para buscarlos literalmente", () => {
    expect(patronLike("100%")).toBe("%100\\%%");
    expect(patronLike("a_b")).toBe("%a\\_b%");
    expect(patronLike("a\\b")).toBe("%a\\\\b%");
  });

  it("limita el largo", () => {
    expect(patronLike("x".repeat(200)).length).toBe(82);
  });
});
