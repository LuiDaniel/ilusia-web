"use client";

import { useRef, useState, useTransition } from "react";
import { MAXIMO_BYTES_FOTO, medidasAchicadas } from "../../lib/fotos";
import { quitarFotoDelRegalo } from "../../servidor/regalos/accionesPlus";

export type FotoEditor = { id: string; url: string };

type Props = {
  token: string;
  maximo: number;
  fotos: FotoEditor[];
  alCambiar: (fotos: FotoEditor[]) => void;
};

type Comprimida = { blob: Blob; ancho: number; alto: number };

/**
 * Achica la foto (lado mayor 1600 px) y la comprime en el navegador: una foto de celular de
 * 4 MB queda en ~200 KB. WebP si el navegador sabe crearlo; si no, JPEG.
 */
async function comprimir(archivo: File): Promise<Comprimida> {
  const imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const { ancho, alto } = medidasAchicadas(imagen.width, imagen.height);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const contexto = lienzo.getContext("2d");
  if (!contexto) throw new Error("Sin canvas");
  contexto.drawImage(imagen, 0, 0, ancho, alto);
  imagen.close();

  const crear = (tipo: string, calidad: number) =>
    new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, tipo, calidad));
  let blob = await crear("image/webp", 0.82);
  if (blob?.type !== "image/webp") blob = await crear("image/jpeg", 0.85);
  // Si aún pesa mucho (foto con mucho detalle), una pasada con menos calidad.
  if (blob && blob.size > MAXIMO_BYTES_FOTO) blob = await crear("image/jpeg", 0.7);
  if (!blob) throw new Error("No se pudo comprimir");
  return { blob, ancho, alto };
}

/** Fotos del plan Plus: subir (con compresión), ver y quitar. */
export function FotosPlus({ token, maximo, fotos, alCambiar }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(0);
  const [quitando, iniciar] = useTransition();
  const quedan = maximo - fotos.length;

  async function subir(archivos: FileList) {
    setMensaje(null);
    const elegidas = Array.from(archivos).slice(0, Math.max(0, quedan));
    if (archivos.length > elegidas.length) {
      setMensaje(`Tu plan permite ${maximo} fotos: subimos solo las primeras.`);
    }
    let actuales = fotos;
    for (const archivo of elegidas) {
      setSubiendo((n) => n + 1);
      try {
        if (!archivo.type.startsWith("image/")) throw new Error("No es una imagen");
        const { blob, ancho, alto } = await comprimir(archivo);
        const datos = new FormData();
        datos.set("token", token);
        datos.set("foto", blob, blob.type === "image/webp" ? "foto.webp" : "foto.jpg");
        datos.set("ancho", String(ancho));
        datos.set("alto", String(alto));
        const r = await fetch("/api/subidas", { method: "POST", body: datos });
        const cuerpo = (await r.json().catch(() => ({}))) as Partial<FotoEditor> & {
          mensaje?: string;
        };
        if (!r.ok || !cuerpo.id || !cuerpo.url) {
          setMensaje(cuerpo.mensaje ?? "No pudimos subir una foto. Inténtalo otra vez.");
          break;
        }
        actuales = [...actuales, { id: cuerpo.id, url: cuerpo.url }];
        alCambiar(actuales);
      } catch {
        setMensaje("No pudimos leer una de las fotos. Prueba con otra (JPG, PNG o HEIC).");
      } finally {
        setSubiendo((n) => n - 1);
      }
    }
    if (entrada.current) entrada.current.value = "";
  }

  function quitar(id: string) {
    iniciar(async () => {
      const r = await quitarFotoDelRegalo(token, id);
      if (r.ok) alCambiar(fotos.filter((f) => f.id !== id));
      else setMensaje(r.mensaje);
    });
  }

  return (
    <section className="editor__fotos" aria-labelledby="titulo-fotos">
      <h3 id="titulo-fotos" className="editor__etiqueta-campo">
        Fotos ({fotos.length} de {maximo})
      </h3>
      {fotos.length > 0 && (
        <ul className="editor__miniaturas">
          {fotos.map((f, i) => (
            <li key={f.id}>
              <img src={f.url} alt={`Foto ${i + 1}`} />
              <button
                type="button"
                className="editor__quitar-foto"
                onClick={() => quitar(f.id)}
                disabled={quitando}
              >
                Quitar<span className="oculto"> foto {i + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {quedan > 0 && (
        <>
          <label className="btn-sec editor__subir" htmlFor="subir-fotos">
            {subiendo > 0 ? "Subiendo…" : "Agregar fotos"}
          </label>
          <input
            ref={entrada}
            id="subir-fotos"
            className="oculto"
            type="file"
            accept="image/*"
            multiple
            disabled={subiendo > 0}
            onChange={(e) => e.target.files && void subir(e.target.files)}
          />
        </>
      )}
      <p className="editor__ayuda" aria-live="polite">
        {mensaje ?? "Las achicamos antes de subirlas. Solo las ve quien abre tu regalo."}
      </p>
    </section>
  );
}
