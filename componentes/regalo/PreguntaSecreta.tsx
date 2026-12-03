"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { responderPregunta } from "../../servidor/regalos/accionesPublicas";

/**
 * Pide la respuesta antes de mostrar el regalo (docs/flujo-de-compra.md §3.5). La comprobación
 * es del servidor; si acierta, deja una cookie y la página se vuelve a pedir con el regalo.
 */
export function PreguntaSecreta({ codigo, pregunta }: { codigo: string; pregunta: string }) {
  const router = useRouter();
  const [respuesta, setRespuesta] = useState("");
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();

  const enviar = (evento: React.FormEvent) => {
    evento.preventDefault();
    iniciar(async () => {
      const r = await responderPregunta(codigo, respuesta);
      if (r.ok) {
        router.refresh();
      } else {
        setMensaje(r.mensaje);
      }
    });
  };

  return (
    <div className="regalo__portada">
      <form className="clave" onSubmit={enviar}>
        <span className="clave__candado" aria-hidden="true">
          🔒
        </span>
        <h1 className="clave__titulo">Antes de abrirlo, responde:</h1>
        <label className="clave__pregunta" htmlFor="respuesta-secreta">
          {pregunta}
        </label>
        <input
          id="respuesta-secreta"
          className="clave__campo"
          value={respuesta}
          onChange={(e) => setRespuesta(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          maxLength={80}
          required
          aria-invalid={mensaje ? true : undefined}
          aria-describedby={mensaje ? "error-respuesta" : "ayuda-respuesta"}
        />
        {mensaje ? (
          <p id="error-respuesta" className="clave__error" role="alert">
            {mensaje}
          </p>
        ) : (
          <p id="ayuda-respuesta" className="clave__ayuda">
            No importan las mayúsculas ni las tildes.
          </p>
        )}
        <button className="btn" type="submit" disabled={enviando}>
          {enviando ? "Comprobando…" : "Abrir"}
        </button>
      </form>
    </div>
  );
}
