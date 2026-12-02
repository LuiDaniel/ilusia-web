import { describe, expect, it } from "vitest";
import {
  ALFABETO_CODIGO,
  esCodigoRegaloValido,
  esTokenValido,
  generarCodigoRegalo,
  generarToken,
  LARGO_CODIGO_REGALO,
  LARGO_TOKEN,
} from "./codigos";

describe("códigos de regalo", () => {
  it("tienen el largo fijo y solo letras sin ambigüedad", () => {
    for (let i = 0; i < 200; i++) {
      const codigo = generarCodigoRegalo();
      expect(codigo).toHaveLength(LARGO_CODIGO_REGALO);
      expect(esCodigoRegaloValido(codigo)).toBe(true);
      expect(codigo).not.toMatch(/[01ilo]/);
    }
  });

  it("no se repiten", () => {
    const vistos = new Set(Array.from({ length: 2000 }, generarCodigoRegalo));
    expect(vistos.size).toBe(2000);
  });

  it("usan todo el alfabeto", () => {
    const letras = new Set(Array.from({ length: 500 }, generarCodigoRegalo).join(""));
    expect(letras.size).toBe(ALFABETO_CODIGO.length);
  });

  it("rechaza códigos con otro largo o letras ambiguas", () => {
    expect(esCodigoRegaloValido("k7x2mq9fz")).toBe(true);
    expect(esCodigoRegaloValido("k7x2mq9f")).toBe(false);
    expect(esCodigoRegaloValido("k7x2mq9fo")).toBe(false);
    expect(esCodigoRegaloValido("K7X2MQ9FZ")).toBe(false);
    expect(esCodigoRegaloValido("../../etc")).toBe(false);
  });
});

describe("tokens", () => {
  it("tienen 40 caracteres seguros para una URL y no se repiten", () => {
    const tokens = Array.from({ length: 500 }, generarToken);
    for (const token of tokens) {
      expect(token).toHaveLength(LARGO_TOKEN);
      expect(esTokenValido(token)).toBe(true);
    }
    expect(new Set(tokens).size).toBe(500);
  });

  it("rechaza tokens cortos o con caracteres raros", () => {
    expect(esTokenValido("abc")).toBe(false);
    expect(esTokenValido(`${"a".repeat(39)}/`)).toBe(false);
  });
});
