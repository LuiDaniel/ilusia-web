import { type Browser, expect, type Page, test } from "@playwright/test";

/**
 * Flujo 3 (docs/calidad-y-seguridad.md §11.3): regalo Plus con pregunta secreta — respuesta
 * incorrecta, correcta y bloqueo tras varios intentos. De paso prueba fotos y música.
 * Corre con el panel (*.panel.spec.ts): crea el pedido a mano con el administrador de desarrollo.
 */
test.describe.configure({ mode: "serial" });

const unico = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Crea un pedido Plus a mano, confirma su pago y devuelve la ruta del editor. */
async function pedidoPlusPagado(page: Page): Promise<string> {
  await page.goto("/admin/pedidos/nuevo");
  await page.getByLabel("Producto").selectOption({ label: "Flores amarillas" });
  await page.getByLabel("Plan").selectOption("plus");
  await page.getByLabel("Nombre del cliente").fill("Cliente Plus");
  await page
    .getByLabel(/WhatsApp/)
    .fill(`9${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`);
  await page.getByLabel("¿Para quién es? (opcional)").fill("Luz");
  await page.getByRole("button", { name: "Crear pedido" }).click();
  await page.getByLabel("N.º de operación").fill(`E2E${unico()}`.toUpperCase());
  await page.getByRole("button", { name: "Confirmar pago" }).click();
  const enlace = page.getByText(/\/editar\/[A-Za-z0-9_-]{40}$/);
  await expect(enlace).toBeVisible();
  return new URL((await enlace.textContent()) as string).pathname;
}

/** Sube una foto generada en el navegador (3000 × 2000) por el campo de archivo real. */
async function subirFoto(page: Page) {
  await page.evaluate(async () => {
    const lienzo = document.createElement("canvas");
    lienzo.width = 3000;
    lienzo.height = 2000;
    const contexto = lienzo.getContext("2d") as CanvasRenderingContext2D;
    contexto.fillStyle = "#f7c873";
    contexto.fillRect(0, 0, 3000, 2000);
    const blob = await new Promise<Blob>((r) => lienzo.toBlob((b) => r(b as Blob), "image/jpeg"));
    const transferencia = new DataTransfer();
    transferencia.items.add(new File([blob], "foto.jpg", { type: "image/jpeg" }));
    const entrada = document.getElementById("subir-fotos") as HTMLInputElement;
    entrada.files = transferencia.files;
    entrada.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

async function nuevaVisita(browser: Browser) {
  const contexto = await browser.newContext();
  return { contexto, pagina: await contexto.newPage() };
}

let rutaRegalo = "";

test("flujo 3: regalo Plus con fotos, música y pregunta secreta", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const rutaEditor = await pedidoPlusPagado(page);

  await page.goto(rutaEditor);
  await expect(page.getByRole("heading", { name: "Extras del plan Plus" })).toBeVisible();
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("Tu mensaje").fill("Gracias por cada día.");

  // Foto: se achica en el navegador y se ve en la vista previa.
  await subirFoto(page);
  await expect(page.getByText("Fotos (1 de 5)")).toBeVisible({ timeout: 15_000 });
  const vista = page.getByRole("region", { name: "Vista previa" });
  await expect(vista.getByRole("img", { name: "Foto 1" })).toBeVisible();

  // Pregunta sin respuesta: error junto al campo.
  await page.getByLabel("Pregunta", { exact: true }).fill("¿Cómo se llama nuestro gato?");
  await page.getByLabel("Música (opcional)").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.getByRole("button", { name: "Guardar extras" }).click();
  await expect(page.getByText("Escribe la respuesta.")).toBeVisible();
  await page.getByLabel("Respuesta").fill("Michi Ñoño");
  await page.getByRole("button", { name: "Guardar extras" }).click();
  await expect(page.getByText("Guardado.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Respuesta")).toHaveAttribute("placeholder", /Ya hay una guardada/);

  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  const enlace = page.getByText(/\/para\/[a-z0-9]{9}$/);
  await expect(enlace).toBeVisible();
  rutaRegalo = new URL((await enlace.textContent()) as string).pathname;

  // Quien recibe: la pregunta va antes que todo; el regalo no está en la página.
  const { contexto, pagina } = await nuevaVisita(browser);
  await pagina.goto(rutaRegalo);
  await expect(pagina.getByLabel("¿Cómo se llama nuestro gato?")).toBeVisible();
  await expect(pagina.getByText("Gracias por cada día.")).toHaveCount(0);
  expect(await pagina.content()).not.toContain("/api/fotos/");

  await pagina.getByLabel("¿Cómo se llama nuestro gato?").fill("Garfield");
  await pagina.getByRole("button", { name: "Abrir" }).click();
  // Por texto: Next.js tiene su propio role="alert" (el anunciador de rutas).
  await expect(pagina.getByText(/Esa no es la respuesta/)).toBeVisible();

  // Correcta aunque se escriba distinto (mayúsculas, tildes, signos).
  await pagina.getByLabel("¿Cómo se llama nuestro gato?").fill("  michi ñoño!! ");
  await pagina.getByRole("button", { name: "Abrir" }).click();
  await pagina.getByRole("button", { name: /Toca para abrir/ }).click();
  await expect(pagina.getByText("Para Luz")).toBeVisible();
  await expect(pagina.getByRole("img", { name: "Foto 1" })).toBeVisible();
  await expect(pagina.locator('iframe[src*="youtube-nocookie.com/embed/dQw4w9WgXcQ"]')).toHaveCount(
    1,
  );

  // La foto no se entrega sin su firma.
  const src = (await pagina.getByRole("img", { name: "Foto 1" }).getAttribute("src")) as string;
  expect((await pagina.request.get(src)).status()).toBe(200);
  expect((await pagina.request.get(src.split("?")[0] as string)).status()).toBe(404);
  await contexto.close();
});

test("flujo 3: tras varios intentos fallidos, pide esperar", async ({ browser }) => {
  expect(rutaRegalo).not.toBe("");
  const { contexto, pagina } = await nuevaVisita(browser);
  await pagina.goto(rutaRegalo);
  const campo = pagina.getByLabel("¿Cómo se llama nuestro gato?");
  await expect(async () => {
    await campo.fill(`intento ${unico()}`);
    await pagina.getByRole("button", { name: "Abrir" }).click();
    await expect(pagina.getByText(/Demasiados intentos/)).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  // Bloqueado, ni la respuesta correcta entra.
  await campo.fill("michi ñoño");
  await pagina.getByRole("button", { name: "Abrir" }).click();
  await expect(pagina.getByText(/Demasiados intentos/)).toBeVisible();
  await contexto.close();
});
