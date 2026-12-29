// Guarda en .dev.vars la clave de PRUEBA de Mercado Pago, sin mostrarla. Solo sirve en esta computadora: no cambia la tienda real.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ruta = new URL("../.dev.vars", import.meta.url);

function pedirOculto(pregunta) {
  process.stdout.write(pregunta);
  const { stdin } = process;
  stdin.setEncoding("utf8");
  if (stdin.isTTY) stdin.setRawMode(true); // así lo que se pega no aparece en la pantalla
  return new Promise((listo) => {
    let texto = "";
    const terminar = () => { if (stdin.isTTY) stdin.setRawMode(false); stdin.pause(); process.stdout.write("\n"); listo(texto.replace(/\x1b\[20[01]~/g, "").trim()); };
    stdin.on("data", (trozo) => {
      for (const letra of trozo) {
        if (letra === "\r" || letra === "\n") return terminar();
        if (letra === "\u0003") { process.stdout.write("\nCancelado.\n"); process.exit(1); }
        texto = letra === "\b" || letra === "\x7f" ? texto.slice(0, -1) : texto + letra;
      }
    });
    stdin.on("end", terminar);
  });
}

const clave = await pedirOculto("Pega el Access Token de PRUEBA y pulsa Enter (no se verá nada): ");
if (!/^(APP_USR|TEST)-[\w-]{20,}$/.test(clave)) {
  console.log("Eso no parece un Access Token: debe empezar con APP_USR- o TEST-. No se guardó nada.");
  process.exit(1);
}
const previo = existsSync(ruta) ? readFileSync(ruta, "utf8").split(/\r?\n/).filter((l) => l && !/^MP_(TOKEN|FIRMA)=/.test(l)) : [];
// En local no llegan los avisos de Mercado Pago, así que la firma puede ser cualquiera.
writeFileSync(ruta, [...previo, `MP_TOKEN="${clave}"`, `MP_FIRMA="${randomBytes(24).toString("base64url")}"`, ""].join("\n"));
console.log("Listo: la clave de prueba quedó guardada solo en esta computadora.");
