// Text as a search box compares it: accents dropped ("Hélène" and "helene" are the same), case ignored, and the spaces
// before, after and between words made one. A name typed without its accents used to find nobody.
export function foldForSearch(text: string | null | undefined): string {
  return (text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Whether `query` (as typed) is in any of `fields`, compared as foldForSearch does. An empty query matches everything.
export function matchesSearch(query: string, ...fields: (string | null | undefined)[]): boolean {
  const q = foldForSearch(query);
  if (!q) return true;
  return fields.some((field) => foldForSearch(field).includes(q));
}
