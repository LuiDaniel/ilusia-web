import { NEGOCIO } from "./config.js";

export const $ = (id) => document.getElementById(id);
export const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const parteDeRuta = (n) => decodeURIComponent(location.pathname.split("/").filter(Boolean)[n] ?? "");

export const dinero = (centavos) =>
  `${NEGOCIO.moneda} ${(centavos / 100).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.trim();
export const precio = (centavos) => centavos == null ? "Sin precio" : centavos === 0 ? "Gratis" : dinero(centavos);
export const fecha = (iso, conHora = false) => new Date(iso).toLocaleString("es",
  { day: "numeric", month: "short", year: "numeric", ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}) });
export const whatsapp = (texto, numero = "") => `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;

export class ErrorApi extends Error {
  constructor(estado, error) {
    super(error.mensaje);
    Object.assign(this, { estado, codigo: error.codigo, detalles: error.detalles ?? [], campos: error.campos ?? {} });
  }
}

/** Pide algo al servidor. Devuelve JSON o, si es una página, su HTML. */
export async function api(metodo, ruta, { json, cuerpo, clave } = {}) {
  let r;
  try {
    r = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: { ...(json === undefined ? {} : { "Content-Type": "application/json" }), ...(clave ? { Authorization: `Bearer ${clave}` } : {}) },
      body: json === undefined ? cuerpo : JSON.stringify(json),
    });
  } catch {
    throw new ErrorApi(0, { mensaje: "No hay conexión con el servidor. Inténtalo de nuevo." });
  }
  const esJson = r.headers.get("Content-Type")?.includes("json");
  if (r.ok) return esJson ? r.json() : r.text();
  const error = (esJson && (await r.json()).error) || { mensaje: "Algo falló en el servidor. Inténtalo de nuevo." };
  if (error.codigo === "sin_sesion") {
    location.replace(`/admin/entrar?volver=${encodeURIComponent(location.pathname)}`);
    return new Promise(() => {}); // la página está cambiando
  }
  throw new ErrorApi(r.status, error);
}

/** Muestra un error dentro de un elemento con role="alert". */
export function mostrarError(el, e) {
  el.hidden = !e;
  if (!e) { el.textContent = ""; return; }
  if (!(e instanceof ErrorApi)) console.error(e);
  const mensaje = e instanceof ErrorApi || typeof e === "string" ? e.message ?? e : "Algo falló. Recarga la página.";
  el.innerHTML = `<strong>${escapar(mensaje)}</strong>`
    + (e.detalles?.length ? `<ul>${e.detalles.map((d) => `<li>${escapar(d)}</li>`).join("")}</ul>` : "");
  el.scrollIntoView({ block: "nearest" });
}

/** Ejecuta una acción con el botón desactivado y muestra el error si falla. */
export async function ocupado(boton, alerta, accion) {
  if (boton.disabled) return false;
  boton.disabled = true;
  mostrarError(alerta, null);
  try {
    await accion();
    return true;
  } catch (e) {
    mostrarError(alerta, e);
    return false;
  } finally {
    boton.disabled = false;
  }
}

