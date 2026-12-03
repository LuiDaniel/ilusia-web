import { type Browser, expect, type Page, test } from "@playwright/test";

/**
 * Plantillas de la fase 5 de punta a punta: pedido manual → editor → regalo abierto.
 * Corre con el panel (*.panel.spec.ts) porque crea los pedidos con el administrador de desarrollo.
 */
test.describe.configure({ mode: "serial" });

const unico = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Crea un pedido Básico a mano, confirma su pago y devuelve la ruta del editor. */
async function pedidoPagado(page: Page, producto: string): Promise<string> {
  await page.goto("/admin/pedidos/nuevo");
  await page.getByLabel("Producto").selectOption({ label: producto });
  await page.getByLabel("Plan").selectOption("basico");
  await page.getByLabel("Nombre del cliente").fill("Cliente E2E");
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

/** Publica desde el editor y devuelve la ruta del regalo. */
async function publicar(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  const enlace = page.getByText(/\/para\/[a-z0-9]{9}$/);
  await expect(enlace).toBeVisible();
  return new URL((await enlace.textContent()) as string).pathname;
}

/** Abre el regalo como quien lo recibe (sin las cookies del comprador). */
async function abrirRegalo(browser: Browser, ruta: string, { sinMovimiento = false } = {}) {
  const contexto = await browser.newContext(sinMovimiento ? { reducedMotion: "reduce" } : {});
  const pagina = await contexto.newPage();
  await pagina.goto(ruta);
  await pagina.getByRole("button", { name: /Toca para abrir/ }).click();
  return { contexto, pagina };
}

test("carta en sobre: se escribe sola y se puede ver completa", async ({ page, browser }) => {
  await page.goto(await pedidoPagado(page, "Carta en sobre"));
  await page.getByLabel("Tu carta").fill("Gracias por cada día, Ñandú 💌");
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("Despedida").selectOption("Con cariño");
  const ruta = await publicar(page);

  const { contexto, pagina } = await abrirRegalo(browser, ruta);
  // El botón para saltar la escritura existe mientras se escribe (una carta corta acaba pronto).
  const saltar = pagina.getByRole("button", { name: "Ver la carta completa" });
  await saltar.click({ timeout: 2000 }).catch(() => undefined);
  // Al terminar de escribirse, el botón se va y aparece la firma.
  await expect(saltar).toHaveCount(0, { timeout: 15_000 });
  await expect(pagina.getByText("Con cariño,")).toBeVisible();
  await expect(pagina.getByText("Leo", { exact: true })).toBeVisible();
  await expect(pagina.getByText("Gracias por cada día, Ñandú 💌").first()).toBeAttached();
  await contexto.close();
});

test("cofre secreto: la equivocada lo sacude y la correcta lo abre", async ({ page, browser }) => {
  await page.goto(await pedidoPagado(page, "Cofre secreto"));
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("La pregunta del cofre").fill("¿Cómo se llama nuestro gato?");
  await page.getByLabel("La respuesta correcta").fill("Michi");
  await page.getByLabel("Una respuesta equivocada").fill("Garfield");
  await page.getByLabel("Lo que hay dentro del cofre").fill("Te quiero mucho 💚");
  const ruta = await publicar(page);

  const { contexto, pagina } = await abrirRegalo(browser, ruta);
  await expect(pagina.getByText("¿Cómo se llama nuestro gato?")).toBeVisible();
  await pagina.getByRole("button", { name: "Garfield" }).click();
  await expect(pagina.getByText("¡Casi! Intenta otra vez.")).toBeVisible();
  await expect(pagina.getByRole("button", { name: /Garfield/ })).toBeDisabled();
  await pagina.getByRole("button", { name: "Michi" }).click();
  await expect(pagina.getByText("¡Lo abriste! 💚")).toBeVisible();
  await expect(pagina.getByText("Te quiero mucho 💚")).toBeVisible();
  await contexto.close();
});

test("invitación al cine: al aceptar, es una cita", async ({ page, browser }) => {
  await page.goto(await pedidoPagado(page, "Invitación al cine"));
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("Día de la cita").fill("2027-02-14");
  await page.getByLabel("Hora").fill("19:30");
  const ruta = await publicar(page);

  // Con movimiento reducido (el botón «Acepto» late sin parar y nunca queda «quieto»).
  const { contexto, pagina } = await abrirRegalo(browser, ruta, { sinMovimiento: true });
  await expect(pagina.getByText("Tú eliges la película")).toBeVisible();
  await pagina.getByRole("button", { name: /Acepto/ }).click();
  await expect(
    pagina.getByText("Nos vemos el 14 de febrero de 2027 a las 7:30 p. m."),
  ).toBeVisible();
  await contexto.close();
});

test("mesversario: cuenta los días desde la fecha elegida", async ({ page, browser }) => {
  await page.goto(await pedidoPagado(page, "Mesversario"));
  await page.getByLabel("¿De parte de quién?").fill("Leo");
  await page.getByLabel("¿Desde cuándo están juntos?").fill("2020-01-01");
  const ruta = await publicar(page);

  const { contexto, pagina } = await abrirRegalo(browser, ruta);
  await expect(pagina.getByText("días juntos")).toBeVisible();
  await expect(pagina.getByText("Juntos desde el 1 de enero de 2020")).toBeVisible();
  await contexto.close();
});
