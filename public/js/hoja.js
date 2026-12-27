// En pantallas chicas, la vista previa es una hoja que sube desde abajo y se arrastra con el dedo.
import { $ } from "./comun.js";

export function crearHoja() {
  const chica = matchMedia("(max-width: 1000px)");
  const hoja = crearGesto({
    recorrido: () => $("hoja").offsetHeight,
    pintar(p) {
      $("hoja").style.transform = chica.matches ? `translateY(${((1 - p) * 105).toFixed(2)}%)` : "";
      $("velo").style.opacity = chica.matches ? Math.max(0, Math.min(1, p)) * .45 : 0;
    },
    alCambiar(si) {
      $("hoja").inert = chica.matches && !si;
      $("velo").style.pointerEvents = chica.matches && si ? "auto" : "none";
      $("zona-formulario").inert = $("barra-vista").inert = chica.matches && si;
    },
  });
  hoja.arrastrable($("tirador"));
  const cerrar = () => { hoja.irA(0); $("ver").focus({ preventScroll: true }); };
  $("ver").addEventListener("click", () => { hoja.irA(1); $("tirador").focus({ preventScroll: true }); });
  $("velo").addEventListener("click", cerrar);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && hoja.meta === 1) cerrar(); });
  chica.addEventListener("change", () => hoja.poner(0));
  hoja.poner(0);
}
