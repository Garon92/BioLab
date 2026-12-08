/**
 * Předání hledaného slova z rychlého hledání v postranním panelu na stránku slovníčku.
 * Slovo leží v sessionStorage jen do otevření slovníčku; když už slovníček otevřený je,
 * dostane ho rovnou událostí.
 */
const KEY = 'biolab.glossaryQuery';
export const GLOSSARY_QUERY_EVENT = 'biolab:glossary-query';

export function handGlossaryQuery(query: string): void {
  try {
    sessionStorage.setItem(KEY, query);
  } catch {
    /* soukromý režim apod. – slovníček se otevře bez předvyplnění */
  }
  window.dispatchEvent(new CustomEvent<string>(GLOSSARY_QUERY_EVENT, { detail: query }));
}

export function peekGlossaryQuery(): string {
  try {
    return sessionStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function clearGlossaryQuery(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* nic */
  }
}
