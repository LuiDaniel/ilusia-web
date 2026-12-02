/**
 * Datos iniciales de la tienda (docs/base-de-datos.md §8.10): los textos, precios y productos
 * de la maqueta aprobada. Los ids son legibles y fijos para que la semilla se pueda volver a
 * correr sin duplicar ni romper las referencias (en el resto del sistema los ids son UUID).
 *
 * Los precios son REFERENCIALES (docs/negocio.md §1.3) y se ajustan desde el panel.
 */

import { CONTENIDO_INICIAL } from "../../lib/contenidoInicial";
import { fechaLimaMs } from "../../lib/temporada";
import type { BeneficioNivel, LimitesNivel } from "../esquema";

const dia = (anio: number, mes: number, d: number) => new Date(fechaLimaMs(anio, mes, d));
const HOY = dia(2026, 12, 1);

export const categorias = [
  { id: "cat-pareja", slug: "pareja", nombre: "Pareja", orden: 1 },
  { id: "cat-cumpleanos", slug: "cumpleanos", nombre: "Cumpleaños", orden: 2 },
  { id: "cat-familia", slug: "familia", nombre: "Mamá y papá", orden: 3 },
  { id: "cat-invitaciones", slug: "invitaciones", nombre: "Invitaciones", orden: 4 },
] as const;

type NivelSemilla = {
  clave: "basico" | "plus" | "vip";
  nombre: string;
  bajada: string;
  beneficios: BeneficioNivel[];
  limites: LimitesNivel;
  recomendado: boolean;
  orden: number;
};

export const niveles: NivelSemilla[] = [
  {
    clave: "basico",
    nombre: "Básico",
    bajada: "Para un detalle rápido y bonito.",
    beneficios: [
      { texto: "Nombres, mensaje y fecha", incluido: true },
      { texto: "Link activo por 1 año", incluido: true },
      { texto: "Fotos y música", incluido: false },
      { texto: "Pregunta secreta", incluido: false },
      { texto: "Aviso cuando lo abre", incluido: false },
    ],
    limites: {
      fotos: 0,
      musica: false,
      pregunta_secreta: false,
      aviso_apertura: false,
      dias_vigencia: 365,
    },
    recomendado: false,
    orden: 1,
  },
  {
    clave: "plus",
    nombre: "Plus",
    bajada: "Para que se sienta hecho solo para ella o él.",
    beneficios: [
      { texto: "Todo lo del Básico", incluido: true },
      { texto: "Sus fotos y su canción", incluido: true },
      { texto: "Pregunta secreta para abrirlo", incluido: true },
      { texto: "Aviso cuando lo abre", incluido: true },
      { texto: "Link para siempre", incluido: true },
    ],
    limites: {
      fotos: 5,
      musica: true,
      pregunta_secreta: true,
      aviso_apertura: true,
      dias_vigencia: null,
    },
    recomendado: true,
    orden: 2,
  },
  {
    clave: "vip",
    nombre: "VIP",
    bajada: "Para una historia que no cabe en una plantilla.",
    beneficios: [
      { texto: "Diseño 100 % a medida", incluido: true },
      { texto: "Escenas, música y fotos de su historia", incluido: true },
      { texto: "Una ronda de cambios", incluido: true },
      { texto: "Todo lo del Plus", incluido: true },
    ],
    // El VIP se trabaja a medida: por ahora hereda los límites del Plus.
    limites: {
      fotos: 5,
      musica: true,
      pregunta_secreta: true,
      aviso_apertura: true,
      dias_vigencia: null,
    },
    recomendado: false,
    orden: 3,
  },
];

type Producto = {
  id: string;
  slug: string;
  vistaPrevia: string;
  nombre: string;
  descripcionCorta: string;
  descripcion: string;
  categorias: string[];
  basicoCentimos: number;
  destacado?: boolean;
  nuevoHasta?: Date;
};

const PLUS_EXTRA_CENTIMOS = 1300;

/**
 * Los 8 productos de la maqueta. Quedan `activo` para que la tienda se vea como la maqueta.
 * Antes del lanzamiento (fase 5), todo producto sin plantilla real debe pasar a `borrador`.
 */
