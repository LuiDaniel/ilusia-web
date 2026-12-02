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
    // Tienda pública: celular y escritorio, en paralelo.
    { name: "celular", testIgnore: /panel\.spec/, use: { ...devices["Pixel 7"] } },
    { name: "escritorio", testIgnore: /panel\.spec/, use: { ...devices["Desktop Chrome"] } },
    // Panel de administrador: corre DESPUÉS de la tienda y de a una prueba a la vez, porque
    // cambia datos que la tienda muestra (productos, anuncios, textos).
    {
      name: "panel",
      testMatch: /panel\.spec/,
      dependencies: ["celular", "escritorio"],
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: urlRemota
    ? undefined
    : {
        // Prepara la base local (migraciones + datos de la maqueta) y levanta el Worker real.
        command: "npm run entorno:local && npm run db:reiniciar:local && npm run preview",
        url: urlLocal,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
