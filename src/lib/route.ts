/**
 * Id kapitoly z části adresy za `#`. Snese drobné odchylky ze sdílených odkazů:
 * velká písmena, lomítko na začátku nebo na konci a cokoli za `?`, `&` či dalším lomítkem
 * (#MEIOZA, #/meioza, #meioza/, #meioza?utm_source=…). Neplatné kódování vrátí prázdný řetězec.
 */
export function chapterIdFromHash(hash: string): string {
  let raw: string;
  try {
    raw = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return '';
  }
  return raw.trim().toLowerCase().replace(/^\/+/, '').split(/[/?&#\s]/)[0];
}
