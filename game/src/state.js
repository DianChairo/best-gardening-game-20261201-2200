// Sunnypatch Valley state: the garden, the day, the purse and the rules that
// move them. No drawing here; render.js reads this and draws it.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_SECONDS, SEASONS,
  START_COINS, START_SEEDS, SEASON_GOAL, WEATHER, WATER_DRAIN_PER_SEC,
  CAN_POUR, SEASON_GROWTH_FAVOURED, SEASON_GROWTH_DISLIKED,
  WILT_AFTER_DRY_DAYS, WITHER_AFTER_WILT_DAYS,
} from './config.js';
import { mulberry32, weightedPick } from './rng.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', HELP: 'help', YEAR_END: 'yearend' };

export function seasonOf(dayIndex) {
  return SEASONS[Math.floor(dayIndex / DAYS_PER_SEASON) % 4];
}

export function seasonDayOf(dayIndex) {
  return (dayIndex % DAYS_PER_SEASON) + 1;
}

export function seasonGrowthFactor(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (crop.favours === seasonId) return SEASON_GROWTH_FAVOURED;
  if (crop.dislikes === seasonId) return SEASON_GROWTH_DISLIKED;
  return 1;
}

/** A fresh plot: grass until hoed, then soil that can hold one crop. */
export function newPlot() {
  return { tilled: false, crop: null, growth: 0, water: 0, dryDays: 0, wiltDays: 0, wilted: false };
}

export function newGarden(seed = 20261201) {
  const rand = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) plots.push(newPlot());
  return {
    screen: SCREENS.TITLE,
    dayIndex: 0, // 0-based day of the year (28 days)
    dayClock: 0, // seconds into the current day
    weather: 'sunny',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    earnedThisSeason: 0,
    earnedTotal: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    plots,
    tool: 'can',
    seedPick: 'sunpetal',
    selectedPlot: -1,
    hoverPlot: -1,
    mouse: { x: 0, y: 0, inside: false },
    message: 'Welcome to Sunnypatch Valley!',
    messageUntil: 0,
    shopOpen: false,
    muted: false,
    rainDrops: [],
    bees: Array.from({ length: 3 }, (_, i) => ({
      x: 300 + rand() * 600, y: 180 + rand() * 300, t: rand() * 10, phase: i * 2.1,
    })),
    rand,
    events: [], // { kind, text, at } — recent happenings for the log line
    stats: { bestDay: 0 },
  };
}

/** Growth stage 0..3 of a plot's crop: seed, sprout, growing, ripe. */
export function cropStage(plot) {
  if (!plot.crop) return -1;
  const need = CROPS[plot.crop].growDays;
  const grown = plot.growth * need;
  if (grown >= need) return 3;
  if (grown >= need * 0.66) return 2;
  if (grown >= need * 0.3) return 1;
  return 0;
}

export function isRipe(plot) {
  return plot.crop !== null && cropStage(plot) === 3;
}

export function plotAt(garden, px, py) {
  const { x, y, cols, rows, plot, plotH, gap } = BEDS;
  const col = Math.floor((px - x) / (plot + gap));
  const row = Math.floor((py - y) / (plotH + gap));
  if (col < 0 || col >= cols || row < 0 || row >= rows) return -1;
  const lx = px - (x + col * (plot + gap));
  const ly = py - (y + row * (plotH + gap));
  if (lx < 0 || lx > plot || ly < 0 || ly > plotH) return -1;
  return row * cols + col;
}

export function say(garden, text) {
  garden.message = text;
  garden.messageUntil = garden.dayClock + 6;
  garden.events.unshift({ text, at: garden.dayIndex });
  if (garden.events.length > 5) garden.events.length = 5;
}

// ---- gardener actions (each returns true when it did something) ----

export function hoePlot(garden, index) {
  const plot = garden.plots[index];
  if (plot.tilled) return false;
  plot.tilled = true;
  plot.water = 25;
  say(garden, 'Tilled a fresh bed. Plant a seed in it!');
  return true;
}

export function plantSeed(garden, index) {
  const plot = garden.plots[index];
  const cropId = garden.seedPick;
  if (!plot.tilled || plot.crop) return false;
  if ((garden.seeds[cropId] ?? 0) <= 0) {
    say(garden, `No ${CROPS[cropId].name} seeds left — buy more in the shop.`);
    return false;
  }
  garden.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.wilted = false;
  plot.dryDays = 0;
  plot.wiltDays = 0;
  garden.plantedTotal += 1;
  say(garden, `Planted ${CROPS[cropId].name}. Keep it watered!`);
  return true;
}

export function waterPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot.tilled) return false;
  plot.water = Math.min(100, plot.water + CAN_POUR);
  if (plot.wilted) {
    plot.wilted = false;
    plot.wiltDays = 0;
    say(garden, 'Saved a wilting crop with a good drink!');
  }
  garden.wateredTotal += 1;
  return true;
}

export function harvestPlot(garden, index) {
  const plot = garden.plots[index];
  if (!isRipe(plot)) return false;
  garden.harvest[plot.crop] += 1;
  garden.harvestedTotal += 1;
  say(garden, `Harvested a ${CROPS[plot.crop].name}! Sell it at the stall.`);
  plot.crop = null;
  plot.growth = 0;
  plot.wilted = false;
  plot.water = Math.max(plot.water, 20);
  return true;
}

