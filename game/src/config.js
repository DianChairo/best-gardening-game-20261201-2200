// Sunnypatch Valley: every tunable number and table for the garden.
// One job: the facts the rest of the game reads, nothing that acts.

export const VIEW = { width: 1280, height: 720 };

// The garden beds: 6 columns by 4 rows of plots. Plots are a little wider
// than tall so all four rows fit above the message bar.
export const BEDS = { x: 262, y: 132, cols: 6, rows: 4, plot: 112, plotH: 96, gap: 14 };

// A day lasts this long in real seconds while the sun is up.
export const DAY_SECONDS = 75;
// One season is this many days; a year is four seasons.
export const DAYS_PER_SEASON = 7;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#ffe9a8', soil: '#8a5a33' },
  { id: 'summer', name: 'Summer', color: '#f2b01e', light: '#fff3b0', soil: '#7d4f2a' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#ffd9a0', soil: '#6e4526' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', light: '#e8f4fb', soil: '#5d3d24' },
];

// Every crop: how long it takes, what it costs and pays, and which season it loves.
// growDays is days of watered growth from seed to harvest.
export const CROPS = {
  carrot: {
    name: 'Carrot', seedPrice: 2, sellPrice: 9, growDays: 2, waterNeed: 45,
    favours: 'spring', dislikes: 'summer',
    leaf: '#4da34d', body: '#e8823a',
    blurb: 'Quick and thrifty. Loves a cool spring bed.',
  },
  sunpetal: {
    name: 'Sunpetal', seedPrice: 3, sellPrice: 12, growDays: 3, waterNeed: 50,
    favours: 'summer', dislikes: 'winter',
    leaf: '#3f9142', body: '#f7c948',
    blurb: 'A little sun that grows its own. Best in summer.',
  },
  tomberry: {
    name: 'Tomberry', seedPrice: 6, sellPrice: 20, growDays: 4, waterNeed: 55,
    favours: 'summer', dislikes: 'winter',
    leaf: '#2f7d32', body: '#d9382b',
    blurb: 'Round, red and worth the wait. Summer favourite.',
  },
  moonmelon: {
    name: 'Moonmelon', seedPrice: 8, sellPrice: 28, growDays: 5, waterNeed: 60,
    favours: 'spring', dislikes: 'autumn',
    leaf: '#3c8f5f', body: '#7fc97f',
    blurb: 'Pale green moons. Plant early, harvest big.',
  },
  frostberry: {
    name: 'Frostberry', seedPrice: 7, sellPrice: 24, growDays: 4, waterNeed: 40,
    favours: 'winter', dislikes: 'summer',
    leaf: '#5b7fa6', body: '#7fb3e8',
    blurb: 'Sweetest after a frost. The only winter star.',
  },
  pumpking: {
    name: 'Pumpking', seedPrice: 10, sellPrice: 35, growDays: 6, waterNeed: 65,
    favours: 'autumn', dislikes: 'spring',
    leaf: '#4a7c2f', body: '#e8862e',
    blurb: 'The king of the patch. Slow, thirsty, glorious.',
  },
};

export const CROP_ORDER = ['carrot', 'sunpetal', 'tomberry', 'moonmelon', 'frostberry', 'pumpking'];

// Tools on the belt, in order. Keys 1..6 pick them; the seed packets sit below.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', blurb: 'Till grass into a soft bed.' },
  { id: 'can', name: 'Watering Can', key: '2', blurb: 'Water a bed so crops grow.' },
  { id: 'basket', name: 'Basket', key: '3', blurb: 'Harvest a ripe crop.' },
  { id: 'shovel', name: 'Shovel', key: '4', blurb: 'Clear a wilted crop.' },
];

// Coins the gardener starts with, and the season goal ladder.
export const START_COINS = 24;
export const START_SEEDS = { carrot: 4, sunpetal: 3, tomberry: 2, moonmelon: 0, frostberry: 0, pumpking: 0 };
export const SEASON_GOAL = [60, 120, 200, 300];

// Weather odds per day roll, and what each does.
export const WEATHER = {
  sunny: { weight: 62, label: 'Sunny', waterDrain: 1.0 },
  cloudy: { weight: 20, label: 'Cloudy', waterDrain: 0.7 },
  rainy: { weight: 18, label: 'Rainy', waterDrain: 0.0 },
};

// How fast water leaves a bed (points per day-second) and how much a can pour adds.
export const WATER_DRAIN_PER_SEC = 0.55;
export const CAN_POUR = 55;

// Growth runs on each crop's own growDays (see state.js); the season it
// loves grows it faster, the one it dislikes slower.
export const SEASON_GROWTH_FAVOURED = 1.5;
export const SEASON_GROWTH_DISLIKED = 0.6;

// A crop left dry a whole day wilts; a wilted crop left dry another day is lost.
export const WILT_AFTER_DRY_DAYS = 1;
export const WITHER_AFTER_WILT_DAYS = 1;

// Palette for the interface.
export const PALETTE = {
  skyTop: '#bfe8ff', skyBottom: '#eafaf0',
  panel: '#fff8e7', panelEdge: '#c9a86a',
  ink: '#3a2c1c', softInk: '#6b543a',
  grass: '#79b657', grassDark: '#5da244',
  soil: '#7a4a26', soilWet: '#5d3418',
  gold: '#f2b01e',
};
