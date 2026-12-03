/**
 * Registro de plantillas (docs/plantillas.md, "Registro").
 *
 * - `PLANTILLAS`: todas las claves planificadas, para que el panel valide que un producto apunte
 *   a una plantilla conocida. `completa: false` = todavía no existe su carpeta; el panel lo avisa
 *   y el editor del comprador muestra «estamos terminando este diseño».
 * - `CONFIGS`: el `config.ts` de cada plantilla terminada (campos, límites y demo). Es liviano.
 * - `CARGADORES`: el componente animado, con `import()` dinámico: quien abre un regalo solo
 *   descarga el código de esa plantilla, no el de todas.
 */
import type { ComponentType } from "react";
import type { ConfigPlantilla, PropsPlantilla } from "../lib/plantillas";
import { config as configCarta } from "./carta-en-sobre/config";
import { config as configCofre } from "./cofre-secreto/config";
import { config as configFlores } from "./flores-amarillas/config";
import { config as configCine } from "./invitacion-al-cine/config";
import { config as configMesversario } from "./mesversario/config";
import { config as configEnamorada } from "./quieres-ser-mi-enamorada/config";

export type InfoPlantilla = {
  nombre: string;
  tipo: "ligera" | "cinematografica";
  /** ¿Existe ya la plantilla real (carpeta, config y componente)? */
  completa: boolean;
};

export const PLANTILLAS = {
  "flores-amarillas": { nombre: "Flores amarillas", tipo: "ligera", completa: true },
  "quieres-ser-mi-enamorada": {
    nombre: "¿Quieres ser mi enamorada?",
    tipo: "ligera",
    completa: true,
  },
  "carta-en-sobre": { nombre: "Carta en sobre", tipo: "ligera", completa: true },
  mesversario: { nombre: "Mesversario", tipo: "ligera", completa: true },
  cumpleanos: { nombre: "Cumpleaños", tipo: "ligera", completa: false },
  "invitacion-al-cine": { nombre: "Invitación al cine", tipo: "ligera", completa: true },
  "cofre-secreto": { nombre: "Cofre secreto", tipo: "ligera", completa: true },
  "para-mama": { nombre: "Para mamá", tipo: "ligera", completa: false },
} as const satisfies Record<string, InfoPlantilla>;

export type ClavePlantilla = keyof typeof PLANTILLAS;

export const CLAVES_PLANTILLA = Object.keys(PLANTILLAS) as ClavePlantilla[];

export function esPlantilla(clave: string): clave is ClavePlantilla {
  return Object.hasOwn(PLANTILLAS, clave);
}

type CargadorPlantilla = () => Promise<{ default: ComponentType<PropsPlantilla> }>;

export const CONFIGS: Partial<Record<ClavePlantilla, ConfigPlantilla>> = {
  "flores-amarillas": configFlores,
  "quieres-ser-mi-enamorada": configEnamorada,
  "carta-en-sobre": configCarta,
  mesversario: configMesversario,
  "invitacion-al-cine": configCine,
  "cofre-secreto": configCofre,
};

export const CARGADORES: Partial<Record<ClavePlantilla, CargadorPlantilla>> = {
  "flores-amarillas": () => import("./flores-amarillas/Plantilla"),
  "quieres-ser-mi-enamorada": () => import("./quieres-ser-mi-enamorada/Plantilla"),
  "carta-en-sobre": () => import("./carta-en-sobre/Plantilla"),
  mesversario: () => import("./mesversario/Plantilla"),
  "invitacion-al-cine": () => import("./invitacion-al-cine/Plantilla"),
  "cofre-secreto": () => import("./cofre-secreto/Plantilla"),
};

/** La config de una plantilla terminada, o null si la clave no existe o aún no está lista. */
export function configDe(clave: string): ConfigPlantilla | null {
  return esPlantilla(clave) ? (CONFIGS[clave] ?? null) : null;
}

/** El cargador del componente de una plantilla terminada, o null. */
export function cargadorDe(clave: string): CargadorPlantilla | null {
  return esPlantilla(clave) ? (CARGADORES[clave] ?? null) : null;
}
