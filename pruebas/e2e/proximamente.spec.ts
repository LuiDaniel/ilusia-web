import { expect, test } from "@playwright/test";

test("la página Próximamente muestra la marca", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Ilusia/);
  await expect(page.getByRole("img", { name: "Ilusia" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ilusión");
});

test("no se sale de la pantalla en celular", async ({ page }) => {
  await page.goto("/");
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  const visible = await page.evaluate(() => window.innerWidth);
  expect(ancho).toBeLessThanOrEqual(visible);
});
