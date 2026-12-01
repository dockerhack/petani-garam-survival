// Screenshot staging and the autopilot that plays Petani Garam by its real
// rules. The pilot works the same levers a person does — walk, open the sluice,
// rake white pans, cover salt before rain, dike the scrub side, shoo boars,
// eat, sell at the hut — so every staged frame is a moment a real run passes
// through, and the full-run test proves the debt can be paid.
import { CYCLE, LAYOUT, PAN_CRYST, PAN_DRY, PAN_READY, RICE_COST } from './config.js';
import { harvestYield } from './pans.js';
import { nearestThreat } from './boars.js';
import { TOOL_RAKE, TOOL_TANGGUL, TOOL_TERPAL, idleInput } from './input.js';

const SCREEN_PLAY = 1;
const SCREEN_OVER = 3;

function steer(state, input, tx, ty) {
  const k = state.keeper;
  const dx = tx - k.x, dy = ty - k.y;
  const d = Math.hypot(dx, dy);
  // Keep steering until nearly on the point: pan stand points sit in a 22 px
  // path, and stopping 10 px short can select the wrong row's pan.
  if (d > 2) { input.mx = dx / d; input.my = dy / d; }
  return d;
}

function panStand(pan) {
  // On the path just below the dike, matching where a click walks her. The
  // row gap is only 22 px, so the stand point hugs this pan's dike: a few
  // pixels of overshoot must never select the pan in the next row down.
  return { x: pan.cx, y: pan.y + pan.h + 5 };
}

/** Steer to a pan's stand point with `tool` raised; interact once truly there. */
function actAtPan(state, input, pan, tool) {
  input.tool = tool;
  const s = panStand(pan);
  if (steer(state, input, s.x, s.y) < 12) input.interact = true;
  return input;
}

function bestPan(state, want) {
  let best = null, bestD = Infinity;
  for (const pan of state.pans) {
    if (!want(pan)) continue;
    const s = panStand(pan);
    const d = Math.hypot(s.x - state.keeper.x, s.y - state.keeper.y);
    if (d < bestD) { bestD = d; best = pan; }
  }
  return best;
}

/**
 * One step of competent play. Options let screenshot staging bend priorities
 * (hold the morning's baskets for the cover shot, favour building at dusk)
 * without touching the rules themselves.
 */
