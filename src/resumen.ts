import { Hono } from "hono";
import { almacen } from "./almacen";
import { ErrorPanel } from "./errores";
import { diaEnPeru } from "./util";
import { qrDeYape } from "./yape";

/** Lo que Cloudflare da gratis: R2 por mes y cada base D1 del plan gratuito. */
const GRATIS = { archivos: 10 * 1000 ** 3, base: 500 * 1000 * 1000 };
const PERIODOS = [7, 30, 90, 365, 0]; // días; 0 es todo

type Dia = { dia: string; ingresos: number; ventas: number; gratis: number; pedidos: number; visitas: number; vistas: number };
type Cuenta = { nombre: string; cantidad: number; total?: number };
const VACIO = { ingresos: 0, ventas: 0, gratis: 0, pedidos: 0, visitas: 0, vistas: 0 };

// Las fechas se guardan en UTC. Un día de ventas es un día de Perú, que no cambia de hora.
const PAGADO = "date(resuelto_en, '-5 hours')";
const CREADO = "date(creado_en, '-5 hours')";

/** Junta lo de cada consulta en una sola fila por día. */
function porDia(...listas: Partial<Dia>[][]) {
  const dias = new Map<string, Dia>();
  for (const fila of listas.flat()) dias.set(fila.dia!, { ...VACIO, ...dias.get(fila.dia!), ...fila } as Dia);
  return [...dias.values()].sort((a, b) => a.dia.localeCompare(b.dia));
}
const sumarDias = (dias: Dia[]) => dias.reduce((t, d) => {
  for (const k of Object.keys(VACIO) as (keyof typeof VACIO)[]) t[k] += d[k];
  return t;
}, { ...VACIO });

export const resumen = new Hono<{ Bindings: Env }>();

