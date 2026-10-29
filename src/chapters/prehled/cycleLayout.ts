import { roundedPath, type PathGeom, type Pt } from './geometry';

/** Stanice na mapě koloběhu. */
export type StationId =
  | 'mama'
  | 'tata'
  | 'meioza'
  | 'vajicko'
  | 'spermie'
  | 'oplozeni'
  | 'zygota'
  | 'mitoza'
  | 'dite'
  | 'generace';

/** Zastávka přehrávače, ke které stanice patří (0 = rodiče … 7 = další generace). */
export const STATION_STOP: Record<StationId, number> = {
  mama: 0,
  tata: 0,
  meioza: 1,
  vajicko: 2,
  spermie: 2,
  oplozeni: 3,
  zygota: 4,
  mitoza: 5,
  dite: 6,
  generace: 7,
};

export const STOP_COUNT = 8;

export type IconKind = 'mama' | 'tata' | 'meioza' | 'vajicko' | 'spermie' | 'oplozeni' | 'zygota' | 'mitoza' | 'dite' | 'generace';

export interface CardSpec {
  station: StationId;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub: string;
  sub2?: string;
  icon?: IconKind;
  /** krátká spojnice od karty ke stanici na trati */
  tick?: readonly [Pt, Pt];
}

export interface MarkerSpec {
  id: string;
  kind: 'variace' | 'mutace';
  /** levý horní roh štítku */
  x: number;
  y: number;
  stop: number;
  /** jen ikonka bez textu (úzká mapa) */
  compact?: boolean;
  /** tečkovaná spojnice ke stanici */
  lead?: readonly [Pt, Pt];
}

export interface Hop {
  geom: PathGeom;
  /** 2 = dvě sady chromozomů (dvojitá kolej), 1 = jedna sada */
  ploidy: 1 | 2;
  /** šipka směru uprostřed úseku */
  arrow?: boolean;
}

export interface MapLayout {
  kind: 'wide' | 'tall';
  w: number;
  h: number;
  mom: readonly Hop[];
  dad: readonly Hop[];
  child: readonly Hop[];
  ret: Hop;
  forkMom: Hop;
  forkDad: Hop;
  cards: readonly CardSpec[];
  markers: readonly MarkerSpec[];
  /** přestupní stanice meiózy (obdélník přes obě koleje) */
  pill: { x: number; y: number; w: number; h: number };
  dots: readonly { station: StationId; x: number; y: number }[];
  /** velké počitadlo chromozomů uprostřed smyčky */
  count?: { x: number; y: number };
  chip: { w: number; h: number };
  /** popisek výhybky „další generace“ */
  forkLabel?: { x: number; y: number; anchor: 'start' | 'middle' | 'end' };
  font: { title: number; sub: number; marker: number };
}

const hop = (pts: readonly Pt[], r: number, ploidy: 1 | 2, arrow = true): Hop => ({
  geom: roundedPath(pts, r),
  ploidy,
  arrow,
});

// ───────────────────────── Široká mapa (desktop) ─────────────────────────

