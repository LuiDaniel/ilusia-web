import { CampoArea } from "../../../componentes/admin/CampoArea";
import { CampoTexto } from "../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../componentes/admin/EncabezadoAdmin";
import { FormularioAdmin } from "../../../componentes/admin/FormularioAdmin";
import type { ClaveContenido } from "../../../lib/contenidoInicial";
import { exigirModuloEnPagina } from "../../../servidor/auth/pagina";
import { guardarContenido } from "../../../servidor/contenido/acciones";
import { camposDe, TITULOS_CONTENIDO, valoresIniciales } from "../../../servidor/contenido/campos";
import { leerContenidoActual } from "../../../servidor/contenido/consultasAdmin";
import { CLAVES_CONTENIDO } from "../../../servidor/contenido/esquemas";

export const metadata = { title: "Contenido" };

/** Textos de la tienda editables sin tocar código. Cada uno tiene su límite de caracteres. */
export default async function ContenidoAdmin() {
  await exigirModuloEnPagina("contenido");
  const contenido = await leerContenidoActual();

  return (
    <>
      <EncabezadoAdmin
        titulo="Contenido"
        descripcion="Los textos de la página de ventas. El límite de caracteres evita que un texto largo rompa el diseño. Las páginas legales llegan en la fase 5."
      />

      {CLAVES_CONTENIDO.map((clave: ClaveContenido) => {
        const valor = contenido[clave];
        const campos = camposDe(clave, valor as never);
        const iniciales = valoresIniciales(campos, valor);
        const { titulo, ayuda } = TITULOS_CONTENIDO[clave];

        return (
          <section className="tarjeta-admin" key={clave} aria-labelledby={`c-${clave}`}>
            <div>
              <h2 id={`c-${clave}`}>{titulo}</h2>
              <p className="campo-admin__ayuda">{ayuda}</p>
            </div>
            <FormularioAdmin accion={guardarContenido}>
              <input type="hidden" name="clave" value={clave} />
              {campos.map((campo) =>
                campo.area ? (
                  <CampoArea
                    key={campo.ruta}
                    nombre={campo.ruta}
                    etiqueta={`${campo.etiqueta} (máx. ${campo.maximo})`}
                    inicial={iniciales[campo.ruta]}
                    maximo={campo.maximo}
                    filas={3}
                  />
                ) : (
                  <CampoTexto
                    key={campo.ruta}
                    nombre={campo.ruta}
                    etiqueta={`${campo.etiqueta} (máx. ${campo.maximo})`}
                    inicial={iniciales[campo.ruta]}
                    maximo={campo.maximo}
                  />
                ),
              )}
            </FormularioAdmin>
          </section>
        );
      })}
    </>
  );
}
