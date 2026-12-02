# Ilusia — Guía de marca

> **Ilusia** · Detalles digitales: landing pages, invitaciones al cine, San Valentín y cualquier ocasión especial.

![Logo de Ilusia sobre el degradado atardecer](logo/ilusia-portada-atardecer.png)

---

## 1. El nombre

**Ilusia** viene de *ilusión*: lo que siente alguien cuando abre un detalle hecho para él o ella.

- Es una sola palabra, corta (3 sílabas) y fácil de decir y escribir.
- Siempre se escribe en minúscula dentro del logo: **ilusia**.
- En textos normales se escribe con mayúscula inicial: *Ilusia*.

---

## 2. El logo

### Concepto
La primera **"i"** de *ilusia* sostiene un **globo**. El hilo del globo baja ondulando y se convierte en el palito de la letra, así que el logo es una sola pieza:

- **El globo** representa la celebración y la sorpresa.
- **El hilo que se vuelve letra** representa que el detalle lo construimos nosotros.
- **La inclinación del globo** (10°) da la sensación de que flota.
- **El brillo blanco** le da volumen y hace que se reconozca aunque se vea pequeño.

### Versiones

| Versión | Archivo | Cuándo usarla |
|---|---|---|
| Logo marino | `logo/ilusia-logo-marino.svg` / `.png` | Sobre fondos claros (blanco, crema) |
| Logo crema | `logo/ilusia-logo-crema.svg` / `.png` | Sobre el degradado atardecer o fondos oscuros |
| Portada | `logo/ilusia-portada-atardecer.svg` / `.png` | Banner de la web, portada de redes, presentaciones |
| Ícono marino | `icono/ilusia-icono-marino.svg` (+ PNG 512, 192, 32) | Foto de perfil, ícono de la pestaña (favicon) |
| Ícono atardecer | `icono/ilusia-icono-atardecer.svg` (+ PNG 512, 192, 32) | Foto de perfil alternativa |

> Usa siempre el **SVG** en la web (se ve nítido en cualquier tamaño). Usa el **PNG** para redes sociales o donde no acepten SVG.

### Uso correcto
- Deja un espacio libre alrededor del logo de al menos **la altura de la "u"**.
- Tamaño mínimo del logo completo: **120 px de ancho**. Más pequeño, usa solo el ícono.
- El globo siempre es **coral**; el texto es **marino** o **crema**, según el fondo.

### No hacer
- No cambiar el color del globo.
- No estirar ni deformar el logo.
- No quitar el globo del logo completo.
- No poner el logo sobre fotos con mucho detalle; si es necesario, ponlo sobre una tarjeta marino.
- No rotar el logo ni agregarle sombras.

---

## 3. Colores

Ilusia usa **un solo tono**: no hay modo claro ni modo oscuro.

### Fondo: degradado atardecer

| Punto | Color | Código |
|---|---|---|
| Inicio (arriba) | Marino | `#14213D` |
| 45 % | Azul pizarra | `#34406A` |
| 80 % | Malva | `#6E5277` |
| Final (abajo) | Rosa atardecer | `#8E5568` |

### Colores de interfaz

| Color | Código | Uso |
|---|---|---|
| **Coral** (acento) | `#FF7A5C` | Globo, botones principales, detalles importantes |
| **Marino profundo** | `#14213D` | Texto de los botones coral, ícono, pie de página |
| **Tarjetas** | `#4A5E86` | Tarjetas y secciones sobre el degradado |
| **Bordes** | `#5B6E96` | Bordes y líneas suaves |
| **Texto** | `#FFF8F3` | Títulos y texto principal |
| **Texto suave** | `#D6DDEB` | Fechas, descripciones, notas |
| **Enlaces** | `#FFD2C4` | Links dentro del texto |

### Reglas de color
1. **Botones coral siempre con texto marino** (`#14213D`), nunca blanco.
2. **El coral se usa poco**: solo en lo importante (aprox. 10 % de la pantalla).
3. **Los botones y el logo van arriba o dentro de tarjetas**. En la parte baja del degradado (más rosada) el coral resalta menos.
4. Todo el texto cumple el contraste mínimo de lectura (WCAG AA) sobre el degradado y sobre las tarjetas.

---

## 4. Tipografías

Las dos son gratuitas en Google Fonts.

| Uso | Fuente | Grosor |
|---|---|---|
| Logo y títulos | **Sora** | 700–800 |
| Textos, botones, menús | **Inter** | 400 (normal), 500, 600 (botones) |

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sora:wght@700;800&display=swap" rel="stylesheet">
```

---

## 5. Componentes básicos

### Botón principal
- Fondo coral `#FF7A5C`, texto marino `#14213D`, Inter 600.
- Bordes totalmente redondeados (`border-radius: 999px`).
- Ejemplo de texto: *"Pedir mi detalle"*, *"Ver invitación"*.

### Botón secundario
- Sin fondo, borde de 1.5 px color crema `#FFF8F3`, texto crema.

### Tarjeta
- Fondo `#4A5E86`, borde 1 px `#5B6E96`, esquinas de 20 px.
- Título en Sora, descripción en Inter con texto suave `#D6DDEB`.

---

## 6. Código CSS listo para usar

```css
:root {
  /* Colores */
  --marino: #14213D;
  --tarjeta: #4A5E86;
  --borde: #5B6E96;
  --texto: #FFF8F3;
  --texto-suave: #D6DDEB;
  --acento: #FF7A5C;
  --enlace: #FFD2C4;

  /* Degradado de fondo */
  --fondo: linear-gradient(170deg, #14213D 0%, #34406A 45%, #6E5277 80%, #8E5568 100%);

  /* Tipografías */
  --fuente-titulos: "Sora", system-ui, sans-serif;
  --fuente-texto: "Inter", system-ui, sans-serif;
}

body {
  margin: 0;
  background: var(--fondo);
  background-attachment: fixed;
  color: var(--texto);
  font-family: var(--fuente-texto);
}

h1, h2, h3 {
  font-family: var(--fuente-titulos);
  font-weight: 800;
  letter-spacing: -0.03em;
}

a { color: var(--enlace); }

.btn {
  display: inline-block;
  padding: 13px 24px;
  border-radius: 999px;
  background: var(--acento);
  color: var(--marino);
  font-weight: 600;
  text-decoration: none;
}

.btn-secundario {
  display: inline-block;
  padding: 12px 22px;
  border-radius: 999px;
  border: 1.5px solid var(--texto);
  color: var(--texto);
  font-weight: 600;
  text-decoration: none;
}

.tarjeta {
  background: var(--tarjeta);
  border: 1px solid var(--borde);
  border-radius: 20px;
  padding: 28px;
}
```

### Favicon (ícono de la pestaña)

```html
<link rel="icon" type="image/svg+xml" href="/icono/ilusia-icono-marino.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/icono/ilusia-icono-marino-32.png">
<link rel="apple-touch-icon" href="/icono/ilusia-icono-marino-192.png">
```

---

## 7. Archivos incluidos

```
ilusia-marca/
├── ILUSIA-MARCA.md              ← este documento
├── logo/
│   ├── ilusia-logo-marino.svg / .png
│   ├── ilusia-logo-crema.svg / .png
│   └── ilusia-portada-atardecer.svg / .png   (1600 × 900)
└── icono/
    ├── ilusia-icono-marino.svg  + PNG 512, 192, 32
    └── ilusia-icono-atardecer.svg + PNG 512, 192, 32
```

> Las letras del logo están convertidas en trazos vectoriales, así que el SVG se ve igual en cualquier computadora aunque no tenga la fuente Sora instalada.
