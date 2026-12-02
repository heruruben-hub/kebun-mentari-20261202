// Kebun Mentari — everything the player sees: sky, beds, crops at every
// growth stage, snails, the shop, the basket, the calendar, the title and
// game-over screens, and the tool cursor. Reads world.js state, draws only.
import { BED, CROPS, LAYOUT, TOOLS, TOOL } from './config.js';
import { cropById, finalGrade, growthStage, isFestival, isRipe, saveBest, seasonOf, sellPrice, totalCoins } from './world.js';
import { SEASONS } from './config.js';

// ---- small drawing helpers ----

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function button(ctx, r, label, sub, enabled, active) {
  ctx.fillStyle = active ? '#2f7d32' : enabled ? '#4caf50' : '#9e9e9e';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd21f' : 'rgba(0,0,0,0.25)';
  ctx.lineWidth = active ? 3 : 1;
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + (sub ? r.h / 2 - 2 : r.h / 2 + 5), 15, '#fff', 'center', '700');
  if (sub) text(ctx, sub, r.x + r.w / 2, r.y + r.h - 8, 11, '#e8f5e9', 'center');
}

// ---- geometry: every clickable rect, computed from LAYOUT ----

export function geometry() {
  const g = LAYOUT.garden;
  const bedW = (g.w - BED.gap) / BED.cols;
  const bedH = (g.h - BED.gap) / BED.rows;
  const plotW = (bedW - BED.pad * 2 - BED.plotGap) / 2;
  const plotH = (bedH - BED.pad * 2 - BED.plotGap) / 2;
  const plots = [];
  for (let b = 0; b < 4; b++) {
    const bx = g.x + (b % 2) * (bedW + BED.gap);
    const by = g.y + Math.floor(b / 2) * (bedH + BED.gap);
    for (let p = 0; p < 4; p++) {
      const px = bx + BED.pad + (p % 2) * (plotW + BED.plotGap);
      const py = by + BED.pad + Math.floor(p / 2) * (plotH + BED.plotGap);
      plots.push({ x: px, y: py, w: plotW, h: plotH, bed: b });
    }
  }
  const beds = [];
  for (let b = 0; b < 4; b++) {
    beds.push({
      x: g.x + (b % 2) * (bedW + BED.gap),
      y: g.y + Math.floor(b / 2) * (bedH + BED.gap),
      w: bedW, h: bedH,
    });
  }
  const shop = LAYOUT.shop;
  const seedRows = CROPS.map((_, i) => ({ x: shop.x + 8, y: shop.y + 40 + i * 47, w: shop.w - 16, h: 43 }));
  const toolButtons = TOOLS.map((_, i) => ({
    x: shop.x + 8 + (i % 2) * 118, y: shop.y + 336 + Math.floor(i / 2) * 42, w: 112, h: 37,
  }));
  const side = LAYOUT.side;
  const basketRows = CROPS.map((_, i) => ({ x: side.x + 8, y: side.y + 40 + i * 34, w: side.w - 16, h: 30 }));
  const sideButtons = {
    sell:   { x: side.x + 8, y: side.y + 372, w: side.w - 16, h: 38 },
    endDay: { x: side.x + 8, y: side.y + 416, w: side.w - 16, h: 38 },
    refill: { x: side.x + 8, y: side.y + 460, w: side.w - 16, h: 38 },
    sound:  { x: side.x + 8, y: side.y + 504, w: side.w - 16, h: 38 },
  };
  return { plots, beds, seedRows, toolButtons, basketRows, sideButtons };
}

