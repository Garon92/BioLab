/**
 * Krevní skupiny a transfuze – čistá logika. Na červených krvinkách jsou (nebo nejsou) značky A, B a D (Rh);
 * v plazmě má člověk protilátky proti značkám AB0, které sám nemá. Protilátka anti-D vzniká až po kontaktu
 * s Rh+ krví, proto se Rh− příjemcům podávají jen Rh− krvinky.
 */
export type Abo = '0' | 'A' | 'B' | 'AB';
export type Rh = '+' | '−';
export interface BloodType {
  abo: Abo;
  rh: Rh;
}

export const TYPES: readonly BloodType[] = (['0', 'A', 'B', 'AB'] as const).flatMap((abo) => (['−', '+'] as const).map((rh) => ({ abo, rh })));

export const label = (t: BloodType) => `${t.abo}${t.rh}`;

/** značky na krvinkách */
export function antigens(t: BloodType): Set<'A' | 'B' | 'D'> {
  const s = new Set<'A' | 'B' | 'D'>();
  if (t.abo === 'A' || t.abo === 'AB') s.add('A');
  if (t.abo === 'B' || t.abo === 'AB') s.add('B');
  if (t.rh === '+') s.add('D');
  return s;
}

/** přirozené protilátky v plazmě (proti značkám AB0, které člověk nemá) */
export function antibodies(abo: Abo): Set<'A' | 'B'> {
  const s = new Set<'A' | 'B'>();
  if (abo !== 'A' && abo !== 'AB') s.add('A');
  if (abo !== 'B' && abo !== 'AB') s.add('B');
  return s;
}

export interface Verdict {
  ok: boolean;
  /** proč (ne)jde – česky, pro čtenáře */
  reason: string;
}

/** Smí příjemce dostat krvinky dárce? */
export function redCells(donor: BloodType, recipient: BloodType): Verdict {
  const ag = antigens(donor);
  const ab = antibodies(recipient.abo);
  const clash = [...ab].filter((x) => ag.has(x));
  if (clash.length)
    return {
      ok: false,
      reason: `Příjemce má v plazmě protilátky anti-${clash.join(' a anti-')} a dárcovy krvinky nesou značku ${clash.join(' i ')} – krvinky by se shlukly a rozpadly.`,
    };
  if (ag.has('D') && recipient.rh === '−')
    return { ok: false, reason: 'Příjemce je Rh−. Rh+ krvinky by u něj vyvolaly tvorbu protilátek anti-D – proto se podávají jen Rh− krvinky.' };
  return { ok: true, reason: 'Dárcovy krvinky nenesou žádnou značku, proti které by měl příjemce protilátky.' };
}

/** Smí příjemce dostat plazmu dárce? (U plazmy je to obráceně: rozhodují dárcovy protilátky.) */
export function plasma(donor: BloodType, recipient: BloodType): Verdict {
  const ab = antibodies(donor.abo);
  const ag = antigens(recipient);
  const clash = [...ab].filter((x) => ag.has(x));
  if (clash.length)
    return { ok: false, reason: `Dárcova plazma obsahuje protilátky anti-${clash.join(' a anti-')} a ty by napadly příjemcovy krvinky.` };
  return { ok: true, reason: 'Dárcova plazma nemá protilátky proti příjemcovým krvinkám.' };
}