export function clearPlot(garden, index) {
  const plot = garden.plots[index];
  if (!plot.crop && !plot.tilled) return false;
  if (plot.crop) say(garden, `Cleared the ${CROPS[plot.crop].name} from the bed.`);
  plot.crop = null;
  plot.growth = 0;
  plot.wilted = false;
  plot.wiltDays = 0;
  return true;
}

export function buySeeds(garden, cropId, count = 1) {
  const crop = CROPS[cropId];
  const cost = crop.seedPrice * count;
  if (garden.coins < cost) {
    say(garden, `Not enough coins for ${count} ${crop.name} seed${count > 1 ? 's' : ''}.`);
    return false;
  }
  garden.coins -= cost;
  garden.seeds[cropId] = (garden.seeds[cropId] ?? 0) + count;
  say(garden, `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`);
  return true;
}

export function sellHarvest(garden) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = garden.harvest[id];
    if (n > 0) {
      total += n * CROPS[id].sellPrice;
      count += n;
      garden.harvest[id] = 0;
    }
  }
  if (count === 0) {
    say(garden, 'Basket is empty — harvest a ripe crop first.');
    return 0;
  }
  garden.coins += total;
  garden.earnedThisSeason += total;
  garden.earnedTotal += total;
  garden.stats.bestDay = Math.max(garden.stats.bestDay, total);
  say(garden, `Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins!`);
  return total;
}

// ---- the day ----

export function rollWeather(garden) {
  garden.weather = weightedPick(WEATHER, garden.rand);
  if (garden.weather === 'rainy') {
    for (const plot of garden.plots) if (plot.tilled) plot.water = 100;
    say(garden, 'Rain! Every bed is soaked through.');
  }
}

export function seasonGoal(garden) {
  const seasonNumber = Math.floor(garden.dayIndex / DAYS_PER_SEASON);
  return SEASON_GOAL[Math.min(seasonNumber, SEASON_GOAL.length - 1)];
}

/** Advance the simulation by dt seconds of play. */
export function tick(garden, dt) {
  if (garden.screen !== SCREENS.PLAY) return;
  garden.dayClock += dt;
  const season = seasonOf(garden.dayIndex);
  const drain = WEATHER[garden.weather].waterDrain * WATER_DRAIN_PER_SEC * dt;
  for (const plot of garden.plots) {
    if (!plot.tilled) continue;
    plot.water = Math.max(0, plot.water - drain);
    if (plot.crop && !plot.wilted) {
      if (plot.water > 0) {
        // Growth is a fraction of this crop's own full duration, so a
        // 2-day carrot ripens in about 2 watered days and a 6-day
        // pumpking in about 6. The season it loves grows it faster.
        const fullSeconds = CROPS[plot.crop].growDays * DAY_SECONDS * 0.85;
        plot.growth = Math.min(1, plot.growth + (dt / fullSeconds) * seasonGrowthFactor(plot.crop, season.id));
      }
    }
  }
  if (garden.dayClock >= DAY_SECONDS) endDay(garden);
}

/** Close the day: dry beds count against their crops, a new day dawns. */
export function endDay(garden) {
  for (const plot of garden.plots) {
    if (!plot.tilled || !plot.crop) continue;
    if (plot.water <= 0) {
      plot.dryDays += 1;
      if (plot.dryDays > WILT_AFTER_DRY_DAYS && !plot.wilted) {
        plot.wilted = true;
        plot.wiltDays = 0;
        say(garden, `A ${CROPS[plot.crop].name} wilted — it went a day without water.`);
      } else if (plot.wilted) {
        plot.wiltDays += 1;
        if (plot.wiltDays > WITHER_AFTER_WILT_DAYS) {
          say(garden, `A ${CROPS[plot.crop].name} withered away, dry and forgotten.`);
          plot.crop = null;
          plot.growth = 0;
          plot.wilted = false;
          plot.wiltDays = 0;
          plot.dryDays = 0;
        }
      }
    } else {
      plot.dryDays = 0;
      if (plot.wilted) {
        plot.wilted = false;
        plot.wiltDays = 0;
      }
    }
  }
  const seasonEnded = seasonDayOf(garden.dayIndex) === DAYS_PER_SEASON;
  if (seasonEnded) {
    const goal = seasonGoal(garden);
    const met = garden.earnedThisSeason >= goal;
    say(garden, met
      ? `${seasonOf(garden.dayIndex).name} goal met: ${garden.earnedThisSeason} coins earned!`
      : `${seasonOf(garden.dayIndex).name} goal missed (${garden.earnedThisSeason}/${goal} coins). Next season!`);
    garden.earnedThisSeason = 0;
  }
  garden.dayIndex += 1;
  garden.dayClock = 0;
  if (garden.dayIndex >= DAYS_PER_SEASON * 4) {
    garden.screen = SCREENS.YEAR_END;
    return;
  }
  rollWeather(garden);
}

/** Which tool the click at (x, y) should run, or null when it hit interface. */
export function applyTool(garden, index) {
  switch (garden.tool) {
    case 'hoe': return hoePlot(garden, index);
    case 'can': return waterPlot(garden, index);
    case 'basket': return harvestPlot(garden, index);
    case 'shovel': return clearPlot(garden, index);
    case 'plant': return plantSeed(garden, index);
    default: return false;
  }
}
