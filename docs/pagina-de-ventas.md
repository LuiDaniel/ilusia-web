# 6. Página de ventas (inicio de Ilusia)

> ✅ **Maqueta aprobada:** [../diseno/pagina-de-ventas.html](../diseno/pagina-de-ventas.html). Los detalles de construcción y los cambios respecto a este documento están en [diseno-ui.md](diseno-ui.md).

La página principal (`/`) es **la tienda y la vitrina** de Ilusia. Su trabajo es uno solo: que quien llega desde TikTok, Instagram o WhatsApp sienta *"quiero esto para mi persona"* y toque **"Pedir mi detalle"**.

---

## 6.1 Objetivo y métricas

| Qué medimos | Meta inicial |
|---|---|
| Visitantes que **abren una demo** | 40 % o más |
| Visitantes que **escriben un nombre** en el personalizador del inicio | 25 % o más |
| Visitantes que tocan **"Pedir mi detalle"** | 8 % o más |
| Tiempo hasta ver la primera pantalla en celular (4G) | Menos de 2 s |

Estas metas se revisan con datos reales después del primer mes. Para medirlas se usa una analítica gratuita y respetuosa de la privacidad (por ejemplo, Cloudflare Web Analytics), más eventos propios para "abrió demo", "escribió nombre" y "pidió".

## 6.2 A quién le hablamos

- Llega desde el **celular** (9 de cada 10 visitas), casi siempre desde un video de TikTok o Reels.
- Tiene **poco tiempo y mucha emoción**: quiere sorprender a alguien *ya* (hoy es el mesversario, mañana el cumpleaños).
- Duda de dos cosas: **"¿se verá bonito con su nombre?"** y **"¿es confiable pagar?"**. La página responde las dos antes de que pregunte.

## 6.3 La idea que la hace brutal

> **"Escribe su nombre y mira la magia."**

Arriba de todo hay un campo: **¿Para quién es?** Cuando la persona escribe *"Ana"*:

- El celular animado del inicio pasa a decir **"Para Ana"** en vivo.
- **Todas las tarjetas del catálogo** se personalizan con *Ana*.
- Al abrir cualquier demo, ya aparece *Ana*.
- El nombre se recuerda mientras navega (en el navegador; no se guarda en el servidor).

Nadie más vende detalles así. En vez de *imaginar* cómo se verá, **lo ve con su nombre antes de pagar**. Es el momento "wow" y también el gancho para los videos de TikTok.

## 6.4 Estructura (de arriba hacia abajo)

```
┌──────────────────────────────┐
│ 1. Barra superior            │
│ 2. HERO + "¿Para quién es?"  │  ← el momento wow
│ 3. Banner de temporada       │  ← "Faltan 12 días para San Valentín"
│ 4. Catálogo con filtros      │  ← el corazón de la tienda
│ 5. Cómo funciona (3 pasos)   │
│ 6. Así se ve al abrirlo      │  ← demo grande en pantalla
│ 7. Planes                    │  ← Básico · Plus · VIP
│ 8. VIP: "Tu historia, hecha película"
│ 9. Confianza y pagos         │  ← Yape, Plin, privacidad
│ 10. Preguntas frecuentes     │
│ 11. Llamado final            │
│ 12. Pie de página            │
└──────────────────────────────┘
   + botón flotante de WhatsApp
   + barra fija inferior en celular
```

### 1. Barra superior
- Logo crema a la izquierda.
- Enlaces en escritorio: **Detalles · Cómo funciona · Planes · VIP · Preguntas**.
- En celular: solo el logo y un botón coral pequeño **"Pedir"**. Sin menú hamburguesa: la página se recorre bajando.
- Se vuelve semitransparente con desenfoque (`backdrop-filter`) al bajar.

### 2. Hero
**Escritorio:** texto a la izquierda y celular animado a la derecha. **Celular:** texto arriba y el celular animado debajo, ocupando casi toda la pantalla.

- **Título (Sora 800):** *Regala una ilusión.*
- **Subtítulo (Inter):** *Detalles digitales animados con su nombre: flores, cartas, invitaciones y sorpresas que se abren desde un link de WhatsApp.*
- **Personalizador:** campo grande y redondeado, con el placeholder *"¿Para quién es? Ej. Ana"* y un globo coral que se infla un poco con cada letra.
- **Botones:**
  - Principal coral: **"Ver detalles"** (baja al catálogo).
  - Secundario: **"Pedir por WhatsApp"**.
