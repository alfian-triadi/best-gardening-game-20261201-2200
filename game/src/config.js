// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full year: 20 days, 5 days a season, 6 seconds a day. */
export const DAY_SECONDS = 6;
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = 20;

export const SEASONS = [
  { name: 'Spring', short: 'SPR', growth: 1.3, favorite: 'carrot', color: '#7ec850', dark: '#4c8a2e' },
  { name: 'Summer', short: 'SUM', growth: 1.0, favorite: 'tomato', color: '#f2c94c', dark: '#b8912a' },
  { name: 'Autumn', short: 'AUT', growth: 0.8, favorite: 'pumpkin', color: '#e07b39', dark: '#a34d16' },
  { name: 'Winter', short: 'WIN', growth: 0.5, favorite: null, color: '#8fc7e8', dark: '#4a7ea6' },
];

/** Crops: each pays off on its own schedule, so the season's favourite is a real choice. */
export const CROPS = {
  tomato: { name: 'Tomato', key: '1', growSeconds: 12, points: 10, leaf: '#3f9e4d', fruit: '#e5534b', seed: '#d8b25a' },
  carrot: { name: 'Carrot', key: '2', growSeconds: 20, points: 20, leaf: '#57b25e', fruit: '#ef7d2e', seed: '#c98a4b' },
  pumpkin: { name: 'Pumpkin', key: '3', growSeconds: 32, points: 40, leaf: '#2f7d3a', fruit: '#f08c1e', seed: '#e8d27a' },
};
export const CROP_ORDER = ['tomato', 'carrot', 'pumpkin'];

/** Growth-stage cutoffs as a fraction of the crop's grow time. */
export const STAGES = [
  { until: 0.15, name: 'seed' },
  { until: 0.4, name: 'sprout' },
  { until: 0.7, name: 'growing' },
  { until: 0.95, name: 'mature' },
  { until: 1.01, name: 'ready' },
];

/** Three beds of five plots: the beds are the hero of the screen. */
export const GARDEN = { x: 36, y: 128, cols: 5, rows: 3, plotW: 158, plotH: 128, gapX: 14, gapY: 16 };
export const PLOT_COUNT = GARDEN.cols * GARDEN.rows;

/** The pond at the bottom of the garden: standing in it refills the watering can. */
export const POND = { x: 36, y: 596, w: 300, h: 84 };

/** Where the gardener may walk: the garden floor, beds and pond included. */
export const WALK = { x: 24, y: 120, w: 896, h: 576 };

export const GARDENER = { speed: 430, radius: 17 };

export const WATER = { capacity: 100, perWatering: 20, refillPerSecond: 45 };
export const SOIL = { waterGain: 65, drainPerSecond: 1.6, thirstyBelow: 45 };
export const WEED = { spawnEverySeconds: 5, chance: 0.3, points: 2 };
export const START_SEEDS = { tomato: 6, carrot: 5, pumpkin: 3 };
export const SEASON_GIFT = 2;

export const PALETTE = {
  backdrop: '#1d2b1a',
  grass: '#5da244',
  grassDark: '#4c8a38',
  path: '#c9b183',
  soilDry: '#8a6a48',
  soilMoist: '#5e4126',
  soilEdge: '#6d4f33',
  bedWood: '#7a5230',
  pond: '#5fb3d9',
  pondEdge: '#3f8fb5',
  panel: '#f6f1e3',
  panelEdge: '#d8cba6',
  text: '#2c2417',
  muted: '#6b5d43',
  title: '#2c2417',
  coin: '#f2c94c',
  water: '#4aa8dd',
  topbar: '#2f4a26',
  topbarText: '#f6f1e3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'harvest-days.best';
