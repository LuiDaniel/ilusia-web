/** Claves opcionales. Sin las dos de Mercado Pago no se ofrece pagar con tarjeta; sin la de Telegram no se avisa por ahí. */
interface Env {
  TELEGRAM_TOKEN?: string;
  MP_TOKEN?: string;
  MP_FIRMA?: string;
}
