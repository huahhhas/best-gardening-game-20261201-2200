// Sprout & Season: the garden's rules and state.
// A plot holds a crop (or nothing), its grown days and its soil moisture.
// Moisture carries between days, rain waters everything for free, and a crop
// only grows on a day its soil was wet. Planting, watering and harvesting
// answer at once; ending the day grows the garden and rolls tomorrow.

import { CAN_CAPACITY, CROPS, FESTIVAL_DAY, GRID_COLS, GRID_ROWS, SEASON_DAYS, START_COINS } from './config.js';

export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id);
}

function emptyPlot() {
  return { crop: null, grown: 0, moisture: 0, dryDays: 0, wilted: false, justWatered: 0 };
}

function rollWeather(random) {
  const roll = random.next();
  if (roll < 0.16) return 'rain';
  if (roll < 0.38) return 'cloudy';
  return 'sunny';
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      day: 1,
      coins: START_COINS,
      earned: 0,
      can: CAN_CAPACITY,
      tool: TOOL_WATER,
      seed: 'radish',
      seeds: { radish: 3, lettuce: 2, carrot: 1, tomato: 0, pumpkin: 0, moonmelon: 0 },
      basket: { radish: 0, lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0, moonmelon: 0 },
      basketWilted: { radish: 0, lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0, moonmelon: 0 },
      plots: Array.from({ length: GRID_COLS * GRID_ROWS }, emptyPlot),
      weather: [],
      message: 'Welcome to Sprout & Season! Pick a seed, plant it, water it.',
      seasonOver: false,
      festival: false,
    };
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    state.weather = Array.from({ length: SEASON_DAYS }, () => rollWeather(random));
  }

  function plotAt(col, row) {
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
    return state.plots[row * GRID_COLS + col];
  }

  function growthStage(plot) {
    if (plot.crop === null) return -1;
    const crop = cropById(plot.crop);
    if (plot.grown >= crop.days) return 4;
    return Math.min(3, Math.floor((plot.grown / crop.days) * 4));
  }

  function isReady(plot) {
    return plot.crop !== null && plot.grown >= cropById(plot.crop).days;
  }

  /** Plant the selected seed on an empty plot. Returns true when it took. */
  function plant(col, row) {
    const plot = plotAt(col, row);
    if (plot === null || plot.crop !== null) return false;
    if ((state.seeds[state.seed] ?? 0) <= 0) {
      state.message = `No ${cropById(state.seed).name} seeds left — buy more in the shop.`;
      return false;
    }
    state.seeds[state.seed] -= 1;
    plot.crop = state.seed;
    plot.grown = 0;
    plot.dryDays = 0;
    plot.wilted = false;
    state.message = `Planted ${cropById(state.seed).name}. Water it so it grows!`;
    return true;
  }

  /** Water a plot: soil soaks to full, the can loses one unit. */
  function water(col, row) {
    const plot = plotAt(col, row);
    if (plot === null) return false;
    if (state.can <= 0) {
      state.message = 'The can is empty — refill it at the well (F).';
      return false;
    }
    if (plot.moisture >= 2 && plot.crop === null) {
      state.message = 'That soil is already soaked.';
      return false;
    }
    state.can -= 1;
    plot.moisture = 2;
    plot.justWatered = 1;
    state.message = plot.crop === null ? 'Soil watered and ready for seed.' : `Watered the ${cropById(plot.crop).name}.`;
    return true;
  }

  /** Pick a ripe crop into the harvest basket. */
  function harvest(col, row) {
    const plot = plotAt(col, row);
    if (plot === null || !isReady(plot)) return false;
    const crop = cropById(plot.crop);
    state.basket[plot.crop] += 1;
    if (plot.wilted) state.basketWilted[plot.crop] += 1;
    state.message = plot.wilted
      ? `Harvested a wilted ${crop.name} — worth half at market.`
      : `Harvested a ${crop.name}! It is in your basket.`;
    plot.crop = null;
    plot.grown = 0;
    plot.dryDays = 0;
    plot.wilted = false;
    plot.moisture = 1;
    return true;
  }

  /** Sell everything in the basket. Festival day doubles every price. */
  function sellBasket() {
    let total = 0;
    let count = 0;
    for (const crop of CROPS) {
      const amount = state.basket[crop.id] ?? 0;
      if (amount === 0) continue;
      const wilted = state.basketWilted[crop.id] ?? 0;
      const fresh = amount - wilted;
      const price = crop.sell * (state.day === FESTIVAL_DAY ? 2 : 1);
      total += fresh * price + wilted * Math.ceil(price / 2);
      count += amount;
      state.basket[crop.id] = 0;
      state.basketWilted[crop.id] = 0;
    }
    if (count === 0) {
      state.message = 'Your basket is empty — harvest something first.';
      return 0;
    }
    state.coins += total;
    state.earned += total;
    state.message = state.day === FESTIVAL_DAY
      ? `Festival prices! Sold ${count} crops for ${total} coins!`
      : `Sold ${count} crops for ${total} coins.`;
    return total;
  }

  /** Buy one seed of `cropId` when the coins cover it. */
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (crop === undefined) return false;
    if (state.coins < crop.cost) {
      state.message = `Not enough coins for ${crop.name} seeds (${crop.cost} coins).`;
      return false;
    }
    state.coins -= crop.cost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    state.seed = cropId;
    state.tool = cropId;
    state.message = `Bought ${crop.name} seeds. Click a plot to plant.`;
    return true;
  }

  function refillCan() {
    if (state.can >= CAN_CAPACITY) {
      state.message = 'The can is already full.';
      return false;
    }
    state.can = CAN_CAPACITY;
    state.message = 'Can refilled at the well — 8 splashes ready.';
    return true;
  }

  function basketCount() {
    return CROPS.reduce((sum, crop) => sum + (state.basket[crop.id] ?? 0), 0);
  }

  function readyCount() {
    return state.plots.filter(isReady).length;
  }

  /** End the day: rain soaks the beds, wet crops grow, soil dries one step. */
  function endDay() {
    if (state.seasonOver) return false;
    const weather = state.weather[state.day - 1];
    for (const plot of state.plots) {
      if (weather === 'rain') plot.moisture = 2;
      if (plot.crop !== null) {
        if (plot.moisture > 0) {
          plot.grown += 1;
          plot.dryDays = 0;
        } else {
          plot.dryDays += 1;
          if (plot.dryDays >= 2) plot.wilted = true;
        }
      }
      if (weather !== 'rain') plot.moisture = Math.max(0, plot.moisture - 1);
      plot.justWatered = 0;
    }
    state.day += 1;
    if (state.day > SEASON_DAYS) {
      state.seasonOver = true;
      state.festival = false;
      state.message = `Season over! You earned ${state.earned} coins.`;
      return true;
    }
    state.festival = state.day === FESTIVAL_DAY;
    const next = state.weather[state.day - 1];
    state.message = next === 'rain'
      ? `Day ${state.day}: rain is coming — the beds water themselves!`
      : `Day ${state.day} of ${SEASON_DAYS}. ${state.festival ? 'Harvest Festival today — prices doubled!' : 'The garden grew overnight.'}`;
    return true;
  }

  reset();
  return {
    state,
    reset,
    plotAt,
    growthStage,
    isReady,
    plant,
    water,
    harvest,
    sellBasket,
    buySeed,
    refillCan,
    basketCount,
    readyCount,
    endDay,
  };
}
