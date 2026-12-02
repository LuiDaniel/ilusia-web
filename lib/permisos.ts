/**
 * Roles y módulos del panel (docs/panel-admin.md §9.1). Es la fuente de verdad de quién puede
 * qué; el servidor lo consulta en cada acción y el menú lo usa para mostrar solo lo permitido.
 */

export const ROLES = ["dueno", "editor", "ventas"] as const;
export type Rol = (typeof ROLES)[number];

export const MODULOS = [
  "resumen",
  "productos",
  "categorias",
  "anuncios",
  "campanas",
  "contenido",
  "preguntas",
  "testimonios",
  "medios",
  "ajustes",
  "actividad",
  "pedidos",
  "regalos",
  "clientes",
  "vip",
] as const;
export type Modulo = (typeof MODULOS)[number];

const CONTENIDO_DE_TIENDA: readonly Modulo[] = [
  "productos",
  "categorias",
  "anuncios",
  "campanas",
  "contenido",
  "preguntas",
  "testimonios",
  "medios",
];

const PERMISOS: Record<Rol, readonly Modulo[]> = {
  // El dueño puede todo, incluidos ajustes y la actividad de los demás.
  dueno: MODULOS,
  editor: ["resumen", ...CONTENIDO_DE_TIENDA],
  ventas: ["resumen", "pedidos", "regalos", "clientes", "vip"],
};

export function esRol(valor: string): valor is Rol {
  return (ROLES as readonly string[]).includes(valor);
}

export function puede(rol: Rol, modulo: Modulo): boolean {
  return PERMISOS[rol].includes(modulo);
}

export function modulosPermitidos(rol: Rol): readonly Modulo[] {
  return PERMISOS[rol];
}
