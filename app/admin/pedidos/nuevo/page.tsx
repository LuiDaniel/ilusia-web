import Link from "next/link";
import { CampoSelect } from "../../../../componentes/admin/CampoSelect";
import { CampoTexto } from "../../../../componentes/admin/CampoTexto";
import { EncabezadoAdmin } from "../../../../componentes/admin/EncabezadoAdmin";
import { EstadoVacio } from "../../../../componentes/admin/EstadoVacio";
import { FormularioAdmin } from "../../../../componentes/admin/FormularioAdmin";
import { exigirModuloEnPagina } from "../../../../servidor/auth/pagina";
import { crearPedidoManual } from "../../../../servidor/pedidos/acciones";
import { listarProductosVendibles } from "../../../../servidor/pedidos/consultasAdmin";
import { MAXIMO_NOMBRE, MAXIMO_NOMBRE_PARA } from "../../../../servidor/pedidos/esquemas";

export const metadata = { title: "Pedido manual" };

/** Pedido manual: para ventas que llegan directo por WhatsApp. El precio sale del producto. */
export default async function NuevoPedido() {
  await exigirModuloEnPagina("pedidos");
  const productos = await listarProductosVendibles();

  return (
    <>
      <EncabezadoAdmin
        titulo="Pedido manual"
        descripcion="Para una venta que llegó por WhatsApp. Queda «por pagar» hasta que confirmes el pago; el precio es el del producto."
        acciones={
          <Link className="btn-tabla" href="/admin/pedidos">
            ← Pedidos
          </Link>
        }
      />

      {productos.length === 0 ? (
        <EstadoVacio
          titulo="No hay productos activos"
          texto="Activa un producto con precio antes de registrar un pedido."
        />
      ) : (
        <FormularioAdmin accion={crearPedidoManual} etiquetaBoton="Crear pedido">
          <div className="formulario__rejilla formulario__rejilla--2">
            <CampoSelect
              nombre="producto_id"
              etiqueta="Producto"
              opciones={productos.map((p) => ({ valor: p.id, texto: p.nombre }))}
            />
            <CampoSelect
              nombre="nivel"
              etiqueta="Plan"
              opciones={[
                { valor: "basico", texto: "Básico" },
                { valor: "plus", texto: "Plus" },
              ]}
              inicial="basico"
              ayuda="Si el producto no ofrece ese plan, se avisa al guardar."
            />
            <CampoTexto
              nombre="nombre"
              etiqueta="Nombre del cliente"
              maximo={MAXIMO_NOMBRE}
              requerido
            />
            <CampoTexto
              nombre="whatsapp"
              etiqueta="WhatsApp del cliente"
              tipo="tel"
              maximo={20}
              placeholder="987654321"
              requerido
            />
            <CampoTexto
              nombre="nombre_para"
              etiqueta="¿Para quién es? (opcional)"
              maximo={MAXIMO_NOMBRE_PARA}
            />
          </div>
        </FormularioAdmin>
      )}
    </>
  );
}
