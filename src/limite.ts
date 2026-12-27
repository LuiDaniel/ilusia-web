import { ErrorPanel } from "./errores";

const MAXIMO = 10; // por IP y por hora
const HORA = 60 * 60 * 1000;

/** Frena los envíos en cadena. `clave` es la IP, con un prefijo si no es un pedido. */
export async function contarEnvio(env: Env, clave: string, mensaje: string) {
  const ahora = Date.now();
  const fila = await env.DB.prepare(`
    INSERT INTO limite_pedidos (ip, desde, cantidad) VALUES (?1, ?2, 1)
    ON CONFLICT (ip) DO UPDATE SET
      cantidad = CASE WHEN desde <= ?3 THEN 1 ELSE cantidad + 1 END,
      desde = CASE WHEN desde <= ?3 THEN ?2 ELSE desde END
    RETURNING cantidad`).bind(clave, ahora, ahora - HORA).first<{ cantidad: number }>();
  if (fila && fila.cantidad > MAXIMO) throw new ErrorPanel(429, "muchos_envios", mensaje);
}
