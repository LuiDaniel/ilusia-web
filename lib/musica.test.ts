import { describe, expect, it } from "vitest";
import { enlaceDeMusica, leerEnlaceMusica, musicaGuardada, urlReproductor } from "./musica";

describe("leerEnlaceMusica", () => {
  it("entiende los enlaces de YouTube", () => {
    const esperado = { servicio: "youtube", id: "dQw4w9WgXcQ" };
    for (const enlace of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s",
      "https://youtu.be/dQw4w9WgXcQ?si=abc",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com/shorts/dQw4w9WgXcQ",
    ]) {
      expect(leerEnlaceMusica(enlace), enlace).toEqual(esperado);
    }
  });

  it("entiende los enlaces de Spotify", () => {
    expect(
      leerEnlaceMusica("https://open.spotify.com/intl-es/track/4uLU6hMCjMI75M1A2tKUQC?si=x"),
    ).toEqual({ servicio: "spotify", tipo: "track", id: "4uLU6hMCjMI75M1A2tKUQC" });
    expect(leerEnlaceMusica("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M")).toEqual({
      servicio: "spotify",
      tipo: "playlist",
      id: "37i9dQZF1DXcBWIGoYBM5M",
    });
  });

  it("rechaza todo lo demás", () => {
    for (const malo of [
      "",
      "hola",
      "javascript:alert(1)",
      "https://evil.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=corto",
      "https://open.spotify.com/artist/4uLU6hMCjMI75M1A2tKUQC",
    ]) {
      expect(leerEnlaceMusica(malo), malo).toBeNull();
    }
  });
});

describe("musicaGuardada y reproductor", () => {
  it("solo acepta lo que tiene la forma correcta", () => {
    expect(musicaGuardada({ servicio: "youtube", id: "dQw4w9WgXcQ" })).not.toBeNull();
    expect(musicaGuardada({ servicio: "youtube", id: "<script>" })).toBeNull();
    expect(musicaGuardada(null)).toBeNull();
  });

  it("arma el reproductor y el enlace", () => {
    const m = { servicio: "youtube", id: "dQw4w9WgXcQ" } as const;
    expect(urlReproductor(m, { reproducir: true })).toBe(
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0",
    );
    expect(enlaceDeMusica(m)).toBe("https://youtu.be/dQw4w9WgXcQ");
  });
});