export function autopilot(state, opts) {
  const o = opts || {};
  const input = idleInput();
  const k = state.keeper;
  if (state.over !== 0) return input;
  if (k.busyT > 0) return input;

  // Eat before hunger bites; buy rice at the hut when the pot is empty.
  if (k.hunger < 42 && state.inv.rice > 0) { input.eat = true; return input; }
  if (state.inv.rice === 0 && state.rupiah >= RICE_COST) {
    const d = steer(state, input, LAYOUT.riceZone.x + 26, LAYOUT.riceZone.y + 80);
    if (d < 60) input.buy = true;
    return input;
  }
  // Recover in the shade when health runs low, and duck out of the midday
  // sun before the heat starts costing health — the way a person plays.
  // Hysteresis matters: once resting, stay until the heat has truly cleared,
  // or she yo-yos on the shade's edge all midday and harvests nothing.
  const shadeX = LAYOUT.hut.x + 98, shadeY = LAYOUT.hut.y + 150;
  const resting = Math.hypot(k.x - shadeX, k.y - shadeY) < 70;
  if (k.health < 55 || k.heatT > 7.5 || (resting && k.heatT > 1.2)) {
    steer(state, input, shadeX, shadeY);
    if (k.hunger < 60 && state.inv.rice > 0) input.eat = true;
    return input;
  }
  // Shoo boars before they reach the salt (but do not abandon the pans to
  // chase one still far away in the scrub).
  const threat = o.noShoo ? null : nearestThreat(state, k.x, k.y);
  if (threat && (threat.dist < 520 || threat.boar.state === 'gnaw' || threat.boar.state === 'trample')) {
    const d = steer(state, input, threat.boar.x - 30, threat.boar.y);
    if (d < 78) input.interact = true;
    return input;
  }
  // Rain coming: cover the saltiest exposed pans first.
  const rainComing = state.rainWarn || state.raining || (state.phase === 'day' && state.phaseT > CYCLE.daySeconds - 12);
  if (rainComing && state.inv.terpal > 0) {
    const pan = bestPan(state, (p) => !p.covered && (p.state === PAN_READY || p.state === PAN_CRYST));
    if (pan) return actAtPan(state, input, pan, TOOL_TERPAL);
  }
  // Dusk building (and the build screenshot): dike the scrub-side pans.
  if (o.favourBuild || (state.phase === 'day' && state.phaseT > CYCLE.daySeconds - 18)) {
    if (state.inv.terpal > 0) {
      const pan = bestPan(state, (p) => !p.covered && p.state >= PAN_CRYST);
      if (pan) return actAtPan(state, input, pan, TOOL_TERPAL);
    }
    if (state.inv.bamboo >= 2) {
      const pan = bestPan(state, (p) => p.dikeHp === 0 && p.col >= 2);
      if (pan) return actAtPan(state, input, pan, TOOL_TANGGUL);
    }
  }
  // Sell before harvesting more when the arms are full, first thing at dawn,
  // and on the last day no matter what — unless holding baskets for a shot.
  const dawnSell = state.phase === 'day' && state.phaseT < 12 && state.inv.baskets > 0;
  const shouldSell = !o.holdSell && state.inv.baskets > 0
    && (state.inv.baskets >= 8 || dawnSell || state.day === CYCLE.days);
  if (shouldSell) {
    const d = steer(state, input, LAYOUT.phoneZone.x + 26, LAYOUT.phoneZone.y + 80);
    if (d < 60) input.interact = true;
    return input;
  }
  // Morning: uncover still-working pans so the sun can finish them at full rate.
  if (state.phase === 'day' && state.phaseT < 18) {
    const pan = bestPan(state, (p) => p.covered && p.state === PAN_CRYST);
    if (pan) return actAtPan(state, input, pan, TOOL_TERPAL);
  }
  // Harvest white pans; take wet salt late in the day rather than lose it to rain.
  // (Staging can hold the harvest so pans whiten for the camera.)
  const lateDay = state.phase === 'day' && state.phaseT > CYCLE.daySeconds - 10;
  const readyPan = o.noHarvest ? null : bestPan(state, (p) => p.state === PAN_READY)
    || (lateDay || state.phase === 'night' ? bestPan(state, (p) => p.state === PAN_CRYST && !p.covered) : null);
  if (readyPan) return actAtPan(state, input, readyPan, TOOL_RAKE);
  // Keep seawater flowing into dry pans.
  const anyDry = state.pans.some((p) => p.state === PAN_DRY);
  if (anyDry && !state.sluiceOpen) {
    const d = steer(state, input, LAYOUT.sluice.x + 60, LAYOUT.sluice.y + 32);
    if (d < 40) input.interact = true;
    return input;
  }
  // Idle near the pans, watching the sun work.
  steer(state, input, 640, 470);
  return input;
}

/**
 * Walk to the nearest harvestable pan and rake it, by hand: plain steering
 * inputs and one interact, through the same movement and raking rules a
 * player uses. Leaves her mid-rake (busyT > 0) for the cover frame.
 */
function manualRake(world) {
  const state = world.state;
  // White pans first: the cover frame should show finished salt being raked.
  const pan = bestPan(state, (p) => p.state === PAN_READY) || bestPan(state, (p) => harvestYield(p) > 0);
  if (!pan) return false;
  const s = panStand(pan);
  for (let i = 0; i < 60 * 12; i++) {
    const input = idleInput();
    input.tool = TOOL_RAKE;
    if (steer(state, input, s.x, s.y) < 6) break;
    world.step(1 / 60, input);
  }
  world.step(1 / 60, { ...idleInput(), tool: TOOL_RAKE, interact: true });
  for (let i = 0; i < 18; i++) world.step(1 / 60, idleInput());
  return state.keeper.busyT > 0;
}

/** Run the pilot until `done(state)` or the step budget runs out. */
function runUntil(world, done, maxSteps, opts) {
  const state = world.state;
  for (let i = 0; i < maxSteps; i++) {
    if (done(state)) return true;
    world.step(1 / 60, autopilot(state, opts));
    if (state.over !== 0 && !done(state)) return done(state);
  }
  return done(state);
}

