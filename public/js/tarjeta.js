// La tarjeta de oro del servicio VIP: se inclina con el mouse o, en el celular, al pasar por la pantalla.
import { NEGOCIO } from "./config.js";

const tope = (n) => Math.max(-1, Math.min(1, n));

for (const marco of document.querySelectorAll(".vip")) {
  const escena = marco.querySelector(".vip-escena");
  const inclinar = (x, y) => { escena.style.setProperty("--gx", tope(x).toFixed(3)); escena.style.setProperty("--gy", tope(y).toFixed(3)); };
  if (matchMedia("(hover: hover)").matches) {
    marco.addEventListener("pointermove", (e) => {
      const r = escena.getBoundingClientRect();
      inclinar((e.clientX - r.left - r.width / 2) / (r.width * .9), (e.clientY - r.top - r.height / 2) / r.height);
    });
    marco.addEventListener("pointerleave", () => { escena.style.removeProperty("--gx"); escena.style.removeProperty("--gy"); });
  } else {
    let pendiente = false;
    const seguir = () => {
      pendiente = false;
      const r = escena.getBoundingClientRect();
      const lugar = (r.top + r.height / 2) / innerHeight; // 1 abajo, 0 arriba
      if (lugar > -.2 && lugar < 1.2) inclinar(1 - lugar * 2, .3 - lugar * .6);
    };
    addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(seguir); } }, { passive: true });
    seguir();
  }
}

/** El nombre escrito en un campo aparece grabado en la tarjeta. */
export function grabarNombre(campo) {
  const lugar = document.querySelector(".tarjeta-oro .duena b");
  const vacio = lugar.textContent;
  const grabar = () => { const n = campo.value.trim(); lugar.textContent = n ? n.replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase()) : vacio; };
  campo.addEventListener("input", grabar);
  grabar();
}

for (const el of document.querySelectorAll("[data-vip-precio]")) {
  if (NEGOCIO.vipDesde) el.textContent = `Desde ${NEGOCIO.moneda} ${NEGOCIO.vipDesde}`;
}