resumen.get("/", async (c) => {
  const dias = Number(c.req.query("dias") ?? 30);
  if (!PERIODOS.includes(dias)) throw new ErrorPanel(400, "datos", "Ese periodo no existe.");
  const hoy = diaEnPeru();
  const desde = dias ? diaEnPeru(dias - 1) : "";
  const antes = dias ? diaEnPeru(2 * dias - 1) : ""; // desde aquí empieza el periodo anterior, para comparar
  const ahora = new Date().toISOString();
  const q = (sql: string, ...datos: string[]) => c.env.DB.prepare(sql).bind(...datos);

  const [cobros, recibidos, abiertas, pagos, estados, vendidos, productos, vistas, llegadas, inicio, embudo, resumenActual, recientes] = (await c.env.DB.batch<any>([
    q(`SELECT ${PAGADO} AS dia, sum(precio) AS ingresos, sum(precio > 0) AS ventas, sum(precio = 0) AS gratis FROM pedidos WHERE estado = 'pagado' AND ${PAGADO} >= ?1 GROUP BY 1`, antes),
    q(`SELECT ${CREADO} AS dia, count(*) AS pedidos FROM pedidos WHERE ${CREADO} >= ?1 GROUP BY 1`, antes),
    q("SELECT dia, sum(entradas) AS visitas, sum(vistas) AS vistas FROM visitas WHERE pagina <> 'regalo' AND dia >= ?1 GROUP BY dia", antes),
    q(`SELECT CASE WHEN precio = 0 THEN 'gratis' WHEN pagado_con <> '' THEN 'tarjeta' ELSE 'yape' END AS nombre, count(*) AS cantidad, sum(precio) AS total
      FROM pedidos WHERE estado = 'pagado' AND ${PAGADO} >= ?1 GROUP BY 1`, desde),
    q(`SELECT estado AS nombre, count(*) AS cantidad, sum(precio) AS total FROM pedidos WHERE ${CREADO} >= ?1 GROUP BY 1`, desde),
    q(`SELECT producto_id AS id, max(producto_nombre) AS nombre, sum(${CREADO} >= ?1) AS pedidos, sum(estado = 'pagado' AND ${PAGADO} >= ?1) AS ventas,
      sum(CASE WHEN estado = 'pagado' AND ${PAGADO} >= ?1 THEN precio ELSE 0 END) AS ingresos FROM pedidos GROUP BY coalesce(producto_id, producto_nombre)`, desde),
    q("SELECT id, nombre, precio, estado, portada FROM productos"),
    q("SELECT pagina, producto_id, sum(vistas) AS vistas FROM visitas WHERE dia >= ?1 GROUP BY 1, 2", desde),
    q("SELECT origen, lugar, equipo, sum(entradas) AS cantidad FROM visitas WHERE entradas > 0 AND dia >= ?1 GROUP BY 1, 2, 3", desde),
    q("SELECT min(dia) AS dia FROM visitas"),
    // Los pedidos de antes de empezar a contar visitas no entran: harían parecer que compró más gente de la que miró.
    q(`SELECT count(*) AS pedidos, coalesce(sum(estado = 'pagado'), 0) AS pagados FROM pedidos WHERE ${CREADO} >= max(?1, coalesce((SELECT min(dia) FROM visitas), '9999'))`, desde),
    q(`SELECT (SELECT count(*) FROM pedidos WHERE estado = 'pendiente') AS pendientes,
      (SELECT coalesce(sum(precio), 0) FROM pedidos WHERE estado = 'pendiente') AS por_cobrar,
      (SELECT count(*) FROM reclamos WHERE respondido_en IS NULL) AS reclamos,
      (SELECT count(*) FROM paginas WHERE estado = 'activa' AND vence_en > ?1) AS activos,
      (SELECT count(*) FROM paginas WHERE estado = 'activa' AND vence_en > ?1 AND vence_en <= ?2) AS por_vencer,
      (SELECT count(*) FROM paginas WHERE estado = 'bloqueada') AS bloqueados,
      (SELECT count(DISTINCT contacto) FROM pedidos WHERE estado = 'pagado') AS clientes,
      (SELECT coalesce(sum(precio), 0) FROM pedidos WHERE estado = 'pagado') AS vendido`, ahora, new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString()),
    q("SELECT id, codigo, cliente, producto_nombre, precio, estado, creado_en FROM pedidos ORDER BY creado_en DESC LIMIT 6"),
  ])).map((r) => r.results) as any[][];

  const todos = porDia(cobros!, recibidos!, abiertas!);
  const serie = todos.filter((d) => d.dia >= desde);
  const visitasDesde = inicio![0].dia as string | null;
  const previo = dias ? sumarDias(todos.filter((d) => d.dia < desde)) : null;

  const vistasDe = (pagina: string, id?: string) =>
    vistas!.reduce((n, v) => n + (v.pagina === pagina && (id === undefined || v.producto_id === id) ? v.vistas : 0), 0) as number;
  const juntar = (filas: any[], clave: string): Cuenta[] => {
    const suma = new Map<string, number>();
    for (const f of filas) suma.set(f[clave], (suma.get(f[clave]) ?? 0) + f.cantidad);
    return [...suma].map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad);
  };

  const existe = new Set(productos!.map((p) => p.id));
  const lista = [
    ...productos!.map((p) => {
      const { pedidos = 0, ventas = 0, ingresos = 0 } = vendidos!.find((v) => v.id === p.id) ?? {};
      return { ...p, portada: p.portada && `/portadas/${p.id}/${p.portada}`, vistas: vistasDe("producto", p.id), abiertos: vistasDe("regalo", p.id), pedidos, ventas, ingresos };
    }),
    // Se vendió y después se borró: su venta sigue contando.
    ...vendidos!.filter((v) => !existe.has(v.id)).map((v) => ({ ...v, id: null, precio: null, estado: "borrado", portada: null, vistas: 0, abiertos: 0 })),
  ].filter((p) => !["archivado", "borrado"].includes(p.estado) || p.pedidos || p.ventas || p.vistas || p.abiertos)
    .sort((a, b) => b.ingresos - a.ingresos || b.ventas - a.ventas || b.vistas - a.vistas || a.nombre.localeCompare(b.nombre));

  return c.json({
    dias, hoy, desde, serie, total: sumarDias(serie),
    // Las visitas solo se comparan si el periodo anterior se contó completo.
    anterior: previo && { ...previo, visitas: visitasDesde && visitasDesde <= antes ? previo.visitas : null },
    pagos, estados, productos: lista,
    visitas_desde: visitasDesde,
    embudo: { vieron: vistasDe("producto"), empezaron: vistasDe("crear"), ...embudo![0] },
    origenes: juntar(llegadas!, "origen"), lugares: juntar(llegadas!, "lugar"), equipos: juntar(llegadas!, "equipo"),
    paginas: juntar(vistas!.filter((v) => v.pagina !== "regalo").map((v) => ({ ...v, cantidad: v.vistas })), "pagina"),
    abiertos: vistasDe("regalo"),
    ahora: {
      ...resumenActual![0], qr: Boolean(await qrDeYape(c.env)), tarjeta: Boolean(c.env.MP_TOKEN && c.env.MP_FIRMA),
      productos: Object.fromEntries(["publicado", "oculto", "borrador", "archivado"].map((e) => [e, productos!.filter((p) => p.estado === e).length])),
    },
    recientes,
  });
});

/** Va aparte porque recorre todos los archivos: así el resto de la pantalla no lo espera. */
resumen.get("/espacio", async (c) => {
  const [archivos, productos, paginas] = await Promise.all([
    almacen(c.env).listar(""),
    c.env.DB.prepare("SELECT id, nombre FROM productos").all<{ id: string; nombre: string }>(),
    c.env.DB.prepare("SELECT count(*) AS n FROM paginas").first<number>("n"),
  ]);
  const nombres = new Map(productos.results.map((p) => [p.id, p.nombre]));
  const grupos = new Map<string, { tipo: string; id: string | null; nombre: string; tam: number; archivos: number }>();
  for (const { clave, tam } of archivos) {
    const [raiz = "", id = ""] = clave.split("/");
    const tipo = raiz === "productos" && nombres.has(id) ? "producto" : raiz === "paginas" ? "clientes" : raiz === "tienda" ? "tienda" : "sueltos";
    const llave = tipo === "producto" ? id : tipo;
    const g = grupos.get(llave) ?? { tipo, id: tipo === "producto" ? id : null, nombre: nombres.get(id) ?? "", tam: 0, archivos: 0 };
    g.tam += tam;
    g.archivos++;
    grupos.set(llave, g);
  }
  return c.json({
    archivos: { usado: archivos.reduce((n, a) => n + a.tam, 0), cantidad: archivos.length, gratis: GRATIS.archivos },
    base: { usado: productos.meta.size_after, gratis: GRATIS.base },
    regalos: paginas ?? 0,
    grupos: [...grupos.values()].sort((a, b) => b.tam - a.tam),
  });
});
