"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { type TiempoJuntos, tiempoJuntos } from "../../lib/juntos";
import { fechaLarga, type PropsPlantilla, valorParaMostrar } from "../../lib/plantillas";
import { config } from "./config";
import e from "./Plantilla.module.css";

const CORAZONES = 10;

type Corazon = CSSProperties & { "--i": number };

const plural = (n: number, uno: string, varios: string) =>
  `${n.toLocaleString("es-PE")} ${n === 1 ? uno : varios}`;

const dos = (n: number) => String(n).padStart(2, "0");

/** «¡Feliz mesversario número 3!» el día que se cumple; cada 12 meses, aniversario. */
function tituloDe(t: TiempoJuntos | null): string {
  if (!t?.esMesversario) return "¡Feliz mesversario!";
  if (t.meses % 12 !== 0) return `¡Feliz mesversario número ${t.meses}!`;
  const anios = t.meses / 12;
  return anios === 1 ? "¡Feliz primer aniversario!" : `¡Feliz aniversario número ${anios}!`;
}

/** Mesversario: cuánto tiempo llevan juntos, en vivo, y sus fotos en línea de tiempo. */
export default function Mesversario({ datos, modo, fotos = [] }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const para = ver("para");
  const de = ver("de");
  const desde = ver("desde");
  const mensaje = ver("mensaje");

  // La hora se toma en el navegador (no en el servidor) para no desajustar el contador.
  const [ahora, setAhora] = useState<number | null>(null);
  useEffect(() => {
    setAhora(Date.now());
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  const t = ahora === null ? null : tiempoJuntos(desde, ahora);
  const titulo = tituloDe(t);

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      <div className={e.cielo} aria-hidden="true">
        {Array.from({ length: CORAZONES }, (_, i) => {
          const estilo: Corazon = { "--i": i };
          return (
            <span key={i} className={e.corazon} style={estilo}>
              ♥
            </span>
          );
        })}
      </div>

      <div className={e.contenido}>
        <p className={e.titulo}>{titulo}</p>
        {para && <p className={e.para}>{para}</p>}

        <div className={e.contador} aria-live="off">
          {t ? (
            <>
              <p className={e.dias}>
                <span className={e.numero}>{t.dias.toLocaleString("es-PE")}</span>
                <span>{t.dias === 1 ? "día juntos" : "días juntos"}</span>
              </p>
              <p className={e.detalle}>
                {plural(t.meses, "mes", "meses")} y {plural(t.diasDelMes, "día", "días")}
              </p>
              <p className={e.reloj} aria-hidden="true">
                {t.horas} h {dos(t.minutos)} min {dos(t.segundos)} s
              </p>
            </>
          ) : (
            <p className={e.detalle}>
              {ahora === null
                ? " "
                : desde
                  ? "Nuestra historia está por empezar 💜"
                  : "Elige la fecha en que empezaron."}
            </p>
          )}
        </div>
        {desde && fechaLarga(desde) && (
          <p className={e.desde}>Juntos desde el {fechaLarga(desde)}</p>
        )}

        {mensaje && <p className={e.mensaje}>{mensaje}</p>}
        {de && <p className={e.firma}>Te quiere, {de}</p>}

        {fotos.length > 0 && (
          <ol className={e.linea} aria-label="Nuestras fotos">
            {fotos.map((url, i) => (
              <li key={url}>
                <img src={url} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" />
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
