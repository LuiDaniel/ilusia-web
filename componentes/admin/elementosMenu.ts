import type { Modulo } from "../../lib/permisos";
import type { ElementoMenu } from "./MenuAdmin";

/**
 * Todas las pantallas del panel y el módulo (permiso) que cada una necesita.
 * Regalos y VIP se agregan en las fases 4 y 6.
 */
export const ELEMENTOS_MENU: (ElementoMenu & { modulo: Modulo })[] = [
  { ruta: "/admin", texto: "Resumen", grupo: "ventas", modulo: "resumen" },
  { ruta: "/admin/pedidos", texto: "Pedidos", grupo: "ventas", modulo: "pedidos" },
  { ruta: "/admin/clientes", texto: "Clientes", grupo: "ventas", modulo: "clientes" },
  { ruta: "/admin/productos", texto: "Productos", grupo: "tienda", modulo: "productos" },
  { ruta: "/admin/categorias", texto: "Categorías", grupo: "tienda", modulo: "categorias" },
  { ruta: "/admin/anuncios", texto: "Anuncios", grupo: "tienda", modulo: "anuncios" },
  { ruta: "/admin/campanas", texto: "Campañas", grupo: "tienda", modulo: "campanas" },
  { ruta: "/admin/contenido", texto: "Contenido", grupo: "tienda", modulo: "contenido" },
  { ruta: "/admin/preguntas", texto: "Preguntas", grupo: "tienda", modulo: "preguntas" },
  { ruta: "/admin/ajustes", texto: "Ajustes", grupo: "sistema", modulo: "ajustes" },
  { ruta: "/admin/actividad", texto: "Actividad", grupo: "sistema", modulo: "actividad" },
];
