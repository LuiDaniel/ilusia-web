/**
 * Música del regalo (plan Plus): por ahora solo un enlace de YouTube o Spotify que pega el
 * comprador (docs/negocio.md: nunca subimos canciones comerciales). Se guarda normalizado, sin la
 * URL original, y se reproduce con el reproductor oficial de cada servicio.
 */

export type Musica =
  | { servicio: "youtube"; id: string }
  | { servicio: "spotify"; tipo: "track" | "album" | "playlist"; id: string };

export const MAXIMO_ENLACE_MUSICA = 300;

const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const ID_SPOTIFY = /^[A-Za-z0-9]{22}$/;

/** Un enlace pegado → música, o null si no es de YouTube ni de Spotify. */
export function leerEnlaceMusica(texto: string): Musica | null {
  let url: URL;
  try {
    url = new URL(texto.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  const partes = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    const id = partes[0] ?? "";
    return ID_YOUTUBE.test(id) ? { servicio: "youtube", id } : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      partes[0] === "watch"
        ? (url.searchParams.get("v") ?? "")
        : ["shorts", "embed", "live"].includes(partes[0] ?? "")
          ? (partes[1] ?? "")
          : "";
    return ID_YOUTUBE.test(id) ? { servicio: "youtube", id } : null;
  }
  if (host === "open.spotify.com") {
    // Los enlaces pueden traer el idioma primero: /intl-es/track/ID.
    const desde = partes[0]?.startsWith("intl-") ? 1 : 0;
    const tipo = partes[desde];
    const id = partes[desde + 1] ?? "";
    if ((tipo === "track" || tipo === "album" || tipo === "playlist") && ID_SPOTIFY.test(id)) {
      return { servicio: "spotify", tipo, id };
    }
  }
  return null;
}

/** Lo guardado en la base (JSON) → música válida, o null. */
export function musicaGuardada(valor: unknown): Musica | null {
  if (!valor || typeof valor !== "object") return null;
  const m = valor as Record<string, unknown>;
  if (m.servicio === "youtube" && typeof m.id === "string" && ID_YOUTUBE.test(m.id)) {
    return { servicio: "youtube", id: m.id };
  }
  if (
    m.servicio === "spotify" &&
    (m.tipo === "track" || m.tipo === "album" || m.tipo === "playlist") &&
    typeof m.id === "string" &&
    ID_SPOTIFY.test(m.id)
  ) {
    return { servicio: "spotify", tipo: m.tipo, id: m.id };
  }
  return null;
}

/** Dirección del reproductor embebido. YouTube en su dominio sin cookies. */
export function urlReproductor(musica: Musica, { reproducir }: { reproducir: boolean }): string {
  if (musica.servicio === "youtube") {
    return `https://www.youtube-nocookie.com/embed/${musica.id}?autoplay=${reproducir ? 1 : 0}&playsinline=1&rel=0`;
  }
  return `https://open.spotify.com/embed/${musica.tipo}/${musica.id}`;
}

/** El enlace para mostrarlo de nuevo en el editor. */
export function enlaceDeMusica(musica: Musica): string {
  return musica.servicio === "youtube"
    ? `https://youtu.be/${musica.id}`
    : `https://open.spotify.com/${musica.tipo}/${musica.id}`;
}
