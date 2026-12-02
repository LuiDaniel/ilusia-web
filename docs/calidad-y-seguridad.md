# 11. Calidad, seguridad y pruebas

Estas reglas aplican a **todo** el código de Ilusia. Una tarea no está terminada hasta cumplir la [definición de terminado](#118-definición-de-terminado).

---

## 11.1 Código

| Tema | Regla |
|---|---|
| Idioma | Código, nombres, rutas, tablas y comentarios **en español** (sin tildes ni ñ en identificadores: `cumpleanos`, `dueno`). Mensajes al usuario en español de Perú, con tildes. |
| TypeScript | `strict` activo. Prohibido `any` (usar `unknown` + Zod). Sin `@ts-ignore` salvo con comentario que explique por qué. |
| Componentes | Server Components por defecto. `"use client"` solo donde hay estado, efectos o eventos, y lo más abajo posible en el árbol. |
| Lógica | La lógica del negocio vive en `servidor/<dominio>/`, nunca en componentes ni en páginas. |
| Validación | Zod en todo borde: formularios, Server Actions, rutas de API, webhooks, JSON leído de D1. |
| Errores | Errores del negocio tipados (`ErrorNegocio` con código y mensaje para el usuario). Nunca mostrar trazas al cliente. |
| Estilos | Solo tokens de la marca (`var(--…)`). Sin colores sueltos salvo dentro de las mini demos y plantillas, que tienen su propia paleta. |
| Archivos | Un componente por archivo, en `PascalCase.tsx`. Utilidades en `camelCase.ts`. |
| Formato | Biome (`npm run revisar`). El CI falla si hay errores. |
| Dependencias | Antes de agregar una librería: ¿lo hace la plataforma o 20 líneas propias? ¿Funciona en Workers? ¿Cuánto pesa? |

## 11.2 Git

- Ramas: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Commits en español, en imperativo y cortos: `feat: catálogo leído desde D1`.
- Un PR = un cambio coherente. Si toca el esquema, incluye la migración.
- `main` protegida: se entra solo por PR con el CI en verde.

## 11.3 Pruebas

| Tipo | Herramienta | Qué cubre | Cuándo corre |
|---|---|---|---|
| Unitarias | **Vitest** | `lib/` y `servidor/`: dinero, fechas de campañas, cálculo de temporada, insignias, normalización de respuestas, generación de códigos, validaciones Zod, transiciones de estado de pedidos | Cada PR |
| Integración | **Vitest** + D1 local (Miniflare) | Consultas y acciones contra una base real en memoria: crear pedido, confirmar pago, publicar regalo, pago repetido rechazado | Cada PR |
| Extremo a extremo | **Playwright** | Flujos reales en navegador, en tamaño celular y escritorio | Cada PR contra preview |
| Humo | Script | La home carga, una ficha carga y `/admin` exige login | Después de cada deploy a producción |

Flujos E2E obligatorios:
1. Escribir un nombre en el hero → aparece en el catálogo → abrir demo → "Lo quiero".
2. Pedido → pantalla de pago → (admin) confirmar pago → link de edición → personalizar → publicar → abrir el regalo.
3. Regalo con pregunta secreta: respuesta incorrecta, correcta y bloqueo tras varios intentos.
4. Admin: crear producto → activarlo → aparece en la tienda.
5. Admin: programar un anuncio → aparece y desaparece según sus fechas.

## 11.4 Seguridad

| Riesgo | Medida |
|---|---|
| Acceso indebido al panel | Cloudflare Access + verificación del JWT de Access en el servidor + lista de correos + roles |
| Adivinar links de regalos o de edición | Códigos aleatorios con `crypto.getRandomValues` (regalo: 8–10 caracteres; edición: 32+). Tokens guardados como **hash** (SHA-256 + pimienta); nunca el token en texto plano. |
| Fuerza bruta en la pregunta secreta | Rate Limiting por regalo e IP + respuesta con PBKDF2 (Web Crypto) + espera progresiva |
| Spam de pedidos | Turnstile + rate limiting + pedidos sin pagar que vencen solos |
| Datos del regalo expuestos antes de la clave | La verificación ocurre en el servidor; el HTML no trae los datos hasta que la respuesta es correcta (cookie firmada por regalo) |
| Inyección SQL | Solo consultas de Drizzle o SQL con parámetros. Nunca concatenar texto. |
| XSS | React escapa por defecto. Prohibido `dangerouslySetInnerHTML` con contenido de usuarios. Los textos de contenido del panel son texto plano o Markdown sanitizado. |
| Archivos maliciosos | Se aceptan solo los tipos MIME de la lista, se verifica la firma real del archivo, hay límite de tamaño y las fotos se reconvierten a WebP. |
| Fotos privadas | Bucket privado; se entregan por `/api/medios` solo si el regalo está publicado y desbloqueado. Cabecera `Cache-Control: private`. |
| Webhooks falsos | Verificación de firma del proveedor + idempotencia por `referencia` |
| Cabeceras | CSP estricta, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` mínima, HSTS |
| Secretos | Solo en secrets de Cloudflare / `.dev.vars`. Nunca en el repo ni en logs. |
| CSRF | Las Server Actions de Next.js validan el origen; las rutas de API que cambian datos exigen `POST` y verifican `Origin`. |
| Indexación | `noindex` + `robots.txt` para `/para`, `/editar`, `/pedido`, `/admin` |

## 11.5 Privacidad

- Datos personales mínimos: nombre y WhatsApp del comprador; nombres dentro del regalo.
- Sin cookies de rastreo. Analítica sin cookies + eventos propios sin datos personales.
- Fotos de clientes: solo para su regalo. Nunca en redes sin consentimiento registrado.
- Derecho a borrar: desde el panel se anonimizan cliente, regalo y fotos.
- Política de privacidad visible (Ley 29733).

## 11.6 Rendimiento

Presupuesto (celular de gama media con 4G):

| Métrica | Meta |
|---|---|
| LCP (lo más grande visible) | < 2.5 s |
| CLS (saltos de diseño) | < 0.1 |
| INP (respuesta al tocar) | < 200 ms |
| JS inicial de la home | < 150 KB comprimido |
| Lighthouse móvil (rendimiento, accesibilidad, SEO) | ≥ 90 |
| Plantilla ligera / cinematográfica | < 1 MB / < 8 MB sin fotos del cliente |

Prácticas: Server Components, mini demos en CSS, `import()` dinámico de plantillas, imágenes WebP con tamaño declarado, fuentes con `next/font` y animaciones solo con `transform` y `opacity`.

## 11.7 Accesibilidad

- Contraste WCAG AA (la paleta de la marca ya lo cumple).
- Todo operable con teclado; foco visible.
- Elementos reales (`button`, `a`, `label`, `dialog`), nunca `div` con clic.
- Objetivos táctiles ≥ 44 px.
- `prefers-reduced-motion` respetado en la tienda y en todas las plantillas.
- Textos alternativos obligatorios en imágenes públicas.

## 11.8 Definición de terminado

Una tarea está terminada cuando:

- [ ] Hace lo que pide su descripción en el [roadmap](roadmap.md).
- [ ] `npm run revisar` y `npm run test` pasan.
- [ ] Tiene pruebas para su lógica (y E2E si cambia un flujo de la lista).
- [ ] Funciona en celular (360 px) y en escritorio, y con movimiento reducido.
- [ ] Si toca datos: migración incluida, semilla actualizada y acción registrada en `auditoria`.
- [ ] Si toca el diseño: coincide con la maqueta o el cambio está anotado en [diseno-ui.md](diseno-ui.md).
- [ ] La documentación afectada está actualizada.
- [ ] Se probó en el entorno preview.
