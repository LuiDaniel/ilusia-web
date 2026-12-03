# 7. Diseño UI/UX (maqueta)

La maqueta aprobada de la página de ventas está en **[`diseno/pagina-de-ventas.html`](../diseno/pagina-de-ventas.html)**. Es un solo archivo HTML + CSS (+ un poco de JS para las interacciones) y se puede abrir directo en el navegador.

> **Regla:** la maqueta es la referencia visual. Si el código de Next.js y la maqueta no coinciden, manda la maqueta, salvo que se decida otra cosa y se anote aquí.

Este documento explica **cómo está construida** para pasarla a código sin perder nada. El *qué* y el *por qué* de cada sección están en [pagina-de-ventas.md](pagina-de-ventas.md).

---

## 7.1 Concepto visual

- **Tienda-vitrina sobre el degradado atardecer.** La página es sobria (marino → malva → rosa) para que las mini demos de colores de cada producto brillen como joyas.
- **El globo del logo es el hilo conductor:**
  - Globos que flotan en el inicio y en el llamado final.
  - El globo del campo "¿Para quién es?" se infla con cada letra.
  - El hilo ondulado une los tres pasos de "Cómo funciona".
  - El globo del logo revienta en confeti al tocarlo.
- **Un solo tono:** no hay modo claro ni modo oscuro (igual que el manual de marca).

## 7.2 Tokens

Todos viven como variables CSS en `:root`.

### Colores

| Token | Valor | Uso |
|---|---|---|
| `--marino` | `#14213D` | Inicio del degradado, texto de botones coral, pie de página |
| `--pizarra` | `#34406A` | Degradado (45 %) |
| `--malva` | `#6E5277` | Degradado (80 %) |
| `--rosa` | `#8E5568` | Final del degradado |
| `--tarjeta` | `#4A5E86` | Tarjetas de producto, pasos, planes, preguntas |
| `--borde` | `#5B6E96` | Bordes |
| `--texto` | `#FFF8F3` | Texto principal |
| `--texto-suave` | `#D6DDEB` | Descripciones |
| `--acento` | `#FF7A5C` | Coral: botones principales, globo, detalles (≈10 % de la pantalla) |
| `--enlace` | `#FFD2C4` | Enlaces, etiquetas, íconos |
| `--noche` | `#0A1020` | Fondo de pantallas de teléfono |
| `--vidrio` | `rgba(20,33,61,.72)` | Barra superior y barra móvil (con desenfoque) |
| `--fondo` | degradado 170° | Fondo de toda la página (`background-attachment: fixed`) |

### Tipografía

| Token | Fuente | Uso |
|---|---|---|
| `--fuente-titulos` | **Sora** 700–800 | Títulos, números, nombres de producto |
| `--fuente-texto` | **Inter** 400–600 | Texto, botones, menús |
| `--fuente-script` | **Great Vibes** | Solo dentro de las mini demos ("Para Ana") |

Escala de títulos (fluida con `clamp`):

| Elemento | Tamaño |
|---|---|
| H1 del hero | `clamp(3rem, 8.5vw, 5.8rem)`, interletrado `-0.045em` |
| H2 de VIP | `clamp(2.4rem, 7vw, 4.6rem)` |
| H2 de sección | `clamp(2rem, 5vw, 3.2rem)` |
| Etiquetas (eyebrow) | `0.78rem`, mayúsculas, interletrado `0.14em`, color `--enlace` |

### Medidas

| Token | Valor |
|---|---|
| `--radio` | `20px` (tarjetas) |
| `--seccion` | `clamp(64px, 10vw, 120px)` de espacio vertical entre secciones |
| Ancho máximo | `1180px` |
| Margen lateral | `max(clamp(16px, 4vw, 40px), env(safe-area-inset-*))` |
| Botones | Altura mínima `48px` (`44px` en barra y campo), totalmente redondeados |

### Puntos de quiebre

| Ancho | Cambio |
|---|---|
| `< 700px` | Barra fija inferior en celular; se oculta el botón flotante de WhatsApp |
| `≥ 700px` | Botón flotante "Escríbenos"; el proceso VIP pasa a 4 columnas |
| `≥ 760px` | El visor de demo pone el teléfono al lado del texto |
| `≥ 900px` | Menú visible; hero en 2 columnas; catálogo en 4 columnas; pasos, planes y confianza en 3 |

