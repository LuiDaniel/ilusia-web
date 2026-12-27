import { expect, it } from "vitest";
import { preparar } from "../public/js/carpeta.js";
import { leerFicha } from "../public/js/ficha.js";
import { entrar } from "./ayuda";

const archivo = (nombre: string) => new File(["x"], nombre);
const elegir = (...rutas: string[]) => rutas.map((ruta) => ({ ruta, archivo: archivo(ruta) }));
const COMPLETA = { nombre: " Nuestra canción ", direccion: "nuestra-cancion", descripcion: "Un disco que gira", categorias: ["musica", "Pareja", "Música"], precio: 25.9, orientacion: "horizontal" };

it("lee la ficha con los datos que espera el servidor", async () => {
  const { datos, errores } = leerFicha(JSON.stringify(COMPLETA));
  expect(errores).toEqual([]);
  expect(datos).toEqual({ nombre: "Nuestra canción", slug: "nuestra-cancion", descripcion: "Un disco que gira", categorias: ["Música", "Pareja"], precio: 2590, orientacion: "horizontal" });
  const { api } = await entrar();
  const r = await api("POST", "", datos);
  expect(r.estado).toBe(201);
  expect(r.datos).toMatchObject(datos);
});

it("dice qué corregir en la ficha", () => {
  expect(leerFicha("{ nombre: }").errores.join()).toMatch(/comas/);
  expect(leerFicha("[]").errores.join()).toMatch(/empezar con \{/);
  const casos: [object, RegExp][] = [
    [{ nombre: "" }, /vacío/], [{ nombre: "a".repeat(61) }, /hasta 60/], [{ direccion: "Mi Regalo" }, /minúsculas/], [{ descripcion: "a".repeat(301) }, /hasta 300/],
    [{ categorias: ["Romance"] }, /"Romance" no está/], [{ categorias: "Pareja" }, /lista/], [{ precio: "25" }, /sin comillas/], [{ precio: 1.234 }, /válido/], [{ precio: -1 }, /válido/],
    [{ orientacion: "acostado" }, /vertical/], [{ titulo: "x" }, /"titulo" no se usa/],
  ];
  for (const [ficha, error] of casos) expect(leerFicha(JSON.stringify(ficha)).errores.join(), JSON.stringify(ficha)).toMatch(error);
});

it("encuentra la ficha y la portada, y no las sube con la página", () => {
  const nombres = (r: ReturnType<typeof preparar>) => [r.archivos.map((a: { nombre: string }) => a.nombre), r.omitidos, r.ficha?.name, r.portada?.name];
  expect(nombres(preparar(elegir("regalo/ficha.json", "regalo/notas.md", "regalo/portada.jpg", "regalo/pagina/index.html", "regalo/pagina/js/main.js"), [])))
    .toEqual([["index.html", "js/main.js"], [], "regalo/ficha.json", "regalo/portada.jpg"]);
  expect(nombres(preparar(elegir("regalo/index.html", "regalo/ficha.json", "regalo/leer.md"), []))).toEqual([["index.html"], ["leer.md"], "regalo/ficha.json", undefined]);
  expect(nombres(preparar(elegir("ficha.json"), ["index.html"]))).toEqual([[], [], "ficha.json", undefined]);
  expect(() => preparar(elegir("todos/a/pagina/index.html", "todos/b/pagina/index.html"), [])).toThrow(/más de un regalo/);
});
