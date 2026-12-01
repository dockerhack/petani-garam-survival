// The eight salt pans (petak garam) and everything seawater does inside them:
// the sluice floods dry pans one by one, the sun evaporates brine through three
// stages into white crystals, rain on an uncovered pan runs the stages backwards,
// and raking a crystallising or ready pan turns it into baskets of salt.
import {
  COVER_EVAP_FACTOR, EVAP, FLOOD_SECONDS, LAYOUT, PAN_BRINE, PAN_CRYST, PAN_DRY, PAN_FLOODED,
  PAN_READY, RAIN, YIELD, panCenter, panCorner,
} from './config.js';

export function createPans() {
  const pans = [];
  for (let row = 0; row < LAYOUT.panRows; row++) {
    for (let col = 0; col < LAYOUT.panCols; col++) {
      const c = panCorner(col, row);
      const mid = panCenter(col, row);
      pans.push({
        col, row, x: c.x, y: c.y, w: LAYOUT.panW, h: LAYOUT.panH,
        cx: mid.x, cy: mid.y,
        state: PAN_DRY, progress: 0, // sun-seconds banked toward the next stage
        covered: false, dikeHp: 0, rainT: 0, sparkle: (col * 7 + row * 13) % 10,
      });
    }
  }
  return pans;
}

/** Sun-seconds the pan's current stage still needs; Infinity when it cannot advance. */
export function stageNeed(pan) {
  if (pan.state === PAN_FLOODED) return EVAP.flooded;
  if (pan.state === PAN_BRINE) return EVAP.brine;
  if (pan.state === PAN_CRYST) return EVAP.cryst;
  return Infinity;
}

/** 0..1 through the current evaporation stage, for the renderer's shimmer. */
export function stageFrac(pan) {
  const need = stageNeed(pan);
  return need === Infinity ? 1 : Math.min(1, pan.progress / need);
}

/** Advance flooding and evaporation one step. `sun` is the 0..1 sun meter. */
export function stepPans(state, dt) {
  // The open sluice channels seawater into the first dry pan it finds.
  if (state.sluiceOpen) {
    state.floodT += dt;
    if (state.floodT >= FLOOD_SECONDS) {
      const dry = state.pans.find((p) => p.state === PAN_DRY);
      if (dry) {
        dry.state = PAN_FLOODED;
        dry.progress = 0;
        state.floodT = 0;
        state.events |= 512; // splash
      } else {
        state.floodT = FLOOD_SECONDS;
      }
    }
  }
  for (const pan of state.pans) {
    if (pan.state === PAN_DRY || pan.state === PAN_READY) continue;
    // A tarpaulin keeps rain off but shades the brine: covered pans dry slowly,
    // so covers belong on finished salt at night, not on working pans at noon.
    pan.progress += state.sun * dt * (pan.covered ? COVER_EVAP_FACTOR : 1);
    const need = stageNeed(pan);
    if (pan.progress >= need) {
      pan.state += 1;
      pan.progress = 0;
    }
  }
}

/** Rain falling on this pan (a raining cloud overhead) dissolves uncovered salt. */
export function rainOnPan(state, pan, dt) {
  if (pan.covered) { pan.rainT = 0; return; }
  pan.rainT += dt;
  const limit = pan.state === PAN_READY ? RAIN.dissolveReady
    : pan.state === PAN_CRYST ? RAIN.dissolveCryst
    : pan.state === PAN_BRINE ? RAIN.dissolveBrine : Infinity;
  if (pan.rainT >= limit && pan.state > PAN_FLOODED) {
    pan.state -= 1;
    pan.progress = 0;
    pan.rainT = 0;
    state.events |= 16; // rain did damage worth a sound
  }
}

/** Baskets this pan would give if raked now (0 when there is nothing to rake). */
export function harvestYield(pan) {
  if (pan.state === PAN_READY) return YIELD.ready;
  if (pan.state === PAN_CRYST) return YIELD.cryst;
  return 0;
}

/** Rake the pan dry and return the baskets gathered. */
export function harvestPan(state, pan) {
  const got = harvestYield(pan);
  if (got === 0) return 0;
  pan.state = PAN_DRY;
  pan.progress = 0;
  pan.rainT = 0;
  state.inv.baskets += got;
  state.harvestedTotal += got;
  state.stats.harvests += 1;
  return got;
}

/** The pan containing a logical point, or null. */
export function panAt(state, x, y) {
  for (const pan of state.pans) {
    if (x >= pan.x && x <= pan.x + pan.w && y >= pan.y && y <= pan.y + pan.h) return pan;
  }
  return null;
}

/**
 * The pan whose edge is nearest (x, y), with that edge distance. Edge distance
 * (not centre distance) decides which pan an interaction means: standing in
 * the path below a pan must never select the pan in the next row down.
 */
export function nearestPan(state, x, y) {
  let best = null, bestD = Infinity;
  for (const pan of state.pans) {
    const dx = Math.max(pan.x - x, 0, x - (pan.x + pan.w));
    const dy = Math.max(pan.y - y, 0, y - (pan.y + pan.h));
    const d = Math.hypot(dx, dy);
    if (d < bestD) { bestD = d; best = pan; }
  }
  return { pan: best, dist: bestD };
}

/** A boar trampling through: crystals are smashed back to brine. */
export function tramplePan(pan) {
  if (pan.state === PAN_READY || pan.state === PAN_CRYST) {
    pan.state = PAN_BRINE;
    pan.progress = 0;
    pan.rainT = 0;
    return true;
  }
  return false;
}