## 7.3 Secciones como quedaron

| # | Sección | Notas de la maqueta |
|---|---|---|
| 1 | Barra superior | Logo (el globo sube al cargar y baila al pasar el mouse), menú en escritorio y botón "Pedir". Pegada arriba, con vidrio desenfocado. |
| 2 | Hero | Etiqueta "Detalles digitales · Hecho en Perú", H1 *Regala una **ilusión**.*, bajada, personalizador con botón "Ver detalles" dentro del campo y 3 garantías (Yape o Plin · Listo en minutos · Solo lo ve quien tiene el link). A la derecha, el teléfono con demos que rotan cada 4.5 s: flores → enamorada → cine. |
| 3 | Temporada | Tarjeta delgada: "Faltan N días para …". Se calcula sola. |
| 4 | Catálogo | "Elige su detalle", filtros en chips y 8 tarjetas con mini demo, nombre, descripción, "desde S/ X" y "Ver demo". Toda la tarjeta es clicable. |
| 5 | Cómo funciona | "Listo en tres pasos": Elige tu detalle → Personalízalo → Envíale el link. Hilo punteado ondulado detrás (solo escritorio). |
| 6 | Así lo va a vivir | Lista de 3 momentos + aviso del plan Plus. Teléfono con 3 cuadros en bucle de 12 s: chat con el link → "Toca para abrir" → flores con su nombre. |
| 7 | Planes | Básico S/ 12 · **Plus S/ 25 (Recomendado)** · VIP S/ 80. Nota: "El precio exacto depende del detalle que elijas." |
| 8 | VIP | Fondo casi negro con grano de película y franjas negras arriba y abajo. Tira de película con 3 escenas de ejemplo, proceso en 4 pasos y botón "Cotizar mi VIP". |
| 9 | Confianza | "Simple, seguro y privado": pagos (Yape, Plin, Transferencia), privacidad y entrega en minutos. |
| 10 | Preguntas | 6 preguntas en acordeón; la primera abierta. |
| 11 | Llamado final | "¿A quién vas a hacer sonreír hoy?" + el mismo personalizador (sincronizado con el del hero). |
| 12 | Pie | Logo, lema, enlaces y redes. |
| — | Fijos | Botón "Escríbenos" (≥700px) y barra inferior móvil, que aparece al pasar el hero. |
| — | Visor | Ventana con el teléfono y la demo en grande, precio, "Lo quiero" (WhatsApp con producto y nombre) y "Seguir viendo". |

## 7.4 Mini demos (vistas previas de productos)

Cada producto del catálogo tiene una **mini demo hecha solo con HTML + CSS** (sin videos). Pesa casi nada y se ve nítida en cualquier tamaño.

- Todas usan la clase `.escena` con `container-type: inline-size` y medidas en **`cqi`** (porcentaje del ancho de la escena). Así **la misma demo** sirve en la tarjeta (4:5), en el teléfono del hero y en el visor (9:19).
- El nombre siempre va en un elemento que se reemplaza en vivo con el nombre escrito (por defecto: **Ana**).
- Las animaciones se definen bajo `.activa`. Al cambiar de escena en el teléfono, la animación se reinicia.

| Escena | Fondo | Animación |
|---|---|---|
| **Flores amarillas** | Verde bosque oscuro con brillo amarillo | 5 flores (SVG `#flor`) florecen en cascada; el ramo se mece |
| **¿Quieres ser mi enamorada?** | Rosado claro | Corazón late; el botón "No" se escapa a 3 posiciones |
| **Carta en sobre** | Durazno | La solapa se abre en 3D, la carta sube y vuelve (bucle de 6 s) |
| **Mesversario** | Morado noche | Contador "334 días juntos"; corazones suben |
| **Cumpleaños** | Crema → naranja | Torta de 2 pisos; 3 velas con llamas que titilan |
| **Invitación al cine** | Negro con foco dorado | Boleto con muescas que flota y un brillo que lo cruza. Texto: "Tú eliges la película" (sin marcas registradas) |
| **Cofre secreto** | Verde azulado oscuro | Candado que late; campo de respuesta con cursor parpadeante |
| **Para mamá** | Rosado | Ramo de 3 flores rosadas (el mismo `#flor` con otros colores) |

