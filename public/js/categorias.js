// La lista fija de categorías, cada una con su icono (están en piezas.js) y su tono (tienda.css). La usan la tienda, el panel y el servidor (src/productos.ts).
// Para sumar una: agrégala aquí con un icono y un tono. El orden de esta lista es el orden en que se ven.
export const GRUPOS = [
  // Va primero para que se vea sin tocar "Más". Su tono lleva una foto de fondo (tienda.css) y abre su propia página, /reino (momentos.js).
  { titulo: "El reino", categorias: [["Medieval", "casco", "reino"]] },
  { titulo: "Amor", categorias: [["Románticos", "corazon", "rojo"], ["Pareja", "pareja", "rosa"], ["Aniversario", "anillos", "ambar"], ["San Valentín", "valentin", "rojo"], ["Casi algo", "casi", "morado"], ["Citas", "copa", "naranja"], ["A distancia", "mundo", "turquesa"], ["Propuestas", "diamante", "turquesa"], ["Perdón", "flor", "rosa"], ["Reconciliación", "remendado", "naranja"]] },
  { titulo: "Familia y amigos", categorias: [["Amistad", "amigos", "turquesa"], ["Familia", "familia", "verde"], ["Mamá", "corona", "rosa"], ["Papá", "medalla", "azul"], ["Hermanos", "hermanos", "azul"], ["Abuelos", "lentes", "ambar"], ["Bebés", "bebe", "naranja"], ["Mascotas", "huella", "ambar"]] },
  { titulo: "Celebraciones", categorias: [["Cumpleaños", "torta", "naranja"], ["Invitaciones", "sobre", "azul"], ["Bodas", "iglesia", "rosa"], ["Quince años", "brillo", "morado"], ["Baby shower", "coche", "turquesa"], ["Bautizos", "color", "azul"], ["Graduación", "birrete", "morado"], ["Fiestas", "globo", "rojo"], ["Navidad", "arbol", "verde"], ["Año Nuevo", "hora", "ambar"], ["Halloween", "fantasma", "naranja"]] },
  { titulo: "Mensajes", categorias: [["Gracias", "pulgar", "azul"], ["Felicidades", "trofeo", "ambar"], ["Ánimo", "sol", "naranja"], ["Despedidas", "enviar", "turquesa"], ["Recuerdos", "foto", "verde"]] },
  { titulo: "Temas", categorias: [["Cine", "cine", "morado"], ["Música", "nota", "rosa"], ["Videojuegos", "control", "morado"], ["Deportes", "pelota", "verde"], ["Viajes", "maleta", "turquesa"]] },
];
const FICHAS = new Map(GRUPOS.flatMap((g) => g.categorias.map(([nombre, ...ficha]) => [nombre, ficha])));

export const CATEGORIAS = [...FICHAS.keys()];
export const iconoDe = (categoria) => FICHAS.get(categoria)?.[0] ?? "regalo";
export const tonoDe = (categoria) => FICHAS.get(categoria)?.[1] ?? "";
/** Las que tiene al menos uno de estos productos, en el orden de la lista. */
export const categoriasDe = (productos) => CATEGORIAS.filter((c) => productos.some((p) => p.categorias.includes(c)));
