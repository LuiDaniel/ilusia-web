// Deja ver la tienda desde un celular conectado al mismo wifi. Antes debe estar encendido "npm run dev".
// El panel queda fuera a propósito: en el wifi puede haber más gente.
import { createSocket } from "node:dgram";
import { createServer, request } from "node:http";

const PUERTO = 8080;

/** Dirección de esta computadora en la red. No envía nada: solo pregunta por dónde saldría. */
const miDireccion = () => new Promise((listo) => {
  const s = createSocket("udp4");
  s.once("error", () => { s.close(); listo(null); });
  s.connect(9, "192.0.2.1", () => { const { address } = s.address(); s.close(); listo(address); });
});

function esDelPanel(url) {
  try {
    const ruta = decodeURIComponent(new URL(url.replace(/^\/+/, "/"), "http://x").pathname).toLowerCase();
    return ruta.split(/[\\/]+/).some((parte) => parte === "admin");
  } catch { return true; }
}

createServer((pedido, respuesta) => {
  const fallar = (estado, texto) => {
    if (respuesta.headersSent) return respuesta.destroy();
    respuesta.writeHead(estado, { "Content-Type": "text/plain; charset=utf-8" }).end(texto);
  };
  if (esDelPanel(pedido.url)) return fallar(403, "El panel solo se abre desde la computadora.");
  const destino = request({ host: "127.0.0.1", port: 8787, method: pedido.method, path: pedido.url, headers: pedido.headers }, (r) => {
    respuesta.writeHead(r.statusCode, r.headers);
    r.on("error", () => respuesta.destroy());
    r.pipe(respuesta);
  });
  destino.on("error", () => fallar(502, "Diluzes está apagada. Enciéndela con: npm run dev"));
  respuesta.on("close", () => destino.destroy());
  pedido.pipe(destino);
}).listen(PUERTO, "0.0.0.0", async () => {
  const ip = await miDireccion();
  console.log(ip ? `Ábrelo en tu celular: http://${ip}:${PUERTO}` : "Esta computadora no está conectada a una red.");
});
