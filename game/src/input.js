// Pointer and keyboard input: where the mouse is, which plot it is over, and
// which keys pick tools, end the day or open help. No drawing here.

import { BEDS, CROPS, CROP_ORDER, TOOLS } from './config.js';
import { SCREENS, applyTool, plotAt, sellHarvest, endDay } from './state.js';
import { sfx } from './audio.js';

// Interface rectangles, shared with render.js so clicks land where drawn.
export const UI = {
  toolBelt: { x: 16, y: 120, w: 228, h: 268 },
  seedPanel: { x: 16, y: 404, w: 228, h: 224 },
  rightPanel: { x: 1016, y: 120, w: 248, h: 430 },
  endDay: { x: 1016, y: 566, w: 248, h: 52 },
  sell: { x: 1016, y: 626, w: 248, h: 44 },
  topBar: { x: 0, y: 0, w: 1280, h: 104 },
  message: { x: 262, y: 566, w: 730, h: 52 },
};

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Tool button rectangles inside the belt panel, one per tool. */
export function toolRects() {
  return TOOLS.map((tool, i) => ({
    tool: tool.id,
    rect: { x: UI.toolBelt.x + 10, y: UI.toolBelt.y + 34 + i * 56, w: UI.toolBelt.w - 20, h: 48 },
  }));
}

/** Seed packet rectangles inside the seed panel, one per crop. */
export function seedRects() {
  return CROP_ORDER.map((id, i) => ({
    crop: id,
    rect: { x: UI.seedPanel.x + 10, y: UI.seedPanel.y + 30 + i * 27, w: UI.seedPanel.w - 20, h: 23 },
  }));
}

/** Shop row rectangles inside the right panel when the shop is open. */
export function shopRects() {
  return CROP_ORDER.map((id, i) => ({
    crop: id,
    rect: { x: UI.rightPanel.x + 10, y: UI.rightPanel.y + 236 + i * 27, w: UI.rightPanel.w - 20, h: 23 },
  }));
}

export function bindInput(canvas, garden, onStateChange) {
  const toGame = (event) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) / r.width) * 1280,
      y: ((event.clientY - r.top) / r.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    garden.mouse = { x: p.x, y: p.y, inside: true };
    garden.hoverPlot = plotAt(garden, p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    garden.mouse.inside = false;
    garden.hoverPlot = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    garden.mouse = { x: p.x, y: p.y, inside: true };
    if (garden.screen === SCREENS.TITLE) {
      garden.screen = SCREENS.PLAY;
      sfx.day();
      onStateChange();
      return;
    }
    if (garden.screen === SCREENS.YEAR_END) {
      // Clicking the year-end screen starts a fresh year.
      onStateChange('restart');
      return;
    }
    if (garden.screen === SCREENS.HELP) {
      garden.screen = SCREENS.PLAY;
      onStateChange();
      return;
    }
    handleClick(garden, p.x, p.y);
    onStateChange();
  });

  window.addEventListener('keydown', (event) => {
    if (garden.screen === SCREENS.TITLE && (event.key === 'Enter' || event.key === ' ')) {
      garden.screen = SCREENS.PLAY;
      sfx.day();
      onStateChange();
      return;
    }
    if (garden.screen !== SCREENS.PLAY) return;
    const key = event.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) {
      garden.tool = tool.id;
      garden.shopOpen = false;
      sfx.click();
    } else if (key >= 'a' && key <= 'f') {
      const crop = CROP_ORDER[key.charCodeAt(0) - 97];
      if (crop) {
        garden.seedPick = crop;
        garden.tool = 'plant';
        sfx.click();
      }
    } else if (event.key === ' ' || key === 'e') {
      endDay(garden);
      sfx.day();
    } else if (key === 'h') {
      garden.screen = SCREENS.HELP;
    } else if (key === 'm') {
      garden.muted = !garden.muted;
    } else if (key === 's') {
      garden.shopOpen = !garden.shopOpen;
      sfx.click();
    }
    onStateChange();
  });
}

function handleClick(garden, x, y) {
  // Tool belt.
  for (const { tool, rect } of toolRects()) {
    if (inside(rect, x, y)) {
      garden.tool = tool;
      garden.shopOpen = false;
      sfx.click();
      return;
    }
  }
  // Seed packets: pick a seed to plant (also switches to planting mode).
  for (const { crop, rect } of seedRects()) {
    if (inside(rect, x, y)) {
      garden.seedPick = crop;
      garden.tool = 'plant';
      sfx.click();
      return;
    }
  }
  // Right panel: shop rows, or the shop toggle at its head.
  if (inside(UI.rightPanel, x, y)) {
    const toggle = { x: UI.rightPanel.x + 10, y: UI.rightPanel.y + 204, w: UI.rightPanel.w - 20, h: 26 };
    if (inside(toggle, x, y)) {
      garden.shopOpen = !garden.shopOpen;
      sfx.click();
      return;
    }
    if (garden.shopOpen) {
      for (const { crop, rect } of shopRects()) {
        if (inside(rect, x, y)) {
          if (shopBuy(garden, crop)) sfx.coin();
          else sfx.error();
          return;
        }
      }
    }
    return;
  }
  // End day and sell buttons.
  if (inside(UI.endDay, x, y)) {
    endDay(garden);
    sfx.day();
    return;
  }
  if (inside(UI.sell, x, y)) {
    const earned = sellHarvest(garden);
    if (earned > 0) sfx.coin();
    return;
  }
  // A garden plot.
  const index = plotAt(garden, x, y);
  if (index >= 0) {
    garden.selectedPlot = index;
    const did = applyTool(garden, index);
    if (did) {
      if (garden.tool === 'can') sfx.water();
      else if (garden.tool === 'hoe' || garden.tool === 'shovel') sfx.till();
      else if (garden.tool === 'basket') sfx.harvest();
      else sfx.plant();
    } else {
      sfx.error();
    }
  }
}

// Shop buying is wired by main.js (it owns the buy call); input only routes
// the click to it through this hook to keep the modules one-directional.
let buyHook = null;
export function setBuyHook(fn) {
  buyHook = fn;
}

export function shopBuy(garden, cropId) {
  if (buyHook) return buyHook(garden, cropId, 1);
  return false;
}
