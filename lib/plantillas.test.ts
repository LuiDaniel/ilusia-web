import { describe, expect, it } from "vitest";
import {
  type ConfigPlantilla,
  datosGuardados,
  datosIniciales,
  esquemaDatosPlantilla,
  fechaLarga,
  horaLegible,
  valorParaMostrar,
} from "./plantillas";

const config: ConfigPlantilla = {
  slug: "prueba",
  nombre: "Prueba",
  tipo: "ligera",
  campos: [
    { clave: "para", tipo: "texto", etiqueta: "¿Para quién es?", max: 30, requerido: true },
    { clave: "mensaje", tipo: "texto_largo", etiqueta: "Tu mensaje", max: 50 },
    { clave: "fecha", tipo: "fecha", etiqueta: "Fecha" },
    { clave: "hora", tipo: "hora", etiqueta: "Hora" },
    { clave: "edad", tipo: "numero", etiqueta: "Edad", min: 1, max: 120 },
    { clave: "color", tipo: "opcion", etiqueta: "Color", opciones: ["amarillo", "rojo"] },
  ],
  demo: { para: "Ana", mensaje: "Hola" },
};

const publicar = esquemaDatosPlantilla(config, { exigirRequeridos: true });
const borrador = esquemaDatosPlantilla(config, { exigirRequeridos: false });

describe("esquemaDatosPlantilla", () => {
  it("acepta datos válidos, recorta espacios y descarta claves que no son de la plantilla", () => {
    const r = publicar.parse({ para: "  Ana ", fecha: "2024-09-21", intruso: "<script>" });
    expect(r).toEqual({
      para: "Ana",
      mensaje: "",
      fecha: "2024-09-21",
      hora: "",
      edad: "",
      color: "",
    });
  });

  it("al publicar exige los requeridos; en borrador no", () => {
    expect(publicar.safeParse({ para: "" }).success).toBe(false);
    expect(borrador.safeParse({ para: "" }).success).toBe(true);
  });

  it("respeta el máximo de caracteres aunque sea borrador", () => {
    expect(borrador.safeParse({ mensaje: "x".repeat(51) }).success).toBe(false);
  });

  it("valida fecha, hora, número y opciones", () => {
    expect(borrador.safeParse({ fecha: "21/09/2024" }).success).toBe(false);
    expect(borrador.safeParse({ hora: "25:00" }).success).toBe(false);
    expect(borrador.safeParse({ hora: "20:30" }).success).toBe(true);
    expect(borrador.safeParse({ edad: "200" }).success).toBe(false);
    expect(borrador.safeParse({ edad: "abc" }).success).toBe(false);
    expect(borrador.safeParse({ color: "verde" }).success).toBe(false);
    expect(borrador.safeParse({ color: "rojo" }).success).toBe(true);
  });

  it("emojis, tildes y ñ cuentan como texto normal", () => {
    expect(publicar.parse({ para: "Íñigo 💛" }).para).toBe("Íñigo 💛");
  });
});

describe("datosGuardados y valorParaMostrar", () => {
  it("lee solo los campos de texto de la plantilla", () => {
    expect(datosGuardados(config, { para: "Ana", edad: 5, otro: "x" })).toEqual({
      para: "Ana",
      mensaje: "",
      fecha: "",
      hora: "",
      edad: "",
      color: "",
    });
    expect(datosGuardados(config, null).para).toBe("");
  });

  it("en demo y editor usa el ejemplo si está vacío; en el regalo real nunca", () => {
    expect(valorParaMostrar({ para: "" }, config, "para", "editor")).toBe("Ana");
    expect(valorParaMostrar({ para: "" }, config, "para", "regalo")).toBe("");
    expect(valorParaMostrar({ para: "Luz" }, config, "para", "demo")).toBe("Luz");
  });

  it("en el editor, un campo opcional vacío se ve vacío (como saldrá en el regalo)", () => {
    expect(valorParaMostrar({ mensaje: "" }, config, "mensaje", "editor")).toBe("");
    expect(valorParaMostrar({ mensaje: "" }, config, "mensaje", "demo")).toBe("Hola");
  });
});

describe("fechaLarga", () => {
  it("escribe la fecha como en Perú, sin correrse de día", () => {
    expect(fechaLarga("2024-09-21")).toBe("21 de setiembre de 2024");
    expect(fechaLarga("2027-02-01")).toBe("1 de febrero de 2027");
    expect(fechaLarga("2024-13-01")).toBe("");
    expect(fechaLarga("")).toBe("");
  });
});

describe("datosIniciales", () => {
  it("una opción obligatoria vacía arranca en la primera; lo escrito se respeta", () => {
    const conOpcion: ConfigPlantilla = {
      ...config,
      campos: [
        { clave: "pregunta", tipo: "opcion", etiqueta: "P", opciones: ["a", "b"], requerido: true },
      ],
    };
    expect(datosIniciales(conOpcion, { pregunta: "" }).pregunta).toBe("a");
    expect(datosIniciales(conOpcion, { pregunta: "b" }).pregunta).toBe("b");
    expect(datosIniciales(config, { color: "" }).color).toBe("");
  });
});

describe("horaLegible", () => {
  it("escribe la hora con a. m. y p. m.", () => {
    expect(horaLegible("20:30")).toBe("8:30 p. m.");
    expect(horaLegible("00:05")).toBe("12:05 a. m.");
    expect(horaLegible("12:00")).toBe("12:00 p. m.");
    expect(horaLegible("09:15")).toBe("9:15 a. m.");
    expect(horaLegible("")).toBe("");
    expect(horaLegible("25:00")).toBe("");
  });
});
