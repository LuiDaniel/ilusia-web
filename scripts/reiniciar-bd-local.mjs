// Borra la base de datos LOCAL de desarrollo (D1 simulada) y su caché local (KV simulado).
// Se usa antes de las pruebas E2E para que arranquen siempre desde los datos de la semilla.
// Solo toca `.wrangler/state/v3/d1` y `.wrangler/state/v3/kv`: nunca la base de preview ni
// la de producción. Después hay que correr `npm run db:migrar:local` y `npm run db:semilla:local`.
import { existsSync, rmSync } from "node:fs";

for (const carpeta of [".wrangler/state/v3/d1", ".wrangler/state/v3/kv"]) {
  if (existsSync(carpeta)) {
    rmSync(carpeta, { recursive: true, force: true });
    console.log(`Borrado ${carpeta}`);
  }
}
console.log("Base local reiniciada (solo datos de desarrollo).");
