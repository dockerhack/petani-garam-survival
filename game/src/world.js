// The whole shore as one state machine: seven days of sun, seven dangerous
// nights, one debt. step() advances a fixed slice — clock, pans, weather, boars,
// Bu Lastri, trade — and returns what happened as event flags for sound and
// announcements. The world never touches the DOM; input arrives as a plain
// object from the keyboard, the mouse, or the autopilot.
import {
  BOAR, CYCLE, DEBT, LAYOUT, PAN_CRYST, PAN_DRY, PAN_READY, RAKE_SECONDS, RAIN, START, rupiah,
} from './config.js';
import { createPans, harvestPan, harvestYield, nearestPan, panAt, stepPans } from './pans.js';
import { skyClouds, spawnCloud, stepWeather, sunAt } from './weather.js';
import { nearestThreat, shooNearest, spawnBoar, stepBoars } from './boars.js';
import { buyRice, daysToAuction, debtPaid, dealPrices, sellAll } from './trade.js';
import { createKeeper, eatRice, inShade, stepKeeper, stepMeters } from './keeper.js';
import { buildDike, toggleCover } from './build.js';
import { TOOL_RAKE, TOOL_TANGGUL, TOOL_TERPAL } from './input.js';

export const EV_DAWN = 1;
export const EV_HARVEST = 2;
export const EV_COIN = 4;
export const EV_SHOO = 8;
export const EV_RAIN = 16;
export const EV_BOAR = 32;
export const EV_WIN = 64;
export const EV_LOSE = 128;
export const EV_PHONE = 256;
export const EV_SPLASH = 512;
export const EV_BUILD = 1024;
export const EV_EAT = 2048;

export const OVER_NONE = 0;
export const OVER_WIN = 1;
export const OVER_AUCTION = 2;
export const OVER_COLLAPSE = 3;

const SLUICE_REACH = 78;
const HUT_REACH = 120;
const PAN_REACH = 64; // edge distance to the pan's dike, not centre distance

function distToRect(x, y, r) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

