// Kebun Mentari — keyboard + mouse. Clicks hit the shop, the tools, the side
// buttons or a plot; keys do the same without the mouse.
import { CROPS, TOOLS, TOOL } from './config.js';
import {
  buySeed, chaseSnail, endDay, harvestAt, hoeAt, isFestival, newWorld,
  plantAt, refillCan, sellBasket, waterAt,
} from './world.js';
import { hitAt } from './render.js';

export function attachInput(world, sound, hooks) {
  const { canvas, onAction } = hooks;

  function act(fn, okSound, failSound = 'error') {
    const done = fn();
    sound.play(done ? okSound : failSound);
    if (onAction) onAction();
    return done;
  }

  function clickPlot(index) {
    const plot = world.plots[index];
    if (plot.snail) return act(() => chaseSnail(world, index), 'snail');
    switch (world.tool) {
      case TOOL.PLANT:   return act(() => plantAt(world, index), 'plant');
      case TOOL.WATER:   return act(() => waterAt(world, index), 'water');
      case TOOL.HARVEST: return act(() => harvestAt(world, index), 'harvest');
      case TOOL.HOE:     return act(() => hoeAt(world, index), 'hoe');
      default: return false;
    }
  }

  function handleHit(hit) {
    if (!hit) return;
    if (hit.kind === 'plot') return clickPlot(hit.index);
    if (hit.kind === 'seed') {
      const crop = CROPS[hit.index];
      return act(() => buySeed(world, crop.id), 'buy');
    }
    if (hit.kind === 'tool') {
      world.tool = TOOLS[hit.index].id;
      sound.play('plant');
      if (onAction) onAction();
      return true;
    }
    if (hit.kind === 'sell') return act(() => sellBasket(world), 'sell');
    if (hit.kind === 'endDay') {
      const done = act(() => endDay(world), isFestival(world.day) ? 'festival' : 'day');
      return done;
    }
    if (hit.kind === 'refill') return act(() => refillCan(world), 'refill');
    if (hit.kind === 'sound') {
      world.muted = sound.toggleMute();
      if (onAction) onAction();
      return true;
    }
    return false;
  }

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    if (!world.started) {
      world.started = true;
      sound.play('start');
      if (onAction) onAction();
      return;
    }
    if (world.over) return; // Enter restarts; clicks on the end screen do nothing
    handleHit(hitAt(x, y));
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    hooks.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    hooks.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (event.key === 'Enter') {
      if (!world.started) {
        world.started = true;
        sound.play('start');
      } else if (world.over) {
        const fresh = newWorld(world.seed);
        Object.assign(world, fresh);
        world.started = true;
        sound.play('start');
      }
      if (onAction) onAction();
      return;
    }
    if (!world.started || world.over) return;
    if (key >= '1' && key <= '6') {
      const crop = CROPS[Number(key) - 1];
      act(() => buySeed(world, crop.id), 'buy');
      return;
    }
    if (key === 'c') { world.tool = TOOL.WATER; sound.play('water'); }
    else if (key === 'v') { world.tool = TOOL.HARVEST; sound.play('harvest'); }
    else if (key === 'b') { world.tool = TOOL.HOE; sound.play('hoe'); }
    else if (key === 'r') { act(() => refillCan(world), 'refill'); }
    else if (key === 'm') { world.muted = sound.toggleMute(); }
    else if (key === ' ') {
      event.preventDefault();
      act(() => endDay(world), isFestival(world.day) ? 'festival' : 'day');
    }
    if (onAction) onAction();
  });
}
