// Sprout & Season: everything the player sees, painted on one canvas.
// The top bar, the season calendar, the beds with crops at each growth stage,
// the well, the seed shop and harvest basket, and the watering can in hand.

import { CALENDAR, CAN_CAPACITY, CROPS, FESTIVAL_DAY, GARDEN, GRID_COLS, GRID_ROWS, PANEL, SEASON_DAYS, SEASON_NAME, VIEW_HEIGHT, VIEW_WIDTH, WEATHERS } from './config.js';
import { cropById, TOOL_HARVEST, TOOL_WATER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Plot rectangle for column `col`, row `row`. */
export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gap),
    width: GARDEN.plotW,
    height: GARDEN.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const rect = plotRect(col, row);
      if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
        return { col, row };
      }
    }
  }
  return null;
}

/** Clickable regions the main loop tests: shop rows, well, and buttons. */
export function regionsFor() {
  const regions = { shop: [], well: null, endDay: null, sell: null };
  const shopTop = 162;
  CROPS.forEach((crop, index) => {
    regions.shop.push({ id: crop.id, x: PANEL.x + 8, y: shopTop + index * 46, width: PANEL.width - 16, height: 42 });
  });
  regions.well = { x: 28, y: 592, width: 320, height: 62 };
  regions.endDay = { x: PANEL.x + 8, y: 578, width: PANEL.width - 16, height: 40 };
  regions.sell = { x: PANEL.x + 8, y: 624, width: PANEL.width - 16, height: 32 };
  return regions;
}