function wideLayout(): MapLayout {
  const MOM = 100;
  const DAD = 210;
  const MID = 155;
  const F: Pt = [64, MID];
  const mama: Pt = [178, MOM];
  const tata: Pt = [178, DAD];
  const meioTop: Pt = [404, MOM];
  const meioBot: Pt = [404, DAD];
  const vaj: Pt = [648, MOM];
  const sper: Pt = [648, DAD];
  const opl: Pt = [808, MID];
  const zyg: Pt = [904, 309];
  const mit: Pt = [624, 440];
  const dite: Pt = [330, 440];
  const gen: Pt = [24, 350];

  return {
    kind: 'wide',
    w: 960,
    h: 532,
    mom: [hop([mama, meioTop], 0, 2), hop([meioTop, vaj], 0, 1), hop([vaj, [712, MOM], [752, MID], opl], 22, 1, false)],
    dad: [hop([tata, meioBot], 0, 2), hop([meioBot, sper], 0, 1), hop([sper, [712, DAD], [752, MID], opl], 22, 1, false)],
    child: [
      hop([opl, [904, MID], zyg], 36, 2),
      hop([zyg, [904, 440], mit], 36, 2),
      hop([mit, dite], 0, 2),
      hop([dite, [24, 440], gen], 36, 2),
    ],
    ret: hop([gen, [24, MID], F], 30, 2),
    forkMom: hop([F, [96, MID], [128, MOM], mama], 20, 2, false),
    forkDad: hop([F, [96, MID], [128, DAD], tata], 20, 2, false),
    pill: { x: 391, y: 80, w: 26, h: 150 },
    dots: [
      { station: 'mama', x: mama[0], y: mama[1] },
      { station: 'tata', x: tata[0], y: tata[1] },
      { station: 'vajicko', x: vaj[0], y: vaj[1] },
      { station: 'spermie', x: sper[0], y: sper[1] },
      { station: 'oplozeni', x: opl[0], y: opl[1] },
      { station: 'zygota', x: zyg[0], y: zyg[1] },
      { station: 'mitoza', x: mit[0], y: mit[1] },
      { station: 'dite', x: dite[0], y: dite[1] },
      { station: 'generace', x: gen[0], y: gen[1] },
    ],
    cards: [
      { station: 'mama', x: 92, y: 22, w: 172, h: 54, title: 'Máma', sub: '46 chromozomů · 2n', icon: 'mama', tick: [[178, 76], [178, 90]] },
      { station: 'tata', x: 92, y: 234, w: 172, h: 54, title: 'Táta', sub: '46 chromozomů · 2n', icon: 'tata', tick: [[178, 220], [178, 234]] },
      {
        station: 'meioza',
        x: 432,
        y: 122,
        w: 190,
        h: 66,
        title: 'Meióza',
        sub: '46 → 23',
        sub2: 've vaječníku a ve varleti',
        icon: 'meioza',
        tick: [[417, 155], [432, 155]],
      },
      { station: 'vajicko', x: 562, y: 22, w: 172, h: 54, title: 'Vajíčko', sub: '23 chromozomů · n', icon: 'vajicko', tick: [[648, 76], [648, 92]] },
      { station: 'spermie', x: 562, y: 234, w: 172, h: 54, title: 'Spermie', sub: '23 chromozomů · n', icon: 'spermie', tick: [[648, 218], [648, 234]] },
      { station: 'oplozeni', x: 746, y: 22, w: 170, h: 54, title: 'Oplození', sub: '23 + 23 = 46', icon: 'oplozeni', tick: [[808, 76], [808, 147]] },
      { station: 'zygota', x: 746, y: 282, w: 142, h: 54, title: 'Zygota', sub: '46 = 23 + 23', icon: 'zygota', tick: [[888, 309], [896, 309]] },
      { station: 'mitoza', x: 526, y: 458, w: 198, h: 66, title: 'Mitóza', sub: '46 → 46', sub2: 'buňky se dělí pořád dokola', icon: 'mitoza', tick: [[624, 448], [624, 458]] },
      { station: 'dite', x: 230, y: 458, w: 200, h: 66, title: 'Dítě → dospělý', sub: '~30 bilionů buněk', sub2: 'v každé s jádrem celá DNA', icon: 'dite', tick: [[330, 448], [330, 458]] },
      { station: 'generace', x: 44, y: 317, w: 184, h: 66, title: 'Další generace', sub: '46 → 23', sub2: 'gamety: zase meióza', icon: 'generace', tick: [[32, 350], [44, 350]] },
    ],
    markers: [
      { id: 'm-var', kind: 'variace', x: 300, y: 36, stop: 1, lead: [[372, 60], [393, 82]] },
      { id: 'm-mut', kind: 'mutace', x: 418, y: 36, stop: 1, lead: [[438, 60], [415, 82]] },
      { id: 'o-var', kind: 'variace', x: 820, y: 92, stop: 3, lead: [[834, 116], [816, 148]] },
      { id: 'x-mut', kind: 'mutace', x: 660, y: 400, stop: 5, lead: [[666, 422], [636, 434]] },
    ],
    count: { x: 462, y: 352 },
    chip: { w: 30, h: 42 },
    forkLabel: { x: 108, y: 159, anchor: 'start' },
    font: { title: 14.5, sub: 12, marker: 11.5 },
  };
}

// ───────────────────────── Úzká mapa (mobil) ─────────────────────────
// Smyčka jako obdélník: vlevo dolů rodiče → gamety → oplození, vpravo nahoru zygota → dítě,
// nahoře zpátky k rodičům.

