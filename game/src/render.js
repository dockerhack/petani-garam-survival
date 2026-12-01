// Drawing the shore: turquoise sea with a breathing shoreline, eight salt pans
// that whiten as the sun works, the thatched gubuk with its tally board, Bu
// Lastri in kebaya and caping with her rake, boars shouldering out of the scrub,
// and at night an indigo wash, a glowing hut lamp and streaking rain. Shapes
// are big and flat so the game still reads shrunk to a thumbnail.
import {
  CYCLE, FIELD, FONT, LAYOUT, PALETTE, PAN_BRINE, PAN_CRYST, PAN_DRY, PAN_FLOODED, PAN_READY,
} from './config.js';
import { stageFrac } from './pans.js';
import { drawHud } from './hud.js';
import { drawScreen } from './screens.js';
import { heatWarning } from './keeper.js';
import { dikeStatus } from './build.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, state, t) {
  const dayFrac = state.phase === 'day' ? state.phaseT / CYCLE.daySeconds : 0;
  let sky = PALETTE.skyDay;
  if (state.phase === 'night') sky = PALETTE.skyNight;
  else if (dayFrac > 0.82 || dayFrac < 0.08) sky = PALETTE.skyDusk;
  rect(ctx, 0, 0, FIELD.width, LAYOUT.skyH, sky);
  if (state.phase === 'night') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      const x = (i * 173) % FIELD.width, y = 8 + ((i * 61) % 60);
      ctx.fillRect(x, y, 3, 3);
    }
    ellipse(ctx, 1150, 34, 20, 20, '#f5f0d8');
    ellipse(ctx, 1142, 28, 16, 16, PALETTE.skyNight);
  } else {
    const sx = 120 + dayFrac * 1040;
    const sy = 78 - Math.sin(Math.PI * dayFrac) * 56;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 60);
    glow.addColorStop(0, 'rgba(246,183,60,0.55)');
    glow.addColorStop(1, 'rgba(246,183,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 60, sy - 60, 120, 120);
    ellipse(ctx, sx, sy, 24, 24, '#f6b73c');
    ctx.strokeStyle = '#d98a1f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, 24, 0, Math.PI * 2); ctx.stroke();
  }
  // Fair-weather clouds drifting over the sky band.
  ctx.fillStyle = state.phase === 'night' ? 'rgba(70,80,110,0.8)' : 'rgba(255,255,255,0.92)';
  for (const c of state.skyClouds) {
    const x = ((c.x + t * c.drift) % (FIELD.width + 160)) - 80;
    ellipse(ctx, x, c.y + 14, c.w / 2, 13, ctx.fillStyle);
    ellipse(ctx, x - c.w / 4, c.y + 18, c.w / 3.4, 10, ctx.fillStyle);
    ellipse(ctx, x + c.w / 4, c.y + 18, c.w / 3.4, 10, ctx.fillStyle);
  }
}

function drawSea(ctx, state, t) {
  const s = LAYOUT.sea;
  rect(ctx, s.x, s.y, s.w, s.h, PALETTE.sea);
  rect(ctx, s.x, s.y, 60, s.h, PALETTE.seaDeep);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const y = s.y + 40 + i * 92 + Math.sin(t * 1.6 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(18 + (i % 2) * 26, y);
    ctx.quadraticCurveTo(70, y - 9, 122 + (i % 2) * 20, y);
    ctx.stroke();
  }
  // The breathing shoreline.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let y = s.y + 10; y < s.y + s.h; y += 46) {
    const w = 12 + Math.sin(t * 2 + y * 0.05) * 5;
    ctx.fillRect(s.x + s.w - w, y, w, 22);
  }
  // Midday sparkle.
  if (state.sun > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 14; i++) {
      const x = 20 + ((i * 97 + Math.floor(t * 2) * 31) % 140);
      const y = s.y + 24 + ((i * 131) % (s.h - 50));
      ctx.fillRect(x, y, 7, 3);
    }
  }
  // Sluice gate (pintu air) and its channel to the pans.
  const sl = LAYOUT.sluice;
  rect(ctx, sl.x - 6, sl.y - 8, sl.w + 12, sl.h + 16, '#8a5a33');
  rect(ctx, sl.x, sl.y, sl.w, sl.h, state.sluiceOpen ? '#7fd8d2' : '#6f4525');
  ctx.strokeStyle = '#54331a'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(sl.x + i * 8, sl.y); ctx.lineTo(sl.x + i * 8, sl.y + sl.h); ctx.stroke();
  }
  // The gate's name, stacked over the water so no pan ever clips it.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PINTU', sl.x - 52, sl.y + 24);
  ctx.fillText('AIR', sl.x - 52, sl.y + 44);
  ctx.textAlign = 'left';
  if (state.sluiceOpen) {
    ctx.strokeStyle = 'rgba(127,216,210,0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sl.x + sl.w, sl.y + sl.h / 2);
    ctx.lineTo(LAYOUT.panX0 - 8, sl.y + sl.h / 2);
    ctx.stroke();
  }
}

