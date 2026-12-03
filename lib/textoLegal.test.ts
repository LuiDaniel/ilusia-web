import { describe, expect, it } from "vitest";
import { leerTextoLegal } from "./textoLegal";

describe("leerTextoLegal", () => {
  it("arma subtítulos, párrafos y listas", () => {
    const texto = [
      "Primera línea",
      "sigue el párrafo.",
      "",
      "## Qué datos pedimos",
      "- Tu nombre.",
      "- Tu WhatsApp.",
      "Después de la lista.",
    ].join("\n");
    expect(leerTextoLegal(texto)).toEqual([
      { tipo: "parrafo", texto: "Primera línea sigue el párrafo." },
      { tipo: "titulo", texto: "Qué datos pedimos" },
      { tipo: "lista", items: ["Tu nombre.", "Tu WhatsApp."] },
      { tipo: "parrafo", texto: "Después de la lista." },
    ]);
  });

  it("acepta saltos de línea de Windows y líneas vacías de más", () => {
    expect(leerTextoLegal("\r\n\r\nHola\r\n\r\n\r\n## Fin\r\n")).toEqual([
      { tipo: "parrafo", texto: "Hola" },
      { tipo: "titulo", texto: "Fin" },
    ]);
  });

  it("no interpreta HTML: el texto queda tal cual", () => {
    expect(leerTextoLegal("<script>x</script>")).toEqual([
      { tipo: "parrafo", texto: "<script>x</script>" },
    ]);
  });
});
