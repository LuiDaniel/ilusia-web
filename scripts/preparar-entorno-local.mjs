// Crea `.dev.vars` a partir de `.dev.vars.example` si todavía no existe.
// Sin este archivo el panel de administrador no se puede abrir en local (ver docs/infraestructura.md §10.2).
// Es seguro repetirlo: nunca pisa un `.dev.vars` que ya tengas.
import { copyFileSync, existsSync } from "node:fs";

if (existsSync(".dev.vars")) {
  console.log(".dev.vars ya existe: no se toca.");
} else {
  copyFileSync(".dev.vars.example", ".dev.vars");
  console.log("Creado .dev.vars desde .dev.vars.example (solo valores de desarrollo local).");
}
