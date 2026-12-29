/** Claves opcionales de Mercado Pago: sin las dos, la tienda no ofrece pagar con tarjeta. */
interface Env {
  MP_TOKEN?: string;
  MP_FIRMA?: string;
}
