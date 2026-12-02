import { defineConfig, devices } from "@playwright/test";

// Si se define URL_PRUEBAS (por ejemplo la URL de preview) se prueba contra ese sitio.
// Si no, se levanta el Worker local con `npm run preview` (puerto 8787 de wrangler).
const urlRemota = process.env.URL_PRUEBAS;
const urlLocal = "http://localhost:8787";

export default defineConfig({
  testDir: "./pruebas/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: urlRemota ?? urlLocal,
    trace: "on-first-retry",
    locale: "es-PE",
    timezoneId: "America/Lima",
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: urlRemota
    ? undefined
    : {
        // Prepara la base local (migraciones + datos de la maqueta) y levanta el Worker real.
        command:
          "npm run entorno:local && npm run db:migrar:local && npm run db:semilla:local && npm run preview",
        url: urlLocal,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