- **El celular:** un marco de teléfono con una **demo real** (no un video) que va rotando entre 3 productos cada 8 segundos y usa el nombre escrito.
- **Fondo:** el degradado atardecer de la marca, con **globos coral flotando** en capas que se mueven lento (parallax suave al bajar y al inclinar el celular). Pocos y sutiles.
- **Easter egg:** tocar el globo del logo lo revienta en confeti y aparece de nuevo.

### 3. Banner de temporada
Una tarjeta delgada que cambia sola según el calendario de [negocio.md](negocio.md#15-calendario-de-ventas-perú):

> 💘 **Faltan 12 días para San Valentín** · Pide hoy y lo tienes listo en minutos → *Ver detalles de San Valentín*

- Aparece desde 30 días antes de cada fecha y desaparece al día siguiente.
- Fuera de temporada muestra el producto destacado o se oculta.

### 4. Catálogo
- **Filtros en chips** que se deslizan de lado: *Todos · Pareja · Cumpleaños · Mamá y Papá · Amigos · Invitaciones · Temporada*.
- **Tarjetas en cuadrícula:** 2 columnas en celular, 3–4 en escritorio. Cada tarjeta tiene:
  - **Vista previa en movimiento**: un loop corto y silencioso (WebM/MP4 de 3–4 s, menos de 400 KB) que se reproduce solo cuando la tarjeta está en pantalla. Antes de cargar, muestra la portada WebP.
  - El texto **"Para Ana"** encima de la vista previa si ya escribió un nombre.
  - Nombre del producto (Sora), una línea de descripción y **"desde S/ 12"**.
  - Insignias: **Más pedido**, **Nuevo**, **Temporada**.
  - Al tocar, se abre la **demo** en una ventana a pantalla completa (sin salir de la página), con el botón **"Lo quiero"** abajo.
- Los productos vienen de la tabla `productos` (solo los `activo`), ordenados por `destacado` y `orden`.

### 5. Cómo funciona
Tres pasos que se animan al aparecer, unidos por el hilo ondulado del globo del logo, que se dibuja al bajar:

1. 🎁 **Elige tu detalle**: mira la demo con su nombre.
2. ✍️ **Personalízalo**: nombres, mensaje, fotos y música. Lo ves en vivo.
3. 💌 **Envíale el link**: por WhatsApp. Tú sabrás cuándo lo abre.

### 6. Así se ve al abrirlo
Sección a pantalla completa que muestra **la experiencia de quien recibe el regalo**: notificación de WhatsApp → toque → "Toca para abrir" → animación. Se reproduce sola cuando entra en pantalla.

Su mensaje: *"Así lo va a vivir"*. Es la emoción del regalo contada desde el otro lado.

### 7. Planes
Tres tarjetas lado a lado (en celular, deslizables). **Plus** va resaltado como el más elegido:

| | Básico | **Plus** ⭐ | VIP |
|---|---|---|---|
| Precio | desde S/ 12 | desde S/ 25 | desde S/ 80 |
| Nombres, mensaje y fecha | ✓ | ✓ | ✓ |
| Fotos y música | — | ✓ | ✓ |
| Pregunta secreta | — | ✓ | ✓ |
| Aviso cuando lo abre | — | ✓ | ✓ |
| Link permanente | 1 año | ✓ | ✓ |
| Diseño 100 % a medida | — | — | ✓ |
| Botón | Ver detalles | **Ver detalles** | Cotizar por WhatsApp |

Los precios vienen de la base de datos ("desde" = el precio más bajo de los productos activos).

### 8. VIP: "Tu historia, hecha película"
Cambio de ritmo: sección más oscura (marino casi negro, con grano de película) y tipografía más grande.

- **Título:** *Tu historia, hecha película.*
- **Texto:** *¿Tienen una historia que no cabe en una plantilla? La convertimos en una experiencia única: escenas, música, fotos y sorpresas diseñadas solo para ustedes.*
- Un video o carrusel de 2–3 proyectos VIP reales (solo con permiso del cliente).
- El proceso en una línea: **Nos cuentas tu historia → Te enviamos la propuesta → Lo creamos → Lo sorprendes.**
- Botón: **"Cotizar mi VIP"** (abre WhatsApp con un mensaje listo).

### 9. Confianza y pagos
- **Pagos:** Yape, Plin y transferencia (y tarjeta cuando haya pasarela).
- **Privacidad:** *"Solo quien tiene el link puede verlo. Y si quieres, con pregunta secreta."*
- **Entrega:** *"Listo en minutos, no en días."*
- **Reacciones reales:** videos verticales de personas abriendo su regalo, **solo reales y con permiso**. Mientras no los haya, esta parte se oculta.
- **Contador real:** *"+1,240 regalos abiertos"*, calculado de `regalos.veces_abierto`. Se muestra solo cuando el número sea significativo (por ejemplo, desde 100).

> **Nunca** inventar testimonios, reseñas ni números. Si no hay datos reales, la sección no aparece.

### 10. Preguntas frecuentes
Acordeón con las dudas reales:

- **¿Cómo lo recibe la otra persona?** Le envías un link por WhatsApp, Instagram o donde quieras. Lo abre desde su celular, sin instalar nada.
- **¿Funciona en cualquier celular?** Sí, en Android y iPhone, desde cualquier navegador.
- **¿Cuánto demora?** En cuanto confirmamos tu pago, recibes tu link para personalizarlo. Lo tienes listo en minutos.
- **¿Puedo cambiar algo después de enviarlo?** Sí, con tu link de edición puedes corregirlo cuando quieras.
- **¿Alguien más puede verlo?** Solo quien tenga el link. Con Plus puedes ponerle una pregunta secreta.
- **¿Cuánto tiempo dura?** Básico: 1 año. Plus y VIP: para siempre.
- **¿Cómo pago?** Con Yape, Plin o transferencia.
- **¿Hacen algo totalmente a medida?** Sí, con el servicio VIP.

### 11. Llamado final
Sección corta, centrada, con muchos globos:

> **¿A quién vas a hacer sonreír hoy?**
> [ ¿Para quién es? ______ ] **Ver detalles**

Repite el personalizador del hero: si ya escribió un nombre, aparece lleno.

### 12. Pie de página
Fondo marino profundo `#14213D`.
- Logo crema, el lema *"Detalles que se abren con el corazón"* y *"Hecho en Perú 🇵🇪"*.
- Enlaces: Detalles, VIP, Preguntas, **Política de privacidad**, **Términos**, **Reembolsos**, (más adelante) **Libro de Reclamaciones**.
- Redes: TikTok, Instagram, WhatsApp.

### Elementos fijos
- **Botón flotante de WhatsApp** (abajo a la derecha). Se oculta mientras hay una demo abierta.
- **Barra inferior fija en celular** (aparece después de pasar el hero): **"Ver detalles"** (coral) + ícono de WhatsApp.

## 6.5 Dirección visual

- **Base:** todo lo de [ILUSIA-MARCA.md](../ILUSIA-MARCA.md): degradado atardecer, tarjetas `#4A5E86`, coral solo en lo importante (≈10 %), botones coral con texto marino, Sora + Inter.
- **El globo es el hilo conductor:** globos que flotan en el hero, el hilo que une los pasos de "Cómo funciona", el globo que se infla al escribir, el confeti del easter egg.
- **Contraste con los productos:** la página es sobria (marino, atardecer) para que **las vistas previas de colores** (rosado, amarillo, rojo) brillen como joyas en una vitrina.
- **Profundidad:** tarjetas con un brillo sutil en el borde superior y sombra suave. Al pasar el mouse o tocar, se elevan un poco.
- **Ritmo:** secciones amplias (mucho aire), títulos grandes y cortos, máximo 2 líneas de texto por idea.
- **Recordatorio de la marca:** los botones coral van arriba o dentro de tarjetas. En la parte baja del degradado (la más rosada) el coral resalta menos.

## 6.6 Animaciones

| Dónde | Qué pasa |
|---|---|
| Al cargar | El logo aparece y el globo "sube" a su lugar (0.6 s) |
| Hero | Globos flotando en parallax. El globo del campo se infla con cada letra |
| Al bajar | Las secciones aparecen con un desvanecido de 16 px hacia arriba (una sola vez) |
| Catálogo | Las tarjetas entran escalonadas. Las vistas previas solo se reproducen en pantalla |
| Cómo funciona | El hilo del globo se dibuja siguiendo el scroll |
| Botones | Se elevan y brillan ligeramente al pasar o tocar |
| Easter egg | Globo del logo → confeti |

**Reglas:**
- Con `prefers-reduced-motion` todo se vuelve estático o con desvanecidos simples.
- Solo se animan `transform` y `opacity` (nada que mueva el diseño).
- Ninguna animación bloquea la lectura ni retrasa los botones.

## 6.7 Rendimiento

- **Lo primero que se ve** (título, campo y botón) se muestra **sin esperar** al celular animado, los videos ni las fuentes.
- La demo del celular del hero se carga **después** de que la página está lista.
- Los loops del catálogo se cargan **perezosamente** (solo cuando la tarjeta está cerca de la pantalla) y solo uno a la vez en celulares lentos.
- Fuentes Sora e Inter con `next/font` (sin parpadeo de texto).
- Meta: **LCP < 2.5 s**, **CLS < 0.1** y **Lighthouse ≥ 90** en celular.

## 6.8 SEO y redes

- **Título:** *Ilusia · Detalles digitales personalizados para sorprender*
- **Descripción:** *Regala flores, cartas, invitaciones y sorpresas animadas con su nombre. Personalízalo en minutos y envíalo por WhatsApp. Hecho en Perú.*
- **Imagen para compartir (Open Graph):** la portada atardecer (1200 × 630), con versión por temporada.
- Cada producto tiene su propia página `/p/[slug]` con título, descripción e imagen, para que aparezca en Google ("flores amarillas digitales", "tarjeta de cumpleaños animada").
- Textos en español de Perú. `lang="es-PE"`.

## 6.9 Tono de los textos

- Hablamos de **tú**, cálidos y cercanos, como un amigo que te ayuda a sorprender.
- Frases cortas. Emojis con moderación (uno por bloque, como mucho).
- Vendemos **la emoción**, no la tecnología: *"verás su sonrisa"*, no *"página web responsive"*.
- Palabras que sí: *detalle, sorpresa, ilusión, su nombre, en minutos, por WhatsApp*.
- Palabras que no: *landing page, plantilla, link dinámico, template*.

**Banco de frases:**
- *Regala una ilusión.*
- *Detalles que se abren con el corazón.*
- *Escribe su nombre y mira la magia.*
- *Así lo va a vivir.*
- *Tu historia, hecha película.*
- *¿A quién vas a hacer sonreír hoy?*

## 6.10 Ficha de producto (`/p/[slug]`)

Es la continuación natural del catálogo (y la página a la que apuntan los anuncios de cada producto):

1. **Demo grande** con el nombre que la persona escribió (o un campo para escribirlo ahí mismo).
2. Nombre, descripción emocional y para qué ocasión sirve.
3. **Selector de nivel** (Básico / Plus) con el precio y lo que incluye cada uno.
4. Botón **"Pedir mi detalle"** → el pedido (ver [flujo-de-compra.md](flujo-de-compra.md)).
5. *"También te puede gustar"*: 3 productos de la misma categoría.

## 6.11 Componentes a construir

| Componente | Uso |
|---|---|
| `BarraSuperior` | Logo, enlaces, botón "Pedir" |
| `Hero` + `Personalizador` | Título, campo "¿Para quién es?", globo que se infla |
| `CelularDemo` | Marco de teléfono que muestra demos reales rotando |
| `GlobosFlotantes` | Fondo animado de globos |
| `BannerTemporada` | Cuenta regresiva a la próxima fecha |
| `Catalogo`, `FiltrosOcasion`, `TarjetaProducto` | La tienda |
| `VisorDemo` | Ventana a pantalla completa con la demo y "Lo quiero" |
| `ComoFunciona` | 3 pasos con el hilo animado |
| `Planes` | Comparación Básico / Plus / VIP |
| `SeccionVip` | Bloque cinematográfico del VIP |
| `Confianza` | Pagos, privacidad, contador real |
| `PreguntasFrecuentes` | Acordeón |
| `LlamadoFinal`, `PiePagina` | Cierre |
| `BotonWhatsApp`, `BarraInferiorMovil` | Elementos fijos |

El nombre escrito se comparte entre todos los componentes con un contexto de React (`NombreContext`) y se guarda en `sessionStorage`.