/**
 * Stage one screenshot scene by playing the real game forward.
 * siang-panen: midday day 3, raking a white pan (the cover).
 * malam-hujan: a raining night cloud over the pans, a boar at the scrub edge.
 * bangun-terpal: dusk, placing a tarpaulin cover.
 * fajar-lunas: the dawn-of-day-8 win, played out in full.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'fajar-lunas') {
    runUntil(world, (s) => s.over !== 0, 60 * 60 * 30, {});
    return { screen: SCREEN_OVER, best: world.score() };
  }
  if (name === 'malam-hujan') {
    // Play to the second night, holding the late-day harvest so finished
    // salt is still standing in the pans when the rain arrives.
    runUntil(world, (s) => s.day >= 2 && s.phase === 'day' && s.phaseT > 30, 60 * 60 * 10, {});
    runUntil(world, (s) => s.phase === 'night' && s.phaseT > 2, 60 * 60 * 3, { noHarvest: true, holdSell: true });
    // Cover two saltiest pans the honest way, then let rain and a boar arrive.
    runUntil(world, (s) => s.pans.filter((p) => p.covered).length >= 2 || s.phaseT > 14, 60 * 30, { favourBuild: true, noHarvest: true, holdSell: true });
    // Walk her to the middle path first, so warning, rain, boar and lamp share the frame.
    for (let i = 0; i < 60 * 8; i++) {
      const input = idleInput();
      if (steer(state, input, 700, 478) < 24) break;
      world.step(1 / 60, input);
    }
    world.forceRain();
    // Let the cloud drift over the pans first, then send the boar in, so the
    // captured frame holds all three at once: rain dissolving an uncovered
    // pan, the HUJAN DATANG! warning, and a boar at the scrub edge.
    runUntil(world, (s) => s.clouds.some((c) => c.x > 330), 60 * 30, { noShoo: true, holdSell: true, noHarvest: true });
    world.forceBoar();
    runUntil(world, (s) => s.raining && s.rainWarn && s.clouds.some((c) => c.x > 400 && c.x < 515)
      && s.boars.some((b) => b.x > 880), 60 * 30, { noShoo: true, holdSell: true, noHarvest: true });
    return { screen: SCREEN_PLAY, best: world.score() };
  }
  if (name === 'bangun-terpal') {
    // Play to late dusk on day 2 (sun low, orange light), then freeze the
    // frame on the step where she is about to lay a tarpaulin or raise a
    // dike: tool raised, build prompt showing, pans in mixed states.
    runUntil(world, (s) => s.day >= 2 && s.phase === 'day' && s.phaseT > CYCLE.daySeconds - 12, 60 * 60 * 10, {});
    for (let i = 0; i < 60 * 20; i++) {
      const input = autopilot(state, { favourBuild: true });
      if ((input.tool === TOOL_TERPAL || input.tool === TOOL_TANGGUL) && input.interact && state.phase === 'day') {
        state.tool = input.tool;
        break;
      }
      world.step(1 / 60, input);
      if (state.phase !== 'day') break;
    }
    return { screen: SCREEN_PLAY, best: world.score() };
  }
  // siang-panen (default): midday day 3 with baskets in hand, caught mid-rake.
  // Baskets are held from day 3's dawn so the stack by the hut reads in frame;
  // the final rake is taken by hand so the frame lands at midday for any seed.
  runUntil(world, (s) => s.day >= 3 && s.phase === 'day', 60 * 60 * 12, {});
  // Hold the harvest from mid-morning so the pans whiten for the cover frame
  // (a dawn-flooded pan needs until ~phaseT 37 to turn fully white).
  runUntil(world, (s) => s.phaseT > 8, 60 * 14, { holdSell: true });
  runUntil(world, (s) => s.phaseT > 38, 60 * 35, { holdSell: true, noHarvest: true });
  for (let i = 0; i < 3 && state.inv.baskets < 3 && state.phaseT < 52; i++) {
    if (!manualRake(world)) break;
    runUntil(world, (s) => s.keeper.busyT <= 0, 60 * 3, { holdSell: true });
  }
  if (!manualRake(world)) {
    runUntil(world, (s) => s.pans.some((p) => harvestYield(p) > 0) || s.phaseT > 52, 60 * 20, { holdSell: true });
    manualRake(world);
  }
  return { screen: SCREEN_PLAY, best: world.score() };
}

/** Play a whole seven days headlessly; used by the play-test to prove the win. */
export function runFullGame(world) {
  world.reset();
  const state = world.state;
  let steps = 0;
  while (state.over === 0 && steps < 60 * 60 * 30) {
    world.step(1 / 60, autopilot(state, {}));
    steps += 1;
  }
  return {
    over: state.over,
    day: state.day,
    earned: state.earned,
    basketsHarvested: state.harvestedTotal,
    basketsInHand: state.inv.baskets,
    repelled: state.repelled,
    health: Math.round(state.keeper.health),
    hunger: Math.round(state.keeper.hunger),
    score: world.score(),
    steps,
  };
}
