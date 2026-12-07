// Fog Harbor Lighthouse （雾港灯塔） — a one-room point and click game.
// A lighthouse keeper's lamp room at dusk. The lamp is out, fog is rolling in and the
// ship Guiyan is due tonight. Find oil and matches, light the lamp, ring the fog bell.
// All art is painted on canvas at run time: no image, sound or font files, no network.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Fixed update step (seconds) so a play-through is deterministic for screenshots.
export const STEP = 1 / 60;

// The room, in logical pixels.
export const FLOOR_Y = 540;
export const WINDOW = { x: 60, y: 30, w: 1160, h: 470 };
export const LAMP = { x: 640, y: 170, r: 92 };
export const KEEPER = { x: 300, y: FLOOR_Y, w: 150, h: 210 };
export const SHELF = { x: 1010, y: 400, w: 150, h: 26 };
export const OIL_CAN = { x: 1065, y: 352, w: 84, h: 52 };
export const DRAWER = { x: 1010, y: 470, w: 170, h: 70 };
export const BELL_ROPE = { x: 1150, y: 60, w: 26, h: 260 };
export const CAT = { x: 1095, y: 462, w: 64, h: 26 };
export const DIALOGUE = { x: 60, y: 556, w: 1160, h: 92 };
export const INVENTORY = { x: 60, y: 656, w: 1160, h: 56 };

// Hotspots the player can click, in the order their labels are drawn.
export const HOTSPOTS = [
  { id: 'lamp', label: '油灯', hint: '点亮油灯', x: LAMP.x - LAMP.r, y: LAMP.y - LAMP.r, w: LAMP.r * 2, h: LAMP.r * 2 },
  { id: 'oil', label: '煤油壶', hint: '拿起煤油壶', x: OIL_CAN.x - 10, y: OIL_CAN.y - 14, w: OIL_CAN.w + 20, h: OIL_CAN.h + 14 },
  { id: 'drawer', label: '抽屉', hint: '打开抽屉', x: DRAWER.x - 6, y: DRAWER.y - 6, w: DRAWER.w + 12, h: DRAWER.h + 12 },
  { id: 'bell', label: '雾钟绳', hint: '拉响雾钟', x: BELL_ROPE.x - 16, y: BELL_ROPE.y, w: BELL_ROPE.w + 32, h: BELL_ROPE.h },
  { id: 'keeper', label: '守塔人老周', hint: '和老周说话', x: KEEPER.x - 75, y: KEEPER.y - KEEPER.h, w: KEEPER.w, h: KEEPER.h },
  { id: 'cat', label: '阿橘', hint: '摸摸阿橘', x: CAT.x - 14, y: CAT.y - 22, w: CAT.w + 28, h: CAT.h + 30 },
];

// The two inventory objects. Both must be found before the lamp can be lit.
export const ITEMS = [
  { id: 'oil', name: '煤油壶', verb: '一壶灯油' },
  { id: 'matches', name: '火柴', verb: '一盒火柴' },
];

// How long the end banner waits before it counts the run finished (seconds).
export const END_DELAY = 1.2;

// Palette: dusk sea against warm lamp light.
export const COLORS = {
  wall: '#1d2b33',
  wallDark: '#142025',
  floor: '#2c2118',
  floorLine: '#4a3626',
  skyTop: '#2c3e63',
  skyMid: '#7a6a8c',
  skyLow: '#e08a4e',
  sea: '#274b5c',
  seaDark: '#1b3542',
  fog: 'rgba(214, 222, 226, 0.55)',
  lampBrass: '#b98a3e',
  lampGlass: '#ffe9b0',
  lampGlow: 'rgba(255, 196, 90, 0.85)',
  beam: 'rgba(255, 214, 120, 0.20)',
  keeperCoat: '#33506b',
  keeperSkin: '#e8b98d',
  keeperBeard: '#e8e4da',
  keeperCap: '#22303a',
  wood: '#6b4a2f',
  woodDark: '#4e3421',
  paper: '#f2e7c9',
  ink: '#2b2620',
  accent: '#e8b34b',
  good: '#7fc97f',
};
