// La carta de un regalo, igual en el inicio y en el catálogo.
import { escapar, precio } from "./comun.js";

export const carta = (p, titulo, atributos = "") => `<li class="ficha" ${atributos}>
  <div class="foto-ficha"><img src="${escapar(p.portada)}" alt="" loading="lazy"></div>
  <div class="texto"><${titulo}><a href="/p/${escapar(p.slug)}">${escapar(p.nombre)}</a></${titulo}><p>${precio(p.precio)}</p></div></li>`;
