// A tiny seeded random generator (mulberry32): the same seed always deals the same
// dawn prices, the same rain nights and the same boars, so screenshots and play-tests
// are reproducible. Returns a function giving floats in [0, 1).
export function createRandom(seed) {
  let a = seed >>> 0;
  if (a === 0) a = 0x9e3779b9;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] inclusive, drawn from `random`. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** A float in [min, max), drawn from `random` — for spawn heights and jitters. */
export function randRange(random, min, max) {
  return min + random() * (max - min);
}
