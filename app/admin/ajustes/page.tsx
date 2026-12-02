import { CampoTexto } from "../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { FormularioAdmin } from "../../../componentes/admin/FormularioAdmin";
import { centimosASolesCampo } from "../../../lib/dinero";
import { guardarAjustes } from "../../../servidor/ajustes/acciones";
import { leerAjustesAdmin } from "../../../servidor/ajustes/consultasAdmin";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";

export const metadata = { title: "Ajustes" };

/** Ajustes del negocio. Los datos de pago (Yape, Plin, transferencia) llegan en la fase 3. */
export default async function AjustesAdmin() {
  await exigirModuloEnPagina("ajustes");
  const a = await leerAjustesAdmin();

  return (
    <>
      <EncabezadoAdmin
        titulo="Ajustes"
        descripcion="Datos del negocio que usa toda la tienda. Los administradores y sus roles se cambian en Cloudflare (ver docs/infraestructura.md)."
      />

      <FormularioAdmin accion={guardarAjustes} etiquetaBoton="Guardar ajustes">
        <section className="formulario__seccion" aria-labelledby="sec-contacto">
          <h2 id="sec-contacto">Contacto y redes</h2>
          <CampoTexto
            nombre="whatsapp"
            etiqueta="WhatsApp del negocio"
            inicial={a.whatsapp}
            maximo={30}
            placeholder="51987654321"
            ayuda="Con código de país, sin + ni espacios. Todos los botones «Lo quiero» y «Escríbenos» de la tienda usan este número. Vacío, WhatsApp pide elegir el contacto."
          />
          <div className="formulario__rejilla formulario__rejilla--2">
            <CampoTexto
              nombre="tiktok"
              etiqueta="TikTok"
              tipo="url"
              inicial={a.tiktok}
              maximo={200}
              placeholder="https://www.tiktok.com/@…"
              ayuda="Si lo dejas vacío, no aparece en el pie de la tienda."
            />
            <CampoTexto
              nombre="instagram"
              etiqueta="Instagram"
              tipo="url"
              inicial={a.instagram}
              maximo={200}
              placeholder="https://www.instagram.com/…"
              ayuda="Si lo dejas vacío, no aparece en el pie de la tienda."
            />
          </div>
        </section>

        <section className="formulario__seccion" aria-labelledby="sec-reglas">
          <h2 id="sec-reglas">Reglas</h2>
          <div className="formulario__rejilla formulario__rejilla--2">
            <CampoTexto
              nombre="vip_desde"
              etiqueta="Precio «desde» del plan VIP (S/)"
              inicial={centimosASolesCampo(a.vipDesdeCentimos)}
              maximo={10}
              ayuda="Se muestra en la sección Planes."
            />
            <CampoTexto
              nombre="mas_pedido_minimo"
              etiqueta="Ventas mínimas para «Más pedido»"
              tipo="number"
              minimo="1"
              paso="1"
              inicial={String(a.masPedidoMinimoVentas)}
              ayuda="Ventas en 30 días que hacen falta para mostrar la insignia (nunca se inventa)."
            />
            <CampoTexto
              nombre="horas_para_pagar"
              etiqueta="Horas para pagar un pedido"
              tipo="number"
              minimo="1"
              paso="1"
              inicial={String(a.horasParaPagar)}
              ayuda="Pasado ese tiempo, un pedido sin pago se cancela solo (fase 3)."
            />
            <CampoTexto
              nombre="dias_vigencia_basico"
              etiqueta="Días de vigencia del plan Básico"
              tipo="number"
              minimo="1"
              paso="1"
              inicial={String(a.diasVigenciaBasico)}
              ayuda="Cuánto dura el link de un regalo Básico (fase 3)."
            />
          </div>
        </section>
      </FormularioAdmin>
    </>
  );
}
