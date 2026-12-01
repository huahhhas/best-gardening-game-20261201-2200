// Sprout & Season: boot and the one loop.
// Input is read every frame, clicks act at once, and the renderer paints what
// is there. The game moves between three screens: title, play and season over.
//
// ?seed=N fixes the weather. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './audio.js';
import { createWorld, TOOL_HARVEST, TOOL_WATER, cropById } from './world.js';
import { ACTION_END_DAY, ACTION_MUTE, ACTION_REFILL, ACTION_SELL, ACTION_START, createInput } from './input.js';
import { createRenderer, plotRect, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();
const floats = [];

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function addFloat(x, y, text, color) {
  floats.push({ x, y, text, color, life: 1 });
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.pointer, scene.floats, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  canvas.style.cursor = 'default';

  function announce(message) {
    status.textContent = message;
  }

  function startSeason() {
    world.reset();
    floats.length = 0;
    screen = SCREEN_PLAY;
    canvas.style.cursor = 'none';
    announce('Playing Sprout & Season. Plant seeds, water them, harvest at the festival.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    canvas.style.cursor = 'default';
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`Season over. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  /** What one click on a garden plot does with the tool in hand. */
  function actOnPlot(col, row) {
    const { state } = world;
    const plot = world.plotAt(col, row);
    const rect = plotRect(col, row);
    const centre = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    if (state.tool === TOOL_WATER) {
      if (world.water(col, row)) {
        sound.water();
        addFloat(centre.x, centre.y - 20, '💧', '#4fc3f7');
      } else sound.error();
      return;
    }
    if (state.tool === TOOL_HARVEST) {
      if (world.harvest(col, row)) {
        sound.harvest();
        addFloat(centre.x, centre.y - 20, '+1 🧺', '#ffb300');
      } else if (plot.crop === null) {
        state.message = 'Nothing to pick there — plant a seed first.';
        sound.error();
      } else {
        state.message = `The ${cropById(plot.crop).name} is not ripe yet — keep watering!`;
        sound.error();
      }
      return;
    }
    // A seed is in hand: plant it.
    if (world.plant(col, row)) {
      sound.plant();
      addFloat(centre.x, centre.y - 20, '🌱 planted', '#a5dd85');
    } else sound.error();
  }

  function handleClick(point) {
    const { state } = world;
    const regions = renderer.regionsFor();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startSeason();
      return;
    }
    for (const shop of regions.shop) {
      if (renderer.inside(point, shop)) {
        if (world.buySeed(shop.id)) sound.coin();
        else sound.error();
        return;
      }
    }
    if (renderer.inside(point, regions.well)) {
      if (world.refillCan()) sound.water();
      else sound.error();
      return;
    }
    if (renderer.inside(point, regions.endDay)) {
      if (world.endDay()) {
        sound.day();
        if (world.state.seasonOver) endSeason();
        else if (world.state.festival) sound.festival();
      }
      return;
    }
    if (renderer.inside(point, regions.sell)) {
      if (world.sellBasket() > 0) sound.coin();
      else sound.error();
      return;
    }
    const plot = renderer.plotAtPoint(point.x, point.y);
    if (plot !== null) {
      // A ripe crop is picked with one click whatever the tool is.
      if (world.isReady(world.plotAt(plot.col, plot.row)) && state.tool !== TOOL_WATER) {
        actOnPlot(plot.col, plot.row);
        return;
      }
      actOnPlot(plot.col, plot.row);
    }
  }

  function handleSelection(selection) {
    if (selection === null) return;
    const { state } = world;
    if (selection.kind === 'seed') {
      state.seed = selection.id;
      state.tool = selection.id;
      state.message = `Holding ${cropById(selection.id).name} seeds — click a bed to plant.`;
    } else if (selection.kind === 'tool') {
      state.tool = selection.id === 'water' ? TOOL_WATER : TOOL_HARVEST;
      state.message = state.tool === TOOL_WATER ? 'Watering can in hand — click a bed to water.' : 'Harvest hands ready — click a ripe crop.';
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      world.state.message = muted ? 'Sound off (M to turn back on).' : 'Sound on.';
    }
    if (actions & ACTION_START && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startSeason();
    const selection = input.takeSelection();
    if (screen === SCREEN_PLAY) handleSelection(selection);
    const click = input.takeClick();
    if (click !== null) handleClick(click);
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_SELL) {
        if (world.sellBasket() > 0) sound.coin();
        else sound.error();
      }
      if (actions & ACTION_REFILL) {
        if (world.refillCan()) sound.water();
        else sound.error();
      }
      if (actions & ACTION_END_DAY) {
        if (world.endDay()) {
          sound.day();
          if (world.state.seasonOver) endSeason();
          else if (world.state.festival) sound.festival();
        }
      }
    }
    for (const float of floats) {
      float.life -= 0.012;
      float.y -= 0.4;
    }
    for (let index = floats.length - 1; index >= 0; index -= 1) {
      if (floats[index].life <= 0) floats.splice(index, 1);
    }
    renderer.draw(world, screen, input.pointer, floats, best);
  }

  announce('Sprout & Season. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
