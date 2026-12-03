"use client";

import { useState, useTransition } from "react";
import { MAXIMO_PREGUNTA, MAXIMO_RESPUESTA } from "../../lib/clave";
import { leerEnlaceMusica, MAXIMO_ENLACE_MUSICA, urlReproductor } from "../../lib/musica";
import type { ResultadoEditor } from "../../servidor/regalos/accionesEditor";
import { guardarExtrasPlus } from "../../servidor/regalos/accionesPlus";

type Props = {
  token: string;
  permitePregunta: boolean;
  permiteMusica: boolean;
  preguntaInicial: string;
  tieneRespuesta: boolean;
  musicaInicial: string;
};

function ErrorCampo({ id, texto }: { id: string; texto: string | undefined }) {
  if (!texto) return null;
  return (
    <p id={id} className="editor__error">
      {texto}
    </p>
  );
}

/**
 * Pregunta secreta y música (plan Plus). Se guardan con su propio botón y valen al instante,
 * esté el regalo publicado o no. La respuesta guardada nunca se muestra: solo se reemplaza.
 */
export function ExtrasPlus({
  token,
  permitePregunta,
  permiteMusica,
  preguntaInicial,
  tieneRespuesta,
  musicaInicial,
}: Props) {
  const [pregunta, setPregunta] = useState(preguntaInicial);
  const [respuesta, setRespuesta] = useState("");
  const [quitar, setQuitar] = useState(false);
  const [musica, setMusica] = useState(musicaInicial);
  const [guardada, setGuardada] = useState(tieneRespuesta);
  const [resultado, setResultado] = useState<ResultadoEditor | null>(null);
  const [guardando, iniciar] = useTransition();

  const musicaLeida = musica.trim() ? leerEnlaceMusica(musica) : null;
  const errores = resultado?.errores ?? {};

  const guardar = (evento: React.FormEvent) => {
    evento.preventDefault();
    iniciar(async () => {
      const r = await guardarExtrasPlus({
        token,
        pregunta: quitar ? "" : pregunta,
        respuesta: quitar ? "" : respuesta,
        quitarPregunta: quitar,
        musica,
      });
      setResultado(r);
      if (r.ok) {
        setRespuesta("");
        if (quitar || pregunta.trim() === "") {
          setPregunta("");
          setGuardada(false);
          setQuitar(false);
        } else {
          setGuardada(true);
        }
      }
    });
  };

  return (
    <form className="editor__extras" onSubmit={guardar} noValidate>
      {permitePregunta && (
        <fieldset className="editor__grupo" disabled={quitar}>
          <legend>Pregunta secreta (opcional)</legend>
          <p className="editor__ayuda">
            Quien abra el link tendrá que responderla para ver el regalo.
          </p>
          <div className="editor__campo">
            <label htmlFor="extra-pregunta">Pregunta</label>
            <input
              id="extra-pregunta"
              value={pregunta}
              maxLength={MAXIMO_PREGUNTA}
              placeholder="¿Dónde fue nuestra primera cita?"
              onChange={(e) => setPregunta(e.target.value)}
              aria-invalid={errores.pregunta ? true : undefined}
              aria-describedby={errores.pregunta ? "error-extra-pregunta" : undefined}
            />
            <ErrorCampo id="error-extra-pregunta" texto={errores.pregunta} />
          </div>
          <div className="editor__campo">
            <label htmlFor="extra-respuesta">Respuesta</label>
            <input
              id="extra-respuesta"
              value={respuesta}
              maxLength={MAXIMO_RESPUESTA}
              autoComplete="off"
              placeholder={guardada ? "Ya hay una guardada. Escribe otra para cambiarla." : ""}
              onChange={(e) => setRespuesta(e.target.value)}
              aria-invalid={errores.respuesta ? true : undefined}
              aria-describedby={
                errores.respuesta ? "error-extra-respuesta" : "ayuda-extra-respuesta"
              }
            />
            <p id="ayuda-extra-respuesta" className="editor__ayuda">
              No importan mayúsculas ni tildes. Por seguridad no la mostramos después de guardarla.
            </p>
            <ErrorCampo id="error-extra-respuesta" texto={errores.respuesta} />
          </div>
        </fieldset>
      )}
      {permitePregunta && guardada && (
        <label className="editor__casilla">
          <input type="checkbox" checked={quitar} onChange={(e) => setQuitar(e.target.checked)} />
          Quitar la pregunta secreta
        </label>
      )}

      {permiteMusica && (
        <div className="editor__campo">
          <label htmlFor="extra-musica">Música (opcional)</label>
          <input
            id="extra-musica"
            type="url"
            inputMode="url"
            value={musica}
            maxLength={MAXIMO_ENLACE_MUSICA}
            placeholder="Pega el link de una canción de YouTube o Spotify"
            onChange={(e) => setMusica(e.target.value)}
            aria-invalid={errores.musica ? true : undefined}
            aria-describedby={errores.musica ? "error-extra-musica" : "ayuda-extra-musica"}
          />
          <p id="ayuda-extra-musica" className="editor__ayuda">
            Suena cuando tocan «Toca para abrir». En Spotify, la persona toca play.
          </p>
          <ErrorCampo id="error-extra-musica" texto={errores.musica} />
          {musicaLeida && (
            <iframe
              className="editor__musica"
              src={urlReproductor(musicaLeida, { reproducir: false })}
              title="Vista previa de la música"
              allow="encrypted-media"
              referrerPolicy="strict-origin"
              loading="lazy"
            />
          )}
        </div>
      )}

      <div className="editor__acciones">
        <button className="btn-sec" type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar extras"}
        </button>
        <p className="editor__estado" aria-live="polite">
          {resultado?.ok ? resultado.mensaje : ""}
        </p>
      </div>
      {resultado && !resultado.ok && resultado.mensaje && (
        <p className="editor__error editor__error--general" role="alert">
          {resultado.mensaje}
        </p>
      )}
    </form>
  );
}
