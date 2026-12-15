/**
 * Vyhledávání ve slovníčku: bez ohledu na diakritiku a velikost písmen, řazení a skupiny podle
 * české abecedy (ch je samostatné písmeno za h; č, ř, š, ž jsou samostatná písmena).
 */
import type { GlossaryEntry } from '@/content/glossary';

/** „Meióza“ → „meioza“: rozloží znaky (NFD), zahodí diakritická znaménka a převede na malá písmena. */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Složený řetězec + mapa indexů zpět do originálu, aby šlo zvýraznit nalezený text
 * i tehdy, když se hledalo bez diakritiky.
 */
export function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = '';
  const map: number[] = [];
  let i = 0;
  for (const ch of text) {
    const f = fold(ch);
    for (let k = 0; k < f.length; k++) {
      folded += f[k];
      map.push(i);
    }
    i += ch.length;
  }
  map.push(text.length);
  return { folded, map };
}

/** Rozdělí dotaz na slova (už složená). */
export function queryTokens(query: string): string[] {
  return fold(query)
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Slova otázky, která sama nic nehledají: „jak se dědí barva očí“, „po kom mám krevní skupinu“.
 * Patří sem i obecné „dědí, dědičný“ – o dědičnosti je tu všechno.
 */
const QUESTION_WORDS = new Set(
  ('a i k o s u v z ze ve ke se si na do od po za pro pri pred pod nad bez mezi nebo ani ale je jsou jsem byt bude by ' +
    'jak jaky jaka jake jakou co proc kdy kde kdo kom koho cim kolik ktery ktera ktere kterou mam mame mas ma maji mit ' +
    'muj moje me mi to ten ta ty tak uz jen tedy muze muzu mohu lze da jestli zda li nez jiny jina jine jinou ' +
    'dedi dedit zdedi zdedit zdedil zdedila dedicny dedicna dedicne dedicnou').split(' '),
);

/** Indexy slov dotazu bez slov otázky; dotaz jen ze slov otázky zůstane celý. */
function coreIndexes(tokens: readonly string[]): number[] {
  const core = tokens.flatMap((t, i) => (QUESTION_WORDS.has(t) ? [] : [i]));
  return core.length ? core : tokens.map((_, i) => i);
}

/**
 * Slova, podle kterých se hledá: dotaz bez slov otázky („proč mám modré oči“ → modré oči) –
 * lidé se často ptají celou větou a „jsou“ nebo „mám“ by jinak muselo stát v popisu pojmu.
 */
export function searchTokens(query: string): string[] {
  const tokens = queryTokens(query);
  return coreIndexes(tokens).map((i) => tokens[i]);
}

/**
 * Kmen slova dotazu pro české skloňování: delšímu slovu se utne koncová samohláska, takže
 * „meioza“ najde i „meióze“ a „meiózou“, „alela“ i „alely“. Kratší slova (dna, gen) zůstanou celá.
 */
export function stem(token: string): string {
  return token.length >= 5 && /[aeiouy]$/.test(token) ? token.slice(0, -1) : token;
}

const CONS = 'bcdfghjklmnpqrstvwxz';
const isCons = (ch: string | undefined) => ch !== undefined && CONS.includes(ch);

/**
 * Další podoby kmene, které vzniknou střídáním hlásek při skloňování (vše už bez diakritiky):
 * - vložné „e“ ve 2. pádě množného čísla: vajíčko → vajíček, buňka → buněk, jádro → jader, vlákno → vláken;
 * - „k“ → „c“ ve 3. a 6. pádě: buňka → v buňce, matka → matce;
 * - a naopak pohyblivé „e“, když se hledá tvar s ním: vajíček → vajíčko, zárodek → zárodku, otec → otce.
 */
export function stemVariants(token: string): string[] {
  const out: string[] = [];
  const k = stem(token);
  if (k !== token) {
    const last = k[k.length - 1];
    if (isCons(last) && isCons(k[k.length - 2])) out.push(`${k.slice(0, -1)}e${last}`);
    if (last === 'k') out.push(`${k.slice(0, -1)}c`);
  } else if (token.length >= 4 && token[token.length - 2] === 'e' && isCons(token[token.length - 1]) && isCons(token[token.length - 3])) {
    out.push(token.slice(0, -2) + token[token.length - 1]);
  }
  return out.filter((v) => v.length >= 3 && v !== token && v !== k);
}

/**
 * Slova se stejným významem (bez diakritiky, jako začátky slov): hledané slovo, které začíná jedním
 * z nich, najde i slova začínající ostatními. Slovníček píše „nemoc“ a „vlastnost“, lidé hledají
 * i „choroby“ a „znaky“.
 */
const SYNONYMS: readonly (readonly string[])[] = [
  ['nemoc', 'chorob', 'onemocn'],
  ['lecb', 'lecen', 'terapi', 'vylec', 'lecit'],
  ['vlastnost', 'znak'],
];

/** Je na pozici `at` začátek slova? */
function wordStartAt(folded: string, at: number): boolean {
  return at === 0 || !/[\p{L}\p{N}]/u.test(folded[at - 1]);
}

/**
 * Výskyty slova dotazu ve složeném textu jako úseky [od, do): celé slovo kdekoli, utnutý kmen jen na
 * začátku slova a i s koncovkou (nejvýš 3 písmena) – „alela“ tak najde „alely“, ale ne „paralelní“.
 * Krátké slovo (do 3 písmen) jen na začátku slova: „UV“ nenajde „Downův“, „lék“ nenajde „mléko“.
 */
export function findToken(folded: string, token: string): [number, number][] {
  const out: [number, number][] = [];
  const short = token.length <= 3;
  for (let at = folded.indexOf(token); at >= 0; at = folded.indexOf(token, at + 1)) {
    if (short && !wordStartAt(folded, at)) continue;
    out.push([at, at + token.length]);
  }
  const k = stem(token);
  const stems = k !== token ? [k, ...stemVariants(token)] : stemVariants(token);
  for (const v of stems) {
    for (let at = folded.indexOf(v); at >= 0; at = folded.indexOf(v, at + 1)) {
      if (!wordStartAt(folded, at)) continue;
      let end = at + v.length;
      for (let n = 0; n < 3 && end < folded.length && /\p{L}/u.test(folded[end]); n++) end++;
      out.push([at, end]);
    }
  }
  // slovo se stejným významem („dědičné choroby“ najde „dědičné nemoci“)
  for (const group of SYNONYMS) {
    if (!group.some((g) => token.startsWith(g))) continue;
    for (const alt of group) {
      if (token.startsWith(alt)) continue;
      for (let at = folded.indexOf(alt); at >= 0; at = folded.indexOf(alt, at + 1)) {
        if (!wordStartAt(folded, at)) continue;
        let end = at + alt.length;
        while (end < folded.length && /\p{L}/u.test(folded[end])) end++;
        out.push([at, end]);
      }
    }
  }
  return out;
}

/** Všechna pole, ve kterých se hledá. */
export function searchFields(e: GlossaryEntry): string[] {
  return [e.term, e.short, e.more ?? '', ...(e.aliases ?? [])];
}

/** Pojem vyhovuje, když každé slovo dotazu najdeme aspoň v jednom poli. */
export function matches(e: GlossaryEntry, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true;
  const hay = searchFields(e).map(fold);
  return tokens.every((t) => hay.some((h) => findToken(h, t).length > 0));
}

/** Slova textu po složení, bez interpunkce: „Pár bází (bp)“ → ['par', 'bazi', 'bp']. */
export function foldedWords(text: string): string[] {
  return fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Dvě slova jsou jen tvary téhož slova (alela/alely, homozygot/homozygotní): liší se nejvýš koncovkou. */
export function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  let cp = 0;
  while (cp < a.length && cp < b.length && a[cp] === b[cp]) cp++;
  if (cp >= 4 && cp >= Math.max(a.length, b.length) - 2) return true;
  // krátké slovo s jiným pádem nebo číslem (gen → geny, genů), ne však jiné slovo (gen × genom)
  return cp >= 3 && cp === Math.min(a.length, b.length) && Math.abs(a.length - b.length) <= 1;
}

/**
 * Kolik úprav dělí dvě slova (výměna, přidání či ubrání písmene, prohození dvou sousedních).
 * Počítá jen do `max`; větší vzdálenost vrátí jako `max + 1`.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      cur.push(d);
      rowMin = Math.min(rowMin, d);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return Math.min(prev[b.length], max + 1);
}

/**
 * Oprava překlepu, když dotaz nenajde nic: slovo dotazu, které samo nic nenajde, nahradí nejbližším
 * slovem z názvů pojmů a souvisejících slov („chromozon“ → „chromozom“, „punet“ → „Punnettův“).
 * Slovo musí mít aspoň 5 písmen; povolená je 1 úprava, u slov od 8 písmen 2. Porovnává se celé slovo
 * i jeho začátek stejně dlouhý jako dotaz nebo o písmeno delší (dotaz bývá useknutý). Když ani tak dotaz nic
 * nenajde, vynechá obecnější slova. Vrátí slova, podle kterých se má hledat, a dotaz k zobrazení, nebo null,
 * když dotaz něco najde sám nebo když nepomůže nic.
 */
export function correctTypos(items: readonly GlossaryEntry[], query: string): { tokens: string[]; shown: string } | null {
  // slova otázky („proč mám …“) se nehledají ani neopravují
  const all = queryTokens(query);
  const core = coreIndexes(all);
  const tokens = core.map((i) => all[i]);
  if (!tokens.length || items.some((e) => matches(e, tokens))) return null;
  const vocab = new Map<string, string>();
  for (const e of items) {
    for (const name of [e.term, ...(e.aliases ?? [])]) {
      for (const word of name.split(/[^\p{L}\p{N}]+/u)) {
        const w = fold(word);
        if (w.length >= 4 && !vocab.has(w)) vocab.set(w, word);
      }
    }
  }
  const allWords = query.trim().split(/[\s,;]+/).filter(Boolean);
  const words = core.map((i) => allWords[i]);
  let changed = false;
  const fixed = tokens.map((t, i) => {
    if (t.length < 5 || items.some((e) => matches(e, [t]))) return { token: t, shown: words[i] ?? t };
    const max = t.length >= 8 ? 2 : 1;
    let best: string | null = null;
    let bestD = max + 1;
    let bestPrefix = 0;
    for (const w of vocab.keys()) {
      let d = editDistance(t, w, max);
      // useknutý dotaz: začátek slova stejně dlouhý (nebo o písmeno delší, chybí-li písmeno)
      for (const len of [t.length, t.length + 1]) if (w.length > len) d = Math.min(d, editDistance(t, w.slice(0, len), max));
      if (d > max) continue;
      // při stejné vzdálenosti vyhraje slovo se shodným delším začátkem (překlep bývá spíš dál ve slově), pak kratší
      let prefix = 0;
      while (prefix < t.length && t[prefix] === w[prefix]) prefix++;
      if (d < bestD || (d === bestD && (prefix > bestPrefix || (prefix === bestPrefix && best !== null && w.length < best.length)))) {
        best = w;
        bestD = d;
        bestPrefix = prefix;
      }
    }
    if (best === null) return { token: t, shown: words[i] ?? t };
    changed = true;
    return { token: best, shown: vocab.get(best) ?? best };
  });
  // dlouhá otázka („může mít dítě jinou krevní skupinu než rodiče“) málokdy sedí celá: hledá se podle největší
  // skupiny jejích slov, která stojí pohromadě aspoň u jednoho pojmu; při shodě vyhrají delší slova
  // (krátké „da“ najde začátkem slova skoro cokoli), pak ta, která najdou víc pojmů
  const n = Math.min(fixed.length, 10);
  const hitSets = fixed.slice(0, n).map((f) => new Set(items.filter((e) => matches(e, [f.token]))));
  let best: number[] = [];
  let bestScore = [0, 0, 0];
  for (let mask = 1; mask < 1 << n; mask++) {
    const idx = hitSets.flatMap((_, i) => (mask & (1 << i) ? [i] : []));
    const hits = items.filter((e) => idx.every((i) => hitSets[i].has(e))).length;
    if (!hits) continue;
    const score = [idx.length, idx.reduce((sum, i) => sum + fixed[i].token.length, 0), hits];
    const k = score.findIndex((v, j) => v !== bestScore[j]);
    if (k >= 0 && score[k] > bestScore[k]) {
      best = idx;
      bestScore = score;
    }
  }
  if (!best.length || (!changed && best.length === fixed.length)) return null;
  const kept = best.map((i) => fixed[i]);
  return { tokens: kept.map((f) => f.token), shown: kept.map((f) => f.shown).join(' ') };
}

/** Každé slovo fráze `a` má svůj tvar ve slovech `b`. */
function coveredBy(a: readonly string[], b: readonly string[]): boolean {
  return a.length > 0 && a.every((w) => b.some((v) => sameWord(w, v)));
}

/**
 * Aliasy, které má smysl ukázat pod pojmem. Vynechá ty, které jen opakují název (jiný tvar slova,
 * zkratka už uvedená v závorce, část víceslovného názvu) nebo jiný tvar předchozího aliasu.
 * Když se hledá, ukáže i vynechaný alias, pokud se shoda s dotazem našla jen v něm – ať je vidět,
 * proč se pojem našel.
 */
export function shownAliases(e: GlossaryEntry, tokens: readonly string[] = []): string[] {
  const termWords = foldedWords(e.term);
  const termFolded = fold(e.term);
  const kept: string[][] = [];
  const out: string[] = [];
  for (const alias of e.aliases ?? []) {
    const w = foldedWords(alias);
    const redundant = coveredBy(w, termWords) || kept.some((k) => k.length === w.length && coveredBy(w, k));
    const onlyHere = tokens.some((t) => findToken(fold(alias), t).length > 0 && findToken(termFolded, t).length === 0);
    if (!redundant || onlyHere) {
      out.push(alias);
      kept.push(w);
    }
  }
  return out;
}

/** Najde slovo dotazu ve složeném textu na začátku slova („x“ v „vázaná na X“, ne v „deoxy…“). */
function atWordStart(folded: string, token: string): boolean {
  return findToken(folded, token).some(([at]) => wordStartAt(folded, at));
}

/**
 * Jak dobře pojem odpovídá dotazu: 0 = název začíná dotazem nebo je dotaz přesně jedno ze souvisejících
 * slov (aliasů, třeba „anti-D“), 1 = slova dotazu začínají slova názvu
 * nebo souvisejícího slova (aliasu), 2 = dotaz je někde uvnitř názvu nebo aliasu, 3 = jen v popisu.
 * Pojem, který dotazu nevyhovuje, vrátí null.
 */
export function matchTier(e: GlossaryEntry, tokens: readonly string[]): 0 | 1 | 2 | 3 | null {
  if (!matches(e, tokens)) return null;
  if (tokens.length === 0) return 0;
  const term = fold(e.term);
  const names = [term, ...(e.aliases ?? []).map(fold)];
  if (names.slice(1).includes(tokens.join(' '))) return 0;
  const inTerm = tokens.map((t) => findToken(term, t));
  if (inTerm[0].some(([at]) => at === 0) && inTerm.every((r) => r.length > 0)) return 0;
  if (tokens.every((t) => names.some((n) => atWordStart(n, t)))) return 1;
  if (tokens.every((t) => names.some((n) => findToken(n, t).length > 0))) return 2;
  return 3;
}

/** Výsledky hledání seřazené podle shody: nejdřív pojmy se shodou v názvu, pak zmínky v popisu (uvnitř podle abecedy). */
export function rankByMatch<T extends GlossaryEntry>(items: readonly T[], tokens: readonly string[]): { entry: T; tier: 0 | 1 | 2 | 3 }[] {
  const out: { entry: T; tier: 0 | 1 | 2 | 3 }[] = [];
  for (const entry of items) {
    const tier = matchTier(entry, tokens);
    if (tier !== null) out.push({ entry, tier });
  }
  return out.sort((a, b) => a.tier - b.tier || compareCs(a.entry.term, b.entry.term));
}

/** Úseky [od, do) v původním textu, které odpovídají některému slovu dotazu (sloučené a seřazené). */
export function highlightRanges(text: string, tokens: readonly string[]): [number, number][] {
  if (!tokens.length || !text) return [];
  const { folded, map } = foldWithMap(text);
  const raw: [number, number][] = [];
  for (const t of tokens) for (const [a, b] of findToken(folded, t)) raw.push([map[a], map[b - 1] + 1]);
  raw.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const r of raw) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

/** Rozdělí text na kousky s příznakem, jestli se mají zvýraznit. */
export function splitHighlights(text: string, tokens: readonly string[]): { text: string; hit: boolean }[] {
  const ranges = highlightRanges(text, tokens);
  if (!ranges.length) return [{ text, hit: false }];
  const parts: { text: string; hit: boolean }[] = [];
  let pos = 0;
  for (const [a, b] of ranges) {
    if (a > pos) parts.push({ text: text.slice(pos, a), hit: false });
    parts.push({ text: text.slice(a, b), hit: true });
    pos = b;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos), hit: false });
  return parts;
}

