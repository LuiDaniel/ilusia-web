const PAPELITOS = 26;
const COLORES = 5;
const DURACION_MS = 1100;

/** Easter egg: el globo del logo revienta en confeti. No hace nada con movimiento reducido. */
export function lanzarConfeti(origen: HTMLElement): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const caja = origen.getBoundingClientRect();

  for (let i = 0; i < PAPELITOS; i++) {
    const papel = document.createElement("span");
    papel.className = `confeti confeti--${i % COLORES}`;
    papel.style.left = `${caja.left + 18}px`;
    papel.style.top = `${caja.top + 12}px`;
    papel.style.setProperty("--dx", `${Math.random() * 260 - 60}px`);
    papel.style.setProperty("--dy", `${Math.random() * 220 + 40}px`);
    papel.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
    document.body.appendChild(papel);
    setTimeout(() => papel.remove(), DURACION_MS);
  }
}