export const productos: Producto[] = [
  {
    id: "prod-flores-amarillas",
    slug: "flores-amarillas",
    vistaPrevia: "flores",
    nombre: "Flores amarillas",
    descripcionCorta: "Un ramo que florece con tu mensaje.",
    descripcion:
      "Un ramo de flores amarillas que florece en la pantalla y revela tu mensaje para esa persona especial. Para sorprender sin necesidad de decir una palabra.",
    categorias: ["cat-pareja"],
    basicoCentimos: 1200,
    destacado: true,
  },
  {
    id: "prod-quieres-ser-mi-enamorada",
    slug: "quieres-ser-mi-enamorada",
    vistaPrevia: "enamorada",
    nombre: "¿Quieres ser mi enamorada?",
    descripcionCorta: "El botón “No” se escapa. Solo queda decir que sí.",
    descripcion:
      "La pregunta más importante, con un detalle divertido: el botón “No” se escapa cada vez que intentan tocarlo, así que la única respuesta posible es “Sí”.",
    categorias: ["cat-pareja"],
    basicoCentimos: 1200,
    destacado: true,
    nuevoHasta: new Date(fechaLimaMs(2027, 1, 1) - 1),
  },
  {
    id: "prod-carta-en-sobre",
    slug: "carta-en-sobre",
    vistaPrevia: "carta",
    nombre: "Carta en sobre",
    descripcionCorta: "El sobre se abre y tu carta aparece letra por letra.",
    descripcion:
      "Un sobre que se abre despacio y deja ver tu carta, escrita letra por letra. Ideal para decir con calma lo que sientes, a tu pareja o a tu familia.",
    categorias: ["cat-pareja", "cat-familia"],
    basicoCentimos: 1200,
  },
  {
    id: "prod-mesversario",
    slug: "mesversario",
    vistaPrevia: "mes",
    nombre: "Mesversario",
    descripcionCorta: "Contador de su tiempo juntos y sus fotos en línea de tiempo.",
    descripcion:
      "Un contador que muestra cuánto tiempo llevan juntos, en días, meses y horas, con sus fotos en una línea de tiempo. Para celebrar cada mes a su manera.",
    categorias: ["cat-pareja"],
    basicoCentimos: 1500,
  },
  {
    id: "prod-cumpleanos",
    slug: "cumpleanos",
    vistaPrevia: "cumple",
    nombre: "Cumpleaños",
    descripcionCorta: "Una torta con velas que se soplan de verdad.",
    descripcion:
      "Una torta con velas encendidas que se apagan al soplar. Un saludo de cumpleaños con su nombre, para quien cumple años hoy.",
    categorias: ["cat-cumpleanos", "cat-familia"],
    basicoCentimos: 1200,
  },
  {
    id: "prod-invitacion-al-cine",
    slug: "invitacion-al-cine",
    vistaPrevia: "cine",
    nombre: "Invitación al cine",
    descripcionCorta: "Un boleto animado con botón “Acepto”.",
    descripcion:
      "Un boleto de cine animado para invitar a esa persona a una cita. Tú eliges la película y ella o él solo tiene que tocar “Acepto”.",
    categorias: ["cat-pareja", "cat-invitaciones"],
    basicoCentimos: 1500,
    destacado: true,
  },
  {
    id: "prod-cofre-secreto",
    slug: "cofre-secreto",
    vistaPrevia: "cofre",
    nombre: "Cofre secreto",
    descripcionCorta: "Se abre solo si responde lo que ustedes saben.",
    descripcion:
      "Un cofre que solo se abre si la otra persona responde la pregunta que ustedes dos saben. Un secreto compartido antes de la sorpresa.",
    categorias: ["cat-pareja"],
    basicoCentimos: 1500,
  },
  {
    id: "prod-para-mama",
    slug: "para-mama",
    vistaPrevia: "mama",
    nombre: "Para mamá",
    descripcionCorta: "Flores y un mensaje para el Día de la Madre.",
    descripcion:
      "Un ramo de flores rosadas y un mensaje para mamá, para agradecerle con algo hecho especialmente para ella.",
    categorias: ["cat-familia"],
    basicoCentimos: 1200,
  },
];

