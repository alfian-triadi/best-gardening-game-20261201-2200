// The game's rules and state, with no drawing and no browser in it: the beds and plots, soil
// moisture that carries between days, crops growing through five stages, weeds, the gardener
// with a watering can, seed and harvest inventories, days and seasons, score. step() advances
// one fixed step and returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after createWorld returns.
import {
  CROP_ORDER, CROPS, DAY_SECONDS, DAYS_PER_SEASON, GARDEN, GARDENER, POND, PLOT_COUNT,
  SEASON_GIFT, SEASONS, SOIL, START_SEEDS, TOTAL_DAYS, WALK, WATER, WEED,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_WEED = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_OVER = 64;

/** Plot centre in field coordinates, for drawing and for click hit-testing. */
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

/** Growth stage 0..4 of a plot from its progress (0..1), or -1 for an empty plot. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  const p = Math.min(1, plot.progress);
  if (p < 0.15) return 0;
  if (p < 0.4) return 1;
  if (p < 0.7) return 2;
  if (p < 0.95) return 3;
  return 4;
}

function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    plots.push({ crop: null, progress: 0, moisture: 0, weed: false });
  }
  const gardener = { x: WALK.x + WALK.w / 2, y: WALK.y + WALK.h - 60, facing: 1, watering: 0 };
  const seeds = { tomato: START_SEEDS.tomato, carrot: START_SEEDS.carrot, pumpkin: START_SEEDS.pumpkin };
  const harvest = { tomato: 0, carrot: 0, pumpkin: 0 };
  const state = {
    plots, gardener, seeds, harvest,
    score: 0, day: 1, season: 0, dayTime: 0, elapsed: 0,
    water: WATER.capacity, selectedSeed: 0, weedTimer: WEED.spawnEverySeconds,
    harvested: 0, planted: 0, watered: 0, weedsPulled: 0, over: false,
  };

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
      plot.weed = false;
    }
    gardener.x = WALK.x + WALK.w / 2;
    gardener.y = WALK.y + WALK.h - 60;
    gardener.facing = 1;
    gardener.watering = 0;
    seeds.tomato = START_SEEDS.tomato;
    seeds.carrot = START_SEEDS.carrot;
    seeds.pumpkin = START_SEEDS.pumpkin;
    harvest.tomato = 0;
    harvest.carrot = 0;
    harvest.pumpkin = 0;
    state.score = 0;
    state.day = 1;
    state.season = 0;
    state.dayTime = 0;
    state.elapsed = 0;
    state.water = WATER.capacity;
    state.selectedSeed = 0;
    state.weedTimer = WEED.spawnEverySeconds;
    state.harvested = 0;
    state.planted = 0;
    state.watered = 0;
    state.weedsPulled = 0;
    state.over = false;
  }

  function plotAt(x, y) {
    for (let index = 0; index < plots.length; index += 1) {
      const r = plotRect(index);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return index;
    }
    return -1;
  }

  function inPond(x, y) {
    return x >= POND.x && x <= POND.x + POND.w && y >= POND.y && y <= POND.y + POND.h;
  }

  /**
   * Act on a plot: pull a weed, harvest a ready crop, plant the selected seed in empty soil,
   * or water a thirsty crop. Returns the event flag, or 0 when nothing could be done.
   */
  function actAt(x, y) {
    const index = plotAt(x, y);
    if (index < 0) return 0;
    const plot = plots[index];
    if (plot.weed) {
      plot.weed = false;
      state.score += WEED.points;
      state.weedsPulled += 1;
      return EVENT_WEED;
    }
    if (plot.crop && plotStage(plot) === 4) {
      const crop = CROPS[plot.crop];
      const season = SEASONS[state.season];
      const bonus = season.favorite === plot.crop ? 2 : 1;
      state.score += crop.points * bonus;
      harvest[plot.crop] += 1;
      seeds[plot.crop] += 1; // seed saving: every harvest returns one seed of its kind
      state.harvested += 1;
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = Math.max(plot.moisture, 25);
      return EVENT_HARVEST;
    }
    if (!plot.crop) {
      const kind = CROP_ORDER[state.selectedSeed];
      if (seeds[kind] <= 0) return 0;
      seeds[kind] -= 1;
      plot.crop = kind;
      plot.progress = 0;
      plot.moisture = Math.max(plot.moisture, 30);
      state.planted += 1;
      return EVENT_PLANT;
    }
    if (state.water >= WATER.perWatering) {
      state.water -= WATER.perWatering;
      plot.moisture = Math.min(100, plot.moisture + SOIL.waterGain);
      gardener.watering = 0.45;
      state.watered += 1;
      return EVENT_WATER;
    }
    return 0;
  }

  function spawnWeed() {
    const candidates = [];
    for (let index = 0; index < plots.length; index += 1) {
      if (!plots[index].weed) candidates.push(index);
    }
    if (candidates.length === 0) return;
    plots[candidates[Math.floor(random() * candidates.length)]].weed = true;
  }

  /**
   * One fixed step. `direction` steers the gardener; with `harmless` set (the title screen's
   * backdrop) the days do not advance and nothing scores, but the garden still lives.
   */
  function step(dt, direction, harmless) {
    let events = 0;
    if (gardener.watering > 0) gardener.watering = Math.max(0, gardener.watering - dt);

    // Walk, clamped to the garden floor.
    const len = Math.hypot(direction.x, direction.y) || 1;
    gardener.x = Math.min(WALK.x + WALK.w, Math.max(WALK.x, gardener.x + (direction.x / len) * GARDENER.speed * dt));
    gardener.y = Math.min(WALK.y + WALK.h, Math.max(WALK.y, gardener.y + (direction.y / len) * GARDENER.speed * dt));
    if (direction.x !== 0) gardener.facing = direction.x > 0 ? 1 : -1;

    // The pond refills the watering can while the gardener stands in it.
    if (inPond(gardener.x, gardener.y)) {
      state.water = Math.min(WATER.capacity, state.water + WATER.refillPerSecond * dt);
    }

    const season = SEASONS[state.season];
    for (const plot of plots) {
      // Moisture drains; a crop only grows while its soil is damp and weed-free.
      plot.moisture = Math.max(0, plot.moisture - SOIL.drainPerSecond * dt);
      if (plot.crop && plot.moisture > 0 && !plot.weed) {
        const rate = season.growth / CROPS[plot.crop].growSeconds;
        plot.progress = Math.min(1, plot.progress + rate * dt);
      }
    }

    // Weeds creep in while the gardener is busy elsewhere.
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      state.weedTimer += WEED.spawnEverySeconds;
      if (random() < WEED.chance) spawnWeed();
    }

    if (harmless) return events;

    state.elapsed += dt;
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) {
      state.dayTime -= DAY_SECONDS;
      state.day += 1;
      events |= EVENT_DAY;
      const nextSeason = seasonOf(state.day);
      if (nextSeason !== state.season) {
        state.season = nextSeason;
        events |= EVENT_SEASON;
        const gift = SEASONS[nextSeason].favorite;
        if (gift) seeds[gift] += SEASON_GIFT; // the new season brings seeds of its favourite
      }
      if (state.day > TOTAL_DAYS) {
        state.over = true;
        events |= EVENT_OVER;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, actAt, plotAt, seasonOf };
}
