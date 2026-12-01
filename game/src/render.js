// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// shapes and canvas text: the beds are the hero, the sidebar carries the seed and harvest
// inventories, and the top bar carries the season calendar. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import { CROPS, CROP_ORDER, FIELD, FONT, GARDEN, PALETTE, POND, SEASONS, TOTAL_DAYS } from './config.js';
import { plotRect, plotStage } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 150, line: 32, bottom: 66 };
const SIDEBAR = { x: 944, w: 312 };
const TOPBAR = { h: 112 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const dayLabel = cachedLabel('Day ');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Final score ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, len, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    ellipse(0, -len / 2, len * 0.32, len / 2, color);
    context.restore();
  }

  /** One plant, drawn for its crop and growth stage, rooted at (x, soilY). */
  function drawPlant(cropKey, stage, x, soilY, progress) {
    const crop = CROPS[cropKey];
    if (stage === 0) {
      // Seeds: three dots pressed into the soil.
      circle(x - 14, soilY - 4, 3.5, crop.seed);
      circle(x, soilY - 7, 3.5, crop.seed);
      circle(x + 14, soilY - 4, 3.5, crop.seed);
      return;
    }
    const stemH = stage === 1 ? 14 : stage === 2 ? 30 : stage === 3 ? 42 : 48;
    context.strokeStyle = crop.leaf;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x, soilY);
    context.lineTo(x, soilY - stemH);
    context.stroke();
    if (stage === 1) {
      leaf(x, soilY - 12, 12, -0.7, crop.leaf);
      leaf(x, soilY - 12, 12, 0.7, crop.leaf);
      return;
    }
    leaf(x, soilY - stemH * 0.55, 20, -0.8, crop.leaf);
    leaf(x, soilY - stemH * 0.7, 20, 0.8, crop.leaf);
    if (stage === 2) {
      leaf(x, soilY - stemH, 16, -0.3, crop.leaf);
      leaf(x, soilY - stemH, 16, 0.3, crop.leaf);
      return;
    }
    // A bushier crown for mature and ready plants.
    leaf(x - 12, soilY - stemH * 0.85, 18, -1.1, crop.leaf);
    leaf(x + 12, soilY - stemH * 0.85, 18, 1.1, crop.leaf);
    if (cropKey === 'tomato') {
      const ripe = stage === 4;
      const fruit = ripe ? crop.fruit : '#7fae5a';
      circle(x - 12, soilY - 26, ripe ? 9 : 6, fruit);
      circle(x + 11, soilY - 32, ripe ? 9 : 6, fruit);
      circle(x, soilY - 18, ripe ? 8 : 5, fruit);
      if (ripe) circle(x - 12, soilY - 26, 3, '#ff8a80');
    } else if (cropKey === 'carrot') {
      // Feathery tops above, orange shoulders poking out of the soil.
      leaf(x - 6, soilY - stemH - 4, 16, -0.5, '#6fbf5a');
      leaf(x + 6, soilY - stemH - 4, 16, 0.5, '#6fbf5a');
      const show = stage === 4 ? 12 : 6;
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.moveTo(x - 7, soilY - 2);
      context.lineTo(x + 7, soilY - 2);
      context.lineTo(x, soilY - 2 + show);
      context.closePath();
      context.fill();
    } else {
      // Pumpkin: broad leaves and one round fruit on the soil.
      ellipse(x - 16, soilY - 8, 16, 8, crop.leaf);
      ellipse(x + 16, soilY - 8, 16, 8, crop.leaf);
      const r = stage === 4 ? 17 : 10;
      circle(x, soilY - r + 2, r, stage === 4 ? crop.fruit : '#6f9e4f');
      if (stage === 4) {
        context.strokeStyle = '#b25f0e';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x, soilY - r - 14);
        context.lineTo(x, soilY - r - 6);
        context.stroke();
      }
    }
    if (stage === 4) {
      // Ready crops glow: a soft ring so the eye finds them at a glance.
      context.strokeStyle = 'rgba(242, 201, 76, 0.9)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, soilY - 22, 42, 0, Math.PI * 2);
      context.stroke();
    }
    void progress;
  }

  function drawWeed(x, soilY) {
    context.strokeStyle = '#2c5a24';
    context.lineWidth = 3;
    for (const dx of [-12, -4, 4, 12]) {
      context.beginPath();
      context.moveTo(x + dx, soilY);
      context.lineTo(x + dx * 1.4, soilY - 26 - Math.abs(dx));
      context.stroke();
    }
    circle(x, soilY - 34, 8, '#e5534b');
    text('!', x, soilY - 31, 12, '#fff', 'center');
  }

  function drawPlot(plot, index, hoverIndex) {
    const r = plotRect(index);
    // Wooden bed frame behind the soil.
    context.fillStyle = PALETTE.bedWood;
    context.fillRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10);
    const moist = plot.moisture > 0;
    context.fillStyle = moist ? PALETTE.soilMoist : PALETTE.soilDry;
    context.fillRect(r.x, r.y, r.w, r.h);
    // Furrows.
    context.strokeStyle = moist ? '#4a3018' : '#75573a';
    context.lineWidth = 2;
    for (let fy = r.y + 26; fy < r.y + r.h; fy += 26) {
      context.beginPath();
      context.moveTo(r.x + 8, fy);
      context.lineTo(r.x + r.w - 8, fy);
      context.stroke();
    }
    if (!moist && !plot.crop) {
      // Dry, empty soil cracks.
      context.strokeStyle = '#6d4f33';
      context.beginPath();
      context.moveTo(r.x + 30, r.y + 20);
      context.lineTo(r.x + 44, r.y + 44);
      context.lineTo(r.x + 36, r.y + 66);
      context.moveTo(r.x + 110, r.y + 30);
      context.lineTo(r.x + 96, r.y + 58);
      context.stroke();
    }
    const cx = r.x + r.w / 2;
    const soilY = r.y + r.h - 34;
    if (plot.weed) drawWeed(cx, soilY);
    else if (plot.crop) drawPlant(plot.crop, plotStage(plot), cx, soilY, plot.progress);
    // Soil moisture bar along the plot's foot.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(r.x + 10, r.y + r.h - 12, r.w - 20, 6);
    context.fillStyle = PALETTE.water;
    context.fillRect(r.x + 10, r.y + r.h - 12, (r.w - 20) * (plot.moisture / 100), 6);
    if (index === hoverIndex) {
      context.strokeStyle = 'rgba(255,255,255,0.85)';
      context.lineWidth = 3;
      context.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
    }
  }

  function drawPond() {
    context.fillStyle = PALETTE.pondEdge;
    context.fillRect(POND.x - 4, POND.y - 4, POND.w + 8, POND.h + 8);
    context.fillStyle = PALETTE.pond;
    context.fillRect(POND.x, POND.y, POND.w, POND.h);
    context.strokeStyle = 'rgba(255,255,255,0.55)';
    context.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.ellipse(POND.x + 60 + i * 80, POND.y + 26 + (i % 2) * 30, 34, 7, 0, 0, Math.PI * 2);
      context.stroke();
    }
    text('POND — stand here to refill the can', POND.x + POND.w / 2, POND.y + POND.h - 10, 13, '#eaf6fd', 'center');
  }

  /** The gardener, watering can in hand, tilted forward while watering. */
  function drawGardener(state) {
    const g = state.gardener;
    const x = g.x;
    const y = g.y;
    // Shadow.
    ellipse(x, y + 14, 20, 6, 'rgba(0,0,0,0.25)');
    // Body: overalls and shirt.
    context.fillStyle = '#3f6fb5';
    context.fillRect(x - 11, y - 6, 22, 20);
    context.fillStyle = '#e5534b';
    context.fillRect(x - 11, y - 6, 22, 8);
    // Head and straw hat.
    circle(x, y - 16, 11, '#f2c9a0');
    context.fillStyle = '#e8c85a';
    context.beginPath();
    context.arc(x, y - 18, 12, Math.PI, 0);
    context.fill();
    context.fillRect(x - 17, y - 19, 34, 4);
    // The watering can, held out in front, tilted while watering.
    const dir = g.facing;
    const canX = x + dir * 20;
    const canY = y + 2;
    context.save();
    context.translate(canX, canY);
    if (g.watering > 0) context.rotate(dir * -0.5);
    context.fillStyle = '#7d8a99';
    context.fillRect(-9, -7, 18, 14);
    context.fillStyle = '#5b6b7a';
    context.fillRect(dir * 8, -3, 12, 5);
    context.fillStyle = '#9fb2c3';
    context.fillRect(-9, -11, 8, 5);
    context.restore();
    if (g.watering > 0) {
      // Droplets falling from the spout onto the soil.
      context.fillStyle = PALETTE.water;
      for (let i = 0; i < 5; i += 1) {
        const dropX = canX + dir * (14 + i * 4);
        const dropY = canY + 12 + i * 7 + ((g.watering * 60) % 7);
        circle(dropX, dropY, 2.5, PALETTE.water);
      }
    }
  }

  function drawTopbar(state, best) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(0, 0, FIELD.width, TOPBAR.h);
    text('🌻 Harvest Days', 24, 44, 34, PALETTE.topbarText, 'left');
    text('Plant · Water · Harvest — one year in the garden', 24, 76, 16, '#b9d3a8', 'left');
    // The season calendar: four season boxes with day dots, the current one lit.
    const calX = 470;
    const calW = 112;
    for (let s = 0; s < SEASONS.length; s += 1) {
      const season = SEASONS[s];
      const bx = calX + s * (calW + 8);
      const current = s === state.season;
      context.fillStyle = current ? season.color : '#223d1d';
      context.fillRect(bx, 18, calW, 62);
      if (current) {
        context.strokeStyle = '#fff';
        context.lineWidth = 3;
        context.strokeRect(bx, 18, calW, 62);
      }
      text(season.name, bx + calW / 2, 44, 17, current ? '#1d2b1a' : '#9db894', 'center');
      // Five day dots: filled for the days already spent in that season.
      const daysDone = s < state.season ? 5 : s === state.season ? (state.day - 1) % 5 : 0;
      for (let d = 0; d < 5; d += 1) {
        circle(bx + 22 + d * 18, 64, 5, d < daysDone ? '#fff' : 'rgba(255,255,255,0.35)');
      }
    }
    text(dayLabel(Math.min(state.day, TOTAL_DAYS)) + ' / ' + TOTAL_DAYS, calX + (4 * calW + 3 * 8) / 2, 102, 15, PALETTE.topbarText, 'center');
    context.textBaseline = 'top';
    text(scoreLabel(state.score), FIELD.width - 24, 20, 28, PALETTE.topbarText, 'right');
    text('Harvested ' + state.harvested, FIELD.width - 24, 56, 17, '#b9d3a8', 'right');
    void best;
  }

  function drawSidebar(state) {
    const x = SIDEBAR.x;
    const w = SIDEBAR.w;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, 128, w, 552);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, 128, w, 552);
    let y = 128;
    text('Seeds  (press 1 / 2 / 3)', x + 16, y + 30, 19, PALETTE.title, 'left');
    y += 48;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const crop = CROPS[key];
      const rowY = y + i * 52;
      if (i === state.selectedSeed) {
        context.fillStyle = '#e7dfc4';
        context.fillRect(x + 8, rowY - 4, w - 16, 48);
        context.strokeStyle = PALETTE.title;
        context.lineWidth = 2;
        context.strokeRect(x + 8, rowY - 4, w - 16, 48);
      }
      circle(x + 34, rowY + 18, 11, crop.fruit);
      text(crop.name, x + 54, rowY + 25, 18, PALETTE.text, 'left');
      text('× ' + state.seeds[key], x + w - 92, rowY + 25, 18, PALETTE.text, 'left');
      text('[' + crop.key + ']', x + w - 16, rowY + 25, 15, PALETTE.muted, 'right');
      text(crop.growSeconds + 's · ' + crop.points + ' pts', x + 54, rowY + 44, 12, PALETTE.muted, 'left');
    }
    y += 3 * 52 + 14;
    text('Harvest', x + 16, y + 24, 19, PALETTE.title, 'left');
    y += 42;
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const crop = CROPS[key];
      const rowY = y + i * 34;
      circle(x + 34, rowY + 10, 9, crop.fruit);
      text(crop.name, x + 54, rowY + 17, 17, PALETTE.text, 'left');
      text('× ' + state.harvest[key], x + w - 52, rowY + 17, 17, PALETTE.text, 'left');
      const fav = SEASONS[state.season].favorite === key;
      if (fav) text('★ favourite', x + 150, rowY + 17, 12, '#b25f0e', 'left');
    }
    y += 3 * 34 + 22;
    text('Watering can', x + 16, y + 22, 19, PALETTE.title, 'left');
    y += 40;
    context.fillStyle = '#d8cba6';
    context.fillRect(x + 16, y, w - 32, 18);
    context.fillStyle = PALETTE.water;
    context.fillRect(x + 16, y, (w - 32) * (state.water / 100), 18);
    text(Math.round(state.water) + ' / 100', x + w / 2, y + 14, 13, '#12324a', 'center');
    y += 34;
    text('Stand in the pond to refill.', x + 16, y + 14, 13, PALETTE.muted, 'left');
    y += 26;
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(x + 16, y);
    context.lineTo(x + w - 16, y);
    context.stroke();
    y += 12;
    text('Click a plot to plant, water', x + 16, y + 12, 14, PALETTE.muted, 'left');
    text('or harvest. Pull weeds for +2.', x + 16, y + 30, 14, PALETTE.muted, 'left');
    text('Move: WASD / arrows · P: pause', x + 16, y + 48, 14, PALETTE.muted, 'left');
  }

  function drawGarden(state, hoverIndex) {
    // Grass, with a mown stripe pattern, then the beds, pond and gardener.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, TOPBAR.h, FIELD.width, FIELD.height - TOPBAR.h);
    context.fillStyle = PALETTE.grassDark;
    for (let stripe = 0; stripe < 6; stripe += 1) {
      if (stripe % 2 === 0) context.fillRect(0, TOPBAR.h + stripe * 102, FIELD.width, 51);
    }
    for (let index = 0; index < state.plots.length; index += 1) {
      drawPlot(state.plots[index], index, hoverIndex);
    }
    drawPond();
    drawGardener(state);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 30, 16, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.title, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 22, '#b25f0e', 'center');
  }

  const TITLE_LINES = [
    'Plant seeds, keep the soil damp, harvest at the peak.',
    'Tomatoes are quick, carrots pay more, pumpkins pay most —',
    'and each season doubles the points of its favourite crop.',
    'Click a plot to plant, water or harvest. Pull the weeds.',
    'Your watering can refills at the pond. One year: 20 days.',
    '',
  ];
  const PAUSED_LINES = ['The garden will wait for you.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the garden, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, hoverIndex) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    drawGarden(state, screen === SCREEN_PLAY ? hoverIndex : -1);
    drawSidebar(state);
    drawTopbar(state, best);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('🌻 Harvest Days', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = 'Harvested ' + state.harvested + ' crops · ' + state.weedsPulled + ' weeds pulled';
      OVER_LINES[2] = 'Tomatoes ' + state.harvest.tomato + ' · Carrots ' + state.harvest.carrot + ' · Pumpkins ' + state.harvest.pumpkin;
      OVER_LINES[3] = bestLabel(best);
      drawPanel('The year is done', OVER_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
