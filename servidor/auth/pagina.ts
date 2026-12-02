import "server-only";
import { notFound } from "next/navigation";
import { type Modulo, puede } from "../../lib/permisos";
import { type Administrador, obtenerAdministrador } from "./access";

/**
 * Para las páginas del panel: devuelve al administrador si su rol alcanza para el módulo.
 * Si no, responde 404 (no se revela que esa pantalla existe). Las acciones, además, vuelven a
 * verificar con `exigirAdministrador`: ocultar una pantalla nunca reemplaza esa comprobación.
 */
export async function exigirModuloEnPagina(modulo: Modulo): Promise<Administrador> {
  const administrador = await obtenerAdministrador();
  if (!administrador || !puede(administrador.rol, modulo)) notFound();
  return administrador;
}
