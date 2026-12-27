// Crea .dev.vars con claves aleatorias para trabajar en local. No toca el archivo si ya existe.
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

const ruta = new URL("../.dev.vars", import.meta.url);
if (existsSync(ruta)) {
  console.log(".dev.vars ya existe; no se cambió.");
} else {
  const clave = () => randomBytes(24).toString("base64url");
  writeFileSync(ruta, `CLAVE_PANEL="${clave()}"\nSECRETO_SESION="${clave()}"\n`);
  console.log("Se creó .dev.vars. Ahí está la contraseña del panel para usar en local (CLAVE_PANEL).");
}