let esperaAviso;
export const quitarAviso = () => { clearTimeout(esperaAviso); $("aviso")?.classList.remove("visible"); };
/** Con `fijo`, se queda hasta el siguiente aviso o hasta quitarAviso(). */
export function avisar(texto, { fijo = false } = {}) {
  let el = $("aviso");
  if (!el) {
    el = Object.assign(document.createElement("p"), { id: "aviso", className: "flotante" });
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = texto;
  el.classList.add("visible");
  clearTimeout(esperaAviso);
  if (!fijo) esperaAviso = setTimeout(quitarAviso, 3500);
}

// Botones <button data-copiar="texto"> en cualquier pantalla.
document.addEventListener("click", async (e) => {
  const boton = e.target.closest?.("[data-copiar]");
  if (!boton) return;
  try {
    await navigator.clipboard.writeText(boton.dataset.copiar);
    avisar("Copiado");
  } catch {
    prompt("Copia este texto:", boton.dataset.copiar);
  }
});

export const linkCopiable = (link, etiqueta) => `<div class="copiable"><input readonly value="${escapar(link)}" aria-label="${escapar(etiqueta)}">
  <button class="boton claro" type="button" data-copiar="${escapar(link)}">Copiar</button></div>`;

/** Pregunta con <dialog>. Devuelve null si cancela, o lo escrito (texto vacío si no hay campo). */
export function preguntar({ titulo, texto = "", boton, peligro = false, campo }) {
  const d = document.createElement("dialog");
  d.setAttribute("aria-labelledby", "pregunta");
  d.innerHTML = `<form method="dialog"><h2 id="pregunta">${escapar(titulo)}</h2>${texto ? `<p>${escapar(texto)}</p>` : ""}
    ${campo ? `<div class="campo"><label for="respuesta">${escapar(campo.etiqueta)}</label><input id="respuesta" maxlength="${campo.maximo}" ${campo.obligatorio ? "required" : ""} autocomplete="off"></div>` : ""}
    <div class="botones derecha"><button class="boton claro" type="button" data-cancelar>Cancelar</button>
    <button class="boton ${peligro ? "peligro" : ""}" value="si">${escapar(boton)}</button></div></form>`;
  document.body.append(d);
  d.querySelector("[data-cancelar]").onclick = () => d.close("");
  d.showModal();
  (d.querySelector("input") ?? d.querySelector("[data-cancelar]")).focus();
  return new Promise((listo) => {
    d.onclose = () => { listo(d.returnValue === "si" ? d.querySelector("input")?.value.trim() ?? "" : null); d.remove(); };
  });
}

/* ---------- Vistas previas: el producto, aislado en un iframe ---------- */

const AISLADO = "allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads";

const controlar = (iframe) => ({
  html(texto) { iframe.srcdoc = texto; },
  direccion(url) { iframe.src = url; },
});

/** Dentro del dibujo de un celular, de pie o acostado. `conGrande`: si está acostado, ofrece verlo en toda la pantalla. */
export function crearCelular(raiz, { conGrande = false } = {}) {
  raiz.innerHTML = `<div class="celular"><div class="pantalla"><div class="isla"></div>
    <div class="demo"><iframe title="Vista previa" sandbox="${AISLADO}"></iframe></div></div></div>
    <button class="boton claro ver-grande" type="button" hidden>${icono("ver")}Ver en grande</button>`;
  const marco = raiz.querySelector(".celular"), pantalla = raiz.querySelector(".pantalla"), abrir = raiz.querySelector(".ver-grande");
  // La página de adentro conserva su tamaño real y se reduce para caber.
  new ResizeObserver(() => pantalla.style.setProperty("--ancho", pantalla.clientWidth)).observe(pantalla);
  abrir.addEventListener("click", () => verEnGrande(marco, abrir));
  return {
    ...controlar(raiz.querySelector("iframe")),
    orientar(orientacion) {
      const acostado = orientacion === "horizontal";
      marco.classList.toggle("acostado", acostado);
      abrir.hidden = !(conGrande && acostado && marco.showPopover);
    },
  };
}

/** Agranda el mismo celular, sin moverlo de lugar: así la página de adentro no se reinicia. */
function verEnGrande(marco, boton) {
  const cerrar = Object.assign(document.createElement("button"), { type: "button", className: "boton cerrar-grande", textContent: "Cerrar" });
  const conEscape = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); salir(); } };
  function salir() {
    removeEventListener("keydown", conEscape, true);
    marco.hidePopover();
    marco.removeAttribute("popover");
    marco.classList.remove("grande");
    cerrar.remove();
    document.documentElement.style.overflow = "";
    boton.focus({ preventScroll: true });
  }
  cerrar.addEventListener("click", salir);
  addEventListener("keydown", conEscape, true);
  marco.append(cerrar);
  marco.classList.add("grande");
  marco.popover = "manual";
  marco.showPopover();
  document.documentElement.style.overflow = "hidden";
  cerrar.focus();
}

/** Panel: el mismo celular, que también puede volverse pantalla de computadora. */
export function crearVista(raiz, { conTamanos = false } = {}) {
  raiz.classList.add("muestra");
  const vista = crearCelular(raiz, { conGrande: true });
  if (!conTamanos) return vista;
  const marco = raiz.querySelector(".celular");
  raiz.insertAdjacentHTML("afterbegin", `<fieldset class="selector"><legend class="oculto">Tamaño</legend>
    <label><input type="radio" name="tamano" value="celular" checked><span>Celular</span></label>
    <label><input type="radio" name="tamano" value="escritorio"><span>Computadora</span></label></fieldset>`);
  raiz.addEventListener("change", (e) => marco.classList.toggle("escritorio", e.target.value === "escritorio"));
  return vista;
}
