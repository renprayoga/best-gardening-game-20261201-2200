// KEBUN NUSA — every number the garden plays by, in one place.
// Change a price or a season here and the world, the painter and the
// autopilot all stay in agreement, because none of them hard-codes one.

export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };

// The beds: four rows of six plots. The painter lays them out from these.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT = { width: 110, height: 76, gapX: 14, gapY: 12 };
export const GARDEN = { x: 36, y: 104 };

// A season lasts a week; a full year is four seasons, 28 days, then the
// harvest festival ends the game with a final score.
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;
export const SEASONS = [
  {
    id: 'semi', name: 'Musim Semi', short: 'SEMI',
    sky: ['#a8d8f0', '#eaf6da'], growth: 1.0, dry: 30,
    rainChance: 0.15, favourite: 'kangkung',
    blurb: 'Tanah lembap, semua tumbuh tenang.',
  },
  {
    id: 'panas', name: 'Musim Panas', short: 'PANAS',
    sky: ['#ffe08a', '#fff3cf'], growth: 1.2, dry: 55,
    rainChance: 0.05, favourite: 'cabai',
    blurb: 'Terik! Tanah cepat kering.',
  },
  {
    id: 'hujan', name: 'Musim Hujan', short: 'HUJAN',
    sky: ['#9dbfd8', '#d5e5ef'], growth: 1.0, dry: 10,
    rainChance: 0.7, favourite: 'tomat',
    blurb: 'Hujan menyiram gratis setiap pagi.',
  },
  {
    id: 'dingin', name: 'Musim Dingin', short: 'DINGIN',
    sky: ['#c3cfe8', '#edf2fa'], growth: 0.6, dry: 20,
    rainChance: 0.25, favourite: 'labu',
    blurb: 'Dingin memperlambat tumbuh.',
  },
];

// The five crops. `days` is how many watered mornings a crop needs to
// ripen; a crop picked in its favourite season sells for double, which
// is the choice the whole game turns on: plant now, or wait for the
// season that pays.
export const CROPS = {
  kangkung: {
    id: 'kangkung', name: 'Kangkung', days: 1, seedCost: 2, sell: 3,
    leaf: '#3f9e4d', fruit: '#7ed957', shape: 'leafy',
  },
  cabai: {
    id: 'cabai', name: 'Cabai', days: 2, seedCost: 4, sell: 8,
    leaf: '#2f7d3a', fruit: '#e33f2f', shape: 'pepper',
  },
  tomat: {
    id: 'tomat', name: 'Tomat', days: 3, seedCost: 6, sell: 14,
    leaf: '#2e7d32', fruit: '#ef5350', shape: 'vine',
  },
  labu: {
    id: 'labu', name: 'Labu', days: 4, seedCost: 10, sell: 26,
    leaf: '#3a7d33', fruit: '#f39c12', shape: 'pumpkin',
  },
  stroberi: {
    id: 'stroberi', name: 'Stroberi', days: 2, seedCost: 8, sell: 16,
    leaf: '#388e3c', fruit: '#e91e63', shape: 'berry',
  },
};
export const CROP_ORDER = ['kangkung', 'cabai', 'tomat', 'labu', 'stroberi'];

export const CAN_MAX = 6; // pours from one full watering can
export const START_COINS = 20;
export const START_SEEDS = { kangkung: 4, cabai: 2, tomat: 2, labu: 1, stroberi: 2 };
export const PEST_CHANCE_PER_DAY = 0.14; // at most one ulat a day
export const PEST_EAT_DAYS = 2; // mornings an ignored ulat needs to eat a crop
export const FAVOURITE_BONUS = 2; // coin multiplier in the favourite season
export const BEST_KEY = 'kebun-nusa-best-coins';
