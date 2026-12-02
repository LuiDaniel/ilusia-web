/**
 * Claves de las mini demos del catálogo (`productos.vista_previa`). El componente de cada una
 * está en `componentes/vistas-previas/` y el compilador exige que estén todas
 * (`Record<ClaveVistaPrevia, …>` en `VistaPrevia.tsx`). El panel valida contra esta lista.
 */
export const CLAVES_VISTA_PREVIA = [
  "flores",
  "enamorada",
  "carta",
  "mes",
  "cumple",
  "cine",
  "cofre",
  "mama",
] as const;

export type ClaveVistaPrevia = (typeof CLAVES_VISTA_PREVIA)[number];

export function esClaveVistaPrevia(clave: string): clave is ClaveVistaPrevia {
  return (CLAVES_VISTA_PREVIA as readonly string[]).includes(clave);
}
