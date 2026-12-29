# Diluzes

Tienda de detalles digitales: páginas web personalizables (invitaciones, cartas, sorpresas) que el cliente compra y comparte con un link propio.

**Estado:** publicada desde el 26/12/2026. Su dirección es https://diluzes.com; la anterior, https://ilusia.daetrym.workers.dev, sigue encendida por los links ya enviados. Para subir cambios: `npm run publicar`.

## Idea central

Diluzes es una sola aplicación, no una web por cliente.

- **Producto:** una página HTML con espacios para personalizar. La sube el administrador desde el panel.
- **Página vendida:** un producto más los datos de un cliente, con su propio link. Es un registro en la base de datos.

## Documentos

1. [Alcance y fases](docs/01-alcance.md)
2. [Panel de productos](docs/02-panel.md): pantallas y reglas
3. [Cómo preparar un producto](docs/03-formato-producto.md): formato del HTML que se sube
4. [Arquitectura y datos](docs/04-arquitectura.md)
5. [API del panel](docs/05-api.md)
6. [Ventas: tienda, pedidos y links](docs/06-ventas.md)
7. [Pantallas y estilo](docs/07-pantallas.md)

## Trabajar en local

Requiere Node 22.19 o superior. No hace falta cuenta de Cloudflare.

| Comando | Para qué |
|---|---|
| `npm install` | Instalar las herramientas |
| `npm run preparar` | Crear la contraseña local y crear o actualizar la base de datos |
| `npm run dev` | Encender el servidor en `http://localhost:8787` |
| `npm run celular` | Con el servidor encendido, da un link para ver la tienda en un celular del mismo wifi (sin el panel) |
| `npm test` | Ejecutar las pruebas |
| `npm run revisar` | Revisar los tipos |

La tienda se abre en `/` y el panel en `/admin`. La contraseña local está en `.dev.vars` (`CLAVE_PANEL`). Ese archivo es privado y no se sube a GitHub.
