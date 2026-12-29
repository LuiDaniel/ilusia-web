import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          CLAVE_PANEL: "clave-solo-para-pruebas",
          SECRETO_SESION: "secreto-solo-para-pruebas",
          MP_TOKEN: "token-solo-para-pruebas",
          MP_FIRMA: "firma-solo-para-pruebas",
          TELEGRAM_TOKEN: "bot-solo-para-pruebas",
          MIGRACIONES: await readD1Migrations("./migrations"),
        },
      },
    })),
  ],
  test: { setupFiles: ["./test/preparar.ts"] },
});
