// Sunnypatch Valley rendering: everything the player sees, drawn on one
// canvas with plain shapes. No images, no fonts to load, nothing from the
// network — the garden is painted fresh every frame.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, SEASONS,
  TOOLS, PALETTE, WEATHER,
} from './config.js';
import { SCREENS, cropStage, isRipe, seasonDayOf, seasonGoal, seasonOf } from './state.js';
import { toolRects, seedRects, shopRects, UI } from './input.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Draw `str` wrapped to `maxWidth`, one line per row; returns the last row's y. */
function wrapText(ctx, str, x, y, maxWidth, size, color, lineHeight = 15) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, 'left', '600');
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', '600');
  return yy;
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the sky, hills and sun ----

function drawSky(ctx, garden, time) {
  const season = seasonOf(garden.dayIndex);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, season.id === 'winter' ? '#dceef7' : PALETTE.skyBottom);
  grad.addColorStop(1, '#cfe8c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun arcs across the top by the day clock.
  const sunT = garden.screen === SCREENS.PLAY ? garden.dayClock / DAY_SECONDS : 0.35;
  const sunX = 120 + sunT * 1040;
  const sunY = 66 - Math.sin(sunT * Math.PI) * 26;
  ctx.fillStyle = season.light;
  ellipse(ctx, sunX, sunY, 34, 34);
  ctx.fillStyle = '#fff7d6';
  ellipse(ctx, sunX, sunY, 26, 26);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((time * (6 + i * 3) + i * 430) % 1400) - 80;
    const cy = 46 + i * 26;
    ellipse(ctx, cx, cy, 42, 16);
    ellipse(ctx, cx + 30, cy + 4, 34, 13);
    ellipse(ctx, cx - 32, cy + 5, 28, 11);
  }

  // Rolling hills behind the beds.
  ctx.fillStyle = '#8fc97a';
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(320, 560, 640, 610);
  ctx.quadraticCurveTo(960, 655, 1280, 600);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a5d68d';
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.quadraticCurveTo(400, 620, 800, 660);
  ctx.quadraticCurveTo(1080, 690, 1280, 655);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  if (garden.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,160,200,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = ((i * 137 + time * 260) % 1320) - 20;
      const ry = ((i * 89 + time * 520) % 760) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

// ---- the top bar: title, calendar, purse, clock ----

function drawTopBar(ctx, garden) {
  panel(ctx, 0, 0, W, 104, 'rgba(255,248,231,0.96)');
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 102, W, 2);

  text(ctx, 'Sunnypatch Valley', 24, 42, 30, PALETTE.ink, 'left', '800', 'Georgia, serif');
  text(ctx, 'a little garden game', 24, 66, 13, PALETTE.softInk);

  // Season calendar: 28 day cells, four season bands, today ringed.
  const season = seasonOf(garden.dayIndex);
  const calX = 330;
  const calY = 18;
  const cell = 15;
  text(ctx, `${season.name} · Day ${seasonDayOf(garden.dayIndex)} of ${DAYS_PER_SEASON}`, calX, calY - 4, 12, PALETTE.softInk, 'left', '700');
  for (let d = 0; d < 28; d += 1) {
    const s = SEASONS[Math.floor(d / DAYS_PER_SEASON)];
    const cx = calX + d * (cell + 2);
    rr(ctx, cx, calY + 6, cell, cell, 4);
    ctx.fillStyle = s.color;
    ctx.fill();
    if (d === garden.dayIndex) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#3a2c1c';
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', cx + cell / 2, calY + 18);
    }
  }
  text(ctx, 'Year 1', calX, calY + 44, 11, PALETTE.softInk);

  // Weather chip.
  const wx = 800;
  rr(ctx, wx, 16, 120, 30, 15);
  ctx.fillStyle = garden.weather === 'rainy' ? '#bcd8ea' : '#fff3b0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  const wIcon = garden.weather === 'rainy' ? '☂' : garden.weather === 'cloudy' ? '☁' : '☀';
  text(ctx, `${wIcon} ${WEATHER[garden.weather].label}`, wx + 60, 37, 14, PALETTE.ink, 'center', '700');

  // Purse and day clock.
  text(ctx, `🪙 ${garden.coins} coins`, 950, 40, 20, '#8a6d1f', 'left', '800');
  const dayFrac = garden.screen === SCREENS.PLAY ? garden.dayClock / DAY_SECONDS : 0;
  text(ctx, `Day ${garden.dayIndex + 1} / 28`, 950, 66, 13, PALETTE.softInk);
  rr(ctx, 950, 74, 150, 8, 4);
  ctx.fillStyle = '#e8dcc0';
  ctx.fill();
  rr(ctx, 950, 74, 150 * dayFrac, 8, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();

  // Sound + help hints.
  text(ctx, 'M sound · H help', 1120, 92, 11, PALETTE.softInk, 'left', '600');
  text(ctx, garden.muted ? '🔇 muted' : '🔊 sound on', 1120, 40, 13, PALETTE.softInk, 'left', '700');
}

