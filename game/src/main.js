// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, events become shore sounds, and the renderer paints
// world, HUD and screens. ?seed=N fixes prices, rain and boars.
// ?shot=siang-panen|malam-hujan|bangun-terpal|fajar-lunas (with &seed=N)
// stages that scene by playing the real game forward, paints twice, and sets
// window.__shotReady for the screenshot tool.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EV_BOAR, EV_COIN, EV_EAT, EV_HARVEST, EV_LOSE, EV_PHONE, EV_SHOO, EV_SPLASH, EV_BUILD, EV_WIN,
  createWorld,
} from './world.js';
import { createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { runFullGame, stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function playEvents(events) {
  if (events & EV_PHONE) audio.phone();
  if (events & EV_HARVEST) audio.rake();
  if (events & EV_COIN) audio.coin();
  if (events & EV_SHOO) audio.shoo();
  if (events & EV_BOAR) audio.boar();
  if (events & EV_SPLASH) audio.splash();
  if (events & EV_BUILD) audio.build();
  if (events & EV_EAT) audio.eat();
  if (events & EV_WIN) audio.win();
  if (events & EV_LOSE) audio.lose();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    const prompt = scene.screen === SCREEN_PLAY ? world.contextAction().label : '';
    renderer.draw(world.state, scene.screen, prompt, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    announce('Hari pertama. Buka pintu air dan panen garam sebelum lelang tujuh hari lagi.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(world.state.over === 1 ? 'Lunas! Utang terbayar.' : 'Permainan berakhir.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    input.poll();
    const edges = input.takeEdges();
    if (edges.mute) announce(audio.toggleMute() ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    if (edges.pause && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if ((edges.pause || edges.confirm) && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    if (edges.restart && screen !== SCREEN_TITLE) startGame();
    else if (edges.confirm && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const stepInput = {
          mx: input.input.mx, my: input.input.my, tool: input.input.tool,
          interact: edges.interact, eat: edges.eat, buy: edges.buy, click: edges.click,
        };
        edges.interact = edges.eat = edges.buy = false;
        edges.click = null;
        const events = world.step(STEP, stepInput);
        playEvents(events);
        audio.setRain(world.state.raining);
        if (world.state.over !== 0) endGame();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      audio.setRain(false);
    }
    const prompt = screen === SCREEN_PLAY ? world.contextAction().label : '';
    renderer.draw(world.state, screen, prompt, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  // Play-test hooks: read the live state, or fast-forward a whole run.
  window.__petani = {
    world,
    snapshot() {
      const s = world.state;
      return {
        day: s.day, phase: s.phase, phaseT: Math.round(s.phaseT), sun: Math.round(s.sun * 100) / 100,
        baskets: s.inv.baskets, rice: s.inv.rice, terpal: s.inv.terpal, bamboo: s.inv.bamboo,
        rupiah: s.rupiah, earned: s.earned, harvestedTotal: s.harvestedTotal, repelled: s.repelled,
        health: Math.round(s.keeper.health), hunger: Math.round(s.keeper.hunger),
        price: s.price, sluiceOpen: s.sluiceOpen, rainWarn: s.rainWarn, raining: s.raining,
        boars: s.boars.length, clouds: s.clouds.length, over: s.over, score: world.score(),
        pans: s.pans.map((p) => ({ state: p.state, covered: p.covered, dikeHp: p.dikeHp })),
        keeper: { x: Math.round(s.keeper.x), y: Math.round(s.keeper.y) },
        screen,
      };
    },
    start: startGame,
    runFull: () => runFullGame(world),
  };

  announce('Petani Garam. Klik atau tekan Enter untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
