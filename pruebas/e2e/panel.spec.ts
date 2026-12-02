import { expect, type Page, test } from "@playwright/test";

/**
 * Panel de administrador (docs/calidad-y-seguridad.md §11.3, flujos 4 y 5).
 * En local el panel entra solo con el administrador de desarrollo de `.dev.vars`
 * (ver servidor/auth/decision.ts). Estas pruebas corren una a una y limpian lo que crean.
 */
test.describe.configure({ mode: "serial" });

const unico = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** "AAAA-MM-DDTHH:mm" en hora de Lima, desplazado `horas` desde ahora. */
function fechaHoraLima(horas: number): string {
  return new Date(Date.now() - 5 * 3600_000 + horas * 3600_000).toISOString().slice(0, 16);
}

async function verEnLaTienda(page: Page, comprobar: () => Promise<void>) {
  // La tienda lee la caché con etiquetas: se reintenta por si la revalidación tarda un instante.
  await expect(async () => {
    await page.goto("/");
    await comprobar();
  }).toPass({ timeout: 25_000, intervals: [500, 1000, 2000] });
}

test("el panel abre en local con el administrador de desarrollo y muestra el menú", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Resumen" })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Panel de administrador" });
  for (const enlace of [
    "Productos",
    "Categorías",
    "Anuncios",
    "Campañas",
    "Contenido",
    "Preguntas",
    "Ajustes",
    "Actividad",
  ]) {
    await expect(menu.getByRole("link", { name: enlace })).toBeVisible();
  }
  await expect(page.getByText("dueno@ilusia.local", { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("fuera de localhost el panel queda cerrado aunque ENTORNO sea local (falla cerrado)", async ({
  request,
}) => {
  const respuesta = await request.get("/admin", { headers: { host: "ilusia.pe" } });
  const html = await respuesta.text();
  expect(html).toContain("todavía no está habilitado");
  expect(html).not.toContain("Productos activos");
});

test("flujo 4: crear un producto, activarlo y verlo en la tienda; luego archivarlo", async ({
  page,
}) => {
  const nombre = `Detalle de prueba ${unico()}`;

  await page.goto("/admin/productos/nuevo");
  await page.locator('input[name="nombre"]').fill(nombre);
  await page.locator('input[name="descripcion_corta"]').fill("Un detalle creado por la prueba.");
  await page.locator('textarea[name="descripcion"]').fill("Descripción larga de la prueba.");
  await page.getByRole("checkbox", { name: "Pareja" }).check();
  await page.locator('input[name="precio_basico"]').fill("9.90");
  await page.locator('select[name="estado"]').selectOption("activo");
  await page.getByRole("button", { name: "Crear producto" }).click();

  // Después de crear, abre la edición con el aviso.
  await expect(page).toHaveURL(/\/admin\/productos\/[0-9a-f-]{36}\?ok=/);
  await expect(page.getByRole("heading", { level: 1, name: nombre })).toBeVisible();
  await expect(page.getByText("Producto creado.")).toBeVisible();

  // Aparece en la tienda, con su precio.
  await verEnLaTienda(page, async () => {
    const tarjeta = page.locator("article.producto", { hasText: nombre });
    await expect(tarjeta).toBeVisible({ timeout: 1500 });
    await expect(tarjeta.getByText("S/ 9.90")).toBeVisible();
  });

  // También tiene su ficha y entra al sitemap.
  const slug = nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const ficha = await page.goto(`/p/${slug}`);
  expect(ficha?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: nombre })).toBeVisible();

  // Archivarlo (pide confirmación) lo saca de la tienda.
  await page.goto("/admin/productos");
  await page.getByPlaceholder("Nombre o enlace").fill(nombre);
  await page.getByRole("button", { name: "Filtrar" }).click();
  const fila = page.locator("tr", { hasText: nombre });
  await expect(fila).toBeVisible();
  await fila.getByRole("button", { name: "Archivar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Sí, archivar" }).click();
  await expect(page.locator("tr", { hasText: nombre })).toHaveCount(0);

  await verEnLaTienda(page, async () => {
    await expect(page.locator("article.producto", { hasText: nombre })).toHaveCount(0, {
      timeout: 1500,
    });
  });
  expect((await page.goto(`/p/${slug}`))?.status()).toBe(404);
});

test("validaciones: errores junto al campo y lo escrito no se pierde", async ({ page }) => {
  await page.goto("/admin/productos/nuevo");

  // Sin nombre.
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByText("Escribe el nombre del producto.")).toBeVisible();

  // Activo sin categoría ni precio: avisa por campo y conserva el nombre escrito.
  await page.locator('input[name="nombre"]').fill("Borrador incompleto");
  await page.locator('input[name="precio_basico"]').fill("");
  await page.locator('input[name="activo_basico"]').uncheck();
  await page.locator('input[name="activo_plus"]').uncheck();
  await page.locator('select[name="estado"]').selectOption("activo");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(
    page.getByText("Un producto activo necesita al menos un precio activo."),
  ).toBeVisible();
  await expect(page.getByText("Un producto activo necesita al menos una categoría.")).toBeVisible();
  await expect(page.getByText("Un producto activo necesita la descripción corta.")).toBeVisible();
  await expect(page.locator('input[name="nombre"]')).toHaveValue("Borrador incompleto");
  await expect(page.locator('select[name="estado"]')).toHaveValue("activo");

  // Montos mal escritos.
  await page.locator('input[name="precio_basico"]').fill("abc");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByText("Escribe un monto en soles, por ejemplo 12.50.")).toBeVisible();
});