export function createWorld(random, seed) {
  const state = {
    t: 0, day: 1, phase: 'day', phaseT: 0, sun: 0,
    price: 0, prices: [], phoneT: 0,
    sluiceOpen: false, floodT: 0,
    pans: createPans(), clouds: [], boars: [],
    keeper: createKeeper(),
    inv: { baskets: START.baskets, rice: START.rice, terpal: START.terpal, bamboo: START.bamboo },
    rupiah: START.rupiah, earned: 0, harvestedTotal: 0, repelled: 0,
    over: OVER_NONE, events: 0,
    rainWarn: false, raining: false,
    msg: '', msgT: 0,
    walkTarget: null, pendingAct: false, pendingTool: TOOL_RAKE,
    skyClouds: skyClouds(seed || 1),
    nightPlan: null,
    stats: { harvests: 0, sales: 0, covers: 0, dikes: 0 },
    tool: TOOL_RAKE,
  };

  function say(text, seconds) {
    state.msg = text;
    state.msgT = seconds || 3.2;
  }

  function dawn() {
    state.day += 1;
    if (state.day > CYCLE.days) {
      state.over = debtPaid(state) ? OVER_WIN : OVER_AUCTION;
      state.events |= state.over === OVER_WIN ? EV_WIN : EV_LOSE;
      return;
    }
    state.price = state.prices[state.day - 1];
    state.phoneT = 9;
    state.events |= EV_DAWN | EV_PHONE;
    say(`Fajar hari ${state.day}. Pak Haji menelepon…`, 3);
  }

  function planNight() {
    state.nightPlan = {
      rainAt: random() < RAIN.chance ? 4 + random() * 12 : -1,
      boarAt: 3 + random() * 10,
      boar2At: random() < BOAR.extraChance ? 14 + random() * 16 : -1,
      rained: false, boar1: false, boar2: false,
    };
  }

  function reset() {
    state.t = 0;
    state.day = 1;
    state.phase = 'day';
    state.phaseT = 0;
    state.prices = dealPrices(random);
    state.price = state.prices[0];
    state.phoneT = 9;
    state.sluiceOpen = false;
    state.floodT = 0;
    state.pans = createPans();
    state.clouds = [];
    state.boars = [];
    state.keeper = createKeeper();
    state.inv = { baskets: START.baskets, rice: START.rice, terpal: START.terpal, bamboo: START.bamboo };
    state.rupiah = START.rupiah;
    state.earned = 0;
    state.harvestedTotal = 0;
    state.repelled = 0;
    state.over = OVER_NONE;
    state.events = 0;
    state.rainWarn = false;
    state.raining = false;
    state.msg = '';
    state.msgT = 0;
    state.walkTarget = null;
    state.pendingAct = false;
    state.nightPlan = null;
    state.stats = { harvests: 0, sales: 0, covers: 0, dikes: 0 };
    state.tool = TOOL_RAKE;
    state.sun = sunAt(0);
  }

  /** What Bu Lastri would do if the player interacts right now (also the HUD prompt). */
  function contextAction() {
    const k = state.keeper;
    const threat = nearestThreat(state, k.x, k.y);
    if (threat && threat.dist < 92) return { kind: 'shoo', label: 'E / Klik: usir babi hutan!' };
    if (distToRect(k.x, k.y, LAYOUT.sluice) < SLUICE_REACH) {
      return { kind: 'sluice', label: state.sluiceOpen ? 'E: tutup pintu air' : 'E: buka pintu air — alirkan air laut ke petak' };
    }
    if (distToRect(k.x, k.y, LAYOUT.phoneZone) < 46) {
      return { kind: 'sell', label: state.inv.baskets > 0
        ? `E: jual ${state.inv.baskets} keranjang (${rupiah(state.price)}/keranjang)`
        : 'Telepon Pak Haji — belum ada garam untuk dijual' };
    }
    if (distToRect(k.x, k.y, LAYOUT.riceZone) < 46) {
      return { kind: 'buy', label: `E: beli nasi ${rupiah(15000)} (punya ${rupiah(state.rupiah)})` };
    }
    const near = nearestPan(state, k.x, k.y);
    if (near.dist < PAN_REACH) {
      const pan = near.pan;
      if (state.tool === TOOL_TERPAL) {
        return { kind: 'cover', pan, label: pan.covered ? 'E: buka terpal petak ini' : 'E: tutup petak dengan terpal' };
      }
      if (state.tool === TOOL_TANGGUL) {
        return { kind: 'dike', pan, label: pan.dikeHp > 0 ? 'E: perbaiki tanggul petak ini' : 'E: bangun tanggul bambu (2 bambu)' };
      }
      const y = harvestYield(pan);
      if (y > 0) return { kind: 'harvest', pan, label: pan.covered
        ? 'E: buka terpal & panen garamnya'
        : pan.state === PAN_READY ? 'E: panen garam putih (2 keranjang)' : 'E: panen garam basah (1 keranjang)' };
      if (pan.state === PAN_DRY) return { kind: 'none', pan, label: 'Petak kering — buka pintu air untuk mengairi' };
      return { kind: 'none', pan, label: 'Air garam sedang menguap… tunggu matahari' };
    }
    if (inShade(state)) return { kind: 'none', label: 'Teduh di gubuk — tenaga pulih. F: makan nasi' };
    return { kind: 'none', label: '' };
  }

  function doInteract() {
    const k = state.keeper;
    if (k.interactCd > 0 || k.busyT > 0 || state.over !== OVER_NONE) return;
    k.interactCd = 0.35;
    const act = contextAction();
    if (act.kind === 'shoo') {
      if (shooNearest(state)) say('Babi hutan kabur ke semak!', 2.4);
    } else if (act.kind === 'sluice') {
      state.sluiceOpen = !state.sluiceOpen;
      state.events |= EV_SPLASH;
      say(state.sluiceOpen ? 'Pintu air dibuka — air laut mengalir ke petak.' : 'Pintu air ditutup.', 2.6);
    } else if (act.kind === 'sell') {
      const gained = sellAll(state);
      if (gained > 0) say(`Terjual! +${rupiah(gained)} — utang terbayar ${rupiah(Math.min(state.earned, DEBT))}.`, 3.4);
      else say('Belum ada keranjang garam untuk dijual.', 2.4);
    } else if (act.kind === 'buy') {
      if (buyRice(state)) say('Satu porsi nasi dibeli. Tekan F untuk makan.', 2.6);
      else say('Uang tidak cukup untuk nasi.', 2.4);
    } else if (act.kind === 'cover') {
      say(toggleCover(state, act.pan), 3);
    } else if (act.kind === 'dike') {
      say(buildDike(state, act.pan), 3);
    } else if (act.kind === 'harvest') {
      // Raking a covered pan takes its tarpaulin off first (and banks it back).
      if (act.pan.covered) {
        act.pan.covered = false;
        state.inv.terpal += 1;
      }
      k.busyT = RAKE_SECONDS;
      k.rakePan = act.pan;
      k.face = act.pan.cx >= k.x ? 1 : -1;
    }
  }

  function handleClick(click) {
    // Clicking a pan, the sluice, the hut zones or a boar walks her there and acts.
    const threat = nearestThreat(state, click.x, click.y);
    if (threat && threat.dist < 70) {
      state.walkTarget = { x: threat.boar.x - 40, y: threat.boar.y };
      state.pendingTool = state.tool;
      return;
    }
    const pan = panAt(state, click.x, click.y);
    if (pan) {
      // Stand on the path just below the dike: close enough to work this pan,
      // never so far down that the next row's pan is selected instead.
      state.walkTarget = { x: pan.cx, y: pan.y + pan.h + 5 };
      state.pendingTool = state.tool;
      return;
    }
    if (distToRect(click.x, click.y, LAYOUT.sluice) < 60) {
      state.walkTarget = { x: LAYOUT.sluice.x + 58, y: LAYOUT.sluice.y + 32 };
      state.pendingTool = state.tool;
      return;
    }
    if (distToRect(click.x, click.y, LAYOUT.phoneZone) < 40) {
      state.walkTarget = { x: LAYOUT.phoneZone.x + 26, y: LAYOUT.phoneZone.y + 74 };
      state.pendingTool = state.tool;
      return;
    }
    if (distToRect(click.x, click.y, LAYOUT.riceZone) < 40) {
      state.walkTarget = { x: LAYOUT.riceZone.x + 26, y: LAYOUT.riceZone.y + 74 };
      state.pendingTool = state.tool;
      return;
    }
    state.walkTarget = { x: click.x, y: click.y };
    state.pendingTool = state.tool;
  }

  function step(dt, input) {
    state.events = 0;
    if (state.over !== OVER_NONE) return state.events;
    state.t += dt;
    state.tool = input.tool;
    if (state.msgT > 0) state.msgT -= dt;
    if (state.phoneT > 0) state.phoneT -= dt;

    // Clock: day runs into night, night runs into the next dawn.
    state.phaseT += dt;
    if (state.phase === 'day' && state.phaseT >= CYCLE.daySeconds) {
      state.phase = 'night';
      state.phaseT = 0;
      planNight();
      say('Malam turun. Hujan dan babi hutan bisa datang…', 3.4);
    } else if (state.phase === 'night' && state.phaseT >= CYCLE.nightSeconds) {
      state.phase = 'day';
      state.phaseT = 0;
      dawn();
      if (state.over !== OVER_NONE) return state.events;
    }
    state.sun = state.phase === 'day' ? sunAt(state.phaseT / CYCLE.daySeconds) : 0;

    // A dusk boar sometimes beats the dark from day 3 on.
    if (state.phase === 'day' && state.day >= 3 && state.phaseT > CYCLE.daySeconds - 6 && !state.duskBoarDay) {
      state.duskBoarDay = state.day;
      if (random() < BOAR.duskChance) spawnBoar(state, random);
    }
    if (state.phase === 'day' && state.phaseT < 1) state.duskBoarDay = 0;

    // Night threats arrive on their planned marks.
    if (state.phase === 'night' && state.nightPlan) {
      const plan = state.nightPlan;
      if (plan.rainAt >= 0 && !plan.rained && state.phaseT >= plan.rainAt) {
        plan.rained = true;
        spawnCloud(state, random);
      }
      if (!plan.boar1 && state.phaseT >= plan.boarAt) { plan.boar1 = true; spawnBoar(state, random); }
      if (plan.boar2At >= 0 && !plan.boar2 && state.phaseT >= plan.boar2At) { plan.boar2 = true; spawnBoar(state, random); }
    }

    stepPans(state, dt);
    stepWeather(state, dt);
    stepBoars(state, dt);
    stepKeeper(state, dt, input.mx || 0, input.my || 0);
    stepMeters(state, dt);

    // Raking finishes into baskets.
    const k = state.keeper;
    if (k.busyT <= 0 && k.rakePan) {
      const got = harvestPan(state, k.rakePan);
      k.rakePan = null;
      if (got > 0) {
        state.events |= EV_HARVEST;
        say(got === 2 ? 'Panen! 2 keranjang garam putih.' : 'Panen garam basah: 1 keranjang.', 2.6);
      }
    }

    if (input.click) handleClick(input.click);
    if (state.pendingAct) {
      state.pendingAct = false;
      state.tool = state.pendingTool;
      doInteract();
    }
    if (input.interact) doInteract();
    if (input.eat) {
      if (eatRice(state)) say('Bu Lastri makan nasi. Perut kenyang.', 2.2);
      else if (state.inv.rice <= 0) say('Nasi habis — beli di gubuk (B di dekat lumbung).', 2.6);
    }
    if (input.buy && distToRect(k.x, k.y, LAYOUT.hut) < HUT_REACH) {
      if (buyRice(state)) say('Satu porsi nasi dibeli.', 2.2);
      else say('Uang tidak cukup untuk nasi.', 2.2);
    }

    if (k.health <= 0) {
      state.over = OVER_COLLAPSE;
      state.events |= EV_LOSE;
    }
    return state.events;
  }

  /** Score for the end screens: rupiah earned plus a point per basket harvested. */
  function score() {
    return state.earned + state.harvestedTotal;
  }

  /** Screenshot staging hooks: send real threats in through the real systems. */
  function forceRain() { spawnCloud(state, random); }
  function forceBoar() { spawnBoar(state, random); }

  reset();
  return { state, reset, step, contextAction, score, forceRain, forceBoar, daysToAuction: () => daysToAuction(state) };
}
