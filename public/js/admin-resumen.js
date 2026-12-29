import { $, api, dinero, escapar, fecha, mostrarError, precio } from "./comun.js";
import { NOMBRE_ESTADO } from "./admin.js";

/* ---------- Textos y números ---------- */

const numero = (n) => n.toLocaleString("es-PE");
const cuantos = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`;
const porciento = (parte, total) => (total ? `${Math.round((parte / total) * 100)}%` : "0%");
const soles = (centavos) => dinero(centavos).replace(/\.00$/, "");
/** Cloudflare cuenta los GB de mil en mil. */
function peso(bytes) {
  const [n, u] = bytes >= 1e9 ? [bytes / 1e9, "GB"] : bytes >= 1e6 ? [bytes / 1e6, "MB"] : [bytes / 1e3, "KB"];
  return `${n.toLocaleString("es-PE", { maximumFractionDigits: n < 10 ? 1 : 0 })} ${u}`;
}

const ORIGENES = { directo: "Link directo o WhatsApp", google: "Google", tiktok: "TikTok", instagram: "Instagram", facebook: "Facebook", whatsapp: "WhatsApp", youtube: "YouTube", otro: "Otros sitios" };
const PAGINAS = { inicio: "Inicio", regalos: "Catálogo", reino: "El Reino", vip: "Servicio VIP", producto: "Un producto", crear: "Personalizar", pedido: "Pago y edición", "mis-pedidos": "Mis pedidos", legales: "Condiciones y reclamos" };
const PAGOS = { tarjeta: "Tarjeta", yape: "Yape o Plin", gratis: "Regalos gratis" };
const EQUIPOS = { celular: "Celular", computadora: "Computadora" };
const PERIODOS = { 7: "los 7 días anteriores", 30: "los 30 días anteriores", 90: "los 90 días anteriores", 365: "los 12 meses anteriores" };
const paises = new Intl.DisplayNames("es", { type: "region" });
/** Del Perú llega la región; del resto, el código del país. */
const lugar = (t) => (!t ? "Sin dato" : t === "PE" ? "Perú" : /^[A-Z]{2}$/.test(t) ? paises.of(t) : t.replace(/\s+(Region|Province|Department)$/i, ""));

/* ---------- Fechas: "2026-12-29" es un día de Perú, sin hora ---------- */

const aFecha = (dia) => new Date(`${dia}T12:00:00Z`);
const mover = (dia, n) => new Date(aFecha(dia).getTime() + n * 864e5).toISOString().slice(0, 10);
const escribir = (dia, como) => aFecha(dia).toLocaleDateString("es", { timeZone: "UTC", ...como });
const corta = (dia) => escribir(dia, { day: "numeric", month: "short" });

/** Rellena los días sin movimiento y, si son muchos, los junta por semana o por mes. */
function agrupar({ serie, desde, hoy }) {
  const inicio = desde || [serie[0]?.dia ?? hoy, mover(hoy, -6)].sort()[0];
  const total = Math.round((aFecha(hoy) - aFecha(inicio)) / 864e5) + 1;
  const modo = total <= 31 ? "dia" : total <= 120 ? "semana" : "mes";
  const datos = new Map(serie.map((d) => [d.dia, d]));
  const grupos = new Map();
  for (let i = 0; i < total; i++) {
    const dia = mover(inicio, i);
    // Las semanas se cuentan hacia atrás desde hoy, para que la última esté completa.
    const clave = modo === "dia" ? dia : modo === "mes" ? dia.slice(0, 7) : Math.floor((total - 1 - i) / 7);
    const g = grupos.get(clave) ?? { de: dia, ingresos: 0, ventas: 0, gratis: 0, pedidos: 0, visitas: 0, vistas: 0 };
    g.a = dia;
    for (const [k, v] of Object.entries(datos.get(dia) ?? {})) if (k !== "dia") g[k] += v;
    grupos.set(clave, g);
  }
  return [...grupos.values()].map((g) => ({
    ...g,
    corto: modo === "mes" ? escribir(g.de, { month: "short" }) : corta(g.de),
    largo: g.de === g.a ? escribir(g.de, { weekday: "long", day: "numeric", month: "long" }) : `${corta(g.de)} al ${escribir(g.a, { day: "numeric", month: "short", year: "numeric" })}`,
  }));
}

/* ---------- Gráficos ---------- */

/** El tope del eje: un número redondo cuya mitad también lo es. */
function tope(maximo, minimo) {
  if (maximo <= minimo) return minimo;
  const base = 10 ** Math.floor(Math.log10(maximo));
  return [1, 2, 4, 6, 8, 10].map((x) => x * base).find((x) => x >= maximo && x >= 2);
}

/** Columnas por fecha. Se leen con el mouse, el dedo o las flechas del teclado; todos los números están también en la tabla. */
function columnas(raiz, puntos, { titulo, valor, minimo, eje, detalle }) {
  const alto = tope(Math.max(...puntos.map(valor)), minimo);
  const cada = Math.ceil(puntos.length / 6);
  const conFecha = (i) => (puntos.length - 1 - i) % cada === 0;
  raiz.innerHTML = `<div class="grafico" tabindex="0" role="group" aria-label="${escapar(titulo)}. Usa las flechas para leer cada fecha.">
    ${[1, .5, 0].map((p) => `<span class="reja" style="--y:${p}">${eje(alto * p)}</span>`).join("")}
    <div class="columnas">${puntos.map((p) => `<span><i style="height:${(valor(p) / alto) * 100}%"${valor(p) ? "" : " hidden"}></i></span>`).join("")}</div>
    <div class="fechas" aria-hidden="true">${puntos.map((p, i) => `<span>${conFecha(i) ? `<b${((puntos.length - 1 - i) / cada) % 2 ? ' class="alterna"' : ""}>${escapar(p.corto)}</b>` : ""}</span>`).join("")}</div>
    <output class="lectura" hidden></output></div>`;
  const grafico = raiz.firstElementChild, barras = [...grafico.querySelectorAll(".columnas > span")], globo = grafico.querySelector(".lectura");
  let actual = -1;
  function leer(i) {
    barras[actual]?.classList.remove("leida");
    actual = i;
    globo.hidden = i < 0;
    if (i < 0) return;
    const p = puntos[i], [fuerte, ...resto] = detalle(p);
    barras[i].classList.add("leida");
    globo.replaceChildren(Object.assign(document.createElement("strong"), { textContent: fuerte }), ...[...resto, p.largo].filter(Boolean).map((t) => Object.assign(document.createElement("span"), { textContent: t })));
    const centro = barras[i].offsetLeft + barras[i].offsetWidth / 2 + barras[i].parentElement.offsetLeft, medio = globo.offsetWidth / 2;
    globo.style.left = `${Math.max(medio, Math.min(grafico.clientWidth - medio, centro))}px`;
  }
  const debajo = (e) => {
    const caja = barras[0].parentElement.getBoundingClientRect();
    leer(Math.max(0, Math.min(puntos.length - 1, Math.floor(((e.clientX - caja.left) / caja.width) * puntos.length))));
  };
  grafico.addEventListener("pointermove", debajo);
  grafico.addEventListener("pointerdown", debajo);
  grafico.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leer(-1); });
  grafico.addEventListener("focus", () => { if (grafico.matches(":focus-visible")) leer(actual < 0 ? puntos.length - 1 : actual); });
  grafico.addEventListener("blur", () => leer(-1));
  grafico.addEventListener("keydown", (e) => {
    const paso = { ArrowLeft: actual - 1, ArrowRight: actual + 1, Home: 0, End: puntos.length - 1 }[e.key];
    if (paso === undefined) return;
    e.preventDefault();
    leer(Math.max(0, Math.min(puntos.length - 1, paso)));
  });
}

/** Lista de barras: cada una con su nombre y su número a la vista. */
function barras(el, filas, vacio, maximo = Math.max(1, ...filas.map((f) => f.valor))) {
  el.innerHTML = filas.length ? filas.map((f) => `<li><span>${escapar(f.nombre)}</span><b>${escapar(f.texto)}</b>${f.nota ? `<small>${escapar(f.nota)}</small>` : ""}<i style="--p:${(f.valor / maximo) * 100}%"></i></li>`).join("")
    : `<li class="nada">${escapar(vacio)}</li>`;
}
/** Las primeras de una lista; las demás se suman en "Otros". */
function primeras(filas, n, otros = "Otros") {
  if (filas.length <= n + 1) return filas;
  return [...filas.slice(0, n), { nombre: otros, cantidad: filas.slice(n).reduce((t, f) => t + f.cantidad, 0) }];
}

function comparar(ahora, antes, dias) {
  if (!antes) return "";
  const cambio = Math.round(((ahora - antes) / antes) * 100);
  return cambio ? `${numero(Math.abs(cambio))}% ${cambio > 0 ? "más" : "menos"} que en ${PERIODOS[dias]}` : `Igual que en ${PERIODOS[dias]}`;
}

/* ---------- Lo que depende de las fechas ---------- */

function pintarPeriodo(r) {
  const { total: t, anterior, dias } = r;
  const puntos = agrupar(r);
  $("ingresos").textContent = dinero(t.ingresos);
  $("ingresos-antes").textContent = comparar(t.ingresos, anterior?.ingresos, dias) || (t.ventas ? "" : "Todavía no hay ventas en estas fechas.");
  columnas($("grafico-ingresos"), puntos, {
    titulo: "Ingresos por fecha", valor: (p) => p.ingresos, minimo: 2000, eje: (n) => soles(n),
    detalle: (p) => [dinero(p.ingresos), cuantos(p.ventas, "venta", "ventas")],
  });

  const cifra = (nombre, valor, nota = "") => `<div class="bloque"><p class="suave">${nombre}</p><p class="cifra">${valor}</p>${nota ? `<p class="suave chico">${nota}</p>` : ""}</div>`;
  $("cifras").innerHTML = cifra("Ventas", numero(t.ventas), t.gratis ? `y ${cuantos(t.gratis, "regalo gratis", "regalos gratis")}` : "")
    + cifra("Promedio por venta", t.ventas ? dinero(Math.round(t.ingresos / t.ventas)) : "Sin ventas")
    + cifra("Pedidos recibidos", numero(t.pedidos), "Pagados o no")
    + cifra("Regalos abiertos", numero(r.abiertos), "Veces que alguien abrió su link");

  $("visitas").textContent = numero(t.visitas);
  // Contar empezó después que la tienda: sin esta nota, los días de antes parecerían sin gente.
  const nuevo = r.visitas_desde && (!r.desde || r.visitas_desde > r.desde);
  $("visitas-antes").textContent = !r.visitas_desde ? "Se empiezan a contar desde ahora. No incluye las tuyas mientras tengas el panel abierto."
    : `${cuantos(t.vistas, "página vista", "páginas vistas")}. ${nuevo ? `Se cuentan desde el ${escribir(r.visitas_desde, { day: "numeric", month: "long", year: "numeric" })}.` : comparar(t.visitas, anterior?.visitas, dias)}`;
  columnas($("grafico-visitas"), puntos, {
    titulo: "Visitas por fecha", valor: (p) => p.visitas, minimo: 10, eje: numero,
    detalle: (p) => [cuantos(p.visitas, "visita", "visitas"), cuantos(p.vistas, "página vista", "páginas vistas")],
  });

  const e = r.embudo;
  $("embudo-nota").textContent = "Cuántas veces pasó cada cosa, desde que se cuentan las visitas.";
  const pasos = [["Vieron un producto", e.vieron], ["Empezaron a personalizar", e.empezaron], ["Hicieron el pedido", e.pedidos], ["Pagaron o era gratis", e.pagados]];
  barras($("embudo"), e.vieron || e.pedidos ? pasos.map(([nombre, valor], i) => ({ nombre, valor, texto: numero(valor) + (i && e.vieron ? ` (${porciento(valor, e.vieron)})` : "") })) : [], "Aparecerá cuando alguien mire un producto.");

  const repartir = (id, lista, nombres, vacio, n = 6) => {
    const suma = lista.reduce((s, x) => s + x.cantidad, 0);
    const filas = primeras(lista.map((x) => ({ ...x, nombre: typeof nombres === "function" ? nombres(x.nombre) : nombres[x.nombre] ?? x.nombre })), n);
    barras($(id), filas.map((x) => ({ nombre: x.nombre, valor: x.cantidad, texto: `${numero(x.cantidad)} (${porciento(x.cantidad, suma)})` })), vacio);
  };
  const sinVisitas = "Todavía no hay visitas en estas fechas.";
  repartir("origenes", r.origenes, ORIGENES, sinVisitas, 8);
  repartir("paginas", r.paginas, PAGINAS, sinVisitas, 9);
  repartir("lugares", r.lugares, lugar, sinVisitas);
  repartir("equipos", r.equipos, EQUIPOS, sinVisitas);
  barras($("pagos"), ["yape", "tarjeta", "gratis"].map((m) => r.pagos.find((p) => p.nombre === m)).filter(Boolean).map((p) => ({ nombre: PAGOS[p.nombre], valor: p.total, texto: dinero(p.total), nota: p.nombre === "gratis" ? cuantos(p.cantidad, "regalo", "regalos") : cuantos(p.cantidad, "venta", "ventas") })), "Todavía no hay ventas en estas fechas.");
  barras($("estados"), ["pagado", "pendiente", "rechazado", "cancelado"].map((n) => r.estados.find((x) => x.nombre === n)).filter(Boolean).map((x) => ({ nombre: { pagado: "Pagados", pendiente: "Esperan el pago", rechazado: "Rechazados", cancelado: "Cancelados" }[x.nombre], valor: x.cantidad, texto: numero(x.cantidad), nota: dinero(x.total) })), "Todavía no hay pedidos en estas fechas.");

  $("tabla-fechas").innerHTML = `<table><thead><tr>${["Fecha", "Ingresos", "Ventas", "Gratis", "Pedidos", "Visitas", "Páginas vistas"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead>
    <tbody>${puntos.toReversed().map((p) => `<tr><th scope="row">${escapar(p.largo)}</th>${[dinero(p.ingresos), ...[p.ventas, p.gratis, p.pedidos, p.visitas, p.vistas].map(numero)].map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

  const celda = (nombre, x) => `<td data-nombre="${nombre}">${x}</td>`;
  $("productos").innerHTML = r.productos.length ? `<table class="de-productos"><thead><tr>${["Producto", "Vistas", "Pedidos", "Ventas", "Regalos abiertos", "Ingresos"].map((x) => `<th scope="col">${x}</th>`).join("")}</tr></thead>
    <tbody>${r.productos.map((p) => `<tr><th scope="row"><span class="mini">${p.portada ? `<img src="${escapar(p.portada)}" alt="" loading="lazy">` : ""}</span><span>${p.id ? `<a href="/admin/productos/${p.id}">${escapar(p.nombre)}</a>` : escapar(p.nombre)}
      <small>${p.id ? precio(p.precio) : "Ya lo borraste"}${p.id && p.estado !== "publicado" ? `, ${NOMBRE_ESTADO[p.estado].toLowerCase()}` : ""}</small></span></th>${celda("Vistas", numero(p.vistas))}${celda("Pedidos", numero(p.pedidos))}${celda("Ventas", numero(p.ventas))}${celda("Abiertos", numero(p.abiertos))}${celda("Ingresos", dinero(p.ingresos))}</tr>`).join("")}</tbody></table>`
    : '<p class="suave">Todavía no hay productos.</p>';
}

/* ---------- Lo de ahora ---------- */

function pintarAhora(r) {
  const a = r.ahora, d = r.serie.find((x) => x.dia === r.hoy) ?? { ingresos: 0, ventas: 0, visitas: 0 };
  $("hoy").textContent = `Hoy: ${dinero(d.ingresos)} en ${cuantos(d.ventas, "venta", "ventas")}, y ${cuantos(d.visitas, "visita", "visitas")}`;
  const tareas = [
    a.pendientes && ["/admin/pedidos?estado=pendiente", "bolsa", cuantos(a.pendientes, "pedido espera su pago", "pedidos esperan su pago"), dinero(a.por_cobrar)],
    a.reclamos && ["/admin/reclamos", "libro", cuantos(a.reclamos, "reclamo por responder", "reclamos por responder"), "La ley pone un plazo"],
    !a.qr && ["/admin/yape", "qr", "Falta subir tu QR de Yape", "Para que te paguen sin escribirte antes"],
  ].filter(Boolean);
  $("por-hacer").hidden = !tareas.length;
  $("por-hacer").innerHTML = tareas.map(([url, dibujo, titulo, nota]) => `<li><a href="${url}">${icono(dibujo)}<span><b>${titulo}</b><small>${nota}</small></span>${icono("sigue")}</a></li>`).join("");

  $("tienda").innerHTML = [
    ["Vendido desde el inicio", dinero(a.vendido)], ["Clientes que compraron", numero(a.clientes)], ["Regalos activos", numero(a.activos)], ["Vencen en 30 días", numero(a.por_vencer)], ["Links bloqueados", numero(a.bloqueados)],
    ["Productos publicados", numero(a.productos.publicado)], ["Ocultos o borradores", numero(a.productos.oculto + a.productos.borrador)], ["Pago con tarjeta", a.tarjeta ? "Activo" : "Apagado"], ["QR de Yape", `<a href="/admin/yape">${a.qr ? "Activo" : "Falta subirlo"}</a>`],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");

  $("recientes").innerHTML = r.recientes.length ? `<ul class="filas">${r.recientes.map((p) => `<li><div><a href="/admin/pedidos/${p.id}">${escapar(p.cliente)}</a><p class="suave chico">${escapar(p.producto_nombre)}, ${fecha(p.creado_en, true)}</p></div>
    <code>${escapar(p.codigo)}</code><span class="monto">${precio(p.precio)}</span><span class="estado ${p.estado}">${NOMBRE_ESTADO[p.estado]}</span></li>`).join("")}</ul>` : '<p class="suave">Aparecerán aquí cuando alguien haga un pedido.</p>';
}

function medidor(nombre, { usado, gratis }, nota) {
  const parte = usado / gratis, nivel = parte >= .95 ? "lleno" : parte >= .8 ? "casi" : "";
  const queda = parte >= 1 ? "Pasaste lo gratis: Cloudflare cobra lo que sobra." : `${nivel ? "Atención: te" : "Te"} quedan ${peso(gratis - usado)} gratis.`;
  return `<div class="medidor ${nivel}"><p><b>${nombre}</b><span>${peso(usado)} de ${peso(gratis)}</span></p>
    <div role="meter" aria-label="${nombre}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round(parte * 100))}" aria-valuetext="${peso(usado)} de ${peso(gratis)}"><i style="width:${Math.min(100, parte * 100)}%"></i></div>
    <p class="suave chico">${parte > 0 && parte < .01 ? "Menos del 1% usado" : `${Math.round(parte * 100)}% usado`}. ${queda} ${nota}</p></div>`;
}

async function medirEspacio() {
  try {
    const { archivos, base, regalos, grupos } = await api("GET", "/admin/resumen/espacio");
    const NOMBRES = { clientes: "Fotos y canciones de tus clientes", tienda: "Tu QR de Yape", sueltos: "Archivos sin producto" };
    const productos = grupos.filter((g) => g.tipo === "producto"), resto = productos.slice(8);
    const filas = [...productos.slice(0, 8), ...grupos.filter((g) => g.tipo !== "producto"),
      ...(resto.length ? [{ nombre: `Otros ${resto.length} productos`, tam: resto.reduce((n, g) => n + g.tam, 0), archivos: resto.reduce((n, g) => n + g.archivos, 0) }] : [])].sort((a, b) => b.tam - a.tam);
    $("espacio").innerHTML = `<h2>Espacio en Cloudflare</h2>
      ${medidor("Archivos (R2)", archivos, `${cuantos(archivos.cantidad, "archivo", "archivos")} en total.`)}
      ${medidor("Base de datos (D1)", base, `Guarda pedidos, productos, visitas y los textos de ${cuantos(regalos, "regalo", "regalos")}.`)}
      <div><h3>Qué ocupa más en R2</h3><ul class="lista-barras" id="ocupa"></ul></div>`;
    barras($("ocupa"), filas.map((g) => ({ nombre: NOMBRES[g.tipo] ?? g.nombre, valor: g.tam, texto: peso(g.tam), nota: cuantos(g.archivos, "archivo", "archivos") })), "Todavía no hay archivos.");
  } catch (e) {
    $("espacio").innerHTML = `<h2>Espacio en Cloudflare</h2><p class="suave">No se pudo medir. Recarga la página para intentarlo de nuevo.</p>`;
    console.error(e);
  }
  $("espacio").removeAttribute("aria-busy");
}

/* ---------- Carga ---------- */

const botones = [...$("periodos").querySelectorAll("button")];
let dias = new URLSearchParams(location.search).get("dias") ?? "30";
if (!botones.some((b) => b.value === dias)) dias = "30";
let ultima = 0;

async function cargar() {
  const turno = ++ultima;
  for (const b of botones) b.setAttribute("aria-pressed", b.value === dias);
  $("tablero").setAttribute("aria-busy", "true"); // lo anterior se queda, más claro, hasta que llegue lo nuevo
  try {
    const r = await api("GET", `/admin/resumen?dias=${dias}`);
    if (turno !== ultima) return;
    mostrarError($("alerta"), null);
    $("contenido").hidden = false;
    pintarAhora(r);
    pintarPeriodo(r);
  } catch (e) {
    if (turno !== ultima) return;
    if ($("contenido").hidden) $("hoy").textContent = "";
    mostrarError($("alerta"), e);
  }
  $("tablero").removeAttribute("aria-busy");
}
$("periodos").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.value === dias) return;
  dias = b.value;
  history.replaceState(null, "", `?dias=${dias}`);
  cargar();
});
addEventListener("pageshow", cargar);
medirEspacio();