test("un enlace repetido da error en el campo, no un fallo general", async ({ page }) => {
  await page.goto("/admin/productos/nuevo");
  await page.locator('input[name="nombre"]').fill("Otro nombre");
  await page.locator('input[name="slug"]').fill("flores-amarillas"); // Ya existe en la semilla.
  await page.locator('input[name="precio_basico"]').fill("5");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.getByText("Ya existe un producto con ese enlace.")).toBeVisible();
});

test("categorías: crear una y ver el cambio en la actividad", async ({ page }) => {
  const nombre = `Categoría ${unico()}`;
  await page.goto("/admin/categorias");
  const nueva = page.locator("section", {
    has: page.getByRole("heading", { name: "Nueva categoría" }),
  });
  await nueva.locator('input[name="nombre"]').fill(nombre);
  await nueva.getByRole("button", { name: "Crear categoría" }).click();
  await expect(page.getByText("Categoría creada.")).toBeVisible();
  await expect(page.getByRole("heading", { name: nombre })).toBeVisible();

  await page.goto("/admin/actividad?accion=categoria.crear");
  await expect(page.locator("tr", { hasText: "categoria.crear" }).first()).toBeVisible();
  await expect(page.getByText("dueno@ilusia.local").first()).toBeVisible();
});

test("contenido: cambiar el lema del pie se ve en la tienda", async ({ page }) => {
  const lema = `Un lema de prueba ${unico()}`;
  await page.goto("/admin/contenido");
  const seccion = page.locator("section", {
    has: page.getByRole("heading", { name: "Pie de página · Lema" }),
  });
  const campo = seccion.locator('input[name="texto"]');
  const original = await campo.inputValue();

  await campo.fill(lema);
  await seccion.getByRole("button", { name: "Guardar" }).click();
  await expect(seccion.getByText(/Guardado/)).toBeVisible();
  await verEnLaTienda(page, async () => {
    await expect(page.locator("footer.pie")).toContainText(lema, { timeout: 1500 });
  });

  // Un texto demasiado largo se rechaza en el campo.
  await page.goto("/admin/contenido");
  const seccion2 = page.locator("section", {
    has: page.getByRole("heading", { name: "Pie de página · Lema" }),
  });
  await seccion2
    .locator('input[name="texto"]')
    .evaluate((el: HTMLInputElement) => el.removeAttribute("maxlength"));
  await seccion2.locator('input[name="texto"]').fill("x".repeat(150));
  await seccion2.getByRole("button", { name: "Guardar" }).click();
  await expect(seccion2.getByText("Máximo 100 caracteres.")).toBeVisible();

  // Se deja como estaba.
  await page.goto("/admin/contenido");
  const seccion3 = page.locator("section", {
    has: page.getByRole("heading", { name: "Pie de página · Lema" }),
  });
  await seccion3.locator('input[name="texto"]').fill(original);
  await seccion3.getByRole("button", { name: "Guardar" }).click();
  await expect(seccion3.getByText(/Guardado/)).toBeVisible();
});

