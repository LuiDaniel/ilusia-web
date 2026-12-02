import { describe, expect, it } from "vitest";
import { enlaceSeguro, esEnlaceExterno } from "./enlaces";

describe("enlaceSeguro", () => {
  it("acepta rutas internas y https", () => {
    expect(enlaceSeguro("/?cat=pareja#detalles")).toBe("/?cat=pareja#detalles");
    expect(enlaceSeguro("/p/flores-amarillas")).toBe("/p/flores-amarillas");
    expect(enlaceSeguro("https://tiktok.com/@ilusia")).toBe("https://tiktok.com/@ilusia");
  });

  it("rechaza esquemas peligrosos y rutas hacia otros sitios", () => {
    expect(enlaceSeguro("javascript:alert(1)")).toBe("/");
    expect(enlaceSeguro("data:text/html,<script>")).toBe("/");
    expect(enlaceSeguro("http://sitio.com")).toBe("/");
    expect(enlaceSeguro("//sitio.com")).toBe("/");
    expect(enlaceSeguro("/\\sitio.com")).toBe("/");
    expect(enlaceSeguro("ilusia.pe")).toBe("/");
  });

  it("devuelve el respaldo cuando no hay enlace", () => {
    expect(enlaceSeguro(null)).toBe("/");
    expect(enlaceSeguro("   ", "/#detalles")).toBe("/#detalles");
  });

  it("distingue enlaces externos", () => {
    expect(esEnlaceExterno("https://tiktok.com")).toBe(true);
    expect(esEnlaceExterno("/p/x")).toBe(false);
  });
});