function drawLand(ctx, state) {
  rect(ctx, LAYOUT.sea.w, LAYOUT.skyH, FIELD.width - LAYOUT.sea.w, FIELD.height - LAYOUT.skyH, PALETTE.sand);
  // Paths between the pans.
  rect(ctx, LAYOUT.sea.w, LAYOUT.panY0 + LAYOUT.panH + 2, 894, 18, PALETTE.path);
  rect(ctx, LAYOUT.sea.w, 470, 894, 20, PALETTE.path);
  // Scrubland: green, bushy, boar country.
  const sc = LAYOUT.scrub;
  rect(ctx, sc.x, sc.y, sc.w, sc.h, PALETTE.scrub);
  rect(ctx, LAYOUT.scrubBottom.x, LAYOUT.scrubBottom.y, LAYOUT.scrubBottom.w, LAYOUT.scrubBottom.h, PALETTE.scrub);
  // Bushes in two close greens with pale flecks, so the scrub reads as
  // vegetation rather than dark holes.
  for (let i = 0; i < 30; i++) {
    const x = sc.x + 18 + ((i * 79) % (sc.w - 36));
    const y = sc.y + 24 + ((i * 113) % (sc.h - 48));
    ellipse(ctx, x, y, 17 + (i % 3) * 5, 12 + (i % 2) * 4, i % 2 ? PALETTE.scrubDark : '#6cab7d');
    ellipse(ctx, x - 6, y - 4, 6, 4, '#8fce9f');
  }
  for (let i = 0; i < 12; i++) {
    ellipse(ctx, 220 + i * 76, 682 + (i % 2) * 14, 20, 11, i % 2 ? PALETTE.scrubDark : '#6cab7d');
    ellipse(ctx, 214 + i * 76, 678 + (i % 2) * 14, 6, 4, '#8fce9f');
  }
}

function drawPan(ctx, pan, t) {
  // Earthen dike border, then the salt surface by state.
  rect(ctx, pan.x - 6, pan.y - 6, pan.w + 12, pan.h + 12, PALETTE.panDike);
  let fill = PALETTE.panDry;
  if (pan.state === PAN_FLOODED) fill = PALETTE.panFlooded;
  else if (pan.state === PAN_BRINE) fill = PALETTE.panBrine;
  else if (pan.state === PAN_CRYST) fill = PALETTE.panCryst;
  else if (pan.state === PAN_READY) fill = PALETTE.panReady;
  rect(ctx, pan.x, pan.y, pan.w, pan.h, fill);
  ctx.strokeStyle = 'rgba(32,48,58,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pan.x, pan.y, pan.w, pan.h);
  // Evaporation shimmer: a pale band creeping across as the stage progresses.
  if (pan.state === PAN_FLOODED || pan.state === PAN_BRINE) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(pan.x, pan.y, pan.w * stageFrac(pan), pan.h);
  }
  // Crystal sparkle — sparse while crystallising, dense and bright when ready.
  // Gold on white salt (white sparkles on a white pan would be invisible).
  if (pan.state === PAN_CRYST || pan.state === PAN_READY) {
    const n = pan.state === PAN_READY ? 26 : 10;
    ctx.fillStyle = pan.state === PAN_READY ? '#d9a441' : '#7fb3c8';
    for (let i = 0; i < n; i++) {
      const x = pan.x + 12 + ((i * 67 + pan.sparkle * 31) % (pan.w - 24));
      const y = pan.y + 12 + ((i * 43 + pan.sparkle * 17) % (pan.h - 24));
      const tw = 3 + ((Math.floor(t * 3) + i) % 3);
      ctx.fillRect(x - tw, y - 1, tw * 2, 2);
      ctx.fillRect(x - 1, y - tw, 2, tw * 2);
    }
    if (pan.state === PAN_READY) {
      ctx.fillStyle = '#b8860b';
      ctx.font = `900 19px ${FONT}`;
      ctx.textAlign = 'center';
      // Low in the pan, clear of the HUD panel that overlaps the top-left pan.
      ctx.fillText('SIAP PANEN', pan.cx, pan.y + pan.h - 16);
      ctx.textAlign = 'left';
    }
  }
  // Bamboo dike on the scrub side.
  if (pan.dikeHp > 0) {
    ctx.strokeStyle = PALETTE.bamboo;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = pan.y + 10 + i * (pan.h - 20) / 4;
      ctx.beginPath();
      ctx.moveTo(pan.x + pan.w + 4, y);
      ctx.lineTo(pan.x + pan.w + 4, y + 20);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a7a33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pan.x + pan.w + 4, pan.y + 8);
    ctx.lineTo(pan.x + pan.w + 4, pan.y + pan.h - 8);
    ctx.stroke();
    if (dikeStatus(pan) === 'rusak') {
      ctx.fillStyle = PALETTE.red;
      ctx.font = `900 16px ${FONT}`;
      ctx.fillText('!', pan.x + pan.w + 10, pan.y + 16);
    }
  }
  // Tarpaulin cover with ropes.
  if (pan.covered) {
    rect(ctx, pan.x - 2, pan.y - 2, pan.w + 4, pan.h + 4, PALETTE.terpal);
    ctx.strokeStyle = PALETTE.terpalDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(pan.x - 2, pan.y - 2, pan.w + 4, pan.h + 4);
    ctx.beginPath();
    ctx.moveTo(pan.x, pan.cy); ctx.lineTo(pan.x + pan.w, pan.cy);
    ctx.moveTo(pan.cx, pan.y); ctx.lineTo(pan.cx, pan.y + pan.h);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('TERPAL', pan.cx, pan.cy - 8);
    ctx.textAlign = 'left';
  }
}