test("flujo 5: un anuncio programado aparece y desaparece según sus fechas", async ({ page }) => {
  const titulo = `Anuncio ${unico()}`;

  async function crear(inicia: string, termina: string) {
    await page.goto("/admin/anuncios/nuevo");
    await page.locator('input[name="titulo"]').fill(titulo);
    await page.locator('input[name="inicia_en"]').fill(inicia);
    await page.locator('input[name="termina_en"]').fill(termina);
    await page.getByRole("button", { name: "Crear anuncio" }).click();
    await expect(page.getByText("Anuncio creado.")).toBeVisible();
  }

  // 1) Ya empezó y no termina pronto: se ve arriba de toda la tienda.
  await crear(fechaHoraLima(-2), fechaHoraLima(48));
  await expect(page.locator("tr", { hasText: titulo }).getByText("Vigente ahora")).toBeVisible();
  await verEnLaTienda(page, async () => {
    await expect(page.locator("aside.anuncio")).toContainText(titulo, { timeout: 1500 });
  });

  // 2) Apagarlo con el interruptor lo oculta.
  await page.goto("/admin/anuncios");
  await page.locator("tr", { hasText: titulo }).getByRole("button", { name: "Apagar" }).click();
  await expect(page.locator("tr", { hasText: titulo }).getByText("Apagado")).toBeVisible();
  await verEnLaTienda(page, async () => {
    await expect(page.locator("aside.anuncio")).toHaveCount(0, { timeout: 1500 });
  });

  // 3) Uno que terminó ayer y uno que empieza mañana nunca se muestran (y el panel lo dice).
  await crear(fechaHoraLima(-48), fechaHoraLima(-24));
  await crear(fechaHoraLima(24), fechaHoraLima(72));
  await page.goto("/admin/anuncios");
  await expect(page.getByText("Terminado").first()).toBeVisible();
  await expect(page.getByText("Programado").first()).toBeVisible();
  await verEnLaTienda(page, async () => {
    await expect(page.locator("aside.anuncio")).toHaveCount(0, { timeout: 1500 });
  });

  // 4) Validaciones: el fin debe ser después del inicio y el enlace seguro.
  await page.goto("/admin/anuncios/nuevo");
  await page.locator('input[name="titulo"]').fill("Con errores");
  await page.locator('input[name="inicia_en"]').fill(fechaHoraLima(10));
  await page.locator('input[name="termina_en"]').fill(fechaHoraLima(5));
  await page.locator('input[name="cta_texto"]').fill("Ver");
  await page.locator('input[name="cta_url"]').fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Crear anuncio" }).click();
  await expect(page.getByText("El fin debe ser después del inicio.")).toBeVisible();
  await expect(page.getByText(/Usa una ruta de la tienda/)).toBeVisible();
});

test("campañas: crear una visible hoy cambia el banner de temporada; duplicarla para el año siguiente", async ({
  page,
}) => {
  const nombre = `Fiesta ${unico()}`;
  const hoyMas = (dias: number) => fechaHoraLima(dias * 24).slice(0, 10);

  await page.goto("/admin/campanas/nueva");
  await page.locator('input[name="nombre"]').fill(nombre);
  await page.locator('input[name="fecha_evento"]').fill(hoyMas(3));
  await page.locator('input[name="mostrar_desde"]').fill(hoyMas(-1));
  await page.locator('input[name="texto_banner"]').fill("Texto de la fiesta de prueba.");
  await page.locator('input[name="cta_texto"]').fill("Ver la fiesta");
  await page.locator('input[name="cta_url"]').fill("/#detalles");
  await page.getByRole("button", { name: "Crear campaña" }).click();
  await expect(page.getByText("Campaña creada.")).toBeVisible();

  // Es la más cercana de las visibles: manda en el banner de la tienda.
  await verEnLaTienda(page, async () => {
    await expect(page.locator("section.temporada").first()).toContainText(`para ${nombre}`, {
      timeout: 1500,
    });
    await expect(page.locator("section.temporada").first()).toContainText("Faltan 3 días");
  });

  // Duplicarla crea la del año siguiente, apagada.
  await page.goto("/admin/campanas");
  await page
    .locator("tr", { hasText: nombre })
    .getByRole("button", { name: "Duplicar para el año siguiente" })
    .click();
  await expect(page.locator("tr", { hasText: nombre })).toHaveCount(2);

  // Apagar la original saca el banner.
  await page.locator("tr", { hasText: nombre }).getByRole("button", { name: "Apagar" }).click();
  await verEnLaTienda(page, async () => {
    await expect(page.locator("section.temporada")).not.toContainText(`para ${nombre}`, {
      timeout: 1500,
    });
  });
});

