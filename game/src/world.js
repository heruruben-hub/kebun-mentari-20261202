// Kebun Mentari — the garden simulation: plots, crops, water, soil, snails,
// weather, seasons, the economy and the final grade. No drawing here; render.js
// reads this state and paints it.
import {
  CAN_MAX, CROPS, DAYS_TOTAL, FESTIVAL_DAY, GRADES, NIGHT_DRY, RAIN_MOISTURE,
  SNAIL_NIGHT_CHANCE, SEASONS, START_COINS, START_SEEDS, WATER_MOISTURE,
  WATER_PER_USE,
} from './config.js';
import { mulberry32, pickWeighted } from './random.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / 7));
}

export function isFestival(day) {
  return day === FESTIVAL_DAY;
}

// Weather depends on the season: rain is rare in Semi, common in Hujan.
const WEATHER_TABLE = [
  [['cerah', 75], ['berawan', 20], ['hujan', 5]],
  [['cerah', 65], ['berawan', 25], ['hujan', 10]],
  [['cerah', 45], ['berawan', 30], ['hujan', 25]],
  [['cerah', 25], ['berawan', 30], ['hujan', 45]],
];

export function newPlot() {
  return { crop: null, growth: 0, moisture: 0, snail: false, regrown: false };
}

export function newWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    basket: {},
    plots: Array.from({ length: 16 }, () => newPlot()),
    weather: 'cerah',
    can: CAN_MAX,
    tool: 'plant',
    selectedCrop: 'wortel',
    started: false, // title screen until the first click / Enter
    over: false,
    message: 'Selamat datang di Kebun Mentari! Pilih benih, lalu klik plot untuk menanam.',
    messageUntil: 0,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, snails: 0, refills: 0 },
    report: null, // the morning report shown after a night passes
    log: [],
  };
  world.weather = rollWeather(world);
  return world;
}

export function rollWeather(world) {
  return pickWeighted(world.rng, WEATHER_TABLE[seasonOf(world.day)]);
}

export function say(world, text, holdMs = 4500) {
  world.message = text;
  world.messageUntil = Date.now() + holdMs;
}

// Nights a crop needs to ripen: halved (rounded up) in its favourite season.
export function nightsToRipen(world, crop) {
  if (crop.fav === seasonOf(world.day)) return Math.max(1, Math.ceil(crop.days / 2));
  return crop.days;
}

export function growthStage(world, plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  const need = nightsToRipen(world, crop);
  if (plot.growth >= need) return 4;
  const frac = plot.growth / need;
  if (frac <= 0) return 0;
  if (frac < 0.34) return 1;
  if (frac < 0.67) return 2;
  return 3;
}

export function isRipe(world, plot) {
  return plot.crop !== null && growthStage(world, plot) === 4;
}

export function sellPrice(world, crop) {
  return crop.sell * (isFestival(world.day) ? 2 : 1);
}

// ---- player actions: every one returns true when it did something ----

export function buySeed(world, cropId) {
  const crop = cropById(cropId);
  if (world.over) return false;
  if (world.coins < crop.seed) {
    say(world, `Koin tidak cukup untuk benih ${crop.name} (${crop.seed} koin).`);
    return false;
  }
  world.coins -= crop.seed;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.selectedCrop = cropId;
  world.tool = 'plant';
  say(world, `Beli benih ${crop.name} (${crop.seed} koin). Klik plot untuk menanam.`);
  return true;
}

export function plantAt(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || plot.crop) return false;
  const cropId = world.selectedCrop;
  if ((world.seeds[cropId] || 0) <= 0) {
    say(world, `Benih ${cropById(cropId).name} habis — beli dulu di Toko Benih.`);
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.regrown = false;
  world.stats.planted += 1;
  say(world, `${cropById(cropId).name} ditanam. Siram agar tumbuh semalam.`);
  return true;
}

export function waterAt(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || !plot.crop) return false;
  if (world.can < WATER_PER_USE) {
    say(world, 'Kendi kosong! Tekan R atau tombol Isi Kendi di sumur.');
    return false;
  }
  world.can -= WATER_PER_USE;
  plot.moisture = Math.min(100, plot.moisture + WATER_MOISTURE);
  world.stats.watered += 1;
  say(world, `Disiram (+${WATER_MOISTURE} lembap). Kendi tersisa ${world.can}.`);
  return true;
}

