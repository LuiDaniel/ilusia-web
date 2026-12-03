"use client";

import { useState } from "react";
import { type Musica, urlReproductor } from "../../lib/musica";

/**
 * Música del regalo con el reproductor oficial de YouTube (sin cookies) o Spotify. Se monta
 * recién después de «Toca para abrir»: así el navegador permite que suene. Spotify no deja
 * reproducir solo: muestra su botón de play.
 */
export function Reproductor({ musica }: { musica: Musica }) {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const spotify = musica.servicio === "spotify";
  return (
    <aside className={`reproductor ${spotify ? "reproductor--spotify" : ""}`} aria-label="Música">
      <iframe
        className="reproductor__marco"
        src={urlReproductor(musica, { reproducir: true })}
        title={spotify ? "Reproductor de Spotify" : "Reproductor de YouTube"}
        allow="autoplay; encrypted-media"
        // Solo el dominio (nunca la ruta): YouTube lo exige (error 153) y la página no envía referrer.
        referrerPolicy="strict-origin"
        loading="eager"
      />
      <button className="reproductor__cerrar" type="button" onClick={() => setVisible(false)}>
        Quitar música
      </button>
    </aside>
  );
}
