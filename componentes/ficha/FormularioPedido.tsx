"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { formatearSolesCorto } from "../../lib/formatos";
import { ESTADO_INICIAL } from "../../servidor/comun/formularios";
import { pedirDetalle } from "../../servidor/pedidos/accionesPublicas";
import { obtenerSesion } from "../comunes/analitica";
import { Icono } from "../comunes/Icono";

type Turnstile = {
  render: (elemento: HTMLElement, opciones: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT_TURNSTILE = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Carga el script de Turnstile una sola vez, recién cuando alguien abre el formulario. */
function cargarTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolver, rechazar) => {
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_TURNSTILE}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_TURNSTILE;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () =>
      window.turnstile ? resolver(window.turnstile) : rechazar(new Error("Sin Turnstile")),
    );
    script.addEventListener("error", () => rechazar(new Error("No cargó Turnstile")));
  });
}

export type PlanElegido = { clave: string; nombre: string; precioCentimos: number };

/**
 * «Pedir mi detalle»: diálogo con nombre y WhatsApp + Turnstile (anti-spam). Al enviar, el
 * servidor crea el pedido y lleva a la página de pago (docs/flujo-de-compra.md §3.2).
 */
export function FormularioPedido({
  slug,
  producto,
  plan,
  nombrePara,
  sitioTurnstile,
}: {
  slug: string;
  producto: string;
  plan: PlanElegido;
  nombrePara: string;
  sitioTurnstile: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cajaTurnstile = useRef<HTMLDivElement>(null);
  const idWidget = useRef<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [sesion, setSesion] = useState("");
  const [errorTurnstile, setErrorTurnstile] = useState(false);
  const [estado, enviar, enviando] = useActionState(pedirDetalle, ESTADO_INICIAL);

  useEffect(() => {
    if (!abierto || !cajaTurnstile.current) return;
    let cancelado = false;
    cargarTurnstile()
      .then((t) => {
        if (cancelado || !cajaTurnstile.current || idWidget.current) return;
        idWidget.current = t.render(cajaTurnstile.current, {
          sitekey: sitioTurnstile,
          language: "es",
          size: "flexible",
        });
      })
      .catch(() => setErrorTurnstile(true));
    return () => {
      cancelado = true;
    };
  }, [abierto, sitioTurnstile]);

  // Si el servidor rechazó el envío, el token ya se usó: se pide uno nuevo.
  useEffect(() => {
    if (estado.mensaje && idWidget.current) window.turnstile?.reset(idWidget.current);
  }, [estado]);

  function abrir() {
    setSesion(obtenerSesion());
    setAbierto(true);
    dialogo.current?.showModal();
  }

  const valor = (campo: string) => {
    const v = estado.valores[campo];
    return typeof v === "string" ? v : undefined;
  };

  return (
    <>
      <button className="btn" type="button" onClick={abrir}>
        <Icono nombre="regalo" />
        Pedir mi detalle
      </button>

      <dialog
        ref={dialogo}
        className="dialogo-pedido"
        aria-labelledby="titulo-pedido"
        onClose={() => setAbierto(false)}
      >
        <form action={enviar}>
          <div className="dialogo-pedido__cabeza">
            <h2 id="titulo-pedido">Pide tu {producto}</h2>
            <button
              className="dialogo-pedido__cerrar"
              type="button"
              aria-label="Cerrar"
              onClick={() => dialogo.current?.close()}
            >
              ×
            </button>
          </div>

          <p className="dialogo-pedido__total">
            <span>Plan {plan.nombre}</span>
            <strong>{formatearSolesCorto(plan.precioCentimos)}</strong>
          </p>

          <input type="hidden" name="producto" value={slug} />
          <input type="hidden" name="nivel" value={plan.clave} />
          <input type="hidden" name="sesion" value={sesion} />

          <div className="campo-pedido">
            <label htmlFor="pedido-nombre">Tu nombre</label>
            <input
              id="pedido-nombre"
              name="nombre"
              autoComplete="name"
              maxLength={60}
              required
              defaultValue={valor("nombre")}
              aria-invalid={Boolean(estado.errores.nombre)}
              aria-describedby={estado.errores.nombre ? "error-nombre" : undefined}
            />
            {estado.errores.nombre && (
              <span id="error-nombre" className="campo-pedido__error">
                {estado.errores.nombre}
              </span>
            )}
          </div>

          <div className="campo-pedido">
            <label htmlFor="pedido-whatsapp">Tu WhatsApp</label>
            <input
              id="pedido-whatsapp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder="987 654 321"
              required
              defaultValue={valor("whatsapp")}
              aria-invalid={Boolean(estado.errores.whatsapp)}
              aria-describedby={estado.errores.whatsapp ? "error-whatsapp" : "ayuda-whatsapp"}
            />
            {estado.errores.whatsapp ? (
              <span id="error-whatsapp" className="campo-pedido__error">
                {estado.errores.whatsapp}
              </span>
            ) : (
              <small id="ayuda-whatsapp">Por aquí te mandamos el link para personalizarlo.</small>
            )}
          </div>

          <div className="campo-pedido">
            <label htmlFor="pedido-para">¿Para quién es? (opcional)</label>
            <input
              id="pedido-para"
              name="nombre_para"
              maxLength={30}
              defaultValue={valor("nombre_para") ?? nombrePara}
            />
          </div>

          <div ref={cajaTurnstile} />
          {errorTurnstile && (
            <p className="dialogo-pedido__error" role="alert">
              No cargó la verificación anti-spam. Revisa tu conexión o pídelo por WhatsApp.
            </p>
          )}

          {estado.mensaje && !estado.ok && (
            <p className="dialogo-pedido__error" role="alert">
              {estado.mensaje}
            </p>
          )}

          <button className="btn" type="submit" disabled={enviando}>
            {enviando ? "Creando tu pedido…" : "Continuar al pago"}
          </button>
          <p className="pedido__nota">
            Solo usamos tu nombre y WhatsApp para este pedido. Pagas con Yape o Plin en el siguiente
            paso.
          </p>
        </form>
      </dialog>
    </>
  );
}
