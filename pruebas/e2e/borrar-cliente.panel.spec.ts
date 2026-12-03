import { expect, test } from "@playwright/test";

/**
 * Derecho de cancelación (Ley 29733): el dueño borra los datos personales de un cliente desde
 * Clientes. El pedido queda (anonimizado), el regalo deja de verse y los links dejan de servir.
 * Corre con el panel (*.panel.spec.ts): el administrador de desarrollo es el dueño.
 */
test("borrar los datos de un cliente anonimiza su pedido y apaga su regalo", async ({
  page,
  browser,
}) => {
  const whatsapp = `9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`;
  const nombre = `Rosa Borrable ${Date.now().toString(36)}`;

  // Un pedido pagado y un regalo publicado.
  await page.goto("/admin/pedidos/nuevo");
  await page.getByLabel("Producto").selectOption({ label: "Flores amarillas" });
  await page.getByLabel("Plan").selectOption("basico");
  await page.getByLabel("Nombre del cliente").fill(nombre);
  await page.getByLabel(/WhatsApp/).fill(whatsapp);
  await page.getByLabel("¿Para quién es? (opcional)").fill("Luz");
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await page.getByLabel("N.º de operación").fill(`BORRAR${Date.now().toString(36)}`.toUpperCase());
  await page.getByRole("button", { name: "Confirmar pago" }).click();
  const enlaceEditor = page.getByText(/\/editar\/[A-Za-z0-9_-]{40}$/);
  await expect(enlaceEditor).toBeVisible();
  const rutaEditor = new URL((await enlaceEditor.textContent()) as string).pathname;

  await page.goto(rutaEditor);
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("Tu mensaje").fill("Un mensaje muy personal.");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  const enlaceRegalo = page.getByText(/\/para\/[a-z0-9]{9}$/);
  await expect(enlaceRegalo).toBeVisible();
  const rutaRegalo = new URL((await enlaceRegalo.textContent()) as string).pathname;

  // Borrar sus datos desde Clientes (con confirmación).
  await page.goto(`/admin/clientes?q=${whatsapp}`);
  const fila = page.getByRole("row", { name: new RegExp(nombre) });
  await fila.getByRole("button", { name: "Borrar datos" }).click();
  const dialogo = page.getByRole("dialog", { name: `¿Borrar los datos de ${nombre}?` });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole("button", { name: "Sí, borrar sus datos" }).click();
  await expect(
    page.getByText(
      "Datos del cliente borrados: 1 pedido anonimizado, 1 regalo despublicado, 0 fotos borradas.",
    ),
  ).toBeVisible();

  // Ya no aparece por su nombre ni por su número.
  await page.goto(`/admin/clientes?q=${whatsapp}`);
  await expect(page.getByText("Ningún cliente coincide")).toBeVisible();
  await page.goto(`/admin/clientes?q=${encodeURIComponent(nombre)}`);
  await expect(page.getByText("Ningún cliente coincide")).toBeVisible();

  // El regalo y el editor dejan de funcionar.
  const contexto = await browser.newContext();
  const visita = await contexto.newPage();
  await visita.goto(rutaRegalo);
  await expect(
    visita.getByRole("heading", { name: "Este regalo ya no está disponible" }),
  ).toBeVisible();
  await expect(visita.getByText("Un mensaje muy personal.")).toHaveCount(0);
  await visita.goto(rutaEditor);
  await expect(visita.getByRole("heading", { name: "Este link no funciona" })).toBeVisible();
  await contexto.close();
});
