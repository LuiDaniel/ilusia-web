import { formatearSolesCorto } from "../../lib/formatos";
import { enlaceWhatsapp, MENSAJE_VIP } from "../../lib/whatsapp";
import type { PlanTienda } from "../../servidor/tienda/inicio";
import { Icono } from "../comunes/Icono";

/** Comparación Básico / Plus / VIP. Los precios "desde" salen de la base de datos. */
export function Planes({
  planes,
  numeroWhatsapp,
}: {
  planes: PlanTienda[];
  numeroWhatsapp: string | null;
}) {
  return (
    <section className="seccion seccion--continua" id="planes" aria-labelledby="titulo-planes">
      <div className="contenedor">
        <div className="encabezado">
          <p className="etiqueta">Planes</p>
          <h2 id="titulo-planes">Elige cuánto personalizar</h2>
        </div>
        <div className="planes">
          {planes.map((plan) => (
            <article
              key={plan.clave}
              className={`plan${plan.recomendado ? " plan--destacado" : ""} revela`}
            >
              {plan.recomendado && <span className="plan__insignia">Recomendado</span>}
              <h3>{plan.nombre}</h3>
              <p className="plan__para">{plan.bajada}</p>
              {plan.desdeCentimos !== null && (
                <p className="plan__precio">
                  <small>desde</small>
                  {formatearSolesCorto(plan.desdeCentimos)}
                </p>
              )}
              <ul>
                {plan.beneficios.map((beneficio) => (
                  <li key={beneficio.texto} className={beneficio.incluido ? undefined : "no"}>
                    <Icono nombre={beneficio.incluido ? "check" : "guion"} />
                    {beneficio.texto}
                  </li>
                ))}
              </ul>
              {plan.clave === "vip" ? (
                <a
                  className="btn-sec"
                  href={enlaceWhatsapp(numeroWhatsapp, MENSAJE_VIP)}
                  target="_blank"
                  rel="noopener"
                >
                  Cotizar por WhatsApp
                </a>
              ) : (
                <a className={plan.recomendado ? "btn" : "btn-sec"} href="#detalles">
                  Ver detalles
                </a>
              )}
            </article>
          ))}
        </div>
        <p className="planes__nota">El precio exacto depende del detalle que elijas.</p>
      </div>
    </section>
  );
}
