# 4. Plantillas

Una **plantilla** es el código animado de un producto. Todas viven en `plantillas/` y siguen el mismo formato, así la web sabe mostrarlas, armar su editor y su demo sin código extra.

## 4.1 Qué tiene cada plantilla

```
plantillas/flores-amarillas/
├─ config.ts        ← qué se personaliza, límites y datos de la demo
├─ Plantilla.tsx    ← la animación (recibe los datos y los muestra)
└─ portada.webp     ← imagen del catálogo (1200 × 900, menos de 150 KB)
```

### `config.ts`

Define los campos. Con esto se genera **solo** el formulario del editor.

```ts
import type { ConfigPlantilla } from "@/lib/plantillas";

export const config: ConfigPlantilla = {
  slug: "flores-amarillas",
  nombre: "Flores amarillas",
  campos: [
    { clave: "para",    tipo: "texto",       etiqueta: "¿Para quién es?", max: 30, requerido: true },
    { clave: "de",      tipo: "texto",       etiqueta: "¿De parte de quién?", max: 30, requerido: true },
    { clave: "mensaje", tipo: "texto_largo", etiqueta: "Tu mensaje", max: 400, requerido: true },
    { clave: "fecha",   tipo: "fecha",       etiqueta: "Fecha especial" },
    { clave: "fotos",   tipo: "fotos",       etiqueta: "Fotos", max: 5, nivel: "plus" },
    { clave: "musica",  tipo: "musica",      etiqueta: "Canción", nivel: "plus" },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    mensaje: "Porque cada día contigo florece algo nuevo. Te quiero 💛",
    fecha: "2024-09-21",
  },
};
```

### Tipos de campo

| Tipo | Qué muestra el editor | Nota |
|---|---|---|
| `texto` | Una línea | Usar siempre `max` |
| `texto_largo` | Área de texto con contador | Usar siempre `max` |
| `fecha` | Selector de fecha | |
| `hora` | Selector de hora | Para invitaciones |
| `numero` | Campo numérico | Ej. edad para la torta |
| `opcion` | Lista de opciones | Ej. color de flores: `opciones: ["amarillo", "rojo", "rosado"]` |
| `fotos` | Subida de fotos | `max` = cantidad. Solo Plus. |
| `musica` | Biblioteca o link de YouTube/Spotify | Solo Plus |
| `lista` | Varios elementos repetibles | Ej. "razones por las que te quiero", línea de tiempo |

`nivel: "plus"` hace que el campo aparezca bloqueado (con candado y "Disponible en Plus") para compradores del nivel Básico.

### `Plantilla.tsx`

Un componente que **solo recibe datos y los muestra**. No lee la base de datos, no sabe si es demo o regalo real, no maneja la pregunta secreta ni la pantalla "Toca para abrir": todo eso lo hace la web alrededor de la plantilla.

```tsx
import type { PropsPlantilla } from "@/lib/plantillas";

export default function FloresAmarillas({ datos, modo }: PropsPlantilla) {
  // modo: "demo" | "editor" | "regalo"
  return (/* animación usando datos.para, datos.de, datos.mensaje… */);
}
```

### Registro

Cada plantilla nueva se agrega a `plantillas/index.ts` en tres lugares (así quedó en la fase 3):

```ts
// 1. PLANTILLAS: todas las claves planificadas; completa: true cuando existe su carpeta.
"flores-amarillas": { nombre: "Flores amarillas", tipo: "ligera", completa: true },
// 2. CONFIGS: su config.ts (liviano; lo usan el editor y el servidor para validar).
"flores-amarillas": configFlores,
// 3. CARGADORES: el componente, con import() dinámico.
"flores-amarillas": () => import("./flores-amarillas/Plantilla"),
```

`configDe(clave)` y `cargadorDe(clave)` devuelven `null` para una plantilla que aún no está lista: el regalo muestra «se está preparando» y el editor, «estamos terminando este diseño».

Detalles aprendidos con las dos primeras:
- **Tamaños con `cqi`** (ancho del contenedor) para que se vea igual en el teléfono del editor y a pantalla completa. Ojo: las unidades `cqi` del propio elemento con `container-type` miden la ventana, por eso el `padding` de `.lienzo` va en `%`.
- `valorParaMostrar(datos, config, clave, modo)`: en **demo** completa todo con el ejemplo; en el **editor** solo los campos requeridos (un opcional vacío no saldrá en el regalo); en el **regalo**, nunca.
- **Fotos (Plus):** la plantilla recibe `fotos` (direcciones firmadas, en orden) y decide cómo mostrarlas (polaroids en Flores amarillas, cuadrícula tras el «sí»). La música y la pregunta secreta las maneja la página del regalo, no la plantilla.
- `"use client"` solo si la plantilla es interactiva (el «No» que se escapa); Flores amarillas es un Server Component.

Plantillas de la fase 5 (San Valentín):

