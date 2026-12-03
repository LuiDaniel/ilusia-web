import { expect, test } from "@playwright/test";

test.describe("ficha de producto", () => {
  test("muestra el producto, sus planes y el enlace de pedido por WhatsApp", async ({ page }) => {
    await page.goto("/p/flores-amarillas");
    await expect(page).toHaveTitle(/Flores amarillas/);
    await expect(page.getByRole("heading", { level: 1, name: "Flores amarillas" })).toBeVisible();

    // Plus viene preseleccionado (es el recomendado) y se puede cambiar a Básico.
    await expect(page.getByRole("radio", { name: /^Plus/ })).toBeChecked();
    await page.getByRole("radio", { name: /^Básico/ }).check();

    await page.locator("#nombre-ficha").fill("Camila");
    const pedir = page.getByRole("link", { name: "Pedir por WhatsApp" });
    const mensaje = decodeURIComponent((await pedir.getAttribute("href")) ?? "");
    expect(mensaje).toContain('"Flores amarillas" (plan Básico) para Camila');
  });

  test("sugiere otros detalles de la misma categoría", async ({ page }) => {
    await page.goto("/p/flores-amarillas");
    const relacionados = page.locator("section.ficha__relacionados article.producto");
    await expect(relacionados).toHaveCount(3);
    await expect(page.locator("section.ficha__relacionados")).not.toContainText("Flores amarillas");
  });

  test("un producto que no existe da 404", async ({ page }) => {
    const respuesta = await page.goto("/p/no-existe");
    expect(respuesta?.status()).toBe(404);
  });

  test("la demo a pantalla completa tiene marca de agua y no se indexa", async ({ page }) => {
    await page.goto("/demo/cofre-secreto");
    await expect(page.getByText("Vista previa", { exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test.describe("SEO", () => {
  test("la portada tiene título, descripción y Open Graph", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Ilusia · Detalles digitales personalizados/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Hecho en Perú/,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", "es-PE");
  });

  test("el sitemap lista la portada y las fichas", async ({ request }) => {
    const respuesta = await request.get("/sitemap.xml");
    expect(respuesta.status()).toBe(200);
    const xml = await respuesta.text();
    expect(xml).toContain("/p/flores-amarillas");
    expect(xml).toContain("/p/cofre-secreto");
    expect(xml).toContain("/legal/privacidad");
  });

  test("robots.txt oculta lo privado", async ({ request }) => {
    const texto = await (await request.get("/robots.txt")).text();
    for (const ruta of ["/para", "/editar", "/pedido", "/admin", "/api"]) {
      expect(texto).toContain(`Disallow: ${ruta}`);
    }
    expect(texto).toContain("Sitemap:");
  });
});

test.describe("API de eventos", () => {
  test("rechaza peticiones de otro origen", async ({ request }) => {
    const respuesta = await request.post("/api/eventos", {
      headers: { origin: "https://sitio-malo.example" },
      data: { tipo: "vio_demo", producto: "flores-amarillas", sesion: "abcdef12-3456" },
    });
    expect(respuesta.status()).toBe(403);
  });

  test("rechaza eventos con formato inválido y tipos que solo registra el servidor", async ({
    request,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? "http://localhost:8787").origin;
    const invalido = await request.post("/api/eventos", {
      headers: { origin },
      data: { tipo: "pidio", sesion: "abcdef12-3456" },
    });
    expect(invalido.status()).toBe(400);
  });

  test("acepta un evento válido del mismo sitio", async ({ request, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:8787").origin;
    const respuesta = await request.post("/api/eventos", {
      headers: { origin },
      data: { tipo: "vio_demo", producto: "flores-amarillas", sesion: "abcdef12-3456" },
    });
    expect(respuesta.status()).toBe(204);
  });

  test("no permite GET", async ({ request }) => {
    expect((await request.get("/api/eventos")).status()).toBe(405);
  });
});

test.describe("Páginas legales", () => {
  test("el pie enlaza privacidad, términos y reembolsos, y cada una se lee", async ({ page }) => {
    await page.goto("/");
    const pie = page.getByRole("contentinfo");
    for (const [enlace, titulo] of [
      ["Privacidad", "Política de privacidad"],
      ["Términos", "Términos y condiciones"],
      ["Reembolsos", "Política de reembolsos"],
    ] as const) {
      await pie.getByRole("link", { name: enlace, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
      await expect(page.getByText(/Última actualización:/)).toBeVisible();
      await expect(page.getByRole("link", { name: "Escríbenos por WhatsApp" })).toBeVisible();
    }
  });

  test("una página legal que no existe da 404", async ({ request }) => {
    expect((await request.get("/legal/otra-cosa")).status()).toBe(404);
  });
});

test("la portada no se desborda de lado en celular", async ({ page }) => {
  await page.goto("/");
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  const visible = await page.evaluate(() => window.innerWidth);
  expect(ancho).toBeLessThanOrEqual(visible);
});
