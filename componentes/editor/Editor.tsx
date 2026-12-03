"use client";

import { lazy, Suspense, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { mensajeRegalo } from "../../lib/pedidos";
import type { CampoPlantilla, DatosPlantilla } from "../../lib/plantillas";
import { enlaceWhatsapp } from "../../lib/whatsapp";
import { cargadorDe, configDe } from "../../plantillas";
import { guardarRegalo, type ResultadoEditor } from "../../servidor/regalos/accionesEditor";
import { ExtrasPlus } from "./ExtrasPlus";
import { type FotoEditor, FotosPlus } from "./FotosPlus";

/** Espera desde la última tecla hasta el guardado automático del borrador. */
const ESPERA_AUTOGUARDADO_MS = 3000;

type Props = {
  token: string;
  plantilla: string;
  datosIniciales: DatosPlantilla;
  publicado: boolean;
  /** Link del regalo si ya está publicado. */
  enlaceInicial: string | null;
  /** Extras que permite el nivel (`niveles.limites`); null en Básico. */
  plus: {
    maximoFotos: number;
    permitePregunta: boolean;
    permiteMusica: boolean;
    fotos: FotoEditor[];
    pregunta: string;
    tieneRespuesta: boolean;
    musica: string;
  } | null;
};

function Campo({
  campo,
  valor,
  error,
  alCambiar,
}: {
  campo: CampoPlantilla;
  valor: string;
  error: string | undefined;
  alCambiar: (valor: string) => void;
}) {
  const id = `campo-${campo.clave}`;
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const describe = [campo.ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(" ");
  const comunes = {
    id,
    name: campo.clave,
    value: valor,
    required: campo.requerido,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describe || undefined,
  };

  let control: React.ReactNode;
  switch (campo.tipo) {
    case "texto_largo":
      control = (
        <textarea
          {...comunes}
          rows={4}
          maxLength={campo.max}
          placeholder={campo.placeholder}
          onChange={(e) => alCambiar(e.target.value)}
        />
      );
      break;
    case "opcion":
      control = (
        <select {...comunes} onChange={(e) => alCambiar(e.target.value)}>
          {!campo.requerido && <option value="">—</option>}
          {campo.opciones?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    default:
      control = (
        <input
          {...comunes}
          type={
            campo.tipo === "fecha"
              ? "date"
              : campo.tipo === "hora"
                ? "time"
                : campo.tipo === "numero"
                  ? "number"
                  : "text"
          }
          maxLength={campo.tipo === "texto" ? campo.max : undefined}
          min={campo.tipo === "numero" ? campo.min : undefined}
          max={campo.tipo === "numero" ? campo.max : undefined}
          placeholder={campo.placeholder}
          onChange={(e) => alCambiar(e.target.value)}
        />
      );
  }

  const largo = campo.tipo === "texto" || campo.tipo === "texto_largo";
  return (
    <div className="editor__campo">
      <label htmlFor={id}>
        {campo.etiqueta}
        {!campo.requerido && <span className="editor__opcional"> (opcional)</span>}
      </label>
      {control}
      <div className="editor__bajo">
        {campo.ayuda && (
          <p id={idAyuda} className="editor__ayuda">
            {campo.ayuda}
          </p>
        )}
        {largo && campo.max && (
          <p className="editor__cuenta" aria-hidden="true">
            {valor.length}/{campo.max}
          </p>
        )}
      </div>
      {error && (
        <p id={idError} className="editor__error">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Editor del comprador (docs/flujo-de-compra.md §3.4): el formulario se arma solo desde el
 * `config.ts` de la plantilla y la vista previa muestra cada letra al instante.
 * El borrador se guarda solo; «Publicar» deja el regalo en línea y muestra su link.
 */
export function Editor({
  token,
  plantilla,
  datosIniciales,
  publicado,
  enlaceInicial,
  plus,
}: Props) {
  const config = configDe(plantilla);
  const Plantilla = useMemo(() => {
    const cargar = cargadorDe(plantilla);
    return cargar ? lazy(cargar) : null;
  }, [plantilla]);

  const [datos, setDatos] = useState(datosIniciales);
  const [fotos, setFotos] = useState<FotoEditor[]>(plus?.fotos ?? []);
  const [estaPublicado, setEstaPublicado] = useState(publicado);
  const [enlace, setEnlace] = useState(enlaceInicial);
  const [resultado, setResultado] = useState<ResultadoEditor | null>(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [guardando, iniciar] = useTransition();
  const ultimo = useRef(datosIniciales);

  // Guardado automático del borrador (un regalo publicado se guarda solo con el botón).
  useEffect(() => {
    if (estaPublicado || datos === ultimo.current) return;
    const espera = setTimeout(() => {
      const enviados = datos;
      iniciar(async () => {
        const r = await guardarRegalo({ token, datos: enviados, publicar: false });
        if (r.ok) {
          ultimo.current = enviados;
          setSinGuardar(false);
        }
        setResultado(r);
      });
    }, ESPERA_AUTOGUARDADO_MS);
    return () => clearTimeout(espera);
  }, [datos, estaPublicado, token]);

  if (!config || !Plantilla) {
    return (
      <p className="editor__aviso" role="status">
        Estamos terminando este diseño. Te avisaremos por WhatsApp cuando puedas personalizarlo.
      </p>
    );
  }

  const cambiar = (clave: string, valor: string) => {
    setDatos((d) => ({ ...d, [clave]: valor }));
    setSinGuardar(true);
    setCopiado(false);
  };

  const publicar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const enviados = datos;
    iniciar(async () => {
      const r = await guardarRegalo({ token, datos: enviados, publicar: true });
      setResultado(r);
      if (r.ok) {
        ultimo.current = enviados;
        setSinGuardar(false);
        setEstaPublicado(true);
        if (r.enlace) setEnlace(r.enlace);
      }
    });
  };

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  const errores = resultado?.errores ?? {};
  let estadoGuardado = "";
  if (guardando) estadoGuardado = "Guardando…";
  else if (sinGuardar) estadoGuardado = estaPublicado ? "Tienes cambios sin publicar." : "";
  else if (resultado?.ok && !estaPublicado) estadoGuardado = "Borrador guardado.";

  return (
    <div className="editor">
      <div className="editor__columna">
        <form className="editor__formulario" onSubmit={publicar} noValidate>
          {config.campos.map((campo) => (
            <Campo
              key={campo.clave}
              campo={campo}
              valor={datos[campo.clave] ?? ""}
              error={errores[campo.clave]}
              alCambiar={(v) => cambiar(campo.clave, v)}
            />
          ))}

          <div className="editor__acciones">
            <button className="btn" type="submit" disabled={guardando}>
              {estaPublicado ? "Publicar cambios" : "Publicar"}
            </button>
            <p className="editor__estado" aria-live="polite">
              {estadoGuardado}
            </p>
          </div>
          {resultado && !resultado.ok && resultado.mensaje && (
            <p className="editor__error editor__error--general" role="alert">
              {resultado.mensaje}
            </p>
          )}

          {enlace && (
            <section className="editor__listo" aria-labelledby="titulo-listo">
              <h2 id="titulo-listo">
                {resultado?.ok && resultado.mensaje ? resultado.mensaje : "Tu regalo está en línea"}
              </h2>
              <p className="editor__enlace">{enlace}</p>
              <div className="editor__compartir">
                <a
                  className="btn"
                  href={enlaceWhatsapp(null, mensajeRegalo(enlace))}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Compartir por WhatsApp
                </a>
                <button className="btn-sec" type="button" onClick={() => copiar(enlace)}>
                  {copiado ? "¡Copiado!" : "Copiar link"}
                </button>
              </div>
              <p className="editor__ayuda">
                Puedes volver a este link para cambiar el texto cuando quieras: los cambios se ven
                al publicarlos.
              </p>
            </section>
          )}
        </form>

        {plus ? (
          <div className="editor__formulario editor__plus">
            <h2 className="editor__subtitulo">Extras del plan Plus</h2>
            {plus.maximoFotos > 0 && (
              <FotosPlus
                token={token}
                maximo={plus.maximoFotos}
                fotos={fotos}
                alCambiar={setFotos}
              />
            )}
            {(plus.permitePregunta || plus.permiteMusica) && (
              <ExtrasPlus
                token={token}
                permitePregunta={plus.permitePregunta}
                permiteMusica={plus.permiteMusica}
                preguntaInicial={plus.pregunta}
                tieneRespuesta={plus.tieneRespuesta}
                musicaInicial={plus.musica}
              />
            )}
          </div>
        ) : (
          <p className="editor__aviso-plus">
            Fotos, música y pregunta secreta vienen con el plan <strong>Plus</strong>.
          </p>
        )}
      </div>

      <section className="editor__vista" aria-label="Vista previa">
        <p className="editor__etiqueta" aria-hidden="true">
          Vista previa
        </p>
        <div className="editor__telefono">
          <div className="editor__pantalla">
            <Suspense fallback={<p className="editor__cargando">Cargando diseño…</p>}>
              <Plantilla datos={datos} modo="editor" fotos={fotos.map((f) => f.url)} />
            </Suspense>
          </div>
        </div>
      </section>
    </div>
  );
}