| Plantilla | Qué hace | Detalles |
|---|---|---|
| **Carta en sobre** | El sobre se abre, la carta sale y se escribe sola | Máx. ~9 s de escritura; botón «Ver la carta completa». En el editor la vista previa no se «escribe»: sigue lo que se teclea. Los lectores de pantalla reciben la carta entera. |
| **Mesversario** | Contador en vivo de días, meses y horas juntos; fotos en línea de tiempo | Cuenta en hora de Lima con `lib/juntos.ts` (del 31 de enero al 28 de febrero es un mes). La hora se toma en el navegador para no desajustar la hidratación. El día que se cumple dice «¡Feliz mesversario número N!» (cada 12, aniversario). |
| **Invitación al cine** | Boleto con «Acepto»; al aceptar, sello y resumen de la cita | Película como texto libre (si está vacía: «Tú eliges la película»). Sin pósters ni marcas. |
| **Cofre secreto** | Pregunta con 2–3 opciones; la equivocada sacude el cofre, la correcta lo abre | Orden fijo calculado de los textos (`opciones.ts`), igual en servidor y navegador. Es un **juego**: la respuesta viaja al navegador (decisión 30). |

Se cargan con `import()` dinámico: quien abre un regalo **solo descarga el código de esa plantilla**, no el de las 50.

## 4.2 Reglas que toda plantilla debe cumplir

### Celular primero
- Se diseña para **360 px de ancho**: así se ve en la mayoría de celulares.
- Todo funciona con el dedo. Nada depende de pasar el mouse por encima.
- Se prueba en Chrome de Android y en Safari de iPhone.

### Liviana y rápida
Hay dos tipos de plantilla, cada una con su límite de peso (sin contar las fotos del cliente):

| Tipo | Ejemplos | Peso máximo |
|---|---|---|
| **Ligera** | Flores, carta en sobre, "¿quieres ser mi enamorada?" | **1 MB** |
| **Cinematográfica** | Invitaciones con videos, escenas y efectos de sonido | **8 MB** |

- Imágenes en WebP o SVG. En las ligeras, animaciones con CSS, SVG o canvas antes que con videos.
- En las cinematográficas:
  - Videos en MP4 (H.264) comprimidos a 720p.
  - Audio en M4A/AAC a 96–128 kbps.
  - Se carga primero la escena 1 y el resto mientras la persona la ve.
  - Los archivos pesados van a **R2** (`ilusia-publico/plantillas/<slug>/`), no al repo.
- La primera pantalla aparece en menos de 2 segundos con datos móviles.

### Aguanta cualquier texto
- Un nombre de 3 letras y uno de 30 se ven bien.
- Un mensaje de 400 caracteres no se sale de la pantalla.
- Emojis, tildes y la ñ se muestran correctamente.
- Si un campo opcional está vacío, la plantilla lo oculta con elegancia.

### Accesible
- Respeta `prefers-reduced-motion`: si la persona tiene las animaciones reducidas, se muestra una versión tranquila.
- El texto tiene buen contraste sobre su fondo.
- La música nunca suena sin que la persona haya tocado la pantalla.

### Sin problemas legales
- **Cero** logos, personajes o nombres de marcas registradas (ver [negocio.md](negocio.md#18-temas-legales-y-cuidados)).
- Ilustraciones, íconos y fuentes propias o con licencia libre para uso comercial. Anotar la fuente en un comentario dentro de `config.ts`.
- Música solo de `public/musica/` (libre de derechos).

### Marca
- La plantilla puede tener su **propia paleta** según la ocasión (rojo para San Valentín, amarillo para las flores…).
- La marca Ilusia aparece **solo** en el pie "Hecho con 🎈 ilusia", que agrega la web, no la plantilla.

## 4.3 Cómo agregar un producto nuevo

1. Crear la carpeta `plantillas/nombre-del-producto/` (minúsculas y guiones).
2. Escribir `config.ts` con sus campos y datos de demo.
3. Programar `Plantilla.tsx`.
4. Exportar `portada.webp` (1200 × 900).
5. Registrarla en `plantillas/index.ts`.
6. Probarla en `/demo/nombre-del-producto`, en el celular, con textos cortos y largos.
7. `git push`: se publica sola.
8. En `/admin → Productos`, crear el producto con el **mismo slug**, su precio y descripción, y activarlo.

> Si un producto está en el admin pero su carpeta no existe (o al revés), la web lo ignora y lo avisa en el panel.

## 4.4 Plantillas que ya existen en HTML/JS puro

Productos hechos antes de Ilusia (HTML + CSS + JS, sin React) **no se reescriben**: se traen tal cual.

```
plantillas/invitacion-cine-villano/
├─ config.ts          ← campos y datos de demo (igual que las demás)
├─ Plantilla.tsx      ← envoltorio: carga la página estática en pantalla completa
└─ estatico/          ← el index.html, css/, js/ y assets/ originales
```

Lo único que cambia: los datos ya **no vienen del link** (`?n=Mariela&de=Daniel`). La web los inyecta como `window.DATOS = { para: "Mariela", de: "Daniel", … }` antes de cargar el JS original. Así:
- Nadie puede cambiar el nombre editando el link.
- Las frases y demás textos que hoy están fijos en `config.js` pasan a ser campos del editor.

## 4.5 Lista de revisión antes de activar

- [ ] Se ve bien en 360 px y en pantalla grande
- [ ] Funciona con el texto más corto y el más largo permitidos
- [ ] Campos opcionales vacíos no rompen nada
- [ ] Los campos Plus aparecen bloqueados en Básico
- [ ] Respeta su límite de peso (1 MB ligera / 8 MB cinematográfica)
- [ ] Respeta `prefers-reduced-motion`
- [ ] Sin marcas ni personajes registrados
- [ ] La portada está lista y se ve bien en el catálogo
- [ ] Se probó en Android y en iPhone
