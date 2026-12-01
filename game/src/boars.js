// Wild boars (babi hutan) come out of the scrubland at night and make for the
// saltiest pan they can smell. A bamboo dike (tanggul) on a pan's scrub side stops
// one cold — it gnaws the dike instead — and Bu Lastri shooes a boar off by
// getting close and interacting. A boar that reaches an open pan tramples its
// crystals back to brine, then wanders home.
import { BOAR, LAYOUT, PAN_CRYST, PAN_READY } from './config.js';
import { tramplePan } from './pans.js';
import { randRange } from './random.js';

/** Send a boar in from the scrub at a pan-row height. */
export function spawnBoar(state, random) {
  const row = random() < 0.5 ? 0 : 1;
  state.boars.push({
    x: 1260,
    // A little vertical jitter so two boars never march in perfect step.
    y: LAYOUT.panY0 + row * (LAYOUT.panH + LAYOUT.panGapY) + LAYOUT.panH / 2 + randRange(random, -18, 18),
    state: 'approach', // approach | gnaw | trample | flee
    target: null,
    gnawT: 0,
    trampleT: 0,
    legT: randRange(random, 0, 6),
  });
  state.events |= 32;
}

/** The pan a boar wants: ready salt first, then crystallising, else the nearest. */
function pickTarget(state, boar) {
  let best = null, bestScore = -Infinity;
  for (const pan of state.pans) {
    const value = pan.state === PAN_READY ? 3 : pan.state === PAN_CRYST ? 2 : 1;
    const d = Math.hypot(pan.cx - boar.x, pan.cy - boar.y);
    const score = value * 1000 - d;
    if (score > bestScore) { bestScore = score; best = pan; }
  }
  return best;
}

function moveToward(boar, x, y, speed, dt) {
  const dx = x - boar.x, dy = y - boar.y;
  const d = Math.hypot(dx, dy) || 1;
  boar.x += (dx / d) * speed * dt;
  boar.y += (dy / d) * speed * dt;
  return d;
}

/** Advance every boar one step. */
export function stepBoars(state, dt) {
  for (let i = state.boars.length - 1; i >= 0; i--) {
    const boar = state.boars[i];
    boar.legT += dt * 9;
    if (boar.state === 'flee') {
      moveToward(boar, 1320, boar.y, BOAR.fleeSpeed, dt);
      if (boar.x > 1290) state.boars.splice(i, 1);
      continue;
    }
    if (!boar.target || boar.target.state < PAN_CRYST && boar.state === 'approach') {
      boar.target = pickTarget(state, boar);
    }
    const pan = boar.target;
    if (!pan) { boar.state = 'flee'; continue; }
    if (boar.state === 'approach') {
      const gateX = pan.x + pan.w + 16; // the scrub-side edge where a dike stands
      const d = moveToward(boar, gateX, pan.cy, BOAR.speed, dt);
      if (d < 22) {
        if (pan.dikeHp > 0) { boar.state = 'gnaw'; boar.gnawT = 0; }
        else { boar.state = 'trample'; boar.trampleT = 0; }
      }
    } else if (boar.state === 'gnaw') {
      boar.gnawT += dt;
      if (pan.dikeHp <= 0) { boar.state = 'trample'; boar.trampleT = 0; }
      else if (boar.gnawT >= BOAR.gnawSeconds) {
        boar.gnawT = 0;
        pan.dikeHp -= 1;
        state.events |= 1024;
        if (pan.dikeHp <= 0) { boar.state = 'trample'; boar.trampleT = 0; }
      }
    } else if (boar.state === 'trample') {
      moveToward(boar, pan.cx, pan.cy, BOAR.speed, dt);
      boar.trampleT += dt;
      if (boar.trampleT > 0.7) {
        if (tramplePan(pan)) state.events |= 32;
        boar.state = 'flee';
      }
    }
  }
}

/** Shoo the nearest boar within reach; returns true when one was scared off. */
export function shooNearest(state) {
  const k = state.keeper;
  let best = null, bestD = BOAR.shooRadius;
  for (const boar of state.boars) {
    if (boar.state === 'flee') continue;
    const d = Math.hypot(boar.x - k.x, boar.y - k.y);
    if (d < bestD) { bestD = d; best = boar; }
  }
  if (!best) return false;
  best.state = 'flee';
  state.repelled += 1;
  state.events |= 8;
  return true;
}

/** Nearest boar that is still a threat (for prompts and the autopilot). */
export function nearestThreat(state, x, y) {
  let best = null, bestD = Infinity;
  for (const boar of state.boars) {
    if (boar.state === 'flee') continue;
    const d = Math.hypot(boar.x - x, boar.y - y);
    if (d < bestD) { bestD = d; best = boar; }
  }
  return best ? { boar: best, dist: bestD } : null;
}