export function hitAt(x, y) {
  const geo = geometry();
  for (let i = 0; i < 16; i++) {
    const r = geo.plots[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { kind: 'plot', index: i };
  }
  for (let i = 0; i < 6; i++) {
    const r = geo.seedRows[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { kind: 'seed', index: i };
  }
  for (let i = 0; i < 4; i++) {
    const r = geo.toolButtons[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { kind: 'tool', index: i };
  }
  for (const [key, r] of Object.entries(geo.sideButtons)) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { kind: key };
  }
  return null;
}

// ---- top bar + season calendar ----

export function drawTopBar(ctx, world) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = '#2e5d23';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  text(ctx, '🌻 Kebun Mentari', 14, 30, 22, '#ffe082', 'left', '800');
  const season = SEASONS[seasonOf(world.day)];
  const weatherIcon = world.weather === 'hujan' ? '🌧️' : world.weather === 'berawan' ? '⛅' : '☀️';
  const fest = isFestival(world.day) ? '  🎉 FESTIVAL PANEN — jual 2x!' : '';
  text(ctx, `Hari ${world.day}/28 · ${season.name} · ${weatherIcon} ${world.weather}${fest}`, 330, 30, 17, '#ffffff');
  text(ctx, `🪙 ${world.coins} koin`, 1130, 30, 19, '#ffd21f', 'left', '800');
}

export function drawCalendar(ctx, world) {
  const c = LAYOUT.calendar;
  const cellW = c.w / 28;
  for (let d = 1; d <= 28; d++) {
    const x = c.x + (d - 1) * cellW;
    const s = seasonOf(d);
    ctx.fillStyle = d === world.day ? '#fff3c4' : SEASONS[s].color;
    ctx.globalAlpha = d < world.day ? 0.45 : 1;
    rr(ctx, x + 1, c.y, cellW - 2, c.h, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === world.day) {
      ctx.strokeStyle = '#d32f2f';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    text(ctx, String(d), x + cellW / 2, c.y + 24, 13, d === world.day ? '#b71c1c' : '#1b3a1b', 'center', '700');
    if (d === 14) text(ctx, '★', x + cellW / 2, c.y + 13, 11, '#b8860b', 'center');
  }
}

// ---- left panel: seed shop + tools ----

export function drawShop(ctx, world) {
  const s = LAYOUT.shop;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌱 Toko Benih', s.x + 12, s.y + 26, 18, '#2e5d23', 'left', '800');
  const geo = geometry();
  CROPS.forEach((crop, i) => {
    const r = geo.seedRows[i];
    const selected = world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2a541' : '#d7c9a3';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    drawCropIcon(ctx, crop, r.x + 22, r.y + 22, 15);
    text(ctx, crop.short, r.x + 44, r.y + 19, 14, '#243b1e', 'left', '700');
    text(ctx, `${crop.days} hr · ${crop.seed} koin`, r.x + 44, r.y + 35, 11, '#6d7c5f');
    const owned = world.seeds[crop.id] || 0;
    text(ctx, `x${owned}`, r.x + r.w - 10, r.y + 27, 15, '#2e5d23', 'right', '800');
  });
  text(ctx, 'Alat — klik atau tombol keyboard', s.x + 12, s.y + 330, 13, '#2e5d23', 'left', '800');
  TOOLS.forEach((tool, i) => {
    const r = geo.toolButtons[i];
    button(ctx, r, tool.label, tool.hint, true, world.tool === tool.id);
  });
  text(ctx, '1–6 pilih benih · C siram · V panen', s.x + 12, s.y + 436, 12, '#5a6b4d');
  text(ctx, 'B cangkul · R isi kendi · Spasi hari', s.x + 12, s.y + 454, 12, '#5a6b4d');
  text(ctx, 'berikutnya · M suara', s.x + 12, s.y + 472, 12, '#5a6b4d');
  const season = SEASONS[seasonOf(world.day)];
  text(ctx, `Musim ${season.name}:`, s.x + 12, s.y + 500, 13, '#2e5d23', 'left', '800');
  wrapText(ctx, season.hint, s.x + 12, s.y + 520, s.w - 24, 13, '#5a6b4d', 17);
  text(ctx, 'Tanaman tumbuh semalam bila', s.x + 12, s.y + 556, 12, '#5a6b4d');
  text(ctx, 'tanah lembap. Hujan menyiram gratis.', s.x + 12, s.y + 574, 12, '#5a6b4d');
}

export function wrapText(ctx, str, x, y, maxW, size, color, lineH) {
  const words = str.split(' ');
  let line = '';
  let cy = y;
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}

// ---- the garden: sky, beds, plots, plants, snails ----

export function drawGarden(ctx, world, t) {
  const g = LAYOUT.garden;
  const season = SEASONS[seasonOf(world.day)];
  ctx.fillStyle = season.sky;
  rr(ctx, g.x, g.y, g.w, g.h, 12);
  ctx.fill();
  ctx.save();
  rr(ctx, g.x, g.y, g.w, g.h, 12);
  ctx.clip();
  // Sun (hidden behind clouds on rainy days) and drifting clouds.
  if (world.weather !== 'hujan') {
    const sx = g.x + 70 + Math.sin(t / 9000) * 8;
    const sy = g.y + 52;
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,31,0.5)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(sx, sy, 33, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = world.weather === 'hujan' ? '#9fb2c8' : 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = g.x + ((t / 60 + i * 260) % (g.w + 160)) - 80;
    const cy = g.y + 34 + i * 26;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.arc(cx + 22, cy + 4, 18, 0, Math.PI * 2);
    ctx.arc(cx - 22, cy + 5, 16, 0, Math.PI * 2);
    ctx.fill();
  }
  // Beds and plots.
  const geo = geometry();
  geo.beds.forEach((bed) => {
    ctx.fillStyle = '#7a5230';
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 12);
    ctx.fill();
    ctx.fillStyle = '#8d5f38';
    rr(ctx, bed.x + 4, bed.y + 4, bed.w - 8, bed.h - 8, 9);
    ctx.fill();
  });
  geo.plots.forEach((r, i) => {
    const plot = world.plots[i];
    const wet = plot.moisture > 0;
    ctx.fillStyle = wet ? '#5d3f22' : '#a9804f';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    for (let f = 1; f < 4; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
      ctx.stroke();
    }
    // Moisture dots along the bottom edge.
    ctx.fillStyle = wet ? '#4fc3f7' : 'rgba(255,255,255,0.25)';
    for (let d = 0; d < 5; d++) {
      ctx.beginPath();
      ctx.arc(r.x + 14 + d * 12, r.y + r.h - 9, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawPlant(ctx, crop, growthStage(world, plot), r.x + r.w / 2, r.y + r.h / 2 + 8, t);
      if (isRipe(world, plot)) {
        text(ctx, 'SIAP PANEN', r.x + r.w / 2, r.y + 16, 11, '#ffd21f', 'center', '800');
      }
    }
    if (plot.snail) drawSnail(ctx, r.x + r.w - 26, r.y + r.h - 24, t);
  });
  // Rain streaks over the whole garden.
  if (world.weather === 'hujan') {
    ctx.strokeStyle = 'rgba(120,170,220,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const rx = g.x + ((i * 53 + t / 8) % g.w);
      const ry = g.y + ((i * 97 + t / 3) % g.h);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// One crop at one growth stage, drawn with code only. (x, y) is the plot centre.
export function drawPlant(ctx, crop, stage, x, y, t) {
  const s = stage;
  if (s === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + 14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const h = [0, 14, 26, 38, 46][s];
  const sway = Math.sin(t / 700 + x) * (s >= 3 ? 2 : 1);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 16);
  ctx.quadraticCurveTo(x + sway, y + 16 - h / 2, x + sway, y + 16 - h);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + dir * 11 + sway / 2, y + 16 - h * 0.55, 11, 5, dir * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s === 1) return;
  if (crop.id === 'matahari') {
    const fy = y + 16 - h - 8;
    ctx.fillStyle = '#ffd21f';
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + sway + Math.cos(a) * 13, fy + Math.sin(a) * 13, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(x + sway, fy, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'labu') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(x + sway, y + 8, s >= 4 ? 26 : 15, s >= 4 ? 20 : 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + sway, y + 8 - (s >= 4 ? 20 : 12));
    ctx.quadraticCurveTo(x + sway + 6, y - 6, x + sway + 2, y - 10);
    ctx.stroke();
  } else {
    // Fruiting crops: berries / pods hanging on the stem.
    const fruit = s >= 4 ? 3 : s === 3 ? 2 : 1;
    const size = s >= 4 ? 8 : 5;
    for (let i = 0; i < fruit; i++) {
      const fx = x + sway + [-14, 0, 14][i];
      const fy = y + 16 - h * 0.55 + (i === 1 ? 6 : 0);
      ctx.fillStyle = crop.color;
      if (crop.id === 'cabai') {
        ctx.beginPath();
        ctx.ellipse(fx, fy, 4, 11, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (crop.id === 'wortel' && s >= 4) {
        ctx.beginPath();
        ctx.moveTo(fx - 6, fy - 4);
        ctx.lineTo(fx + 6, fy - 4);
        ctx.lineTo(fx, fy + 12);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(fx, fy, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(fx - 2.5, fy - 2.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (s === 4) {
    // Sparkle on ripe crops.
    const tw = 0.5 + 0.5 * Math.sin(t / 240 + x);
    ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * tw})`;
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', x - 22, y - 22);
    ctx.fillText('✦', x + 24, y - 30);
  }
}

export function drawCropIcon(ctx, crop, x, y, r) {
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(x, y - r - 2, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSnail(ctx, x, y, t) {
  const bob = Math.sin(t / 400) * 1.5;
  ctx.fillStyle = '#b08968';
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98f4e';
  ctx.beginPath();
  ctx.arc(x - 2, y - 5 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8d5f38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - 2, y - 5 + bob, 5, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = '#5d4037';
  ctx.beginPath();
  ctx.moveTo(x + 9, y - 2 + bob);
  ctx.lineTo(x + 13, y - 8 + bob);
  ctx.stroke();
}

// ---- right panel: harvest basket, can gauge, stats, buttons ----

export function drawSide(ctx, world) {
  const s = LAYOUT.side;
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, s.x, s.y, s.w, s.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🧺 Keranjang Panen', s.x + 12, s.y + 26, 18, '#2e5d23', 'left', '800');
  const geo = geometry();
  let basketTotal = 0;
  CROPS.forEach((crop, i) => {
    const r = geo.basketRows[i];
    const n = world.basket[crop.id] || 0;
    const price = sellPrice(world, crop);
    basketTotal += n * price;
    ctx.fillStyle = '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    drawCropIcon(ctx, crop, r.x + 14, r.y + 15, 8);
    text(ctx, crop.short, r.x + 30, r.y + 20, 13, '#243b1e', 'left', '700');
    text(ctx, `x${n} · ${price} koin`, r.x + r.w - 8, r.y + 20, 13, '#2e5d23', 'right');
  });
  text(ctx, `Total jual: ${basketTotal} koin${isFestival(world.day) ? ' (2x!)' : ''}`, s.x + 12, s.y + 268, 13, '#b8860b', 'left', '800');
  // Watering-can gauge.
  text(ctx, '💧 Kendi air', s.x + 12, s.y + 296, 14, '#2e5d23', 'left', '800');
  ctx.fillStyle = '#d7e8f5';
  rr(ctx, s.x + 12, s.y + 304, s.w - 24, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#2196f3';
  rr(ctx, s.x + 12, s.y + 304, (s.w - 24) * (world.can / 100), 16, 8);
  ctx.fill();
  text(ctx, `${world.can}/100`, s.x + s.w - 12, s.y + 297, 12, '#1565c0', 'right', '700');
  // Stats.
  text(ctx, 'Statistik musim ini', s.x + 12, s.y + 348, 14, '#2e5d23', 'left', '800');
  const st = world.stats;
  text(ctx, `Ditanam ${st.planted} · Disiram ${st.watered}`, s.x + 12, s.y + 368, 12, '#5a6b4d');
  text(ctx, `Dipanen ${st.harvested} · Dijual ${st.sold} · Siput ${st.snails}`, s.x + 12, s.y + 386, 12, '#5a6b4d');
  const muted = world.muted;
  button(ctx, geo.sideButtons.sell, 'Jual Panen', `+${basketTotal} koin`, basketTotal > 0, false);
  button(ctx, geo.sideButtons.endDay, 'Akhiri Hari ⏭', 'Spasi', !world.over, false);
  button(ctx, geo.sideButtons.refill, 'Isi Kendi 💧', 'R — di sumur', world.can < 100, false);
  button(ctx, geo.sideButtons.sound, muted ? 'Suara: Mati 🔇' : 'Suara: Nyala 🔊', 'M', true, false);
}

// ---- bottom bar: active tool + message ----

export function drawBottomBar(ctx, world) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = '#2e5d23';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const toolName = { plant: '🌱 Tanam', water: '💧 Siram', harvest: '🧺 Panen', hoe: '⛏️ Cangkul' }[world.tool];
  const crop = cropById(world.selectedCrop);
  const toolLine = world.tool === 'plant' ? `${toolName}: ${crop.name}` : toolName;
  text(ctx, toolLine, 14, b.y + 28, 16, '#ffe082', 'left', '800');
  const msg = world.message || '';
  text(ctx, msg, 300, b.y + 28, 15, '#ffffff');
}

// ---- overlays: title + game over ----

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 340, 150, 600, 380, 20);
  ctx.fill();
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, '🌻', 640, 240, 64, '#000', 'center');
  text(ctx, 'KEBUN MENTARI', 640, 300, 44, '#2e5d23', 'center', '900');
  text(ctx, 'Sun Garden — game berkebun 28 hari, 4 musim', 640, 336, 17, '#5a6b4d', 'center');
  text(ctx, 'Tanam 6 tanaman, siram tanahnya, usir siput,', 640, 372, 16, '#243b1e', 'center');
  text(ctx, 'panen dan jual di Festival Panen hari ke-14!', 640, 396, 16, '#243b1e', 'center');
  text(ctx, '▶  Klik atau tekan Enter untuk mulai', 640, 452, 19, '#d97b2f', 'center', '800');
  text(ctx, 'Mouse + keyboard · tanpa suara? tekan M', 640, 490, 13, '#8a9a7d', 'center');
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,40,16,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, 340, 130, 600, 430, 20);
  ctx.fill();
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, '🌻 Musim Panen Selesai!', 640, 196, 30, '#2e5d23', 'center', '900');
  const grade = finalGrade(world);
  const total = totalCoins(world);
  const best = saveBest(total);
  text(ctx, `Grade: ${grade}`, 640, 268, 56, grade === 'S' ? '#d4a017' : '#2e5d23', 'center', '900');
  text(ctx, `Total koin musim ini: ${total}  (terbaik: ${best})`, 640, 312, 18, '#243b1e', 'center', '700');
  const st = world.stats;
  text(ctx, `Ditanam ${st.planted} · Disiram ${st.watered} · Dipanen ${st.harvested}`, 640, 352, 16, '#5a6b4d', 'center');
  text(ctx, `Dijual ${st.sold} · Siput diusir ${st.snails} · Kendi diisi ${st.refills}x`, 640, 378, 16, '#5a6b4d', 'center');
  text(ctx, `Koin diraih: ${world.earned} · Koin tersisa: ${world.coins}`, 640, 404, 16, '#5a6b4d', 'center');
  text(ctx, 'S ≥ 400 · A ≥ 280 · B ≥ 180 · C ≥ 100 · D < 100', 640, 440, 14, '#8a9a7d', 'center');
  text(ctx, 'Tekan Enter untuk berkebun lagi', 640, 500, 18, '#d97b2f', 'center', '800');
}

// ---- the tool cursor, drawn at the mouse ----

export function drawCursor(ctx, world, mouse) {
  if (!mouse) return;
  const { x, y } = mouse;
  ctx.save();
  if (world.tool === 'water') {
    // Watering can in hand, with droplets falling.
    ctx.fillStyle = '#78909c';
    rr(ctx, x - 14, y - 12, 30, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(x + 14, y - 8, 12, 5);
    ctx.fillStyle = '#4fc3f7';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + 24 + i * 3, y + 6 + i * 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.tool === 'harvest') {
    ctx.fillStyle = '#8d5f38';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(x - 12, y - 2, 24, 4);
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#8d5f38';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 10);
    ctx.lineTo(x + 10, y - 10);
    ctx.stroke();
    ctx.fillStyle = '#9e9e9e';
    ctx.beginPath();
    ctx.arc(x + 12, y - 12, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawCropIcon(ctx, cropById(world.selectedCrop), x, y, 10);
  }
  ctx.restore();
}

// ---- the whole screen ----

export function draw(ctx, world, t, mouse) {
  ctx.clearRect(0, 0, 1280, 720);
  ctx.fillStyle = '#e8f5e9';
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawShop(ctx, world);
  drawGarden(ctx, world, t);
  drawSide(ctx, world);
  drawBottomBar(ctx, world);
  if (!world.started) drawTitle(ctx, world);
  else if (world.over) drawGameOver(ctx, world);
  if (world.started && !world.over) drawCursor(ctx, world, mouse);
}
