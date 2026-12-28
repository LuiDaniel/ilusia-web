// Los momentos de El Reino (/reino). Un producto sale aquí si en el panel está marcado como "Medieval",
// y entra en cada momento según sus otras categorías. La escena es public/img/momento-<id>.webp (3 a 4).
export const MOMENTOS = [
  { id: "juntos", nombre: "Juntos", frase: "Mi lugar es a tu lado", categorias: ["Románticos", "Pareja"] },
  { id: "perdoname", nombre: "Perdóname", frase: "Bajo la espada ante ti", categorias: ["Perdón"] },
  { id: "peleados", nombre: "Peleados", frase: "Tu silencio me hiere", categorias: ["Reconciliación"] },
  { id: "conquistarte", nombre: "Conquistarte", frase: "Por ti cruzo el reino", categorias: ["Casi algo", "Citas"] },
  { id: "distancia", nombre: "A distancia", frase: "Todo camino vuelve a ti", categorias: ["A distancia"] },
  { id: "aniversario", nombre: "Aniversario", frase: "Otro año de nuestra leyenda", categorias: ["Aniversario"] },
  { id: "propuesta", nombre: "¿Te casas conmigo?", frase: "Reina de mi reino", categorias: ["Propuestas"] },
  { id: "extrano", nombre: "Te extraño", frase: "Aún guardo tu pañuelo", categorias: ["Recuerdos"] },
];
export const delReino = (p) => p.categorias.includes("Medieval");
export const enMomento = (p, m) => m.categorias.some((c) => p.categorias.includes(c));
/** Las categorías después de poner o quitar un momento: al ponerlo entra la primera de las suyas; al quitarlo salen todas. */
export const conMomento = (categorias, m, poner) => poner
  ? (enMomento({ categorias }, m) ? categorias : [...categorias, m.categorias[0]])
  : categorias.filter((c) => !m.categorias.includes(c));
