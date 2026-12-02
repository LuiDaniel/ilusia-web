import { defineConfig } from "drizzle-kit";

// Solo se usa para generar migraciones (npm run db:generar).
// Se aplican con wrangler (npm run db:migrar:*), por eso no hace falta "driver" ni credenciales.
export default defineConfig({
  dialect: "sqlite",
  schema: "./db/esquema/index.ts",
  out: "./db/migraciones",
});