// ---- the tool belt and seed packets ----

function drawToolBelt(ctx, garden) {
  const p = UI.toolBelt;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'Tool belt', p.x + 14, p.y + 24, 15, PALETTE.ink, 'left', '800');
  for (const { tool, rect } of toolRects()) {
    const def = TOOLS.find((t) => t.id === tool);
    const active = garden.tool === tool;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fillStyle = active ? '#ffe9a8' : '#fdf3d8';
    ctx.fill();
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.strokeStyle = active ? '#b98a1d' : PALETTE.panelEdge;
    ctx.stroke();
    drawToolIcon(ctx, tool, rect.x + 24, rect.y + 24);
    text(ctx, `${def.key} · ${def.name}`, rect.x + 46, rect.y + 21, 14, PALETTE.ink, 'left', '700');
    text(ctx, def.blurb, rect.x + 46, rect.y + 38, 10, PALETTE.softInk);
  }
}

function drawToolIcon(ctx, tool, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5a4632';
  if (tool === 'hoe') {
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(6, -8); ctx.stroke();
    ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(12, -2); ctx.lineTo(8, 2); ctx.lineTo(2, -4); ctx.closePath(); ctx.fill();
  } else if (tool === 'can') {
    ctx.fillStyle = '#5b8fd6';
    rr(ctx, -10, -4, 16, 12, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(13, -6); ctx.stroke();
    ctx.fillStyle = '#7fb3e8';
    for (let i = 0; i < 3; i += 1) ellipse(ctx, 15 + i * 2, 2 + i * 4, 1.6, 2.6);
  } else if (tool === 'basket') {
    ctx.fillStyle = '#b5793a';
    ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(7, 10); ctx.lineTo(-7, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#d9382b'; ellipse(ctx, -3, -5, 4, 4); ctx.fillStyle = '#f7c948'; ellipse(ctx, 4, -6, 4, 4);
  } else {
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(4, -6); ctx.stroke();
    ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.moveTo(4, -6); ctx.ellipse(8, -9, 5, 7, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSeedPanel(ctx, garden) {
  const p = UI.seedPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'Seed packets  (click to pick)', p.x + 14, p.y + 22, 13, PALETTE.ink, 'left', '800');
  for (const { crop, rect } of seedRects()) {
    const def = CROPS[crop];
    const picked = garden.seedPick === crop;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fillStyle = picked ? '#dff0c8' : '#f7f1dd';
    ctx.fill();
    ctx.lineWidth = picked ? 2.5 : 1;
    ctx.strokeStyle = picked ? '#4da34d' : PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = def.body;
    ellipse(ctx, rect.x + 12, rect.y + 12, 6, 6);
    ctx.fillStyle = def.leaf;
    leaf(ctx, rect.x + 12, rect.y + 8, 8, -0.9, def.leaf);
    text(ctx, def.name, rect.x + 26, rect.y + 16, 12, PALETTE.ink, 'left', '700');
    text(ctx, `×${garden.seeds[crop]} · ${def.growDays}d · ${def.sellPrice}🪙`, rect.x + 108, rect.y + 16, 11, PALETTE.softInk, 'left', '600');
  }
  text(ctx, 'Keys A–F pick a seed.', p.x + 12, p.y + 204, 10, PALETTE.softInk);
  text(ctx, 'Click a tilled bed to plant it.', p.x + 12, p.y + 218, 10, PALETTE.softInk);
}

// ---- the garden beds ----

function drawBeds(ctx, garden, time) {
  const { x, y, cols, rows, plot, plotH, gap } = BEDS;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      const px = x + col * (plot + gap);
      const py = y + row * (plotH + gap);
      drawPlot(ctx, garden, index, px, py, plot, plotH, time);
    }
  }
  drawGardener(ctx, garden, time);
}

function drawPlot(ctx, garden, index, px, py, size, height, time) {
  const plot = garden.plots[index];
  const hover = garden.hoverPlot === index;
  const selected = garden.selectedPlot === index;

  // Grass or soil.
  rr(ctx, px, py, size, height, 10);
  if (!plot.tilled) {
    ctx.fillStyle = hover ? '#8cc96e' : PALETTE.grass;
    ctx.fill();
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 5; i += 1) {
      const gx = px + 12 + i * 20 + ((index * 7 + i * 13) % 9);
      const gy = py + 18 + ((index * 11 + i * 17) % 70);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 9); ctx.lineTo(gx + 6, gy); ctx.closePath(); ctx.fill();
    }
  } else {
    const wet = plot.water / 100;
    ctx.fillStyle = wet > 0.45 ? '#5d3418' : wet > 0.15 ? '#6e4526' : '#7a4a26';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 2; r += 1) {
      ctx.beginPath(); ctx.moveTo(px + 10, py + 22 + r * 28); ctx.lineTo(px + size - 10, py + 22 + r * 28); ctx.stroke();
    }
    // Water level strip.
    rr(ctx, px + 8, py + height - 12, size - 16, 6, 3);
    ctx.fillStyle = '#d8c9a8';
    ctx.fill();
    rr(ctx, px + 8, py + height - 12, (size - 16) * wet, 6, 3);
    ctx.fillStyle = '#5b8fd6';
    ctx.fill();
  }

  if (plot.crop) drawCrop(ctx, plot, px + size / 2, py + height - 16, time);
  if (isRipe(plot)) {
    // A small tag inside the plot's top corner, never spilling over the beds.
    rr(ctx, px + size - 46, py + 6, 40, 16, 8);
    ctx.fillStyle = '#f2b01e';
    ctx.fill();
    text(ctx, '✦ RIPE', px + size - 26, py + 18, 10, '#5b3a00', 'center', '800');
  }
  if (plot.wilted) {
    text(ctx, '💧 wilted!', px + size / 2, py + 16, 12, '#5b3a1a', 'center', '800');
  }

  if (hover || selected) {
    rr(ctx, px - 2, py - 2, size + 4, height + 4, 12);
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.strokeStyle = selected ? '#f2b01e' : 'rgba(255,255,255,0.85)';
    ctx.stroke();
  }
}

