// El cuadro medieval del inicio: el video se descarga al acercarse, se mueve solo mientras se ve y se puede pausar.
const video = document.getElementById("reino-video"), boton = document.getElementById("reino-pausa");
const ahorra = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
let parado = Boolean(ahorra); // lo decidió la persona, no el desplazamiento

const mostrar = () => {
  boton.classList.toggle("parado", video.paused);
  boton.setAttribute("aria-label", video.paused ? "Reproducir el video" : "Pausar el video");
};
const andar = () => video.play().catch(() => {}); // sin permiso para moverse solo (ahorro de batería), queda la imagen y el botón
video.addEventListener("play", mostrar);
video.addEventListener("pause", mostrar);
boton.addEventListener("click", () => {
  parado = !video.paused;
  if (parado) video.pause(); else andar();
});
new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) video.pause();
  else if (!parado) andar();
}, { rootMargin: "200px" }).observe(video);
mostrar();
boton.hidden = false;
