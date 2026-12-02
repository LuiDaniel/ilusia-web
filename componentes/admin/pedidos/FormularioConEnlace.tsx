"use client";

import { type ReactNode, useActionState, useRef, useState } from "react";
import { ESTADO_INICIAL } from "../../../servidor/comun/formularios";
import type { EstadoConEnlace } from "../../../servidor/pedidos/acciones";
import { AvisoFormulario } from "../AvisoFormulario";
import { BotonGuardar } from "../BotonGuardar";
import { ContextoFormulario } from "../contextoFormulario";

/**
 * Formulario que, si sale bien, muestra UNA vez el link de edición recién generado con el
 * botón para enviarlo por WhatsApp. En la base solo queda su hash: al recargar ya no se ve.
 */
export function FormularioConEnlace({
  accion,
  children,
  etiquetaBoton,
  etiquetaPendiente = "Procesando…",
}: {
  accion: (anterior: EstadoConEnlace, datos: FormData) => Promise<EstadoConEnlace>;
  children?: ReactNode;
  etiquetaBoton: string;
  etiquetaPendiente?: string;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL as EstadoConEnlace);
  const [copiado, setCopiado] = useState(false);
  const version = useRef({ estado, numero: 0 });
  if (version.current.estado !== estado) {
    version.current = { estado, numero: version.current.numero + 1 };
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  if (estado.ok && estado.enlace) {
    return (
      <div className="enlace-generado" role="status">
        <p>
          <strong>{estado.mensaje}</strong> Envía este link al cliente ahora: por seguridad no se
          vuelve a mostrar (si se pierde, genera uno nuevo).
        </p>
        <code>{estado.enlace}</code>
        <div className="enlace-generado__acciones">
          {estado.enlaceWhatsapp && (
            <a className="btn" href={estado.enlaceWhatsapp} target="_blank" rel="noopener">
              Enviar link por WhatsApp
            </a>
          )}
          <button className="btn-sec" type="button" onClick={() => copiar(estado.enlace ?? "")}>
            {copiado ? "¡Copiado!" : "Copiar link"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <ContextoFormulario.Provider value={estado}>
      <form key={version.current.numero} action={enviar} className="formulario" noValidate>
        {children}
        <AvisoFormulario />
        <BotonGuardar etiqueta={etiquetaBoton} etiquetaPendiente={etiquetaPendiente} />
      </form>
    </ContextoFormulario.Provider>
  );
}