function drawCrop(ctx, plot, cx, baseY, time) {
  const def = CROPS[plot.crop];
  const stage = cropStage(plot);
  const sway = Math.sin(time * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (plot.wilted) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -14, -16, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -12, 14, -8); ctx.stroke();
    ctx.fillStyle = '#a08050';
    ellipse(ctx, -16, -12, 6, 3);
    ellipse(ctx, 14, -8, 6, 3);
    ctx.restore();
    return;
  }
  if (stage === 0) {
    // Two seed leaves poking out.
    ctx.strokeStyle = '#4da34d';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.stroke();
    leaf(ctx, 0, -10, 12, -0.7, '#6fbf5f');
    leaf(ctx, 0, -10, 12, -2.4, '#6fbf5f');
  } else if (stage === 1) {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    leaf(ctx, 0, -12, 18, -0.8, def.leaf);
    leaf(ctx, 0, -16, 18, -2.3, def.leaf);
    leaf(ctx, 0, -20, 14, 0.2, def.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    leaf(ctx, 0, -16, 24, -0.7, def.leaf);
    leaf(ctx, 0, -22, 24, -2.4, def.leaf);
    leaf(ctx, 0, -28, 20, -1.2, def.leaf);
    leaf(ctx, 0, -30, 18, -1.9, def.leaf);
    ctx.fillStyle = '#fff';
    ellipse(ctx, -8, -36, 4, 4);
    ellipse(ctx, 8, -34, 4, 4);
  } else {
    // Ripe: full plant with fruit in the crop's colour.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
    leaf(ctx, 0, -18, 26, -0.7, def.leaf);
    leaf(ctx, 0, -26, 26, -2.4, def.leaf);
    leaf(ctx, 0, -34, 22, -1.4, def.leaf);
    ctx.fillStyle = def.body;
    const fruit = plot.crop === 'sunpetal'
      ? [{ dx: 0, dy: -48, r: 12 }]
      : plot.crop === 'pumpking'
        ? [{ dx: -6, dy: -14, r: 13 }, { dx: 8, dy: -10, r: 11 }]
        : [{ dx: -11, dy: -30, r: 8 }, { dx: 10, dy: -34, r: 8 }, { dx: 0, dy: -22, r: 7 }];
    for (const f of fruit) {
      ellipse(ctx, f.dx, f.dy, f.r, f.r);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, f.dx - f.r * 0.3, f.dy - f.r * 0.3, f.r * 0.3, f.r * 0.3);
      ctx.fillStyle = def.body;
    }
    if (plot.crop === 'sunpetal') {
      ctx.fillStyle = '#f7c948';
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        ellipse(ctx, Math.cos(a) * 15, -48 + Math.sin(a) * 15, 5, 5);
      }
      ctx.fillStyle = '#8a5a2b';
      ellipse(ctx, 0, -48, 9, 9);
    }
  }
  ctx.restore();
}

