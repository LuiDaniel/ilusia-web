// Países, códigos de teléfono y banderas para el campo de WhatsApp.

const DATOS = `AF93 AL355 DE49 AD376 AO244 AG1 SA966 DZ213 AR54 AM374 AW297 AU61 AT43 AZ994 BS1 BD880 BB1 BH973 BE32 BZ501 BJ229 BM1 BY375 BO591 BA387
BW267 BR55 BN673 BG359 BF226 BI257 BT975 CV238 KH855 CM237 CA1 QA974 TD235 CL56 CN86 CY357 CO57 KM269 CG242 CD243 KP850 KR82 CI225 CR506 HR385 CU53
CW599 DK45 DM1 EC593 EG20 SV503 AE971 ER291 SK421 SI386 ES34 US1 EE372 SZ268 ET251 PH63 FI358 FJ679 FR33 GA241 GM220 GE995 GH233 GI350 GD1 GR30 GL299
GP590 GT502 GF594 GN224 GQ240 GW245 GY592 HT509 HN504 HK852 HU36 IN91 ID62 IQ964 IR98 IE353 IS354 KY1 IL972 IT39 JM1 JP81 JO962 KZ7 KE254 KG996 KI686
KW965 LA856 LS266 LV371 LB961 LR231 LY218 LI423 LT370 LU352 MO853 MK389 MG261 MY60 MW265 MV960 ML223 MT356 MA212 MQ596 MU230 MR222 MX52 FM691 MD373
MC377 MN976 ME382 MS1 MZ258 MM95 NA264 NR674 NP977 NI505 NE227 NG234 NO47 NC687 NZ64 OM968 NL31 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PF689 PL48
PT351 PR1 GB44 CF236 CZ420 DO1 RE262 RW250 RO40 RU7 WS685 KN1 SM378 VC1 LC1 ST239 SN221 RS381 SC248 SL232 SG65 SX1 SY963 SO252 LK94 ZA27 SD249 SS211
SE46 CH41 SR597 TH66 TW886 TZ255 TJ992 TL670 TG228 TO676 TT1 TN216 TM993 TR90 TV688 TC1 UA380 UG256 UY598 UZ998 VU678 VE58 VG1 VI1 VN84 YE967 DJ253
ZM260 ZW263`;

