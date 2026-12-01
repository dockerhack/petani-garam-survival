// PETANI GARAM — every tuning number, layout rectangle and colour in one place.
// The world is a fixed 1280x720 logical shore: sea on the left, eight salt pans in the
// middle, scrubland on the right where the boars come from, and Bu Lastri's hut below.
// No rule depends on the window size; the renderer scales this field to fit.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** One full turn of the sun: a 60 s working day, then a 40 s dangerous night. */
export const CYCLE = { daySeconds: 60, nightSeconds: 40, days: 7 };

/** The land auction: pay this much in salt sales by dawn of day 8 or lose the plot. */
export const DEBT = 2400000;
/** Pak Haji's dawn price per basket lands somewhere in this band, seeded per day. */
export const PRICE = { min: 40000, max: 70000, step: 1000 };
/** One portion of rice from the hut store. */
export const RICE_COST = 15000;

export const START = { rupiah: 30000, rice: 3, terpal: 4, bamboo: 8, baskets: 0 };

/** Pan states, in the order seawater becomes salt. */
export const PAN_DRY = 0;
export const PAN_FLOODED = 1;
export const PAN_BRINE = 2;
export const PAN_CRYST = 3;
export const PAN_READY = 4;

/** Sun-seconds each evaporation stage needs (the sun meter is 0..1, so midday is fastest). */
export const EVAP = { flooded: 7, brine: 10, cryst: 8 };
/** A tarpaulin shades the brine too: covered pans evaporate at this fraction. */
export const COVER_EVAP_FACTOR = 0.35;
/** Baskets raked from one pan: waiting for white crystals pays double the wet salt. */
export const YIELD = { cryst: 1, ready: 2 };
/** Seconds the open sluice needs to flood one more dry pan. */
export const FLOOD_SECONDS = 2;
/** Seconds of raking before the baskets land. */
export const RAKE_SECONDS = 1.0;

export const BUILD = { dikeBamboo: 2, dikeRepairBamboo: 1, dikeHp: 3 };

export const KEEPER = {
  speed: 265,
  radius: 20,
  hungerDrain: 0.45, // per second: a full belly lasts about 220 s
  riceRestore: 45,
  starveHealthDrain: 2.0,
  heatSun: 0.8, // above this sun the midday heat starts counting
  heatSeconds: 10, // continuous midday exposure before health falls
  heatHealthDrain: 1.2,
  shadeRegen: 4.0,
  interactCooldown: 0.35,
};

export const RAIN = {
  chance: 0.65, // per night
  cloudSpeed: 30,
  cloudWidth: 270,
  dissolveReady: 4, // seconds of rain on an uncovered pan per stage lost
  dissolveCryst: 4,
  dissolveBrine: 6,
};

export const BOAR = {
  speed: 58,
  fleeSpeed: 190,
  shooRadius: 82,
  gnawSeconds: 2, // per point of dike damage
  extraChance: 0.5, // a second boar on the same night
  duskChance: 0.3, // an early boar from day 3 on
};

/** Layout rectangles (logical pixels). The sea owns the left edge; scrub owns the right. */
export const LAYOUT = {
  skyH: 88,
  sea: { x: 0, y: 88, w: 178, h: 632 },
  scrub: { x: 1072, y: 88, w: 208, h: 632 },
  scrubBottom: { x: 178, y: 648, w: 894, h: 72 },
  sluice: { x: 168, y: 318, w: 34, h: 64 },
  hut: { x: 838, y: 506, w: 196, h: 128 },
  phoneZone: { x: 850, y: 560, w: 52, h: 52 },
  riceZone: { x: 966, y: 560, w: 52, h: 52 },
  tallyBoard: { x: 688, y: 496, w: 96, h: 46 },
  terpalPile: { x: 782, y: 566, w: 44, h: 34 },
  bambooStack: { x: 782, y: 612, w: 48, h: 30 },
  panCols: 4,
  panRows: 2,
  panW: 188,
  panH: 148,
  panGapX: 18,
  panGapY: 22,
  panX0: 224,
  panY0: 138,
};

/** Centre of pan (col,row). */
export function panCenter(col, row) {
  return {
    x: LAYOUT.panX0 + col * (LAYOUT.panW + LAYOUT.panGapX) + LAYOUT.panW / 2,
    y: LAYOUT.panY0 + row * (LAYOUT.panH + LAYOUT.panGapY) + LAYOUT.panH / 2,
  };
}

/** Top-left corner of pan (col,row). */
export function panCorner(col, row) {
  return {
    x: LAYOUT.panX0 + col * (LAYOUT.panW + LAYOUT.panGapX),
    y: LAYOUT.panY0 + row * (LAYOUT.panH + LAYOUT.panGapY),
  };
}

export const PALETTE = {
  skyDay: '#bfe8f5',
  skyDusk: '#f7b267',
  skyNight: '#232946',
  sea: '#2ec4b6',
  seaDeep: '#1a9e92',
  shore: '#f4e3b2',
  sand: '#eed9a4',
  path: '#e2c98d',
  scrub: '#5a9367',
  scrubDark: '#4e7d5a',
  panDike: '#c9a86a',
  panDry: '#e8d5a8',
  panFlooded: '#7fd8d2',
  panBrine: '#a8dfe8',
  panCryst: '#eaf6f7',
  panReady: '#ffffff',
  terpal: '#2f6fd0',
  terpalDark: '#2456a3',
  bamboo: '#b7a24a',
  hutWall: '#f2e3c1',
  hutRoof: '#8a5a33',
  hutRoofDark: '#6f4525',
  kebaya: '#c94f6d',
  skirt: '#7a4a2b',
  caping: '#e3c878',
  skin: '#c68642',
  boar: '#4a3b32',
  boarDark: '#33281f',
  cloud: '#5b6472',
  cloudDark: '#414857',
  night: 'rgba(24,28,72,0.52)',
  lamp: '#ffd97a',
  ink: '#20303a',
  paper: '#fff7e0',
  paperDark: '#f3e2b3',
  red: '#d64545',
  green: '#3d9970',
  amber: '#f2a93b',
  barBg: 'rgba(20,30,40,0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'petani-garam.best';

/** Format rupiah the way the phone card and debt bar show it: Rp 55.000 */
export function rupiah(n) {
  return 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
