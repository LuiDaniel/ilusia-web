/**
 * Registro de plantillas (docs/plantillas.md, "Registro").
 *
 * Fase 2: por ahora solo se registran las CLAVES planificadas, para que el panel pueda validar
 * que un producto apunte a una plantilla conocida. `completa: false` significa que todavía no
 * existe la carpeta con su `config.ts` y su `Plantilla.tsx` (llegan en las fases 3 y 5); el panel
 * lo avisa y la tienda sigue mostrando la mini demo.
 *
 * Fase 3: cada entrada pasa a cargar su componente con `import()` dinámico.
 */

export type InfoPlantilla = {
  nombre: string;
  tipo: "ligera" | "cinematografica";
  /** ¿Existe ya la plantilla real (carpeta, config y componente)? */
  completa: boolean;
};

export const PLANTILLAS = {
  "flores-amarillas": { nombre: "Flores amarillas", tipo: "ligera", completa: false },
  "quieres-ser-mi-enamorada": {
    nombre: "¿Quieres ser mi enamorada?",
    tipo: "ligera",
    completa: false,
  },
  "carta-en-sobre": { nombre: "Carta en sobre", tipo: "ligera", completa: false },
  mesversario: { nombre: "Mesversario", tipo: "ligera", completa: false },
  cumpleanos: { nombre: "Cumpleaños", tipo: "ligera", completa: false },
  "invitacion-al-cine": { nombre: "Invitación al cine", tipo: "ligera", completa: false },
  "cofre-secreto": { nombre: "Cofre secreto", tipo: "ligera", completa: false },
  "para-mama": { nombre: "Para mamá", tipo: "ligera", completa: false },
} as const satisfies Record<string, InfoPlantilla>;

export type ClavePlantilla = keyof typeof PLANTILLAS;

export const CLAVES_PLANTILLA = Object.keys(PLANTILLAS) as ClavePlantilla[];

export function esPlantilla(clave: string): clave is ClavePlantilla {
  return Object.hasOwn(PLANTILLAS, clave);
}
