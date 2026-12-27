import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Las mismas pruebas corren con los dos almacenes: KV (el de wrangler.jsonc) y R2.
const con = (name: string, extra: { r2Buckets?: string[] }) => ({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        ...extra,
        bindings: {
          CLAVE_PANEL: "clave-solo-para-pruebas",
          SECRETO_SESION: "secreto-solo-para-pruebas",
          MIGRACIONES: await readD1Migrations("./migrations"),
        },
      },
    })),
  ],
  test: { name, setupFiles: ["./test/preparar.ts"] },
});

export default defineConfig({ test: { projects: [con("kv", {}), con("r2", { r2Buckets: ["ARCHIVOS"] })] } });
