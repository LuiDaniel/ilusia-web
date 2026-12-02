"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CLAVE_NOMBRE_SESION,
  factorInflado,
  limpiarNombre,
  nombreAMostrar,
} from "../../lib/nombre";

type ValorNombre = {
  /** Lo que escribió la persona (puede estar vacío). */
  nombre: string;
  /** Lo que se ve en las escenas: el nombre escrito o "Ana". */
  nombreMostrado: string;
  cambiarNombre: (texto: string) => void;
};

const ContextoNombre = createContext<ValorNombre | null>(null);

/**
 * Comparte el nombre escrito en "¿Para quién es?" con todas las escenas y demos.
 * Se recuerda en `sessionStorage` (solo en el navegador; nunca se envía al servidor).
 */
export function NombreProvider({ children }: { children: ReactNode }) {
  const [nombre, setNombre] = useState("");

  // El valor guardado se lee después de montar para que el HTML del servidor y el del
  // navegador coincidan en la primera pintura.
  useEffect(() => {
    try {
      const guardado = sessionStorage.getItem(CLAVE_NOMBRE_SESION);
      if (guardado) setNombre(limpiarNombre(guardado));
    } catch {
      // Sin almacenamiento disponible (modo privado): el nombre vive solo en la página.
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--inflado", String(factorInflado(nombre)));
  }, [nombre]);

  const cambiarNombre = useCallback((texto: string) => {
    const limpio = limpiarNombre(texto);
    setNombre(limpio);
    try {
      sessionStorage.setItem(CLAVE_NOMBRE_SESION, limpio);
    } catch {
      // Ver arriba.
    }
  }, []);

  const valor = useMemo(
    () => ({ nombre, nombreMostrado: nombreAMostrar(nombre), cambiarNombre }),
    [nombre, cambiarNombre],
  );

  return <ContextoNombre.Provider value={valor}>{children}</ContextoNombre.Provider>;
}

export function useNombre(): ValorNombre {
  const valor = useContext(ContextoNombre);
  if (!valor) throw new Error("useNombre debe usarse dentro de <NombreProvider>.");
  return valor;
}