**Símbolos SVG compartidos** (definidos una vez, usados con `<use href="#…">`):

| Símbolo | Para qué |
|---|---|
| `#globo` | El globo del logo. Color por `--globo`, hilo por `--hilo` |
| `#flor` | Flor de 8 pétalos. Colores por `--petalo`, `--petalo-claro` y `--centro` |
| `#corazon` | Corazón relleno (`currentColor`) |
| `#i-check`, `#i-guion`, `#i-chat`, `#i-candado`, `#i-reloj`, `#i-billetera`, `#i-flecha`, `#i-cerrar`, `#i-mas`, `#i-regalo`, `#i-lapiz`, `#i-enviar`, `#i-calendario`, `#i-ojo` | Íconos de trazo (`currentColor`, 24×24) |

> Estas mini demos **no son** las plantillas reales: son vitrinas. Las plantillas completas (con fotos, música y escenas) viven en `plantillas/` (ver [plantillas.md](plantillas.md)).

## 7.5 Interacciones

| Interacción | Comportamiento |
|---|---|
| **Personalizador** | Al escribir, el nombre se reemplaza en todas las escenas, en el teléfono y en el visor. Máximo 20 caracteres. Se guarda en `sessionStorage` (`ilusia-nombre`). Los dos campos (hero y final) están sincronizados. Enviar el formulario baja al catálogo. |
| **Globo que se infla** | `--inflado = 1 + min(letras, 12) × 0.045`, con transición elástica. |
| **Teléfono del hero** | Rota entre 3 escenas cada 4.5 s con fundido. |
| **Filtros** | Chips con `aria-pressed`. Ocultan las tarjetas cuya categoría no coincide. Categorías: `pareja`, `cumpleanos`, `familia`, `invitaciones`. |
| **Visor** | `<dialog>` nativo. Muestra la escena del producto, título, descripción y precio. "Lo quiero" abre WhatsApp con: *Hola Ilusia, quiero el detalle "X" para Ana.* Se cierra con la X, "Seguir viendo", Esc o tocando fuera. |
| **Temporada** | Próxima fecha entre: San Valentín (14/2), Día de la Madre (2.º domingo de mayo), Día del Padre (3.er domingo de junio), Flores amarillas (21/9) y Navidad (25/12). |
| **Barra móvil** | Aparece cuando el hero sale de la pantalla. |
| **Confeti** | 26 papelitos al tocar el logo. Desactivado con movimiento reducido. |
| **Aparición al bajar** | Con `animation-timeline: view()`: las tarjetas suben y aparecen. En navegadores sin soporte, todo se ve normal y quieto. |

## 7.6 Accesibilidad y calidad

- Todo se puede usar con teclado; el foco se ve (contorno `--enlace`).
- Toda la tarjeta de producto es clicable, pero el elemento real es el botón "Ver demo" (patrón de botón estirado).
- Íconos decorativos con `aria-hidden`; el teléfono animado de "Así lo va a vivir" tiene descripción (`role="img"`).
- Objetivos táctiles de al menos 44 px.
- Con `prefers-reduced-motion`: sin animaciones; en "Así lo va a vivir" se muestra directo el cuadro final.
- Márgenes seguros para celulares con muesca (`env(safe-area-inset-*)`).
- La página nunca se desplaza de lado (la tira del VIP y los chips se desplazan dentro de su caja).

## 7.7 Cambios respecto a [pagina-de-ventas.md](pagina-de-ventas.md)

| Antes | En la maqueta | Por qué |
|---|---|---|
| Insignia "Más pedido" | Solo **Nuevo** y **San Valentín** (temporada) | No hay ventas todavía: sería un dato inventado |
| Plus "más elegido" | **Recomendado** | Mismo motivo |
| VIP desde S/ 120 en una versión | **S/ 80** | Alineado con [negocio.md](negocio.md) |
| Vista previa con video en loop | **Mini demo en CSS** | Más liviana, nítida y personalizable con el nombre en vivo |
| Emojis como íconos | **Íconos de trazo propios** | Más limpio y consistente con la marca |
| Logo de WhatsApp | Ícono genérico de chat + texto | Evita usar una marca ajena como decoración |
| Sección de reacciones y contador | **No aparece** | Se agregará con videos y números reales |

