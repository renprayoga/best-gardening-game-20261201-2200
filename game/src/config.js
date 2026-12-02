// Tuning for KEBUN NUSA: every number the garden plays by lives here, so a
// balance change is one edit and the world, renderer and autopilot all agree.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };

// The garden: 4 beds x 6 plots. Plots are laid out by render.js from these.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT = { width: 108, height: 74, gapX: 18, gapY: 16 };
export const GARDEN = { x: 44, y: 132 };

// One in-game day is 7 days a season; four seasons make a year.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  {
    id: 'semi', name: 'Musim Semi', short: 'SEMI',
    sky: ['#bfe8ff', '#e8f7d9'], growth: 1.0, dry: 30,
    rainChance: 0.15, favourite: 'kangkung',
    blurb: 'Tanah lembap, semua tumbuh tenang.',
  },
  {
    id: 'panas', name: 'Musim Panas', short: 'PANAS',
    sky: ['#ffe9a8', '#fff6d8'], growth: 1.2, dry: 55,
    rainChance: 0.05, favourite: 'cabai',
    blurb: 'Terik! Tanah cepat kering, siram lebih sering.',
  },
  {
    id: 'hujan', name: 'Musim Hujan', short: 'HUJAN',
    sky: ['#a9c6de', '#d7e6ef'], growth: 1.0, dry: 10,
    rainChance: 0.7, favourite: 'tomat',
    blurb: 'Hujan menyiram bedengan gratis setiap pagi.',
  },
  {
    id: 'dingin', name: 'Musim Dingin', short: 'DINGIN',
    sky: ['#cdd9ee', '#eef3fb'], growth: 0.6, dry: 20,
    rainChance: 0.25, favourite: 'labu',
    blurb: 'Dingin memperlambat tumbuh, tapi labu suka.',
  },
];

// Crops: days to ripen, seed price, sale price, and the colour the renderer
// paints at each growth stage. A crop harvested in its favourite season
// pays double — the real choice is what to plant now versus what the
// season rewards.
export const CROPS = {
  kangkung: {
    id: 'kangkung', name: 'Kangkung', days: 1, seedCost: 2, sell: 3,
    leaf: '#3f9e4d', fruit: '#7ed957', stage: 'leafy',
  },
  cabai: {
    id: 'cabai', name: 'Cabai', days: 2, seedCost: 4, sell: 8,
    leaf: '#2f7d3a', fruit: '#e33f2f', stage: 'pepper',
  },
  tomat: {
    id: 'tomat', name: 'Tomat', days: 3, seedCost: 6, sell: 14,
    leaf: '#2e7d32', fruit: '#ef5350', stage: 'vine',
  },
  labu: {
    id: 'labu', name: 'Labu', days: 4, seedCost: 10, sell: 26,
    leaf: '#3a7d33', fruit: '#f39c12', stage: 'pumpkin',
  },
  stroberi: {
    id: 'stroberi', name: 'Stroberi', days: 2, seedCost: 8, sell: 16,
    leaf: '#388e3c', fruit: '#e91e63', stage: 'berry',
  },
};
export const CROP_ORDER = ['kangkung', 'cabai', 'tomat', 'labu', 'stroberi'];

export const CAN_MAX = 6; // waterings per full can
export const START_COINS = 20;
export const START_SEEDS = { kangkung: 4, cabai: 2, tomat: 2, labu: 1, stroberi: 2 };
export const PEST_CHANCE_PER_DAY = 0.14; // one ulat, at most, per day
export const PEST_EAT_DAYS = 2; // days an ignored ulat needs to eat a crop
export const FAVOURITE_BONUS = 2; // x coins in the favourite season
export const BEST_KEY = 'kebun-nusa-best-coins';
