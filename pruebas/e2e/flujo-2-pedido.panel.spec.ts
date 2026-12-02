import { expect, test } from "@playwright/test";

/**
 * Flujo 2 (docs/calidad-y-seguridad.md §11.3): pedido → pantalla de pago → (admin) confirmar
 * pago → link de edición → personalizar → publicar → abrir el regalo.
 * Corre con el panel (archivo *.panel.spec.ts): usa el administrador de desarrollo y Turnstile
 * con las claves de prueba de Cloudflare (siempre aprueban), por eso necesita internet.
 */
test.describe.configure({ mode: "serial" });

const unico = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

test("flujo 2: pedir, confirmar el pago, personalizar, publicar y abrir el regalo", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const para = `Ana${unico().slice(-4)}`;
  const whatsapp = `9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;

  // 1. Pedido desde la ficha.
  await page.goto("/p/flores-amarillas");
  await page.getByRole("button", { name: "Pedir mi detalle" }).click();
  const dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Tu nombre").fill("Comprador de prueba");
  await dialogo.getByLabel("Tu WhatsApp").fill(whatsapp);
  await dialogo.getByLabel("¿Para quién es? (opcional)").fill(para);
  // Turnstile de prueba: espera a que deje su respuesta en el formulario.
  await expect(dialogo.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
    timeout: 30_000,
  });
  await dialogo.getByRole("button", { name: "Continuar al pago" }).click();

  // 2. Pantalla de pago.
  await expect(page).toHaveURL(/\/pedido\/ILU-\d{4,}\?t=/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Paga");
  const numero = (await page.getByText(/^Pedido ILU-\d+/).textContent())?.replace("Pedido ", "");
  expect(numero).toMatch(/^ILU-\d+$/);

  // 3. El administrador confirma el pago y obtiene el link de edición.
  await page.goto(`/admin/pedidos?q=${numero}`);
  await page.getByRole("link", { name: numero as string }).click();
  await page.getByLabel("N.º de operación").fill(`E2E${unico()}`.toUpperCase());
  await page.getByRole("button", { name: "Confirmar pago" }).click();
  const enlaceEdicion = page.getByText(/\/editar\/[A-Za-z0-9_-]{40}$/);
  await expect(enlaceEdicion).toBeVisible();
  const urlEdicion = new URL((await enlaceEdicion.textContent()) as string);

  // 4. El comprador personaliza: publicar sin completar muestra qué falta.
  await page.goto(urlEdicion.pathname);
  await expect(page.getByRole("heading", { name: "Personaliza tu detalle" })).toBeVisible();
  await expect(page.getByLabel("¿Para quién es?")).toHaveValue(para);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText("Completa «¿De parte de quién?».")).toBeVisible();

  await page.getByLabel("¿De parte de quién?").fill("Luis");
  await page.getByLabel("Tu mensaje").fill("Cada día contigo florece algo nuevo.");
  // La vista previa muestra lo escrito al instante.
  await expect(
    page.getByRole("region", { name: "Vista previa" }).getByText("Con cariño, Luis"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Tu regalo está listo/ })).toBeVisible();
  const enlaceRegalo = page.getByText(/\/para\/[a-z0-9]{9}$/);
  const urlRegalo = new URL((await enlaceRegalo.textContent()) as string);
  await expect(page.getByRole("link", { name: "Compartir por WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=/,
  );

  // 5. Quien recibe el regalo lo abre.
  await page.goto(urlRegalo.pathname);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByRole("button", { name: /Toca para abrir/ }).click();
  await expect(page.getByText(`Para ${para}`)).toBeVisible();
  await expect(page.getByText("Cada día contigo florece algo nuevo.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Crea el tuyo" })).toBeVisible();

  // 6. El comprador ve que fue abierto; el pedido quedó publicado.
  await page.goto(urlEdicion.pathname);
  await expect(page.getByText(/Tu regalo fue abierto 1 vez/)).toBeVisible();
  await page.goto(`/admin/pedidos?q=${numero}`);
  await expect(page.getByRole("row", { name: new RegExp(numero as string) })).toContainText(
    "Publicado",
  );
});

test("un regalo o un link de edición que no existen no revelan nada", async ({ page }) => {
  await page.goto("/para/zzzzzzzzz");
  await expect(page.getByRole("heading", { name: "Este regalo no existe" })).toBeVisible();
  await page.goto(`/editar/${"a".repeat(40)}`);
  await expect(page.getByRole("heading", { name: "Este link no funciona" })).toBeVisible();
});
