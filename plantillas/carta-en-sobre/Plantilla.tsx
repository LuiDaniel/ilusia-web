"use client";

import { useEffect, useState } from "react";
import { fechaLarga, type PropsPlantilla, valorParaMostrar } from "../../lib/plantillas";
import { config } from "./config";
import e from "./Plantilla.module.css";

/** Cuándo empieza a escribirse la carta (después de abrirse el sobre, ver el CSS). */
const INICIO_ESCRITURA_MS = 2600;
/** Toda la carta se escribe en ~9 s como máximo, sin bajar de 18 ms por letra. */
const DURACION_MAXIMA_MS = 9000;

/** Carta en sobre: el sobre se abre, la carta sale y se escribe sola. */
export default function CartaEnSobre({ datos, modo, fotos = [] }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const para = ver("para");
  const mensaje = ver("mensaje");
  const despedida = ver("despedida") || "Con amor";
  const de = ver("de");
  const fecha = fechaLarga(ver("fecha"));

  // Por letras reales (emojis incluidos), no por unidades de UTF-16.
  const letras = Array.from(mensaje);
  // En el editor la vista previa sigue lo que se escribe: sin efecto de máquina de escribir.
  const escribir = modo !== "editor";
  const [escritas, setEscritas] = useState(escribir ? 0 : letras.length);
  const total = letras.length;

  useEffect(() => {
    if (!escribir || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setEscritas(total);
      return;
    }
    setEscritas(0);
    const paso = Math.max(18, Math.min(45, DURACION_MAXIMA_MS / Math.max(total, 1)));
    let reloj: ReturnType<typeof setInterval> | undefined;
    const espera = setTimeout(() => {
      reloj = setInterval(() => {
        setEscritas((n) => {
          if (n + 1 >= total && reloj) clearInterval(reloj);
          return Math.min(n + 1, total);
        });
      }, paso);
    }, INICIO_ESCRITURA_MS);
    return () => {
      clearTimeout(espera);
      if (reloj) clearInterval(reloj);
    };
  }, [escribir, total]);

  const mostradas = escribir ? escritas : total;
  const termino = mostradas >= total;

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      <div className={e.escena}>
        <div className={e.sobre} aria-hidden="true">
          <div className={e.sobreFondo} />
          <div className={e.cartita} />
          <div className={e.sobreFrente} />
          <div className={e.solapa} />
        </div>

        <article className={e.carta} aria-label={para ? `Carta para ${para}` : "Carta"}>
          {fecha && <p className={e.fecha}>{fecha}</p>}
          {para && <p className={e.para}>Para {para}:</p>}
          {/* Lectores de pantalla: la carta completa de una vez; en pantalla, letra por letra. */}
          <p className="oculto">{mensaje}</p>
          <p className={e.mensaje} aria-hidden="true">
            {letras.slice(0, mostradas).join("")}
            {!termino && <span className={e.cursor} />}
          </p>
          <div className={`${e.cierre} ${termino ? e.visible : ""}`}>
            <p className={e.despedida}>{despedida},</p>
            {de && <p className={e.firma}>{de}</p>}
          </div>
          {/* Para quien no quiere esperar a que se escriba sola. */}
          {!termino && (
            <button className={e.saltar} type="button" onClick={() => setEscritas(total)}>
              Ver la carta completa
            </button>
          )}
        </article>
      </div>

      {fotos.length > 0 && (
        <ul className={`${e.fotos} ${termino ? e.visible : ""}`} aria-label="Fotos">
          {fotos.map((url, i) => (
            <li key={url}>
              <img src={url} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
