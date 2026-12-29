# Invitación al cine

La carpeta `invitacion-cine` está lista para subir a Diluzes. Es una copia adaptada de tu repositorio.

## Subirla

1. En el panel, toca **Agregar producto** y ponle nombre.
2. Completa el precio y la portada.
3. En **Página del regalo**, elige o arrastra la carpeta `invitacion-cine`.
4. Revisa la vista previa y toca **Publicar**.

Las preguntas para el cliente ya vienen configuradas en `invitacion-cine/campos.json`: textos, ejemplos y cuáles son opcionales. Puedes cambiarlas ahí o en el panel.

Si falta un dato opcional, la invitación se acomoda sola: sin sala ni asiento no se muestran, sin WhatsApp quien confirma elige el contacto, y sin título dice "Invitación para".

## Cambiar videos, imágenes, música y textos

Todo está en `invitacion-cine/js/config.js` y en `invitacion-cine/assets/`. Lo más fácil es reemplazar un archivo por otro con el mismo nombre.

- **Película:** `pelicula`. El logo de la pregunta es `preguntaLogo`; si lo dejas en `''`, se escribe el nombre de la película.
- **Diálogo y pregunta:** `dialogo`, `pregunta` y `preguntaFin`.
- **Mensajes de WhatsApp:** `mensajeWhatsapp` y `mensajeSinTitulo`.
- **Otros textos** (por ejemplo "Protocolo Doomsday", "Origen · Latveria" o "Doom no acepta un no"): están en `index.html` y `js/main.js`.

Después, sube la carpeta otra vez. Lo ya vendido conserva su versión.

## Antes de venderla

Los videos, las imágenes, el logo y las voces son de Marvel, y la música es de Lana Del Rey y otros autores. Para venderla hace falta su permiso o cambiarlos por material propio o con licencia comercial.
