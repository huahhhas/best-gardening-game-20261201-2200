// Sprout & Season: tuning, crop catalogue and layout.
// One clear job: every number the rest of the game reads lives here.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const SEASON_DAYS = 14;
export const SEASON_NAME = 'Spring';
export const FESTIVAL_DAY = 14;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const CAN_CAPACITY = 8;
export const START_COINS = 40;

/** The garden: x/y of the plot grid and each plot's size. */
export const GARDEN = { x: 28, y: 132, plotW: 128, plotH: 104, gap: 10, rows: GRID_ROWS, cols: GRID_COLS };
/** The right-hand panel holding the shop, basket and day controls. */
export const PANEL = { x: 896, y: 132, width: 356, height: 524 };
/** The season calendar strip across the top of the screen. */
export const CALENDAR = { x: 28, y: 66, cell: 60, gap: 6, height: 52 };

export const BEST_KEY = 'sprout-and-season-best';

/**
 * The six crops. The choice the season asks for: radish pays fast and small,
 * pumpkin pays slow and big, and moonmelon only pays off if it is ready for
 * the Harvest Festival on day 14, when every sale is doubled.
 */
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 2, cost: 3, sell: 8, leaf: '#3f9e4d', fruit: '#e2546e', sprout: '#7ed07a' },
  { id: 'lettuce', name: 'Lettuce', days: 3, cost: 4, sell: 12, leaf: '#5cb85c', fruit: '#8fd14f', sprout: '#a5dd85' },
  { id: 'carrot', name: 'Carrot', days: 4, cost: 5, sell: 17, leaf: '#2e8b57', fruit: '#ff8c42', sprout: '#7ed07a' },
  { id: 'tomato', name: 'Tomato', days: 5, cost: 8, sell: 27, leaf: '#2f7d32', fruit: '#e53935', sprout: '#66bb6a' },
  { id: 'pumpkin', name: 'Pumpkin', days: 6, cost: 10, sell: 40, leaf: '#33691e', fruit: '#fb8c00', sprout: '#9ccc65' },
  { id: 'moonmelon', name: 'Moonmelon', days: 7, cost: 15, sell: 62, leaf: '#1b5e20', fruit: '#7e57c2', sprout: '#b39ddb' },
];

export const WEATHERS = {
  sunny: { label: 'Sunny', icon: '☀', sky: '#bfe8ff' },
  cloudy: { label: 'Cloudy', icon: '☁', sky: '#cfe0ea' },
  rain: { label: 'Rain', icon: '🌧', sky: '#a8c6d8' },
};