// Pip the gardener, standing under the seed panel with the watering can.
function drawGardener(ctx, garden, time) {
  const x = 130;
  const y = 690;
  const bob = Math.sin(time * 2) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs and overalls.
  ctx.fillStyle = '#4a6fa5';
  rr(ctx, -12, -34, 10, 34, 4); ctx.fill();
  rr(ctx, 2, -34, 10, 34, 4); ctx.fill();
  ctx.fillStyle = '#e8b04b';
  rr(ctx, -14, -52, 28, 20, 6); ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c9a0';
  ellipse(ctx, 0, -62, 11, 11);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 0, -70, 20, 5);
  ctx.fillStyle = '#d9b45a';
  ellipse(ctx, 0, -74, 11, 6);
  // Arm holding the can out toward the beds.
  ctx.strokeStyle = '#e8b04b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(8, -46); ctx.lineTo(26, -38); ctx.stroke();
  drawToolIcon(ctx, 'can', 34, -38);
  ctx.restore();
  text(ctx, 'Pip', x, y + 18, 12, PALETTE.ink, 'center', '700');
}

// ---- the right panel: harvest, shop, season goal ----

function drawRightPanel(ctx, garden) {
  const p = UI.rightPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'Harvest basket', p.x + 14, p.y + 24, 15, PALETTE.ink, 'left', '800');
  let y = p.y + 46;
  let any = false;
  for (const id of CROP_ORDER) {
    const n = garden.harvest[id];
    if (n === 0) continue;
    any = true;
    ctx.fillStyle = CROPS[id].body;
    ellipse(ctx, p.x + 22, y - 4, 6, 6);
    text(ctx, `${CROPS[id].name} ×${n}`, p.x + 36, y, 12, PALETTE.ink, 'left', '700');
    text(ctx, `${n * CROPS[id].sellPrice}🪙`, p.x + p.w - 14, y, 12, '#8a6d1f', 'right', '700');
    y += 22;
  }
  if (!any) text(ctx, 'Nothing harvested yet.', p.x + 14, y, 12, PALETTE.softInk);
  const goalY = p.y + 150;
  const goal = seasonGoal(garden);
  text(ctx, `${seasonOf(garden.dayIndex).name} goal: ${garden.earnedThisSeason} / ${goal} coins`, p.x + 14, goalY, 12, PALETTE.ink, 'left', '700');
  rr(ctx, p.x + 14, goalY + 8, p.w - 28, 10, 5);
  ctx.fillStyle = '#e8dcc0';
  ctx.fill();
  rr(ctx, p.x + 14, goalY + 8, (p.w - 28) * Math.min(1, garden.earnedThisSeason / goal), 10, 5);
  ctx.fillStyle = garden.earnedThisSeason >= goal ? '#4da34d' : PALETTE.gold;
  ctx.fill();

  // Shop toggle + rows.
  const toggle = { x: p.x + 10, y: p.y + 204, w: p.w - 20, h: 26 };
  rr(ctx, toggle.x, toggle.y, toggle.w, toggle.h, 8);
  ctx.fillStyle = garden.shopOpen ? '#ffe9a8' : '#fdf3d8';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  text(ctx, garden.shopOpen ? '▾ Seed shop — click a row to buy 1' : '▸ Seed shop (S)', toggle.x + 10, toggle.y + 18, 12, PALETTE.ink, 'left', '700');
  if (garden.shopOpen) {
    for (const { crop, rect } of shopRects()) {
      const def = CROPS[crop];
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.fillStyle = '#f7f1dd';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.stroke();
      ctx.fillStyle = def.body;
      ellipse(ctx, rect.x + 12, rect.y + 12, 6, 6);
      text(ctx, def.name, rect.x + 26, rect.y + 16, 12, PALETTE.ink, 'left', '700');
      text(ctx, `${def.seedPrice}🪙 each`, rect.x + rect.w - 8, rect.y + 16, 11, '#8a6d1f', 'right', '700');
    }
    const info = CROPS[garden.seedPick];
    wrapText(ctx, `${info.name}: ${info.blurb}`, p.x + 14, p.y + 412, p.w - 28, 11, PALETTE.softInk);
  } else {
    const info = CROPS[garden.seedPick];
    const endY = wrapText(ctx, `Planting: ${info.name} — ${info.blurb}`, p.x + 14, p.y + 250, p.w - 28, 11, PALETTE.softInk);
    text(ctx, `Grows in ${info.growDays} days · sells for ${info.sellPrice} coins.`, p.x + 14, endY + 18, 11, PALETTE.softInk, 'left', '600');
    text(ctx, `Loves ${info.favours}, dislikes ${info.dislikes}.`, p.x + 14, endY + 36, 11, PALETTE.softInk, 'left', '600');
  }
}