const SEPARATE_LETTERS = new Set(['č', 'ř', 'š', 'ž']);

/** Písmeno, pod které pojem patří: „Chromatin“ → „Ch“, „Čtecí rámec“ → „Č“, „Ústí“ → „U“. */
export function groupLetter(term: string): string {
  const t = term.trim();
  const lower = t.toLocaleLowerCase('cs');
  if (lower.startsWith('ch')) return 'Ch';
  const first = [...lower][0] ?? '';
  if (SEPARATE_LETTERS.has(first)) return first.toLocaleUpperCase('cs');
  const base = fold(first);
  return /^[a-z]$/.test(base) ? base.toUpperCase() : '#';
}

export const compareCs = (a: string, b: string) => a.localeCompare(b, 'cs');

export interface LetterGroup<T> {
  letter: string;
  items: T[];
}

/** Seskupí pojmy podle písmene a seřadí skupiny i pojmy podle české abecedy. */
export function groupByLetter<T extends { term: string }>(items: readonly T[]): LetterGroup<T>[] {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const l = groupLetter(it.term);
    const arr = map.get(l);
    if (arr) arr.push(it);
    else map.set(l, [it]);
  }
  return [...map.entries()]
    .sort(([a], [b]) => (a === '#' ? -1 : b === '#' ? 1 : compareCs(a, b)))
    .map(([letter, list]) => ({ letter, items: [...list].sort((x, y) => compareCs(x.term, y.term)) }));
}