function drawHut(ctx, state, t) {
  const h = LAYOUT.hut;
  // Tarpaulin pile and bamboo stack beside the hut.
  const tp = LAYOUT.terpalPile;
  rect(ctx, tp.x, tp.y + 12, tp.w, 20, PALETTE.terpal);
  rect(ctx, tp.x + 4, tp.y + 4, tp.w - 8, 14, '#4a86e0');
  const bs = LAYOUT.bambooStack;
  ctx.strokeStyle = PALETTE.bamboo; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(bs.x, bs.y + 6 + i * 9); ctx.lineTo(bs.x + bs.w, bs.y + 2 + i * 9); ctx.stroke();
  }
  // Walls, thatch roof, door.
  rect(ctx, h.x, h.y + 34, h.w, h.h - 34, PALETTE.hutWall);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
  ctx.strokeRect(h.x, h.y + 34, h.w, h.h - 34);
  ctx.fillStyle = PALETTE.hutRoof;
  ctx.beginPath();
  ctx.moveTo(h.x - 14, h.y + 40);
  ctx.lineTo(h.x + h.w / 2, h.y - 16);
  ctx.lineTo(h.x + h.w + 14, h.y + 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.hutRoofDark;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(h.x + 10 + i * 42, h.y + 36);
    ctx.lineTo(h.x + h.w / 2 + (i - 2) * 14, h.y - 8);
    ctx.stroke();
  }
  rect(ctx, h.x + 76, h.y + 72, 44, 56, '#6f4525');
  // Phone box and rice store.
  const ph = LAYOUT.phoneZone;
  rect(ctx, ph.x, ph.y, ph.w, ph.h, '#2f6fd0');
  ctx.strokeStyle = '#1d4e96'; ctx.lineWidth = 3; ctx.strokeRect(ph.x, ph.y, ph.w, ph.h);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('JUAL', ph.x + ph.w / 2, ph.y + 22);
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('telepon', ph.x + ph.w / 2, ph.y + 40);
  const rz = LAYOUT.riceZone;
  rect(ctx, rz.x, rz.y, rz.w, rz.h, '#d64545');
  ctx.strokeStyle = '#9c2b2b'; ctx.strokeRect(rz.x, rz.y, rz.w, rz.h);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 15px ${FONT}`;
  ctx.fillText('NASI', rz.x + rz.w / 2, rz.y + 22);
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('lumbung', rz.x + rz.w / 2, rz.y + 40);
  ctx.textAlign = 'left';
  // Tally board: a signpost by the path where Bu Lastri counts every basket.
  const tb = LAYOUT.tallyBoard;
  rect(ctx, tb.x + tb.w / 2 - 4, tb.y + tb.h, 8, 26, '#8a5a33');
  rect(ctx, tb.x, tb.y, tb.w, tb.h, '#20303a');
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3; ctx.strokeRect(tb.x, tb.y, tb.w, tb.h);
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2;
  const marks = Math.min(state.harvestedTotal, 40);
  for (let i = 0; i < marks; i++) {
    const gx = tb.x + 8 + (i % 10) * 8.4, gy = tb.y + 6 + Math.floor(i / 10) * 8;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy + 5.6); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`keranjang: ${state.harvestedTotal}`, tb.x + tb.w / 2, tb.y + tb.h - 5);
  ctx.textAlign = 'left';
  // Stacked salt baskets waiting for Pak Haji.
  const stack = Math.min(state.inv.baskets, 8);
  for (let i = 0; i < stack; i++) {
    const x = h.x - 34 + (i % 3) * 24, y = h.y + 96 - Math.floor(i / 3) * 16;
    ctx.fillStyle = '#b07a3f';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 5); ctx.lineTo(x + 11, y - 5); ctx.lineTo(x + 8, y + 9); ctx.lineTo(x - 8, y + 9);
    ctx.closePath(); ctx.fill();
    ellipse(ctx, x, y - 7, 10, 4, '#ffffff');
  }
  // (The night lamp glow is painted once, after the night wash, in drawWorld.)
}

function drawKeeper(ctx, state, t) {
  const k = state.keeper;
  // Drawn a quarter larger than life so she still reads at thumbnail size.
  ctx.save();
  ctx.translate(k.x, k.y + 22);
  ctx.scale(1.25, 1.25);
  ctx.translate(-k.x, -(k.y + 22));
  const bob = (k.vx !== 0 || k.vy !== 0) ? Math.sin(k.walkT) * 2 : 0;
  ellipse(ctx, k.x, k.y + 22, 20, 7, 'rgba(32,48,58,0.3)');
  // Skirt (batik sarong) and kebaya torso.
  ctx.fillStyle = PALETTE.skirt;
  ctx.beginPath();
  ctx.moveTo(k.x - 13, k.y + 22); ctx.lineTo(k.x - 8, k.y - 2); ctx.lineTo(k.x + 8, k.y - 2); ctx.lineTo(k.x + 13, k.y + 22);
  ctx.closePath(); ctx.fill();
  rect(ctx, k.x - 10, k.y - 18 + bob, 20, 18, PALETTE.kebaya);
  // Arm and rake; the rake sweeps while she is harvesting.
  const raking = k.busyT > 0;
  const sweep = raking ? Math.sin(t * 14) * 10 : 0;
  ctx.strokeStyle = PALETTE.skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(k.x + k.face * 8, k.y - 12 + bob);
  ctx.lineTo(k.x + k.face * 20, k.y - 2 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(k.x + k.face * 18, k.y - 4 + bob);
  ctx.lineTo(k.x + k.face * (34 + sweep * 0.4), k.y + 16 + sweep * 0.3);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(k.x + k.face * (34 + sweep * 0.4), k.y + 16 + sweep * 0.3);
    ctx.lineTo(k.x + k.face * (40 + sweep * 0.4) + i * 4, k.y + 22 + sweep * 0.3);
    ctx.stroke();
  }
  // Head under the caping (conical hat).
  ellipse(ctx, k.x, k.y - 22 + bob, 8, 8, PALETTE.skin);
  ctx.fillStyle = PALETTE.caping;
  ctx.beginPath();
  ctx.moveTo(k.x - 24, k.y - 20 + bob);
  ctx.lineTo(k.x, k.y - 40 + bob);
  ctx.lineTo(k.x + 24, k.y - 20 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#bfa050'; ctx.lineWidth = 2; ctx.stroke();
  // Heat warning shimmer.
  if (heatWarning(state)) {
    ctx.fillStyle = PALETTE.red;
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PANAS!', k.x, k.y - 48);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawBoar(ctx, boar) {
  ellipse(ctx, boar.x, boar.y + 14, 26, 8, 'rgba(32,48,58,0.3)');
  const legSwing = Math.sin(boar.legT) * 6;
  ctx.strokeStyle = PALETTE.boarDark; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(boar.x - 14, boar.y + 8); ctx.lineTo(boar.x - 14 + legSwing, boar.y + 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(boar.x + 14, boar.y + 8); ctx.lineTo(boar.x + 14 - legSwing, boar.y + 18); ctx.stroke();
  ellipse(ctx, boar.x, boar.y, 30, 17, PALETTE.boar);
  ellipse(ctx, boar.x - 28, boar.y + 2, 13, 11, PALETTE.boar);
  ellipse(ctx, boar.x - 39, boar.y + 4, 6, 5, '#7a5c48'); // snout
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(boar.x - 36, boar.y + 8); ctx.lineTo(boar.x - 42, boar.y + 14); ctx.lineTo(boar.x - 32, boar.y + 11);
  ctx.closePath(); ctx.fill(); // tusk
  ellipse(ctx, boar.x - 30, boar.y - 3, 3, 3, '#111111'); // eye
  ctx.strokeStyle = PALETTE.boarDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(boar.x + 28, boar.y - 4); ctx.quadraticCurveTo(boar.x + 38, boar.y - 12, boar.x + 34, boar.y - 2); ctx.stroke();
  ctx.fillStyle = PALETTE.red;
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BABI HUTAN!', boar.x, boar.y - 28);
  ctx.textAlign = 'left';
}

function drawRainCloud(ctx, cloud, t) {
  ellipse(ctx, cloud.x + cloud.w / 2, cloud.y + 26, cloud.w / 2, 30, PALETTE.cloud);
  ellipse(ctx, cloud.x + cloud.w / 3, cloud.y + 14, cloud.w / 3.2, 24, PALETTE.cloudDark);
  ellipse(ctx, cloud.x + cloud.w * 0.68, cloud.y + 16, cloud.w / 3.4, 22, PALETTE.cloud);
  if (cloud.raining) {
    ctx.strokeStyle = 'rgba(140,190,255,0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const x = cloud.x + 14 + ((i * 53 + Math.floor(t * 9) * 17) % (cloud.w - 28));
      const y = cloud.y + 48 + ((i * 71 + Math.floor(t * 22) * 23) % 240);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 18);
      ctx.stroke();
    }
  }
}

/** Paint the whole world (no HUD, no screens). */
export function drawWorld(ctx, state, t) {
  drawSky(ctx, state, t);
  drawLand(ctx, state);
  drawSea(ctx, state, t);
  for (const pan of state.pans) drawPan(ctx, pan, t);
  drawHut(ctx, state, t);
  // Night wash, then the lamp, rain and the actors read through it — a threat
  // the player cannot see is a threat the game never warned about.
  if (state.phase === 'night') {
    rect(ctx, 0, LAYOUT.skyH, FIELD.width, FIELD.height - LAYOUT.skyH, PALETTE.night);
    drawHutLampOnly(ctx, state);
  } else if (state.phase === 'day') {
    const dayFrac = state.phaseT / CYCLE.daySeconds;
    if (dayFrac > 0.86) rect(ctx, 0, LAYOUT.skyH, FIELD.width, FIELD.height - LAYOUT.skyH, 'rgba(247,140,60,0.18)');
    else if (dayFrac < 0.06) rect(ctx, 0, LAYOUT.skyH, FIELD.width, FIELD.height - LAYOUT.skyH, 'rgba(255,190,120,0.14)');
  }
  for (const boar of state.boars) drawBoar(ctx, boar);
  drawKeeper(ctx, state, t);
  for (const cloud of state.clouds) drawRainCloud(ctx, cloud, t);
}

function drawHutLampOnly(ctx, state) {
  const h = LAYOUT.hut;
  const lx = h.x + h.w / 2, ly = h.y + 60;
  const glow = ctx.createRadialGradient(lx, ly, 6, lx, ly, 118);
  glow.addColorStop(0, 'rgba(255,217,122,0.75)');
  glow.addColorStop(1, 'rgba(255,217,122,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 118, ly - 118, 236, 236);
  ellipse(ctx, lx, ly, 9, 9, PALETTE.lamp);
}

/** Renderer: fits the 1280x720 field to the window and paints world + HUD + screens. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1, ox = 0, oy = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function toLogical(clientX, clientY) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const x = (clientX * dpr - ox) / scale;
    const y = (clientY * dpr - oy) / scale;
    if (x < 0 || y < 0 || x > FIELD.width || y > FIELD.height) return null;
    return { x, y };
  }

  function draw(state, screen, prompt, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10151d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    drawWorld(ctx, state, state.t);
    // The HUD stays up on the ending screens too: the full debt bar and the
    // final inventory are part of the win moment.
    if (screen !== SCREEN_TITLE) drawHud(ctx, state, screen === SCREEN_PLAY ? prompt : '');
    if (screen !== SCREEN_PLAY) drawScreen(ctx, state, screen, best);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(16,21,29,0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 54px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('JEDA — tekan P untuk lanjut', FIELD.width / 2, FIELD.height / 2);
      ctx.textAlign = 'left';
    }
  }

  return { draw, toLogical };
}
