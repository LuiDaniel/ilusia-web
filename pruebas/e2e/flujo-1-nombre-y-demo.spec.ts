import { expect, test } from "@playwright/test";

/**
 * Flujo 1 (docs/calidad-y-seguridad.md §11.3): escribir un nombre en el hero → aparece en el
 * catálogo → abrir una demo → "Lo quiero".
 */
test("el nombre escrito aparece en el catálogo y en el visor, y 'Lo quiero' lo lleva a WhatsApp", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("ilusión");

  await page.locator("#nombre-hero").fill("Lucía");

  // Aparece en las tarjetas del catálogo (la mini demo de flores dice "Para Lucía").
  const flores = page.locator("article.producto", { hasText: "Flores amarillas" });
  await expect(flores.getByText("Lucía")).toBeVisible();

  // El otro campo (llamado final) queda sincronizado.
  await expect(page.locator("#nombre-final")).toHaveValue("Lucía");

  // Abrir la demo en el visor.
  await page.getByRole("button", { name: "Ver demo de Flores amarillas" }).click();
  const visor = page.getByRole("dialog");
  await expect(visor).toBeVisible();
  await expect(visor.getByRole("heading", { name: "Flores amarillas" })).toBeVisible();
  await expect(visor.getByText("Lucía")).toBeVisible();

  // "Lo quiero" abre WhatsApp con el producto y el nombre.
  const loQuiero = visor.getByRole("link", { name: "Lo quiero" });
  const href = await loQuiero.getAttribute("href");
  expect(href).toContain("https://wa.me/");
  expect(decodeURIComponent(href ?? "")).toContain(
    'quiero el detalle "Flores amarillas" para Lucía',
  );

  // Esc cierra el visor.
  await page.keyboard.press("Escape");
  await expect(visor).toBeHidden();
});

test("el nombre se recuerda al recargar la página", async ({ page }) => {
  await page.goto("/");
  await page.locator("#nombre-hero").fill("Valeria");
  await page.reload();
  await expect(page.locator("#nombre-hero")).toHaveValue("Valeria");
});

test("los chips filtran el catálogo por ocasión", async ({ page }) => {
  await page.goto("/");
  const tarjetas = page.locator("article.producto");
  await expect(tarjetas.filter({ visible: true })).toHaveCount(8);

  await page.getByRole("button", { name: "Cumpleaños", exact: true }).click();
  await expect(tarjetas.filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Cumpleaños", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "Todos" }).click();
  await expect(tarjetas.filter({ visible: true })).toHaveCount(8);
});

test("?cat= preselecciona la categoría", async ({ page }) => {
  await page.goto("/?cat=familia");
  await expect(page.getByRole("button", { name: "Mamá y papá" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("muestra los precios 'desde' y los planes salen de la base de datos", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.locator("article.producto", { hasText: "Mesversario" }).getByText("S/ 15"),
  ).toBeVisible();
  const planes = page.locator("article.plan");
  await expect(planes).toHaveCount(3);
  await expect(planes.nth(0)).toContainText("S/ 12");
  await expect(planes.nth(1)).toContainText("S/ 25");
  await expect(planes.nth(1)).toContainText("Recomendado");
  await expect(planes.nth(2)).toContainText("S/ 80");
});

test("no inventa testimonios, cifras ni insignias 'Más pedido'", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Más pedido")).toHaveCount(0);
  await expect(page.getByText(/regalos abiertos/i)).toHaveCount(0);
});