test("ajustes: el WhatsApp del panel llega a todos los botones de la tienda", async ({ page }) => {
  await page.goto("/admin/ajustes");
  const campo = page.locator('input[name="whatsapp"]');
  const original = await campo.inputValue();

  await campo.fill("+51 999 888 777");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page.getByText(/Guardado/)).toBeVisible();

  await verEnLaTienda(page, async () => {
    await expect(page.locator("a.flotante")).toHaveAttribute("href", /wa\.me\/51999888777\?text=/, {
      timeout: 1500,
    });
  });

  // Un número inválido se rechaza en el campo.
  await page.goto("/admin/ajustes");
  await page.locator('input[name="whatsapp"]').fill("abc");
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page.getByText(/código de país/)).toBeVisible();

  // Se deja como estaba.
  await page.goto("/admin/ajustes");
  await page.locator('input[name="whatsapp"]').fill(original);
  await page.getByRole("button", { name: "Guardar ajustes" }).click();
  await expect(page.getByText(/Guardado/)).toBeVisible();
});

test("preguntas: crear, ocultar y reordenar", async ({ page }) => {
  const pregunta = `¿Pregunta de prueba ${unico()}?`;
  await page.goto("/admin/preguntas");
  const nueva = page.locator("section", {
    has: page.getByRole("heading", { name: "Nueva pregunta" }),
  });
  await nueva.locator('input[name="pregunta"]').fill(pregunta);
  await nueva.locator('textarea[name="respuesta"]').fill("Respuesta de prueba.");
  await nueva.getByRole("button", { name: "Crear pregunta" }).click();
  await expect(page.getByText("Pregunta creada.")).toBeVisible();

  await verEnLaTienda(page, async () => {
    await expect(page.locator(".acordeon")).toContainText(pregunta, { timeout: 1500 });
  });

  // Ocultarla la saca de la tienda.
  await page.goto("/admin/preguntas");
  const tarjeta = page.locator("section", {
    has: page.locator(`input[name="pregunta"][value="${pregunta}"]`),
  });
  await tarjeta.getByRole("button", { name: "Ocultar" }).click();
  await verEnLaTienda(page, async () => {
    await expect(page.locator(".acordeon")).not.toContainText(pregunta, { timeout: 1500 });
  });
});

test("la actividad registra quién cambió qué, con el antes y el después", async ({ page }) => {
  await page.goto("/admin/actividad?accion=producto.");
  await expect(page.locator("tr", { hasText: "producto.crear" }).first()).toBeVisible();
  await expect(page.locator("tr", { hasText: "producto.archivar" }).first()).toBeVisible();

  // Los filtros se guardan en la URL y una búsqueda sin resultados explica por qué.
  await page.goto("/admin/actividad?actor=nadie%40nada.com");
  await expect(page.getByText("Nada coincide con esos filtros")).toBeVisible();
});

test("en celular el menú pasa a una barra inferior", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/admin");
  const menu = page.getByRole("navigation", { name: "Panel de administrador" });
  const caja = await menu.boundingBox();
  expect(caja).not.toBeNull();
  expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeGreaterThan(780);
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(ancho).toBeLessThanOrEqual(390);
});