function inside(point, rect) {
  return rect !== null && point.x >= rect.x && point.x <= rect.x + rect.width
    && point.y >= rect.y && point.y <= rect.y + rect.height;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at growth stage 0-4, centred at (x, y) with height `h`. */
export function drawCrop(ctx, crop, stage, wilted, x, y, h) {
  const leaf = wilted ? '#8a9a6b' : crop.leaf;
  const droop = wilted ? 0.9 : 0;
  if (stage === 0) {
    ctx.fillStyle = '#5d4037';
    for (const offset of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(x + offset, y + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const scale = stage === 1 ? 0.45 : stage === 2 ? 0.7 : 1;
  const stemH = h * 0.55 * scale;
  ctx.strokeStyle = wilted ? '#7a6a4f' : '#2e7d32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  ctx.quadraticCurveTo(x + droop * 12, y - stemH / 2, x + droop * 16, y + 10 - stemH);
  ctx.stroke();
  drawLeaf(ctx, x - 8, y - stemH * 0.45, 22 * scale, -0.9 + droop, leaf);
  drawLeaf(ctx, x + 8, y - stemH * 0.6, 22 * scale, 0.9 - droop, leaf);
  if (stage >= 2) drawLeaf(ctx, x, y - stemH * 0.3, 20 * scale, -0.2 + droop, leaf);
  if (stage >= 3) {
    const fruitR = stage === 4 ? 13 : 8;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + droop * 16, y + 4 - stemH, fruitR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x + droop * 16 - 4, y - stemH - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + droop * 16 - 16, y + 8 - stemH, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff59d';
    for (const [sx, sy] of [[-26, -34], [24, -40], [28, -8]]) {
      ctx.font = '13px sans-serif';
      ctx.fillText('✦', x + sx, y + sy);
    }
  }
}

/** The watering can, drawn at (x, y) as the player's hand tool. */
function drawCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#78909c';
  roundRect(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-18, -16, 10, 6);
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(34, -4);
  ctx.stroke();
  ctx.fillStyle = '#90caf9';
  ctx.beginPath();
  ctx.arc(35, -2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2e5339';
  ctx.fillRect(0, 0, VIEW_WIDTH, 58);
  ctx.fillStyle = '#fffde7';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 Sprout & Season', 20, 30);
  ctx.font = '17px sans-serif';
  ctx.textAlign = 'right';
  const weather = WEATHERS[state.weather[state.day - 1]] ?? WEATHERS.sunny;
  ctx.fillText(`🪙 ${state.coins} coins   •   Day ${state.day} / ${SEASON_DAYS} — ${SEASON_NAME}   •   ${weather.icon} ${weather.label}`, VIEW_WIDTH - 20, 30);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, CALENDAR.x - 8, CALENDAR.y - 6, 14 * (CALENDAR.cell + CALENDAR.gap) + 8, CALENDAR.height + 4, 10);
  ctx.fill();
  ctx.fillStyle = '#2e5339';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let day = 1; day <= SEASON_DAYS; day += 1) {
    const x = CALENDAR.x + (day - 1) * (CALENDAR.cell + CALENDAR.gap);
    const current = day === state.day;
    const past = day < state.day;
    ctx.fillStyle = current ? '#ffca28' : past ? '#c8e6c9' : '#ffffff';
    roundRect(ctx, x, CALENDAR.y, CALENDAR.cell, CALENDAR.height - 12, 8);
    ctx.fill();
    if (day === FESTIVAL_DAY) {
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const weather = WEATHERS[state.weather[day - 1]] ?? WEATHERS.sunny;
    ctx.fillStyle = current ? '#4e342e' : '#37474f';
    ctx.font = `${current ? 'bold ' : ''}14px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${day}`, x + CALENDAR.cell / 2, CALENDAR.y + 13);
    ctx.font = '15px sans-serif';
    ctx.fillText(day === FESTIVAL_DAY ? '🎪' : weather.icon, x + CALENDAR.cell / 2, CALENDAR.y + 31);
    ctx.textAlign = 'left';
  }
}

function drawGarden(ctx, world, hoverPlot) {
  const { state } = world;
  ctx.fillStyle = '#7cb342';
  roundRect(ctx, GARDEN.x - 10, GARDEN.y - 10, GRID_COLS * (GARDEN.plotW + GARDEN.gap) + 10, GRID_ROWS * (GARDEN.plotH + GARDEN.gap) + 10, 14);
  ctx.fill();
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const rect = plotRect(col, row);
      const plot = world.plotAt(col, row);
      const hovered = hoverPlot !== null && hoverPlot.col === col && hoverPlot.row === row;
      ctx.fillStyle = plot.moisture === 2 ? '#5d4037' : plot.moisture === 1 ? '#795548' : '#a1887f';
      roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
      ctx.fill();
      if (hovered) {
        ctx.strokeStyle = '#ffeb3b';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (const fy of [rect.y + 30, rect.y + 62, rect.y + 90]) {
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, fy);
        ctx.lineTo(rect.x + rect.width - 10, fy);
        ctx.stroke();
      }
      if (plot.moisture > 0) {
        ctx.fillStyle = '#4fc3f7';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('💧'.repeat(plot.moisture), rect.x + 8, rect.y + 16);
      }
      if (plot.crop !== null) {
        const crop = cropById(plot.crop);
        drawCrop(ctx, crop, world.growthStage(plot), plot.wilted, rect.x + rect.width / 2, rect.y + rect.height - 18, 64);
        ctx.fillStyle = '#fffde7';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        const label = world.isReady(plot) ? 'READY!' : `${crop.name} ${plot.grown}/${crop.days}d`;
        ctx.fillText(label, rect.x + rect.width / 2, rect.y + rect.height - 6);
        ctx.textAlign = 'left';
        if (plot.wilted) {
          ctx.fillStyle = '#ff8a65';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText('🥀 wilted', rect.x + 8, rect.y + 16);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed', rect.x + rect.width / 2, rect.y + rect.height / 2 + 5);
        ctx.textAlign = 'left';
      }
    }
  }
}

function drawWell(ctx, state) {
  const regions = regionsFor();
  const rect = regions.well;
  ctx.fillStyle = '#eceff1';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(rect.x + 34, rect.y + 31, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(rect.x + 34, rect.y + 31, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('⛲ Well — refill the can (F)', rect.x + 64, rect.y + 24);
  ctx.font = '14px sans-serif';
  ctx.fillText(`Can: ${'💧'.repeat(state.can)}${'·'.repeat(CAN_CAPACITY - state.can)}  ${state.can}/${CAN_CAPACITY}`, rect.x + 64, rect.y + 46);
}

function drawPanel(ctx, world) {
  const { state } = world;
  const regions = regionsFor();
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.fillStyle = '#2e5339';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('🌾 Seed Shop — click to buy & plant', PANEL.x + 12, PANEL.y + 20);
  CROPS.forEach((crop, index) => {
    const rect = regions.shop[index];
    const selected = state.tool === crop.id;
    ctx.fillStyle = selected ? '#fff9c4' : '#ffffff';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f9a825';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawCrop(ctx, crop, 3, false, rect.x + 26, rect.y + 34, 30);
    ctx.fillStyle = '#37474f';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${index + 1} · ${crop.name}`, rect.x + 52, rect.y + 17);
    ctx.font = '13px sans-serif';
    ctx.fillText(`${crop.days}d · ${crop.cost}🪙 → sells ${crop.sell}🪙`, rect.x + 52, rect.y + 34);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`×${state.seeds[crop.id] ?? 0}`, rect.x + rect.width - 12, rect.y + 24);
    ctx.textAlign = 'left';
  });

  const basketY = PANEL.y + 312;
  ctx.fillStyle = '#2e5339';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('🧺 Harvest Basket', PANEL.x + 12, basketY);
  const count = world.basketCount();
  ctx.font = '14px sans-serif';
  ctx.fillStyle = '#37474f';
  if (count === 0) {
    ctx.fillText('Nothing harvested yet — pick ripe crops!', PANEL.x + 12, basketY + 24);
  } else {
    const parts = CROPS.filter((crop) => (state.basket[crop.id] ?? 0) > 0)
      .map((crop) => `${crop.name} ×${state.basket[crop.id]}`);
    ctx.fillText(parts.join('   '), PANEL.x + 12, basketY + 24);
    const value = CROPS.reduce((sum, crop) => sum + (state.basket[crop.id] ?? 0) * crop.sell * (state.day === FESTIVAL_DAY ? 2 : 1), 0);
    ctx.fillText(`Worth ${value} coins${state.day === FESTIVAL_DAY ? ' — festival prices!' : ' — press S to sell.'}`, PANEL.x + 12, basketY + 46);
  }

  ctx.fillStyle = '#2e5339';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🛠 Tools:  [W] water can   [H] harvest hands', PANEL.x + 12, PANEL.y + 402);
  ctx.fillStyle = state.tool === TOOL_WATER ? '#e3f2fd' : '#ffffff';
  roundRect(ctx, PANEL.x + 12, PANEL.y + 414, 120, 30, 8);
  ctx.fill();
  drawCan(ctx, PANEL.x + 34, PANEL.y + 429, 0.7);
  ctx.fillStyle = '#37474f';
  ctx.font = '13px sans-serif';
  ctx.fillText('Water', PANEL.x + 56, PANEL.y + 429);
  ctx.fillStyle = state.tool === TOOL_HARVEST ? '#e3f2fd' : '#ffffff';
  roundRect(ctx, PANEL.x + 142, PANEL.y + 414, 120, 30, 8);
  ctx.fill();
  ctx.fillText('🖐 Harvest', PANEL.x + 156, PANEL.y + 429);

  const endDay = regions.endDay;
  ctx.fillStyle = state.seasonOver ? '#b0bec5' : '#43a047';
  roundRect(ctx, endDay.x, endDay.y, endDay.width, endDay.height, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.seasonOver ? 'Season over' : '☀ End Day  (Space)', endDay.x + endDay.width / 2, endDay.y + 26);
  const sell = regions.sell;
  ctx.fillStyle = count === 0 ? '#b0bec5' : '#fb8c00';
  roundRect(ctx, sell.x, sell.y, sell.width, sell.height, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Sell basket  (S)', sell.x + sell.width / 2, sell.y + 22);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, state) {
  ctx.fillStyle = '#2e5339';
  ctx.fillRect(0, VIEW_HEIGHT - 46, VIEW_WIDTH, 46);
  ctx.fillStyle = '#fffde7';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, 20, VIEW_HEIGHT - 23);
  ctx.textAlign = 'right';
  ctx.font = '14px sans-serif';
  ctx.fillText(state.seasonOver ? '' : 'Click a bed to plant / water / harvest  •  1-6 seeds  •  W water  •  H harvest  •  F refill  •  M mute', VIEW_WIDTH - 20, VIEW_HEIGHT - 23);
  ctx.textAlign = 'left';
}

function drawHandTool(ctx, world, pointer) {
  if (!pointer.inside) return;
  const { state } = world;
  if (state.tool === TOOL_WATER) {
    drawCan(ctx, pointer.x + 6, pointer.y - 6, 1);
    ctx.fillStyle = '#4fc3f7';
    ctx.font = '13px sans-serif';
    ctx.fillText(`💧 ${state.can}/${CAN_CAPACITY}`, pointer.x + 22, pointer.y + 22);
  } else if (state.tool === TOOL_HARVEST) {
    ctx.font = '26px sans-serif';
    ctx.fillText('🖐', pointer.x - 12, pointer.y + 8);
  } else {
    const crop = cropById(state.tool);
    if (crop !== undefined) {
      ctx.fillStyle = '#d7ccc8';
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌱', pointer.x, pointer.y + 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#37474f';
      ctx.font = '13px sans-serif';
      ctx.fillText(`${crop.name} ×${state.seeds[crop.id] ?? 0}`, pointer.x + 16, pointer.y + 4);
    }
  }
}

function drawFloats(ctx, floats) {
  ctx.textAlign = 'center';
  for (const float of floats) {
    ctx.globalAlpha = Math.max(0, float.life);
    ctx.font = 'bold 16px sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 4;
    ctx.strokeText(float.text, float.x, float.y);
    ctx.fillStyle = float.color;
    ctx.fillText(float.text, float.x, float.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(27, 60, 35, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#fffde7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('🌱 Sprout & Season', VIEW_WIDTH / 2, 190);
  ctx.font = '22px sans-serif';
  ctx.fillText('A pocket garden in one Spring — 14 days, 6 crops, one watering can.', VIEW_WIDTH / 2, 240);
  ctx.font = '18px sans-serif';
  ctx.fillText('Plant fast radishes for quick coins, or gamble on slow pumpkins and moonmelons', VIEW_WIDTH / 2, 300);
  ctx.fillText('for the Harvest Festival on day 14, when every sale pays double.', VIEW_WIDTH / 2, 328);
  ctx.fillText('Keep the soil wet or crops stall — rain waters the beds for free.', VIEW_WIDTH / 2, 356);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffca28';
  ctx.fillText('Click or press Enter to start digging', VIEW_WIDTH / 2, 440);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#fffde7';
  ctx.fillText('Mouse + keyboard:  1–6 pick seeds · W water · H harvest · F refill · Space end day · S sell', VIEW_WIDTH / 2, 490);
  ctx.textAlign = 'left';
}

function drawSeasonOver(ctx, state) {
  ctx.fillStyle = 'rgba(27, 60, 35, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#fffde7';
  ctx.textAlign = 'center';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('🎪 Season Complete!', VIEW_WIDTH / 2, 220);
  ctx.font = '24px sans-serif';
  ctx.fillText(`You earned ${state.earned} coins over ${SEASON_DAYS} days of Spring.`, VIEW_WIDTH / 2, 290);
  ctx.fillText(`Coins in hand: ${state.coins}  •  Harvest sold: ${state.earned} coins`, VIEW_WIDTH / 2, 330);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffca28';
  ctx.fillText('Press Enter to plant a new season', VIEW_WIDTH / 2, 420);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(world, screen, pointer, floats, best) {
    const { state } = world;
    const weather = WEATHERS[state.weather[state.day - 1]] ?? WEATHERS.sunny;
    ctx.fillStyle = weather.sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Rolling hills behind the garden.
    ctx.fillStyle = '#8bc34a';
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(320, 580, 640, 630);
    ctx.quadraticCurveTo(960, 680, VIEW_WIDTH, 620);
    ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();
    if (state.weather[state.day - 1] === 'rain') {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      for (let index = 0; index < 24; index += 1) {
        const x = (index * 53 + 40) % VIEW_WIDTH;
        const y = (index * 31 + 90) % 560;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 14);
        ctx.stroke();
      }
    }

    drawTopBar(ctx, state);
    drawCalendar(ctx, state);
    const hoverPlot = pointer.inside ? plotAtPoint(pointer.x, pointer.y) : null;
    drawGarden(ctx, world, hoverPlot);
    drawWell(ctx, state);
    drawPanel(ctx, world);
    drawMessage(ctx, state);
    drawFloats(ctx, floats);
    if (screen === SCREEN_PLAY) drawHandTool(ctx, world, pointer);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    if (screen === SCREEN_OVER) drawSeasonOver(ctx, state);
    if (best > 0 && screen !== SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Best season: ${best} coins`, VIEW_WIDTH - 20, VIEW_HEIGHT - 56);
      ctx.textAlign = 'left';
    }
  }

  return { draw, plotAtPoint, regionsFor, inside };
}
