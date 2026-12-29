# Cómo preparar un producto

Un producto es una página HTML normal. Lo que el cliente podrá personalizar se marca con dobles llaves.

## Ejemplo mínimo

Este ejemplo solo muestra el formato; no es un producto de Diluzes.

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Para {{nombre}}</title>
  <link rel="stylesheet" href="estilos.css">
</head>
<body>
  <h1>Hola, {{nombre}}</h1>
  <p>{{mensaje}}</p>
  <img src="{{foto}}" alt="">
</body>
</html>
```

Al subirlo, el panel detecta tres campos: `nombre`, `mensaje` y `foto`.

## Reglas de los campos

- Solo minúsculas, números y guion bajo: `{{nombre_pareja}}`.
- El mismo campo puede repetirse; el cliente lo llena una sola vez.
- Se usan en el texto o dentro de atributos **entre comillas**.
- No se ponen dentro de `<script>`, `<style>`, `srcdoc` ni atributos como `onclick`. El panel rechaza el archivo si los encuentra ahí.

Para usar un dato en JavaScript, se guarda en un atributo y se lee desde ahí:

```html
<div id="cuenta" data-fecha="{{fecha}}"></div>
<script>
  const fecha = document.getElementById("cuenta").dataset.fecha;
</script>
```

Las fechas llegan como `2027-02-14` y las horas como `20:00`. Para mostrarlas de otra forma, se les da formato con JavaScript.

El texto largo conserva los saltos de línea del cliente si su CSS usa `white-space: pre-line`. Un campo opcional sin llenar llega vacío; en una foto, eso deja `src=""`, así que conviene ocultarla con `img[src=""] { display: none; }`.

## Configurar los campos desde la carpeta

Junto al `index.html` puedes poner un `campos.json` con las preguntas para el cliente. Es opcional: sin él, se configuran en el panel.

```json
{
  "nombre": { "etiqueta": "¿Para quién es?", "ejemplo": "Ana" },
  "mensaje": { "etiqueta": "Tu mensaje", "ejemplo": "Te quiero", "limite": 200 },
  "foto": { "etiqueta": "Una foto juntos", "opcional": true }
}
```

| Dato | Para qué | Si no se pone |
|---|---|---|
| `etiqueta` | La pregunta que ve el cliente | Sale del nombre del campo |
| `ejemplo` | Lo que muestra la demo. Fechas como `"2027-02-14"`, horas como `"19:30"` | Uno genérico |
| `opcional` | `true` si puede quedar vacío | Es obligatorio |
| `limite` | Máximo de caracteres, solo en textos | 40, o 300 en textos largos |
| `tipo` | `texto`, `texto_largo`, `fecha`, `hora`, `foto`, `audio`, `color`, `enlace` o `whatsapp` (con selector de país; llega solo en números, por ejemplo `51900000000`, listo para `https://wa.me/`) | Se deduce del nombre |

- El orden del archivo es el orden del formulario.
- Lo que cambies en el panel se conserva al volver a subir la carpeta. Solo se reemplazan los campos que hayas cambiado dentro del archivo.
- Si el archivo tiene un error, no se sube nada y el panel dice qué corregir.

## Música del cliente

Un campo de tipo `audio` deja que el cliente suba su canción. Solo la piden los productos que lo tengan:

```json
"musica": { "etiqueta": "Su canción", "tipo": "audio", "ejemplo": "assets/audio/musica.mp3", "opcional": true }
```

- En el HTML llega como una dirección: `<div id="datos" data-musica="{{musica}}"></div>` y, en JavaScript, `new Audio(datos.dataset.musica)`.
- `ejemplo` es la canción por defecto: un `.mp3` o `.m4a` de la carpeta. Suena en la demo y también en el regalo si el cliente no sube la suya. Es opcional: sin ella, llega vacío.
- Si ese archivo no está en la carpeta, el panel avisa y no sube nada.
- El cliente puede subir un MP3 o M4A de hasta 10 MB.
- En el panel, **El cliente puede subir su canción** apaga la opción sin tocar la carpeta: suena siempre la canción por defecto.
- Los celulares no dejan que la música empiece sola: comienza cuando la persona toca algo.

