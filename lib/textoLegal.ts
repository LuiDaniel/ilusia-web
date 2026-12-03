/**
 * Formato simple de las páginas legales (editables en el panel, tabla `contenido`):
 * - Una línea que empieza con «## » es un subtítulo.
 * - Las líneas que empiezan con «- » forman una lista.
 * - Una línea vacía separa párrafos; las líneas seguidas se unen en un solo párrafo.
 * Se convierte en bloques y se pinta con elementos React: nunca HTML crudo.
 */
export type BloqueLegal =
  | { tipo: "titulo"; texto: string }
  | { tipo: "parrafo"; texto: string }
  | { tipo: "lista"; items: string[] };

export function leerTextoLegal(texto: string): BloqueLegal[] {
  const bloques: BloqueLegal[] = [];
  let parrafo: string[] = [];
  let lista: string[] = [];

  const cerrar = () => {
    if (parrafo.length > 0) bloques.push({ tipo: "parrafo", texto: parrafo.join(" ") });
    if (lista.length > 0) bloques.push({ tipo: "lista", items: lista });
    parrafo = [];
    lista = [];
  };

  for (const cruda of texto.replace(/\r\n?/g, "\n").split("\n")) {
    const linea = cruda.trim();
    if (linea === "") {
      cerrar();
    } else if (linea.startsWith("## ")) {
      cerrar();
      bloques.push({ tipo: "titulo", texto: linea.slice(3).trim() });
    } else if (linea.startsWith("- ")) {
      if (parrafo.length > 0) cerrar();
      lista.push(linea.slice(2).trim());
    } else {
      if (lista.length > 0) cerrar();
      parrafo.push(linea);
    }
  }
  cerrar();
  return bloques;
}
