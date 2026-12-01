// Sprout & Season: the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh garden with a fixed
// seed, so the frame is what a short game really looks like — beds with crops
// at several stages of growth, the watering can in hand, the seed and harvest
// inventory, and the season calendar on screen.

import { CROPS } from './config.js';
import { SCREEN_PLAY } from './render.js';

/** Plant every plot of `rows` with `cropId`, then water each of them. */
function plantRows(world, cropId, rows) {
  for (const row of rows) {
    for (let col = 0; col < 6; col += 1) {
      world.state.seed = cropId;
      world.state.seeds[cropId] = (world.state.seeds[cropId] ?? 0) + 1;
      world.plant(col, row);
      if (world.state.can <= 0) world.refillCan();
      world.water(col, row);
    }
  }
}

/** Water every planted plot that is not soaked yet. */
function waterAll(world) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const plot = world.plotAt(col, row);
      if (plot.crop !== null && plot.moisture < 2) {
        if (world.state.can <= 0) world.refillCan();
        world.water(col, row);
      }
    }
  }
}

/** Harvest every ripe crop, then sell the basket. */
function harvestAll(world) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      if (world.isReady(world.plotAt(col, row))) world.harvest(col, row);
    }
  }
}

/**
 * Set `world` to the named scene and return the screen to draw, the pointer
 * to show (the watering can in hand over a bed) and a float to draw.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    // Day 7: staggered planting, so beds show seeds, sprouts, growing and
    // ready crops side by side, with a basket already half full.
    plantRows(world, 'radish', [0]);
    plantRows(world, 'lettuce', [1]);
    plantRows(world, 'carrot', [2]);
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    harvestAll(world);
    plantRows(world, 'tomato', [3]);
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    harvestAll(world);
    plantRows(world, 'pumpkin', [0]);
    plantRows(world, 'moonmelon', [1]);
    waterAll(world);
    // Three more days, so the slow crops are in leaf and the tomatoes ripen.
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    world.endDay();
    waterAll(world);
    world.refillCan();
    state.tool = 'water';
    state.message = 'Day 10 — the garden is in full leaf. Water the thirsty beds!';
    return {
      screen: SCREEN_PLAY,
      pointer: { x: 300, y: 260, inside: true },
      floats: [{ x: 300, y: 230, text: '+water', life: 1, color: '#4fc3f7' }],
    };
  }
  if (name === 'end') {
    // Day 13, the eve of the Harvest Festival: pumpkins and moonmelons ripe,
    // a full basket, festival prices tomorrow.
    plantRows(world, 'pumpkin', [0, 1]);
    plantRows(world, 'moonmelon', [2, 3]);
    for (let day = 0; day < 12; day += 1) {
      world.endDay();
      waterAll(world);
    }
    // Pick the pumpkins into the basket, leave the moonmelons ripe on the
    // beds for the festival, and sow quick radishes in the freed rows.
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        if (world.isReady(world.plotAt(col, row))) world.harvest(col, row);
      }
    }
    plantRows(world, 'radish', [0, 1]);
    waterAll(world);
    world.refillCan();
    state.tool = 'harvest';
    state.message = 'Day 13 — festival eve! Pick the ripe moonmelons for tomorrow.';
    return {
      screen: SCREEN_PLAY,
      pointer: { x: 560, y: 350, inside: true },
      floats: [{ x: 560, y: 320, text: 'Moonmelon ready!', life: 1, color: '#fff59d' }],
    };
  }
  // start: day 2, first sprouts pushing up after a watered first day.
  plantRows(world, 'radish', [0, 1]);
  plantRows(world, 'lettuce', [2]);
  plantRows(world, 'carrot', [3]);
  world.endDay();
  waterAll(world);
  world.refillCan();
  state.tool = 'water';
  state.message = 'Day 2 — your first sprouts! Keep the soil wet and they will grow.';
  return {
    screen: SCREEN_PLAY,
    pointer: { x: 170, y: 220, inside: true },
    floats: [{ x: 170, y: 190, text: '+sprout', life: 1, color: '#a5dd85' }],
  };
}
