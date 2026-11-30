// A file's size as people read it: bytes, then KB, then MB, with one decimal. French writes o, Ko and Mo. Nothing known
// reads as a dash.
export function formatFileSize(bytes: number | null | undefined, lang: 'en' | 'fr' = 'en'): string {
  if (bytes == null) return '-';
  const [b, kb, mb] = lang === 'fr' ? ['o', 'Ko', 'Mo'] : ['B', 'KB', 'MB'];
  const one = (n: number) => (lang === 'fr' ? n.toFixed(1).replace('.', ',') : n.toFixed(1));
  if (bytes < 1024) return `${bytes} ${b}`;
  if (bytes < 1024 * 1024) return `${one(bytes / 1024)} ${kb}`;
  return `${one(bytes / (1024 * 1024))} ${mb}`;
}