let nombres;
try { nombres = new Intl.DisplayNames("es", { type: "region" }); } catch { /* navegador antiguo: se ve la sigla */ }
export const PAISES = DATOS.split(/\s+/).map((x) => ({ iso: x.slice(0, 2), codigo: x.slice(2), nombre: nombres?.of(x.slice(0, 2)) ?? x.slice(0, 2) }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
export const paisPorIso = (iso) => PAISES.find((p) => p.iso === iso);

/* ---------- Qué país es un número ---------- */

// Varios países comparten el +1 y el +7: los distinguen las cifras siguientes.
const ZONAS_1 = {
  PR: "787 939", DO: "809 829 849", AG: "268", BS: "242", BB: "246", BM: "441", DM: "767", GD: "473", KY: "345", JM: "876 658", MS: "664",
  KN: "869", VC: "784", LC: "758", SX: "721", TT: "868", TC: "649", VG: "284", VI: "340",
  CA: "204 226 236 249 250 263 289 306 343 354 365 367 368 382 387 403 416 418 428 431 437 438 450 468 474 506 514 519 548 579 581 584 587 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905",
};
export function afinar(pais, resto) {
  if (pais.codigo === "1" && resto.length >= 3) {
    const zona = resto.slice(0, 3);
    return paisPorIso(Object.keys(ZONAS_1).find((iso) => ZONAS_1[iso].split(" ").includes(zona)) ?? "US");
  }
  if (pais.codigo === "7" && resto) return paisPorIso(/^[67]/.test(resto) ? "KZ" : "RU");
  return pais;
}
const PRINCIPAL = { 1: "US", 7: "RU" };
/** Ningún código es el comienzo de otro: basta con encontrar el primero que coincida. */
export function separarCodigo(cifras) {
  for (let n = 1; n <= 3; n++) {
    const codigo = cifras.slice(0, n);
    if (codigo.length < n) return null;
    const pais = PRINCIPAL[codigo] ? paisPorIso(PRINCIPAL[codigo]) : PAISES.find((p) => p.codigo === codigo);
    if (pais) return { pais: afinar(pais, cifras.slice(n)), resto: cifras.slice(n) };
  }
  return null;
}

/** Cifras de un celular, sin el código. Solo donde el largo es fijo. */
export const LARGOS = { PE: 9, BO: 8, CL: 9, CO: 10, EC: 9, VE: 10, MX: 10, UY: 8, PY: 9, CR: 8, GT: 8, HN: 8, SV: 8, NI: 8, PA: 8, CU: 8, ES: 9, US: 10, CA: 10, PR: 10, DO: 10 };

/* ---------- El país del celular ---------- */

const POR_ZONA = {
  Lima: "PE", La_Paz: "BO", Santiago: "CL", Bogota: "CO", Guayaquil: "EC", Caracas: "VE", Buenos_Aires: "AR", Mexico_City: "MX", Montevideo: "UY",
  Asuncion: "PY", Sao_Paulo: "BR", Costa_Rica: "CR", Panama: "PA", Guatemala: "GT", Tegucigalpa: "HN", El_Salvador: "SV", Managua: "NI",
  Santo_Domingo: "DO", Havana: "CU", Puerto_Rico: "PR", Madrid: "ES", New_York: "US", Chicago: "US", Denver: "US", Los_Angeles: "US",
};
/** Primero la zona horaria (dónde está), después el idioma del celular (es-PE) y al final Perú. No pide permiso de ubicación. */
export function paisDelCelular() {
  const zona = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  const conocido = POR_ZONA[zona.split("/").pop()];
  if (conocido) return paisPorIso(conocido);
  const porZona = PAISES.find(({ iso }) => {
    try { const l = new Intl.Locale(`und-${iso}`); return (l.getTimeZones?.() ?? l.timeZones ?? []).includes(zona); } catch { return false; }
  });
  if (porZona) return porZona;
  for (const idioma of navigator.languages ?? []) {
    const pais = paisPorIso(/-([A-Z]{2})\b/.exec(idioma)?.[1]);
    if (pais) return pais;
  }
  return paisPorIso("PE");
}

/* ---------- Banderas ----------
   Windows no dibuja las banderas de los emojis: las más usadas van dibujadas y el resto usa el emoji. */

const caja = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}H${x}z"/>`;
const franjas = (colores, pesos, vertical) => {
  const largo = vertical ? 24 : 16, total = pesos.reduce((a, b) => a + b, 0);
  let en = 0;
  return colores.map((c, i) => { const t = (pesos[i] / total) * largo, d = vertical ? caja(en, 0, t, 16, c) : caja(0, en, 24, t, c); en += t; return d; }).join("");
};
const H = (colores, pesos = colores.map(() => 1)) => franjas(colores, pesos, false);
const V = (colores, pesos = colores.map(() => 1)) => franjas(colores, pesos, true);
const punto = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const estrella = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2, l = i % 2 ? r * .4 : r;
  return `${(x + l * Math.cos(a)).toFixed(2)} ${(y + l * Math.sin(a)).toFixed(2)}`;
}).join("L")}z"/>`;
const B = "#fff";
const DIBUJOS = {
  PE: V(["#d91023", B, "#d91023"]),
  BO: H(["#d52b1e", "#f9e300", "#007934"]),
  CL: H([B, "#d52b1e"]) + caja(0, 0, 8, 8, "#0039a6") + estrella(4, 4, 2.6, B),
  CO: H(["#fcd116", "#003893", "#ce1126"], [2, 1, 1]),
  EC: H(["#ffdd00", "#034ea2", "#ed1c24"], [2, 1, 1]) + `<ellipse cx="12" cy="8" rx="2.4" ry="3.2" fill="#8c5a2b"/><ellipse cx="12" cy="8" rx="1.3" ry="2" fill="#7cc4e8"/>`,
  VE: H(["#ffcc00", "#00247d", "#cf142b"]) + [[7.6, 9.6], [9, 8], [11, 7.1], [13, 7.1], [15, 8], [16.4, 9.6]].map(([x, y]) => punto(x, y, .65, B)).join(""),
  AR: H(["#74acdf", B, "#74acdf"]) + punto(12, 8, 1.9, "#f6b40e"),
  MX: V(["#006847", B, "#ce1126"]) + punto(12, 8, 2, "#8c6239"),
  UY: H([B, "#0038a8", B, "#0038a8", B, "#0038a8", B, "#0038a8", B]) + caja(0, 0, 9, 8.9, B) + punto(4.5, 4.4, 2.4, "#fcd116"),
  PY: H(["#d52b1e", B, "#0038a8"]) + `<circle cx="12" cy="8" r="1.7" fill="none" stroke="#3f7d3a" stroke-width=".9"/>`,
  BR: caja(0, 0, 24, 16, "#009b3a") + `<path fill="#fedf00" d="M12 1.800 22 8l-10 6.200L2 8z"/>` + punto(12, 8, 3.4, "#002776"),
  CR: H(["#002b7f", B, "#ce1126", B, "#002b7f"], [1, 1, 2, 1, 1]),
  PA: caja(0, 0, 24, 16, B) + caja(12, 0, 12, 8, "#d21034") + caja(0, 8, 12, 8, "#005293") + estrella(6, 4.1, 2.7, "#005293") + estrella(18, 12.1, 2.7, "#d21034"),
  GT: V(["#4997d0", B, "#4997d0"]) + punto(12, 8, 1.9, "#5a9a4a"),
  HN: H(["#0073cf", B, "#0073cf"]) + [[12, 8], [8.5, 6.8], [8.5, 9.2], [15.5, 6.8], [15.5, 9.2]].map(([x, y]) => estrella(x, y, 1.1, "#0073cf")).join(""),
  SV: H(["#0f47af", B, "#0f47af"]) + punto(12, 8, 2, "#d9a520") + punto(12, 8, 1, "#3f7d3a"),
  NI: H(["#0067c6", B, "#0067c6"]) + `<path fill="none" stroke="#d9a520" stroke-width=".8" d="M12 6.200 14 9.600h-4z"/>`,
  DO: caja(0, 0, 24, 16, B) + caja(0, 0, 10, 6.4, "#002d62") + caja(14, 0, 10, 6.4, "#ce1126") + caja(0, 9.6, 10, 6.4, "#ce1126") + caja(14, 9.6, 10, 6.4, "#002d62"),
  CU: H(["#002a8f", B, "#002a8f", B, "#002a8f"]) + `<path fill="#cf142b" d="M0 0l12 8-12 8z"/>` + estrella(4, 8, 2.5, B),
  PR: H(["#ed0000", B, "#ed0000", B, "#ed0000"]) + `<path fill="#0050f0" d="M0 0l12 8-12 8z"/>` + estrella(4, 8, 2.5, B),
  ES: H(["#aa151b", "#f1bf00", "#aa151b"], [1, 2, 1]) + caja(5.5, 6, 2.6, 3.8, "#aa151b"),
  US: H(["#b22234", B, "#b22234", B, "#b22234", B, "#b22234"]) + caja(0, 0, 11, 9.15, "#3c3b6e") + [2, 5.5, 9].flatMap((x) => [2.3, 4.6, 6.9].map((y) => punto(x, y, .7, B))).join(""),
  CA: V(["#d80621", B, "#d80621"], [1, 2, 1]) + `<path fill="#d80621" d="m12 3 1 2 1.300-.6-.4 2.600 1.600-1 .3 1 1.200.1-1.400 2.200.4.900-3.300.5V13h-1.400v-2.300L8 10.200l.4-.9L7 7.100 8.200 7l.3-1 1.600 1-.4-2.600L11 5z"/>`,
  GB: caja(0, 0, 24, 16, "#012169") + `<path stroke="#fff" stroke-width="3.200" d="m0 0 24 16M24 0 0 16"/><path stroke="#c8102e" stroke-width="1.200" d="m0 0 24 16M24 0 0 16"/><path stroke="#fff" stroke-width="5" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3" d="M12 0v16M0 8h24"/>`,
  IT: V(["#009246", B, "#ce2b37"]),
  FR: V(["#0055a4", B, "#ef4135"]),
  DE: H(["#111", "#dd0000", "#ffce00"]),
  PT: V(["#006600", "#ff0000"], [2, 3]) + punto(9.6, 8, 2.8, "#ffcc00") + punto(9.6, 8, 1.4, "#d00"),
};
/** Los que van primero en la lista. */
export const esFrecuente = (p) => p.iso in DIBUJOS;
const emoji = (iso) => String.fromCodePoint(...[...iso].map((l) => 0x1f1a5 + l.charCodeAt(0)));
export const bandera = (iso) => (DIBUJOS[iso]
  ? `<svg class="bandera" viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DIBUJOS[iso]}</svg>`
  : `<span class="bandera emoji" aria-hidden="true">${emoji(iso)}</span>`);