export function harvestAt(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || !isRipe(world, plot)) return false;
  const crop = cropById(plot.crop);
  world.basket[crop.id] = (world.basket[crop.id] || 0) + 1;
  world.stats.harvested += 1;
  if (crop.regrow && !plot.regrown) {
    // Strawberries fruit once more: back to almost-ripe, no new seed needed.
    plot.growth = Math.max(0, nightsToRipen(world, crop) - 1);
    plot.regrown = true;
    say(world, `${crop.name} dipanen! Tanaman stroberi tumbuh lagi sekali.`);
  } else {
    plot.crop = null;
    plot.growth = 0;
    say(world, `${crop.name} dipanen ke keranjang.`);
  }
  return true;
}

export function hoeAt(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || !plot.crop) return false;
  const name = cropById(plot.crop).name;
  plot.crop = null;
  plot.growth = 0;
  plot.snail = false;
  say(world, `${name} dicabut dari plot.`);
  return true;
}

export function chaseSnail(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || !plot.snail) return false;
  plot.snail = false;
  world.stats.snails += 1;
  say(world, 'Siput diusir! Tanaman bisa tumbuh lagi.');
  return true;
}

export function refillCan(world) {
  if (world.over) return false;
  if (world.can >= CAN_MAX) {
    say(world, 'Kendi sudah penuh.');
    return false;
  }
  world.can = CAN_MAX;
  world.stats.refills += 1;
  say(world, 'Kendi diisi penuh di sumur.');
  return true;
}

export function sellBasket(world) {
  if (world.over) return false;
  let count = 0;
  let total = 0;
  for (const [id, n] of Object.entries(world.basket)) {
    if (n <= 0) continue;
    total += sellPrice(world, cropById(id)) * n;
    count += n;
  }
  if (count === 0) {
    say(world, 'Keranjang masih kosong — panen dulu.');
    return false;
  }
  world.coins += total;
  world.earned += total;
  world.stats.sold += count;
  world.basket = {};
  const festival = isFestival(world.day) ? ' (Festival Panen: harga 2x!)' : '';
  say(world, `Terjual ${count} hasil panen, +${total} koin${festival}`);
  return true;
}

// ---- the night: growth, drying, weather, snails, the morning report ----

export function endDay(world) {
  if (world.over) return false;
  const raining = world.weather === 'hujan';
  let grown = 0;
  let dried = 0;
  for (const plot of world.plots) {
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - NIGHT_DRY);
      continue;
    }
    if (raining) plot.moisture = Math.min(100, plot.moisture + RAIN_MOISTURE);
    const wet = plot.moisture > 0 || raining;
    if (wet && !plot.snail && !isRipe(world, plot)) {
      plot.growth += 1;
      grown += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - NIGHT_DRY);
    if (plot.moisture === 0) dried += 1;
  }

  // One snail may crawl onto a planted plot each night.
  let snailNote = '';
  const planted = world.plots.map((p, i) => (p.crop && !p.snail ? i : -1)).filter((i) => i >= 0);
  if (planted.length > 0 && world.rng() < SNAIL_NIGHT_CHANCE) {
    const pick = planted[Math.floor(world.rng() * planted.length)];
    world.plots[pick].snail = true;
    snailNote = ` Siput muncul di plot ${pick + 1} — klik untuk mengusirnya!`;
  }

  world.day += 1;
  if (world.day > DAYS_TOTAL) {
    world.over = true;
    world.report = null;
    say(world, 'Musim panen selesai!', 9000);
    return true;
  }
  world.weather = rollWeather(world);
  const season = SEASONS[seasonOf(world.day)];
  const rainNote = raining ? ' Hujan menyiram semua plot.' : '';
  const festivalNote = isFestival(world.day) ? ' 🎉 Hari ini Festival Panen — harga jual 2x lipat!' : '';
  world.report = {
    day: world.day,
    grown,
    dried,
    weather: world.weather,
    season: season.name,
    snail: snailNote.trim(),
  };
  say(
    world,
    `Hari ${world.day} — ${season.name}, ${world.weather}.${rainNote}${festivalNote} ${grown} tanaman tumbuh.${snailNote}`,
    9000,
  );
  return true;
}

export function totalCoins(world) {
  return world.coins + world.earned;
}

export function finalGrade(world) {
  const total = totalCoins(world);
  for (const g of GRADES) if (total >= g.min) return g.grade;
  return 'D';
}

export function bestScoreKey() {
  return 'kebun-mentari-best';
}

export function loadBest() {
  try {
    return Number(localStorage.getItem(bestScoreKey())) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(total) {
  try {
    const prev = loadBest();
    if (total > prev) localStorage.setItem(bestScoreKey(), String(total));
    return Math.max(prev, total);
  } catch {
    return total;
  }
}
