// Kebun Mentari — screenshot staging: ?shot=1..4 builds a real game state by
// playing the rules (plant, water, end days), never by drawing a fake scene.
// Shot 1: title screen, fresh day-1 garden.
// Shot 2: mid-season planting — crops at every growth stage, can in hand.
// Shot 3: Harvest Festival day 14 — full beds, ripe crops, full basket.
// Shot 4: rainy Panen season — pumpkins everywhere, full can.
import { CROPS } from './config.js';
import {
  buySeed, endDay, harvestAt, newWorld, plantAt, refillCan, sellBasket,
  waterAt,
} from './world.js';

function plantRow(world, cropId, plots) {
  world.selectedCrop = cropId;
  world.tool = 'plant';
  for (const i of plots) plantAt(world, i);
}

function waterAll(world) {
  world.tool = 'water';
  for (let i = 0; i < 16; i++) {
    if (world.plots[i].crop) {
      if (world.can < 20) refillCan(world);
      waterAt(world, i);
    }
  }
}

function plantGarden(world) {
  const plan = [
    ['wortel', [0, 1]], ['tomat', [2, 3]], ['cabai', [4, 5]],
    ['stroberi', [6, 7]], ['matahari', [8, 9]], ['labu', [10, 11]],
    ['wortel', [12]], ['tomat', [13]], ['cabai', [14]], ['labu', [15]],
  ];
  for (const [crop, plots] of plan) {
    const owned = world.seeds[crop] || 0;
    const need = plots.length - owned;
    for (let k = 0; k < need; k++) buySeed(world, crop);
    plantRow(world, crop, plots);
  }
}

export function stageShot(world, n) {
  world.started = true;
  // Staging only: a full purse so every bed can be planted for the photo.
  // The real game still starts at 40 coins (see world.js).
  if (n > 1) world.coins = 500;
  if (n === 1) {
    world.started = false; // title screen over the fresh garden
    return;
  }
  if (n === 2) {
    plantGarden(world);
    waterAll(world);
    endDay(world); // day 2: sprouts and young plants
    world.selectedCrop = 'tomat';
    world.tool = 'water';
    world.message = 'Siram tanaman agar tumbuh semalam!';
    world.messageUntil = Date.now() + 60000;
    return;
  }
  if (n === 3) {
    // Play forward to the festival: plant, water, sleep until day 14.
    plantGarden(world);
    for (let d = 1; d < 14; d++) {
      waterAll(world);
      // Replant anything harvested early so beds stay full.
      for (let i = 0; i < 16; i++) {
        if (!world.plots[i].crop) {
          const crop = CROPS[i % CROPS.length];
          if ((world.seeds[crop.id] || 0) === 0) buySeed(world, crop.id);
          world.selectedCrop = crop.id;
          plantAt(world, i);
        }
      }
      endDay(world);
      if (world.day >= 14) break;
    }
    // Harvest a quarter of the ripe crops into the basket; the rest stays
    // on the beds, still showing ripe plants for the festival shot.
    world.tool = 'harvest';
    for (let i = 0; i < 16; i += 4) harvestAt(world, i);
    world.tool = 'water';
    refillCan(world);
    world.message = '🎉 Festival Panen! Semua hasil jual 2x lipat hari ini!';
    world.messageUntil = Date.now() + 60000;
    return;
  }
  // Shot 4: rainy Panen season, pumpkins everywhere, full can.
  plantGarden(world);
  for (let d = 1; d < 16; d++) {
    waterAll(world);
    endDay(world);
    if (world.day >= 16) break;
  }
  world.weather = 'hujan';
  world.tool = 'water';
  refillCan(world);
  // Top up with pumpkins where plots are empty.
  for (let i = 0; i < 16; i++) {
    if (!world.plots[i].crop) {
      if ((world.seeds.labu || 0) === 0) buySeed(world, 'labu');
      world.selectedCrop = 'labu';
      plantAt(world, i);
    }
  }
  world.message = 'Hujan menyiram semua plot — gratis!';
  world.messageUntil = Date.now() + 60000;
}