### Diferencias de la versión en código respecto a la maqueta (fase 1)

| Maqueta | Código | Por qué |
|---|---|---|
| Insignia «San Valentín» siempre visible en la carta | Solo mientras la campaña esté visible (desde 30 días antes) | Es una regla automática de datos reales: antes del 15 de enero no es San Valentín |
| Banner de temporada calculado en el navegador | Calculado en el servidor desde la tabla `campanas` | Se edita desde el panel; se oculta si no hay campaña visible |
| Enlaces a Privacidad y Términos (`#`) | Columna «Legal» en el pie: Privacidad, Términos y Reembolsos (`/legal/...`) | Hechas en la fase 5; el Libro de Reclamaciones llega con la formalización |
| Pie: «Diseño de referencia: textos, precios y enlaces son provisionales» | «© año Ilusia. Hecho en Perú.» | Texto de producción |
| TikTok e Instagram con `#` | Solo aparecen si están configurados en el panel (`ajustes.redes`) | Nada de enlaces vacíos |
| WhatsApp con `wa.me/` sin número | Igual hasta que se configure el número en el panel | El número es dato del negocio, no del código |
| Fotogramas del VIP como `div role="list"` | `<ul>`/`<li>` | Elemento semántico real |
| Chips con `div role="group"` | `<fieldset>` con leyenda oculta | Elemento semántico real |
| Visor clonaba el DOM de la tarjeta | Renderiza la misma mini demo con React | Sin duplicar marcado |
| — | Enlace «Saltar al contenido» y `?cat=` para preseleccionar una categoría | Accesibilidad y enlaces de campaña |

## 7.8 Pendientes antes de lanzar

- [ ] Número real de WhatsApp en todos los enlaces (`wa.me/51…`).
- [ ] Enlaces reales de TikTok e Instagram (Privacidad, Términos y Reembolsos ya están, fase 5).
- [ ] Precios finales (hoy son los referenciales).
- [ ] Proyectos VIP reales (con permiso) en la tira de película.
- [ ] Imagen para compartir en redes (Open Graph).
- [ ] Revisión en celulares reales: Android de gama media y iPhone.

## 7.9 De la maqueta al código

| Maqueta | Next.js |
|---|---|
| `<style>` del archivo | `estilos/base.css` (tokens, reset, botones; lo importa `app/layout.tsx`), `estilos/inicio.css` (secciones), `estilos/escenas.css` (mini demos) y `estilos/ficha.css` (ficha y demo); los tres últimos los importa `app/(tienda)/layout.tsx`. Los colores sueltos de la maqueta fuera de las escenas pasaron a tokens. |
| Fuentes de Google Fonts | `next/font/google` (sin parpadeo de texto) |
| `<svg>` de símbolos | Componente `Simbolos` |
| Cada sección | Un componente en `componentes/inicio/` |
| Cada mini demo | Un componente en `componentes/vistas-previas/` |
| `sessionStorage` + `[data-nombre]` | `NombreProvider` (contexto de React) + componente `<Nombre />` |
| Lista de productos escrita a mano | Tablas `productos`, `producto_precios` y `categorias` en D1, leídas desde `servidor/productos/consultas.ts` |
| Textos del hero, pasos, VIP, preguntas | Tablas `contenido` y `preguntas` (editables en el panel) |
| Planes (Básico, Plus, VIP) | Tabla `niveles` |
| Cálculo de temporada | Tabla `campanas` + `lib/temporada.ts` (cuenta regresiva) |
| Insignias "Nuevo" / "San Valentín" | Reglas automáticas de [panel-admin.md](panel-admin.md#insignias-automáticas) |
| Enlaces de WhatsApp | `lib/whatsapp.ts`, con el número guardado en `ajustes` (panel → Ajustes) |