export const productosFecha = { activadoEn: HOY };
export const PRECIO_PLUS_EXTRA_CENTIMOS = PLUS_EXTRA_CENTIMOS;

/** `nombre` se usa en "Faltan N días para <nombre>": lleva el artículo cuando hace falta. */
export const campanas = [
  {
    id: "camp-navidad-2026",
    slug: "navidad-2026",
    nombre: "Navidad",
    fechaEvento: dia(2026, 12, 25),
    mostrarDesde: dia(2026, 11, 25),
    ctaTexto: "Ver detalles de temporada",
    ctaUrl: "/#detalles",
    productos: [] as string[],
  },
  {
    id: "camp-san-valentin-2027",
    slug: "san-valentin-2027",
    nombre: "San Valentín",
    fechaEvento: dia(2027, 2, 14),
    mostrarDesde: dia(2027, 1, 15),
    ctaTexto: "Ver detalles de San Valentín",
    ctaUrl: "/?cat=pareja#detalles",
    productos: ["prod-carta-en-sobre"],
  },
  {
    id: "camp-dia-madre-2027",
    slug: "dia-de-la-madre-2027",
    nombre: "el Día de la Madre",
    fechaEvento: dia(2027, 5, 9),
    mostrarDesde: dia(2027, 4, 9),
    ctaTexto: "Ver detalles para mamá",
    ctaUrl: "/?cat=familia#detalles",
    productos: ["prod-para-mama"],
  },
  {
    id: "camp-dia-padre-2027",
    slug: "dia-del-padre-2027",
    nombre: "el Día del Padre",
    fechaEvento: dia(2027, 6, 20),
    mostrarDesde: dia(2027, 5, 21),
    ctaTexto: "Ver detalles de temporada",
    ctaUrl: "/#detalles",
    productos: [] as string[],
  },
  {
    id: "camp-flores-amarillas-2027",
    slug: "flores-amarillas-2027",
    nombre: "el día de las flores amarillas",
    fechaEvento: dia(2027, 9, 21),
    mostrarDesde: dia(2027, 8, 22),
    ctaTexto: "Ver las flores amarillas",
    ctaUrl: "/p/flores-amarillas",
    productos: ["prod-flores-amarillas"],
  },
];

/** Los textos de la maqueta (lib/contenidoInicial.ts), editables luego desde el panel. */
export const contenido: Record<string, unknown> = { ...CONTENIDO_INICIAL };

export const preguntas = [
  {
    pregunta: "¿Cómo lo recibe la otra persona?",
    respuesta:
      "Le envías un link por WhatsApp, Instagram o donde quieras. Lo abre desde su celular, sin instalar nada.",
  },
  {
    pregunta: "¿Funciona en cualquier celular?",
    respuesta: "Sí, en Android y iPhone, desde cualquier navegador.",
  },
  {
    pregunta: "¿Cuánto demora?",
    respuesta:
      "En cuanto confirmamos tu pago, recibes tu link para personalizarlo. Lo tienes listo en minutos.",
  },
  {
    pregunta: "¿Puedo cambiar algo después de enviarlo?",
    respuesta:
      "Sí. Con tu link de edición puedes corregirlo cuando quieras y los cambios se ven al instante.",
  },
  {
    pregunta: "¿Alguien más puede verlo?",
    respuesta: "Solo quien tenga el link. Con Plus puedes ponerle una pregunta secreta.",
  },
  {
    pregunta: "¿Cuánto tiempo dura?",
    respuesta: "Básico: 1 año. Plus y VIP: para siempre.",
  },
];

/** Ajustes del negocio. El WhatsApp queda vacío: lo configura el dueño en el panel. */
export const ajustes: Record<string, unknown> = {
  whatsapp: "",
  redes: { tiktok: "", instagram: "" },
  "vip.desde_centimos": 8000,
  "pedidos.horas_para_pagar": 48,
  "regalos.dias_vigencia_basico": 365,
  "mas_pedido.minimo_ventas": 10,
};