## Datos del producto desde la carpeta

Con un `ficha.json`, el panel llena solo los datos del producto. Va junto al `index.html` o una carpeta más arriba:

```json
{
  "nombre": "Nuestra canción",
  "direccion": "nuestra-cancion",
  "descripcion": "Un disco que gira y sus frases al ritmo de la música.",
  "categorias": ["Música", "Románticos", "Pareja"],
  "precio": 25.90,
  "orientacion": "vertical"
}
```

- Todos los datos son opcionales. El precio va en soles; las categorías, de la lista del panel.
- Una imagen `portada.jpg`, `.png` o `.webp` en esos mismos lugares se usa como portada si el producto aún no tiene.
- Al agregar un producto, se crea ya con esos datos. Si ya existe, el panel llena lo vacío, pregunta antes de cambiar lo demás y espera a que toques **Guardar**. La dirección no cambia.
- Si la ficha tiene un error, no se sube nada y el panel dice qué corregir.

## Archivos

- El archivo principal se llama `index.html`, lleva `<head>`, está en UTF-8 y pesa hasta 1 MB.
- Los demás se enlazan con rutas relativas: `estilos.css`, `fondo.webp`. Pueden ir en subcarpetas: `assets/video/fondo.mp4`.
- Límites: 15 MB por archivo, 40 MB y 150 archivos por producto. Quien recibe el regalo lo descarga con sus datos móviles: mientras menos pese, mejor.
- Tipos permitidos: `.html`, `.css`, `.js`, `.webp`, `.jpg`, `.jpeg`, `.png`, `.svg`, `.gif`, `.mp3`, `.m4a`, `.mp4`, `.webm`, `.woff`, `.woff2`.

En el panel se elige o se arrastra la carpeta completa. Su raíz es donde está el `index.html`. Se omiten los archivos ocultos, como `.git`, y los de tipos no permitidos; el panel dice cuáles.

- **Subir la carpeta otra vez** reemplaza todo: lo que ya no esté en ella se quita.
- **Subir solo algunos archivos** cambia esos y conserva el resto. Si ya existe uno con el mismo nombre dentro de una carpeta, ocupa su lugar.

## Limitaciones

Los productos se muestran aislados del resto de Diluzes por seguridad. Por eso:

- No funcionan `localStorage`, `sessionStorage` ni las cookies.
- No funcionan los reproductores incrustados de YouTube o Spotify. En su lugar, usa un enlace con `target="_blank"` o un `.mp3` propio.
- La demo lleva una marca de agua encima. `requestFullscreen()`, `showModal()` y los videos sin `playsinline` la taparían: no los uses.
- Los enlaces internos como `href="#seccion"` no funcionan. Para moverse dentro de la página se usa `scrollIntoView()`.

- La dirección de la página no es la de sus archivos. En JavaScript se usa `document.baseURI`, no `location.href`, para armar rutas. Los datos llegan por los campos, no por el link (`?n=Ana`).
- Para usar una imagen, un video o un audio dentro de un `<canvas>`, WebGL o Web Audio, hay que ponerle `crossorigin="anonymous"` (en JavaScript, `imagen.crossOrigin = "anonymous"` antes de `src`). Sin eso, el navegador bloquea la imagen o deja el audio en silencio.

Sí funcionan las descargas, por ejemplo un archivo de calendario, y los enlaces a WhatsApp con `target="_blank"`.

## Lista antes de subir

- [ ] Se ve bien en un celular de 375 px de ancho.
- [ ] Aguanta un nombre largo y un mensaje largo.
- [ ] Se entiende si falta un campo opcional.
- [ ] El audio empieza con un toque; los navegadores bloquean el sonido automático.
- [ ] Hay permiso para usar las imágenes, la música y las tipografías.
