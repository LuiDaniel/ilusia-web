// Campo de WhatsApp: botón con la bandera y el código, más el número.
// Empieza en el país del celular. Si se escribe o pega un número con código, la bandera cambia sola.
import { escapar } from "./comun.js";
import { afinar, bandera, esFrecuente, LARGOS, paisDelCelular, PAISES, separarCodigo } from "./paises.js";

const cifrasDe = (t) => t.replace(/\D/g, "");
const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** `valor`: un número guardado, con código de país. */
export function crearTelefono(input, valor = "") {
  let pais = paisDelCelular();
  const caja = document.createElement("div");
  caja.className = "telefono";
  const boton = Object.assign(document.createElement("button"), { type: "button", className: "pais" });
  boton.setAttribute("aria-haspopup", "dialog");
  input.replaceWith(caja);
  caja.append(boton, input);

  const poner = (nuevo) => {
    pais = nuevo;
    boton.innerHTML = `${bandera(pais.iso)}<span>+${pais.codigo}</span>${icono("abrir")}`;
    boton.setAttribute("aria-label", `País: ${pais.nombre}, +${pais.codigo}. Cambiar`);
  };

  /** Reconoce el código en lo escrito, lo pasa al botón y deja solo el número. */
  function leer() {
    const texto = input.value.trim().replace(/^00/, "+");
    const cifras = cifrasDe(texto);
    let hallado = null;
    if (texto.startsWith("+")) hallado = separarCodigo(cifras);
    else if (LARGOS[pais.iso] && cifras.length > LARGOS[pais.iso]) {
      // Con el código pero sin el "+": solo si lo que queda mide justo lo de ese país.
      const posible = separarCodigo(cifras);
      if (posible && LARGOS[posible.pais.iso] === posible.resto.length) hallado = posible;
    }
    if (hallado) {
      input.value = hallado.resto;
      poner(hallado.pais);
    } else if (!texto.startsWith("+")) {
      const afinado = afinar(pais, cifras); // +1 y +7: el país depende de las primeras cifras
      if (afinado !== pais) poner(afinado);
    }
  }

  function nacional() {
    let n = cifrasDe(input.value);
    if (pais.iso !== "IT") n = n.replace(/^0+/, ""); // el 0 inicial no se usa con código de país, salvo en Italia
    if (pais.iso === "MX" && n.length === 11) n = n.replace(/^1/, "");
    if (pais.iso === "AR" && n.length === 10) n = `9${n}`; // WhatsApp lo pide en Argentina
    return n;
  }

  poner(pais);
  if (valor) { input.value = `+${cifrasDe(valor)}`; leer(); }
  input.addEventListener("input", leer);
  boton.addEventListener("click", () => elegirPais(boton, pais, (nuevo) => {
    if (nuevo) {
      poner(nuevo);
      if (input.value.trim().startsWith("+")) input.value = ""; // era un código a medio escribir
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    (nuevo ? input : boton).focus();
  }));

  return {
    /** Solo cifras, con código de país. Vacío si no se escribió nada. */
    get valor() { const n = nacional(); return n ? pais.codigo + n : ""; },
    /** Qué está mal en lo escrito, o vacío si está bien o no hay nada. */
    get error() {
      if (!input.value.trim()) return "";
      if (input.value.trim().startsWith("+")) return "No reconocemos ese código de país. Elígelo en la bandera.";
      const n = nacional(), largo = LARGOS[pais.iso];
      if (largo && n.length !== largo) return `Un celular de ${pais.nombre} tiene ${largo} números.`;
      if (pais.iso === "PE" && !n.startsWith("9")) return "Un celular de Perú empieza con 9.";
      return /^\d{8,15}$/.test(pais.codigo + n) && n.length >= 4 ? "" : "Escribe el número completo.";
    },
  };
}

/** La lista: en computadora sale junto al botón; en el celular sube desde abajo. */
function elegirPais(boton, actual, alCerrar) {
  const d = document.createElement("dialog");
  d.className = "paises";
  d.setAttribute("aria-label", "Elige el país");
  const demas = PAISES.filter((p) => p !== actual);
  const fila = (p) => `<li data-texto="${escapar(simple(p.nombre))}" data-codigo="${p.codigo}"><button type="button" value="${p.iso}" ${p === actual ? 'aria-current="true"' : ""}>${bandera(p.iso)}<span>${escapar(p.nombre)}</span><small>+${p.codigo}</small></button></li>`;
  d.innerHTML = `<div class="paises-cabeza"><b>Elige el país</b><button type="button" class="enlace" data-cerrar>Cerrar</button></div>
    <div class="paises-buscar">${icono("buscar")}<input type="search" aria-label="Buscar país o código" placeholder="Buscar país o código" autocomplete="off" enterkeyhint="done"></div>
    <ul>${[actual, ...demas.filter(esFrecuente)].map(fila).join("")}<li class="separador">Más países</li>${demas.filter((p) => !esFrecuente(p)).map(fila).join("")}</ul>
    <p class="paises-nada" role="status" hidden>Ningún país coincide.</p>`;
  document.body.append(d);

  const lista = d.querySelector("ul"), buscar = d.querySelector("input");
  const computadora = matchMedia("(min-width: 761px)").matches;
  let elegido = null;
  const elegir = (iso) => { elegido = PAISES.find((p) => p.iso === iso); d.close(); };
  const visibles = () => [...lista.querySelectorAll("li:not([hidden]) button")];

  buscar.addEventListener("input", () => {
    const t = simple(buscar.value.trim()), codigo = cifrasDe(t);
    lista.querySelector(".separador").hidden = Boolean(t);
    for (const li of lista.querySelectorAll("[data-texto]")) li.hidden = !(codigo ? li.dataset.codigo.startsWith(codigo) : li.dataset.texto.includes(t));
    lista.scrollTop = 0;
    d.querySelector(".paises-nada").hidden = visibles().length > 0;
  });
  d.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target === buscar) { e.preventDefault(); const [primero] = visibles(); if (primero) elegir(primero.value); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const todos = visibles(), i = todos.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
    (i < 0 ? buscar : todos[Math.min(i, todos.length - 1)])?.focus();
  });
  d.addEventListener("click", (e) => {
    const b = e.target.closest("li button");
    if (b) elegir(b.value);
    else if (e.target === d || e.target.closest("[data-cerrar]")) d.close();
  });
  const cerrarAlCambiar = () => d.close(); // al girar o cambiar el tamaño, ya no estaría junto al botón
  d.addEventListener("close", () => {
    removeEventListener("resize", cerrarAlCambiar);
    document.documentElement.style.overflow = "";
    d.remove();
    alCerrar(elegido);
  });

  document.documentElement.style.overflow = "hidden";
  if (computadora) {
    const r = boton.getBoundingClientRect(), alto = 380;
    d.style.left = `${Math.min(r.left, innerWidth - 356)}px`;
    if (innerHeight - r.bottom > alto + 16 || r.top < alto + 16) d.style.top = `${Math.max(12, Math.min(r.bottom + 8, innerHeight - alto - 12))}px`;
    else d.style.top = `${r.top - alto - 8}px`;
  }
  d.showModal();
  if (computadora) { buscar.focus(); addEventListener("resize", cerrarAlCambiar); }
  else lista.querySelector("button").focus({ preventScroll: true }); // sin abrir el teclado hasta que toque buscar
}