function tallLayout(): MapLayout {
  const MOMX = 16;
  const DADX = 42;
  const MIDX = 29;
  const RX = 340;
  const TOP = 16;
  const BOT = 438;
  const yRod = 74;
  const yMei = 164;
  const yGam = 254;
  const yOpl = 348;
  const F: Pt = [MIDX, 34];
  const mama: Pt = [MOMX, yRod];
  const tata: Pt = [DADX, yRod];
  const meioL: Pt = [MOMX, yMei];
  const meioR: Pt = [DADX, yMei];
  const vaj: Pt = [MOMX, yGam];
  const sper: Pt = [DADX, yGam];
  const opl: Pt = [MIDX, yOpl];
  const zyg: Pt = [RX, yOpl];
  const mit: Pt = [RX, yGam];
  const dite: Pt = [RX, yMei];
  const gen: Pt = [RX, yRod];

  const cardW = 130;
  const leftX = 58;
  const rightX = 196;
  const card = (station: StationId, x: number, cy: number, title: string, sub: string): CardSpec => ({
    station,
    x,
    y: cy - 25,
    w: cardW,
    h: 50,
    title,
    sub,
  });

  return {
    kind: 'tall',
    w: 360,
    h: 456,
    mom: [hop([mama, meioL], 0, 2), hop([meioL, vaj], 0, 1), hop([vaj, [MOMX, 296], [MIDX, 318], opl], 10, 1, false)],
    dad: [hop([tata, meioR], 0, 2), hop([meioR, sper], 0, 1), hop([sper, [DADX, 296], [MIDX, 318], opl], 10, 1, false)],
    child: [
      hop([opl, [MIDX, BOT], [RX, BOT], zyg], 22, 2),
      hop([zyg, mit], 0, 2),
      hop([mit, dite], 0, 2),
      hop([dite, gen], 0, 2),
    ],
    ret: hop([gen, [RX, TOP], [MIDX, TOP], F], 16, 2),
    forkMom: hop([F, [MIDX, 42], [MOMX, 56], mama], 8, 2, false),
    forkDad: hop([F, [MIDX, 42], [DADX, 56], tata], 8, 2, false),
    pill: { x: 5, y: yMei - 12, w: 48, h: 24 },
    dots: [
      { station: 'mama', x: mama[0], y: mama[1] },
      { station: 'tata', x: tata[0], y: tata[1] },
      { station: 'vajicko', x: vaj[0], y: vaj[1] },
      { station: 'spermie', x: sper[0], y: sper[1] },
      { station: 'oplozeni', x: opl[0], y: opl[1] },
      { station: 'zygota', x: zyg[0], y: zyg[1] },
      { station: 'mitoza', x: mit[0], y: mit[1] },
      { station: 'dite', x: dite[0], y: dite[1] },
      { station: 'generace', x: gen[0], y: gen[1] },
    ],
    cards: [
      card('mama', leftX, yRod, 'Máma a táta', '46 a 46 · 2n'),
      card('meioza', leftX, yMei, 'Meióza', '46 → 23'),
      card('vajicko', leftX, yGam, 'Vajíčko, spermie', '23 a 23 · n'),
      card('oplozeni', leftX, yOpl, 'Oplození', '23 + 23 = 46'),
      card('zygota', rightX, yOpl, 'Zygota', '46 = 23 + 23'),
      card('mitoza', rightX, yGam, 'Mitóza', '46 → 46'),
      card('dite', rightX, yMei, 'Dítě → dospělý', '~30 bilionů buněk'),
      card('generace', rightX, yRod, 'Další generace', 'zase 46 → 23'),
    ],
    markers: [
      { id: 'm-var', kind: 'variace', x: leftX + cardW - 40, y: yMei - 21, stop: 1, compact: true },
      { id: 'm-mut', kind: 'mutace', x: leftX + cardW - 21, y: yMei - 21, stop: 1, compact: true },
      { id: 'o-var', kind: 'variace', x: leftX + cardW - 21, y: yOpl - 21, stop: 3, compact: true },
      { id: 'x-mut', kind: 'mutace', x: rightX + cardW - 21, y: yGam - 21, stop: 5, compact: true },
    ],
    chip: { w: 22, h: 30 },
    font: { title: 12.6, sub: 11.5, marker: 11 },
  };
}

export const WIDE_LAYOUT = wideLayout();
export const TALL_LAYOUT = tallLayout();
