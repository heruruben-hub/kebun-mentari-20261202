// Kebun Mentari — entry point: canvas fit, the game loop, input wiring,
// screenshot staging (?shot=1..4) and the headless self-test (?selftest=1).
import { VIEW_H, VIEW_W } from './config.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';
import {
  buySeed, cropById, endDay, harvestAt, isRipe, loadBest, newWorld, plantAt,
  refillCan, sellBasket, sellPrice, waterAt,
} from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const world = newWorld(seed);
world.muted = false;
const sound = createSound();
const mouse = { x: 640, y: 360 };
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

attachInput(world, sound, {
  canvas,
  mouse,
  onAction: () => {
    status.textContent = `Hari ${world.day}/28, ${world.coins} koin. ${world.message}`;
  },
});

// Staged screenshots are real play: the rules run, then the frame is drawn.
const shot = Number(params.get('shot') || '0');
if (shot >= 1 && shot <= 4) stageShot(world, shot);

let last = performance.now();
function frame(now) {
  const t = now;
  draw(ctx, world, t, mouse);
  if (now - last > 500) {
    last = now;
    status.textContent = `Hari ${world.day}/28, ${world.coins} koin. ${world.message}`;
  }
  requestAnimationFrame(frame);
}

// Headless self-test: plays a full mini-season through the real rules and
// reports PASS/FAIL in the document title for the test driver to read.
function selfTest() {
  const checks = [];
  const check = (name, ok) => checks.push([name, ok]);
  const w = newWorld(7);
  w.rng = () => 0.99; // deterministic test weather: no snails, rain only helps
  check('start', w.day === 1 && w.coins === 40 && w.plots.length === 16);
  w.started = true;
  check('plant', plantAt(w, 0) && w.plots[0].crop === 'wortel');
  check('water', waterAt(w, 0) && w.plots[0].moisture > 0);
  check('endday', endDay(w) && w.day === 2);
  check('grow', w.plots[0].growth === 1);
  endDay(w); // day 3: carrot (2 nights) is ripe
  check('ripe', isRipe(w, w.plots[0]));
  check('harvest', harvestAt(w, 0) && (w.basket.wortel || 0) === 1);
  const before = w.coins;
  check('sell', sellBasket(w) && w.coins === before + 8);
  check('refill', (() => { w.can = 10; return refillCan(w) && w.can === 100; })());
  check('buy', buySeed(w, 'labu') && w.seeds.labu === 1);
  check('festival-price', (() => {
    const f = newWorld(3);
    const base = sellPrice(f, cropById('wortel'));
    f.day = 14;
    return base === 8 && sellPrice(f, cropById('wortel')) === 16;
  })());
  for (let i = 0; i < 26; i++) endDay(w);
  check('gameover', w.over === true && w.day === 29);
  check('best', loadBest() >= 0);
  const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
  const passed = checks.length - failed.length;
  document.title = failed.length === 0
    ? `SELFTEST PASS ${passed}/${checks.length}`
    : `SELFTEST FAIL ${passed}/${checks.length}: ${failed.join(',')}`;
  return failed.length === 0;
}

if (params.get('selftest') === '1') {
  draw(ctx, world, 0, mouse);
  selfTest();
} else {
  requestAnimationFrame(frame);
}