function drawButtons(ctx, garden) {
  const end = UI.endDay;
  rr(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fillStyle = '#4da34d';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2f7d32';
  ctx.stroke();
  text(ctx, '☀  End Day  (Space)', end.x + end.w / 2, end.y + 33, 17, '#fff', 'center', '800');

  const sell = UI.sell;
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 12);
  ctx.fillStyle = '#f2b01e';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b98a1d';
  ctx.stroke();
  text(ctx, '🪙  Sell Harvest', sell.x + sell.w / 2, sell.y + 29, 15, '#5b3a00', 'center', '800');

  const m = UI.message;
  panel(ctx, m.x, m.y, m.w, m.h, 'rgba(255,248,231,0.92)');
  const msg = garden.dayClock < garden.messageUntil || garden.messageUntil === 0 ? garden.message : 'Tip: watered crops grow; dry crops wilt. Rain waters everything for free.';
  text(ctx, msg, m.x + 14, m.y + 32, 14, PALETTE.ink, 'left', '600');
}

// ---- the watering-can cursor ----

function drawCursor(ctx, garden) {
  if (!garden.mouse.inside || garden.screen !== SCREENS.PLAY) return;
  const { x, y } = garden.mouse;
  if (garden.tool === 'can') {
    ctx.save();
    ctx.translate(x + 14, y - 10);
    ctx.scale(1.5, 1.5);
    drawToolIcon(ctx, 'can', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#5b8fd6';
    for (let i = 0; i < 4; i += 1) {
      ellipse(ctx, x + 26 + i * 3, y + 14 + i * 7, 2, 3);
    }
  } else if (garden.tool === 'plant') {
    // A seed packet in hand: the picked crop's colours on a sprout.
    const def = CROPS[garden.seedPick];
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x, y - 6); ctx.stroke();
    leaf(ctx, x, y - 6, 14, -0.8, def.leaf);
    leaf(ctx, x, y - 6, 14, -2.3, def.leaf);
    ctx.fillStyle = def.body;
    ellipse(ctx, x, y + 10, 5, 4);
  } else {
    ctx.strokeStyle = 'rgba(58,44,28,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ---- bees ----

function drawBees(ctx, garden, time) {
  ctx.fillStyle = '#3a2c1c';
  for (const bee of garden.bees) {
    const bx = bee.x + Math.sin(time * 0.9 + bee.phase) * 40;
    const by = bee.y + Math.cos(time * 1.3 + bee.phase) * 22;
    ellipse(ctx, bx, by, 4, 3);
    ctx.fillStyle = '#f2b01e';
    ellipse(ctx, bx, by, 2.5, 2);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ellipse(ctx, bx - 2, by - 4, 3, 2);
    ellipse(ctx, bx + 2, by - 4, 3, 2);
    ctx.fillStyle = '#3a2c1c';
  }
}

// ---- screens ----

function drawTitle(ctx, garden, time) {
  drawSky(ctx, garden, time);
  // A show garden behind the title: a few beds in full bloom.
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawBeds(ctx, garden, time);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,248,231,0.92)';
  rr(ctx, 290, 130, 700, 370, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  text(ctx, 'Sunnypatch Valley', 640, 210, 52, PALETTE.ink, 'center', '800', 'Georgia, serif');
  text(ctx, 'Grow a garden, beat the seasons, fill the purse.', 640, 248, 18, PALETTE.softInk, 'center', '600');
  text(ctx, 'Hoe the grass · plant seeds · water every day · harvest ripe crops · sell them', 640, 300, 15, PALETTE.ink, 'center', '600');
  text(ctx, 'Crops grow faster in the season they love — and wilt if they go thirsty.', 640, 326, 15, PALETTE.ink, 'center', '600');
  text(ctx, '28 days · 4 seasons · 6 crops · one little gardener: you.', 640, 352, 14, PALETTE.softInk, 'center', '600');
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  rr(ctx, 490, 390, 300, 52, 14);
  ctx.fillStyle = '#4da34d';
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, '▶  Click to start gardening', 640, 424, 19, '#fff', 'center', '800');
  text(ctx, 'Mouse + keys 1–4 tools · A–F seeds · Space end day · H help', 640, 478, 12, PALETTE.softInk, 'center', '600');
}

function drawHelp(ctx, garden) {
  ctx.fillStyle = 'rgba(40,30,15,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 110, 600, 500);
  text(ctx, 'How to garden', 640, 160, 28, PALETTE.ink, 'center', '800', 'Georgia, serif');
  const lines = [
    ['1  Hoe', 'till a grass plot into a soft bed.'],
    ['2  Watering can', 'click a bed to water it. Crops only grow while damp.'],
    ['3  Basket', 'click a ripe crop to harvest it, then Sell Harvest.'],
    ['4  Shovel', 'clear a wilted or unwanted crop.'],
    ['A–F', 'pick a seed packet, then click a tilled bed to plant it.'],
    ['S', 'open the seed shop and buy more seeds with coins.'],
    ['Space', 'end the day. Dry crops wilt; rain waters everything.'],
    ['Goal', 'earn the season goal in coins before the season turns.'],
    ['Seasons', 'each crop loves one season and dislikes another.'],
    ['M', 'mute the birds and blips. H closes this help.'],
  ];
  let y = 200;
  for (const [key, desc] of lines) {
    text(ctx, key, 380, y, 14, PALETTE.ink, 'left', '800');
    text(ctx, desc, 560, y, 14, PALETTE.ink, 'left', '600');
    y += 32;
  }
  text(ctx, 'Click anywhere to go back to the garden.', 640, 560, 13, PALETTE.softInk, 'center', '600');
}

function drawYearEnd(ctx, garden) {
  ctx.fillStyle = 'rgba(40,30,15,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 130, 600, 430);
  text(ctx, 'The year is done!', 640, 190, 32, PALETTE.ink, 'center', '800', 'Georgia, serif');
  text(ctx, 'Four seasons of sun, rain and muddy boots.', 640, 222, 15, PALETTE.softInk, 'center', '600');
  const rows = [
    ['Coins earned all year', `${garden.earnedTotal}`],
    ['Crops planted', `${garden.plantedTotal}`],
    ['Crops harvested', `${garden.harvestedTotal}`],
    ['Beds watered', `${garden.wateredTotal}`],
    ['Best single sale', `${garden.stats.bestDay} coins`],
    ['Coins in the purse', `${garden.coins}`],
  ];
  let y = 270;
  for (const [label, value] of rows) {
    text(ctx, label, 400, y, 15, PALETTE.ink, 'left', '600');
    text(ctx, value, 880, y, 15, PALETTE.ink, 'right', '800');
    y += 34;
  }
  const rating = garden.earnedTotal >= 300 ? 'Master Gardener 🌻'
    : garden.earnedTotal >= 180 ? 'Fine Gardener 🌱'
    : garden.earnedTotal >= 90 ? 'Keen Sprout 🌿'
    : 'Patient Beginner 🍂';
  text(ctx, rating, 640, 500, 20, '#2f7d32', 'center', '800');
  text(ctx, 'Click to plant another year.', 640, 534, 13, PALETTE.softInk, 'center', '600');
}

// ---- main entry ----

export function drawScene(ctx, garden, time) {
  if (garden.screen === SCREENS.TITLE) {
    drawTitle(ctx, garden, time);
    return;
  }
  drawSky(ctx, garden, time);
  drawBeds(ctx, garden, time);
  drawBees(ctx, garden, time);
  drawTopBar(ctx, garden);
  drawToolBelt(ctx, garden);
  drawSeedPanel(ctx, garden);
  drawRightPanel(ctx, garden);
  drawButtons(ctx, garden);
  drawCursor(ctx, garden);
  if (garden.screen === SCREENS.HELP) drawHelp(ctx, garden);
  if (garden.screen === SCREENS.YEAR_END) drawYearEnd(ctx, garden);
}
