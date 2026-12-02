/** Slug para URLs: minúsculas, sin tildes ni ñ, palabras separadas por guiones. */
export function generarSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const PATRON_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function esSlugValido(slug: string): boolean {
  return slug.length >= 1 && slug.length <= 80 && PATRON_SLUG.test(slug);
}
