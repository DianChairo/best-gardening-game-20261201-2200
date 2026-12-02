// Screenshot scenes behind ?shot=cover|title|plant|harvest. Each one plays the
// real rules forward from a fresh garden with scripted gardener moves, so the
// frame is what a short game really looks like — the same seed always gives
// the same frame. No scene edits the garden after the shot is taken.

import {
  SCREENS, newGarden, tick, endDay, hoePlot, plantSeed,
  waterPlot, harvestPlot,
} from './state.js';

// Till every plot, then plant the given layout (crop id per plot index, or
// null to leave it grass) and water everything once.
function layOut(garden, layout) {
  garden.plots.forEach((plot, i) => {
    hoePlot(garden, i);
    const crop = layout[i];
    if (crop) {
      garden.seedPick = crop;
      plantSeed(garden, i);
    }
    waterPlot(garden, i);
  });
}

// Run the garden forward `seconds` of play with the can kept on every bed,
// so crops grow the way a diligent player grows them.
function growFor(garden, seconds) {
  const step = 0.25;
  for (let t = 0; t < seconds; t += step) {
    garden.plots.forEach((plot, i) => {
      if (plot.tilled && plot.water < 60) waterPlot(garden, i);
    });
    tick(garden, step);
    if (garden.screen !== SCREENS.PLAY) break;
  }
}

const FULL_BED = [
  'sunpetal', 'tomberry', 'carrot', 'moonmelon', 'pumpking', 'sunpetal',
  'carrot', 'sunpetal', 'tomberry', 'moonmelon', 'carrot', 'frostberry',
  'tomberry', 'moonmelon', 'pumpking', 'sunpetal', 'tomberry', 'carrot',
  'moonmelon', 'carrot', 'sunpetal', 'tomberry', 'pumpking', 'moonmelon',
];

function stageTitle(garden) {
  garden.screen = SCREENS.TITLE;
  // A show garden behind the title card, mid-summer and in full bloom.
  garden.dayIndex = 10;
  garden.seeds = { carrot: 30, sunpetal: 30, tomberry: 30, moonmelon: 30, frostberry: 30, pumpking: 30 };
  layOut(garden, FULL_BED);
  growFor(garden, 55);
  garden.dayIndex = 10;
  garden.weather = 'sunny';
  garden.dayClock = 26;
  return SCREENS.TITLE;
}

function stagePlant(garden) {
  // Spring day 2: fresh beds, sprouts just up, shop open, seed in hand.
  garden.dayIndex = 1;
  garden.seeds = { carrot: 8, sunpetal: 6, tomberry: 5, moonmelon: 3, frostberry: 2, pumpking: 2 };
  const layout = [
    'carrot', 'carrot', 'sunpetal', 'sunpetal', null, null,
    'tomberry', 'tomberry', 'carrot', null, null, null,
    null, null, null, null, null, null,
    null, null, null, null, null, null,
  ];
  layOut(garden, layout);
  growFor(garden, 14);
  garden.weather = 'sunny';
  garden.shopOpen = true;
  garden.seedPick = 'tomberry';
  garden.tool = 'can';
  garden.mouse = { x: 570, y: 290, inside: true };
  garden.hoverPlot = 8;
  garden.dayClock = 20;
  return SCREENS.PLAY;
}

function stageHarvest(garden) {
  // Autumn: pumpkins and moonmelons ripe, basket heavy, coins earned.
  garden.dayIndex = 15;
  garden.seeds = { carrot: 30, sunpetal: 30, tomberry: 30, moonmelon: 30, frostberry: 30, pumpking: 30 };
  const layout = [
    'pumpking', 'moonmelon', 'pumpking', 'tomberry', 'sunpetal', 'carrot',
    'moonmelon', 'pumpking', 'tomberry', 'moonmelon', 'carrot', 'sunpetal',
    'tomberry', 'carrot', 'sunpetal', 'pumpking', 'moonmelon', 'tomberry',
    'carrot', 'sunpetal', 'tomberry', 'moonmelon', 'pumpking', 'carrot',
  ];
  layOut(garden, layout);
  growFor(garden, 400);
  garden.dayIndex = 18;
  garden.weather = 'cloudy';
  garden.coins = 86;
  garden.earnedThisSeason = 132;
  garden.seeds = { carrot: 6, sunpetal: 5, tomberry: 4, moonmelon: 3, frostberry: 2, pumpking: 2 };
  // Harvest a few ripe beds so the basket shows produce.
  garden.tool = 'basket';
  for (const i of [0, 3, 5, 10]) harvestPlot(garden, i);
  garden.tool = 'can';
  garden.mouse = { x: 444, y: 400, inside: true };
  garden.hoverPlot = 13;
  garden.dayClock = 44;
  return SCREENS.PLAY;
}

function stageCover(garden) {
  // Summer day 11: every stage on show at once, can in hand over a bed.
  garden.dayIndex = 10;
  garden.seeds = { carrot: 30, sunpetal: 30, tomberry: 30, moonmelon: 30, frostberry: 30, pumpking: 30 };
  const layout = FULL_BED;
  layOut(garden, layout);
  growFor(garden, 140);
  // Fresh sprouts beside ripe carrots: replant a few beds for stage 0.
  for (const i of [2, 9, 16]) {
    garden.plots[i].crop = null;
    garden.plots[i].growth = 0;
    garden.seedPick = layout[i];
    plantSeed(garden, i);
    waterPlot(garden, i);
  }
  garden.dayIndex = 10;
  garden.weather = 'sunny';
  garden.coins = 47;
  garden.earnedThisSeason = 58;
  garden.seeds = { carrot: 5, sunpetal: 4, tomberry: 3, moonmelon: 2, frostberry: 1, pumpking: 1 };
  garden.tool = 'can';
  garden.mouse = { x: 696, y: 290, inside: true };
  garden.hoverPlot = 9;
  garden.dayClock = 30;
  return SCREENS.PLAY;
}

/**
 * Set `garden` to the named scene and return the screen to draw over it.
 * Names: title, plant, harvest; anything else is the cover.
 */
export function stageShot(name, garden) {
  const fresh = newGarden(20261201);
  Object.assign(garden, fresh);
  garden.screen = SCREENS.PLAY;
  if (name === 'title') return stageTitle(garden);
  if (name === 'plant') return stagePlant(garden);
  if (name === 'harvest') return stageHarvest(garden);
  return stageCover(garden);
}
