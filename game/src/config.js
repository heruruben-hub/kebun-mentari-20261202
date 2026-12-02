// Kebun Mentari — all tuning in one place: seasons, crops, prices, water,
// soil, pests. Nothing here is loaded from the network; the game is offline.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Four seasons of seven days: a 28-day year.
export const SEASONS = [
  { name: 'Semi',  color: '#7ec850', sky: '#bfe8ff', ground: '#8fce6e', hint: 'Bunga Matahari tumbuh 2x lebih cepat.' },
  { name: 'Panas', color: '#f2a541', sky: '#ffe9a8', ground: '#c9a86a', hint: 'Cabai tumbuh 2x lebih cepat. Tanah cepat kering.' },
  { name: 'Panen', color: '#d97b2f', sky: '#ffd9a0', ground: '#b98a4e', hint: 'Labu tumbuh 2x lebih cepat. Hujan sering turun.' },
  { name: 'Hujan', color: '#5b8fd6', sky: '#c3d4e8', ground: '#7fae62', hint: 'Hujan menyiram semua plot gratis.' },
];
export const DAYS_TOTAL = 28;
export const FESTIVAL_DAY = 14;

// Six crops. days = nights to ripen (halved in its favourite season).
// seed = price of one seed, sell = coins per harvested fruit.
export const CROPS = [
  { id: 'wortel',   name: 'Wortel',   short: 'Wortel',   days: 2, seed: 3,  sell: 8,  fav: -1, regrow: false, color: '#ff7f2a', leaf: '#3f9e4d' },
  { id: 'tomat',    name: 'Tomat',    short: 'Tomat',    days: 3, seed: 5,  sell: 14, fav: -1, regrow: false, color: '#e63b2e', leaf: '#2f8f3a' },
  { id: 'cabai',    name: 'Cabai',    short: 'Cabai',    days: 3, seed: 6,  sell: 16, fav: 1,  regrow: false, color: '#c22727', leaf: '#2f8f3a' },
  { id: 'stroberi', name: 'Stroberi', short: 'Stroberi', days: 4, seed: 8,  sell: 22, fav: -1, regrow: true,  color: '#ff4d6d', leaf: '#2f8f3a' },
  { id: 'matahari', name: 'Bunga Matahari', short: 'Matahari', days: 4, seed: 7, sell: 18, fav: 0, regrow: false, color: '#ffd21f', leaf: '#3f9e4d' },
  { id: 'labu',     name: 'Labu',     short: 'Labu',     days: 5, seed: 10, sell: 30, fav: 2,  regrow: false, color: '#ff8c1a', leaf: '#2f8f3a' },
];

export const START_COINS = 40;
export const START_SEEDS = { wortel: 3, tomat: 2, cabai: 1, stroberi: 1, matahari: 1, labu: 0 };

// Watering can: 100 units, 20 per watering, refill at the well.
export const CAN_MAX = 100;
export const WATER_PER_USE = 20;
export const WATER_MOISTURE = 60;   // moisture added by one watering
export const NIGHT_DRY = 35;         // moisture lost every night
export const RAIN_MOISTURE = 50;     // moisture added by rain
export const SNAIL_NIGHT_CHANCE = 0.15;

// Grades from total coins (coins on hand + coins earned over the season).
export const GRADES = [
  { min: 400, grade: 'S' },
  { min: 280, grade: 'A' },
  { min: 180, grade: 'B' },
  { min: 100, grade: 'C' },
  { min: 0,   grade: 'D' },
];

// Layout of the 1280x720 garden screen. The garden is the hero: the shop sits
// on the left, the basket and tools on the right, the calendar across the top.
export const LAYOUT = {
  topBar:    { x: 0,    y: 0,   w: 1280, h: 44 },
  calendar:  { x: 8,    y: 48,  w: 1264, h: 38 },
  shop:      { x: 8,    y: 92,  w: 244,  h: 580 },
  garden:    { x: 260,  y: 92,  w: 750,  h: 580 },
  side:      { x: 1018, y: 92,  w: 254,  h: 580 },
  bottomBar: { x: 0,    y: 676, w: 1280, h: 44 },
};

// Four beds in a 2x2 grid, each bed holding 2x2 plots (16 plots total).
export const BED = {
  cols: 2, rows: 2, gap: 20, pad: 12, plotGap: 10,
};
export const TOOL = {
  PLANT: 'plant',
  WATER: 'water',
  HARVEST: 'harvest',
  HOE: 'hoe',
};
export const TOOLS = [
  { id: TOOL.PLANT,   key: '1', label: 'Tanam',  hint: 'klik benih lalu plot' },
  { id: TOOL.WATER,   key: 'C', label: 'Siram',  hint: '20 air / siram' },
  { id: TOOL.HARVEST, key: 'V', label: 'Panen',  hint: 'petik yang matang' },
  { id: TOOL.HOE,     key: 'B', label: 'Cangkul', hint: 'cabut tanaman' },
];
