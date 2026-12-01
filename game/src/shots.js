// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the real rules
// forward from a fresh world for a fixed number of seconds, steered by a simple autopilot:
// harvest what is ready, pull weeds, water thirsty soil (refilling at the pond when the can
// runs low), and plant empty plots, favouring the season's favourite crop. The frame is what
// a real game looks like at that point, and the same seed always gives the same frame.
import { CROP_ORDER, FIELD, POND, SEASONS, STEP, WALK } from './config.js';
import { EVENT_OVER, plotRect, plotStage } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 18;
const PLAY_SECONDS = 40;
const HARVEST_HOLD_SECONDS = 55;
const HARVEST_PICK_SECONDS = 5;
const END_LIMIT_SECONDS = 600;
const DECIDE_EVERY = 0.25;

/** One autopilot decision: the best single action right now, or where to walk. */
function autopilot(world, allowHarvest) {
  const state = world.state;
  const season = SEASONS[state.season];
  // Harvest first: a ready crop is points waiting to be picked.
  if (allowHarvest) {
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      if (plot.crop && plotStage(plot) === 4) return { act: index };
    }
  }
  // Then pull weeds: they stop growth cold.
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].weed) return { act: index };
  }
  // Water thirsty crops, refilling at the pond when the can runs low.
  if (state.water < 25) {
    return { walk: { x: POND.x + POND.w / 2, y: POND.y + POND.h / 2 } };
  }
  for (let index = 0; index < state.plots.length; index += 1) {
    const plot = state.plots[index];
    if (plot.crop && plotStage(plot) < 4 && plot.moisture < 45) return { act: index };
  }
  // Plant empty plots, favouring the season's favourite crop when its seeds are on hand.
  for (let index = 0; index < state.plots.length; index += 1) {
    if (!state.plots[index].crop && !state.plots[index].weed) {
      const favourite = CROP_ORDER.indexOf(season.favorite ?? '');
      const pick = favourite >= 0 && state.seeds[season.favorite] > 0 ? favourite : CROP_ORDER.findIndex((k) => state.seeds[k] > 0);
      if (pick < 0) return { walk: { x: FIELD.width / 2, y: FIELD.height / 2 } };
      state.selectedSeed = pick;
      return { act: index };
    }
  }
  return { walk: { x: WALK.x + WALK.w / 2, y: WALK.y + WALK.h - 80 } };
}

/** Direction from the gardener toward a point, as the input would give it. */
function steerToward(state, target) {
  const g = state.gardener;
  const dx = target.x - g.x;
  const dy = target.y - g.y;
  if (Math.hypot(dx, dy) < 12) return { x: 0, y: 0 };
  return { x: dx > 8 ? 1 : dx < -8 ? -1 : 0, y: dy > 8 ? 1 : dy < -8 ? -1 : 0 };
}

function plotCentre(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/** Play the world forward for `seconds`, deciding an action every DECIDE_EVERY seconds. */
function playForward(world, seconds, allowHarvest = true) {
  let decided = 0;
  let pending = null;
  for (let t = 0; t < seconds; t += STEP) {
    decided -= STEP;
    if (decided <= 0) {
      decided = DECIDE_EVERY;
      pending = autopilot(world, allowHarvest);
    }
    let direction = { x: 0, y: 0 };
    if (pending && pending.walk) direction = steerToward(world.state, pending.walk);
    if (pending && pending.act !== undefined) {
      const target = plotCentre(pending.act);
      direction = steerToward(world.state, target);
      if (Math.hypot(target.x - world.state.gardener.x, target.y - world.state.gardener.y) < 70) {
        world.actAt(target.x, target.y);
        pending = null;
      }
    }
    if (world.step(STEP, direction, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, harvest or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'harvest' && name !== 'end') {
    playForward(world, START_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'harvest') {
    // Let the beds fill and ripen first, then pick for a while: the frame shows ready crops
    // glowing in the beds and a harvest already counted in the sidebar.
    playForward(world, HARVEST_HOLD_SECONDS, false);
    playForward(world, HARVEST_PICK_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  playForward(world, seconds);
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: over ? world.state.score : world.state.score };
}
