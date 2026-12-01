// Sky, sun and rain. The sun meter follows a sine arc across the working day —
// slow evaporation at dawn and dusk, fastest at midday. Rain clouds drift in from
// the sea at night; while one is still approaching the HUD warns HUJAN DATANG!,
// and once it hangs over the pans its rain dissolves any uncovered salt.
import { CYCLE, LAYOUT, RAIN } from './config.js';
import { rainOnPan } from './pans.js';
import { randRange } from './random.js';

/** 0..1 sun strength for a day fraction (0 = dawn, 0.5 = midday, 1 = dusk). */
export function sunAt(dayFrac) {
  return Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, dayFrac))));
}

/** Send one rain cloud in from the sea at a height over the pans. */
export function spawnCloud(state, random) {
  state.clouds.push({
    x: -RAIN.cloudWidth,
    // High enough that its rain band reaches both pan rows most nights.
    y: randRange(random, LAYOUT.panY0 - 44, LAYOUT.panY0 + 52),
    w: RAIN.cloudWidth,
    raining: false,
    seed: Math.floor(random() * 1000),
  });
  state.events |= 16;
}

/** Move clouds, decide where rain falls, and dissolve exposed pans. */
export function stepWeather(state, dt) {
  state.rainWarn = false;
  state.raining = false;
  for (let i = state.clouds.length - 1; i >= 0; i--) {
    const cloud = state.clouds[i];
    cloud.x += RAIN.cloudSpeed * dt;
    cloud.raining = cloud.x + cloud.w > LAYOUT.panX0 && cloud.x < 1072;
    if (cloud.x < 520) state.rainWarn = true; // still coming: time to cover pans
    if (cloud.raining) {
      state.raining = true;
      for (const pan of state.pans) {
        const overlap = pan.cx > cloud.x + 16 && pan.cx < cloud.x + cloud.w - 16
          && pan.cy > cloud.y + 30 && pan.cy < cloud.y + 330;
        if (overlap) rainOnPan(state, pan, dt);
        else pan.rainT = 0;
      }
    }
    if (cloud.x > 1300) state.clouds.splice(i, 1);
  }
  // Pans no cloud is raining on dry their rain timer out.
  if (!state.raining) for (const pan of state.pans) pan.rainT = 0;
}

/** Decorative fair-weather clouds for the sky band, placed by the run's seed. */
export function skyClouds(seed) {
  const out = [];
  let s = seed >>> 0 || 7;
  for (let i = 0; i < 5; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    out.push({ x: (s % 1150) + 40, y: 12 + (s % 34), w: 90 + (s % 90), drift: 2 + (s % 4) });
  }
  return out;
}

export { CYCLE };
