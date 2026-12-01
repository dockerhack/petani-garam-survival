// Bu Lastri herself: walking the shore paths, working up a hunger, wilting in
// the midday sun, and recovering in the hut's shade. The world decides what an
// interaction does; this module only moves her and tends her two meters.
import { FIELD, KEEPER, LAYOUT } from './config.js';

export function createKeeper() {
  return {
    x: 700, y: 470, vx: 0, vy: 0, face: 1,
    health: 100, hunger: 100, heatT: 0,
    busyT: 0, // raking: she stands and works
    rakePan: null,
    walkT: 0,
    interactCd: 0,
  };
}

/** The hut's shade: standing close to the gubuk rests her out of the sun. */
export function inShade(state) {
  const h = LAYOUT.hut;
  const k = state.keeper;
  return k.x > h.x - 46 && k.x < h.x + h.w + 30 && k.y > h.y - 40 && k.y < h.y + h.h + 26;
}

/** Move her by the input vector (or a click-to-walk target), clamped to the shore. */
export function stepKeeper(state, dt, mx, my) {
  const k = state.keeper;
  if (k.interactCd > 0) k.interactCd -= dt;
  if (k.busyT > 0) {
    k.busyT -= dt;
    k.vx = 0; k.vy = 0;
    return;
  }
  let dx = mx, dy = my;
  if (dx === 0 && dy === 0 && state.walkTarget) {
    const tx = state.walkTarget.x - k.x, ty = state.walkTarget.y - k.y;
    const d = Math.hypot(tx, ty);
    if (d < 8) {
      state.walkTarget = null;
      state.pendingAct = true; // arrived: the world acts this step
    } else {
      dx = tx / d; dy = ty / d;
    }
  } else if (dx !== 0 || dy !== 0) {
    state.walkTarget = null; // hands on the keys override the mouse walk
  }
  k.vx = dx * KEEPER.speed;
  k.vy = dy * KEEPER.speed;
  k.x = Math.min(FIELD.width - 24, Math.max(24, k.x + k.vx * dt));
  k.y = Math.min(FIELD.height - 20, Math.max(LAYOUT.skyH + 16, k.y + k.vy * dt));
  if (dx !== 0) k.face = dx > 0 ? 1 : -1;
  if (dx !== 0 || dy !== 0) k.walkT += dt * 10;
}

/** Hunger always drains; health follows hunger, midday heat and hut shade. */
export function stepMeters(state, dt) {
  const k = state.keeper;
  k.hunger = Math.max(0, k.hunger - KEEPER.hungerDrain * dt);
  const shaded = inShade(state);
  if (state.phase === 'day' && state.sun > KEEPER.heatSun && !shaded) k.heatT += dt;
  else k.heatT = Math.max(0, k.heatT - dt * 2);
  if (k.hunger <= 0) k.health -= KEEPER.starveHealthDrain * dt;
  if (k.heatT > KEEPER.heatSeconds) k.health -= KEEPER.heatHealthDrain * dt;
  if (shaded && k.hunger > 0) k.health = Math.min(100, k.health + KEEPER.shadeRegen * dt);
  k.health = Math.max(0, Math.min(100, k.health));
}

/** True when the midday heat is about to start costing health (the PANAS! cue). */
export function heatWarning(state) {
  return state.keeper.heatT > 6;
}

/** Eat one portion of rice. Returns true when she actually ate. */
export function eatRice(state) {
  const k = state.keeper;
  if (state.inv.rice <= 0 || k.hunger >= 99) return false;
  state.inv.rice -= 1;
  k.hunger = Math.min(100, k.hunger + KEEPER.riceRestore);
  state.events |= 2048;
  return true;
}
