// Everything the player sees, painted on one canvas at run time.
// The frame must read at a glance when shrunk: a painted scene with a character,
// hotspots that look usable, a dialogue line, and an inventory strip with two objects.
import {
  BELL_ROPE, CAT, COLORS, DIALOGUE, DRAWER, FLOOR_Y, HOTSPOTS, INVENTORY,
  KEEPER, LAMP, OIL_CAN, SHELF, VIEW_H, VIEW_W, WINDOW,
} from './config.js';
import { inventoryItems, lineSpeaker } from './dialogue.js';
import { drawSmoke, drawStars } from './ambient.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.font = `${weight} ${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The dusk sky, the sea and the fog outside the lamp-room window. */
function drawWindowView(ctx, state, t) {
  const sky = ctx.createLinearGradient(0, WINDOW.y, 0, WINDOW.y + WINDOW.h);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);

  // Low sun, sinking into the fog.
  const sun = ctx.createRadialGradient(880, 430, 8, 880, 430, 130);
  sun.addColorStop(0, 'rgba(255, 214, 140, 0.95)');
  sun.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);

  // The night's first stars, out before the sun is fully gone.
  if (state.stars) drawStars(ctx, state.stars, t);

  // Star glints on the water: the brighter the star, the steadier its reflection.
  if (state.stars) {
    ctx.fillStyle = '#e8ecf4';
    for (const star of state.stars) {
      const glint = 0.5 + 0.5 * Math.sin(t * star.speed + star.phase + 1.1);
      ctx.globalAlpha = 0.28 * glint;
      ctx.fillRect(star.x + Math.sin(star.phase) * 14, 404 + (star.phase % 1) * 60, 3, 2);
    }
    ctx.globalAlpha = 1;
  }

  // The sea, with slow wave lines.
  ctx.fillStyle = COLORS.sea;
  ctx.fillRect(WINDOW.x, 400, WINDOW.w, 100);
  ctx.strokeStyle = COLORS.seaDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 415 + i * 16;
    ctx.beginPath();
    for (let x = WINDOW.x; x <= WINDOW.x + WINDOW.w; x += 40) {
      const yy = y + Math.sin(x / 90 + t * 0.6 + i) * 3;
      if (x === WINDOW.x) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // The ship Guiyan: a ghost in the fog until the lamp is lit, then clear — and once
  // the bell is answered it turns toward the harbour and closes in as the run ends.
  const approach = state.bellAnswered ? Math.min(state.endTimer * 55, 150) : 0;
  const shipX = 930 - approach;
  const shipAlpha = state.lampLit ? 1 : 0.35;
  ctx.save();
  ctx.globalAlpha = shipAlpha;
  ctx.fillStyle = '#101c26';
  ctx.beginPath();
  ctx.moveTo(shipX - 70, 452);
  ctx.lineTo(shipX + 70, 452);
  ctx.lineTo(shipX + 52, 478);
  ctx.lineTo(shipX - 52, 478);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 8, 408, 10, 46);
  ctx.fillRect(shipX + 18, 424, 8, 30);
  if (state.lampLit) {
    ctx.fillStyle = '#ffd678';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(shipX - 52 + i * 26, 458, 10, 8);
  }
  // Wake foam behind a moving ship: two fading dashes trailing its stern.
  if (approach > 4) {
    ctx.fillStyle = 'rgba(226, 236, 240, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const fade = 0.5 - i * 0.14;
      ctx.globalAlpha = shipAlpha * fade;
      ctx.fillRect(shipX + 74 + i * 26, 462 + Math.sin(i * 2) * 4, 14, 3);
    }
    ctx.globalAlpha = shipAlpha;
  }
  ctx.restore();

  // Fog bands drifting across the glass.
  ctx.fillStyle = COLORS.fog;
  for (let i = 0; i < 3; i += 1) {
    const fy = 330 + i * 42 + Math.sin(t * 0.25 + i * 2) * 6;
    ctx.globalAlpha = 0.35 - i * 0.07;
    ctx.fillRect(WINDOW.x, fy, WINDOW.w, 26);
  }
  ctx.globalAlpha = 1;

  // Distant lightning: a bright wash over the window, timed by the world's schedule.
  const flash = state.flashAlpha ?? 0;
  if (flash > 0) {
    ctx.fillStyle = `rgba(236, 242, 250, ${flash * 0.4})`;
    ctx.fillRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
    // The flash's rain: brief streaks across the glass while the sky is lit.
    ctx.strokeStyle = 'rgba(222, 234, 242, 0.6)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 24; i += 1) {
      const rx = WINDOW.x + ((i * 97 + Math.floor(flash * 30)) % WINDOW.w);
      const ry = WINDOW.y + 16 + ((i * 151) % 380);
      ctx.globalAlpha = flash * 0.45;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 4, ry + 16);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // The window frame and the mullions.
  ctx.strokeStyle = '#0e161b';
  ctx.lineWidth = 10;
  ctx.strokeRect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(WINDOW.x + WINDOW.w / 2, WINDOW.y);
  ctx.lineTo(WINDOW.x + WINDOW.w / 2, WINDOW.y + WINDOW.h);
  ctx.moveTo(WINDOW.x, WINDOW.y + 250);
  ctx.lineTo(WINDOW.x + WINDOW.w, WINDOW.y + 250);
  ctx.stroke();
}

/** A wooden sill under the window: the room's depth, in one flat board. */
function drawSill(ctx) {
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(WINDOW.x - 12, WINDOW.y + WINDOW.h, WINDOW.w + 24, 14);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(WINDOW.x - 12, WINDOW.y + WINDOW.h + 14, WINDOW.w + 24, 4);
}
function drawLamp(ctx, state) {
  const { x, y, r } = LAMP;
  if (state.lampLit) {
    // The beam, sweeping out of the window.
    ctx.save();
    ctx.beginPath();
    ctx.rect(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
    ctx.clip();
    const a = state.beamAngle;
    const bx = x + Math.cos(a) * 900;
    const by = y + Math.sin(a) * 300;
    const beam = ctx.createLinearGradient(x, y, bx, by);
    beam.addColorStop(0, COLORS.beam);
    beam.addColorStop(1, 'rgba(255, 214, 120, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y - 18);
    ctx.lineTo(bx, by - 120);
    ctx.lineTo(bx, by + 120);
    ctx.lineTo(x, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const glow = ctx.createRadialGradient(x, y, 10, x, y, r + 90);
    glow.addColorStop(0, COLORS.lampGlow);
    glow.addColorStop(1, 'rgba(255, 196, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r + 90, 0, Math.PI * 2);
    ctx.fill();
  }

  // The brass frame and the Fresnel lens.
  ctx.fillStyle = COLORS.lampBrass;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = state.lampLit ? COLORS.lampGlass : '#5a5148';
  ctx.beginPath();
  ctx.arc(x, y, r - 14, 0, Math.PI * 2);
  ctx.fill();
  // The oil you poured shows as an amber pool in the glass, waiting for its flame.
  if (!state.lampLit && state.hasOil) {
    ctx.fillStyle = 'rgba(214, 150, 60, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r - 18, Math.PI * 0.12, Math.PI * 0.88);
    ctx.fill();
  }
  ctx.strokeStyle = COLORS.lampBrass;
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x, y, r - 34 - i * 16, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.lampBrass;
  ctx.fillRect(x - 10, y + r - 4, 20, 44);
  ctx.fillRect(x - 46, y + r + 34, 92, 12);
  text(ctx, state.lampLit ? '灯亮了' : '灯灭了', x, y + r + 66, 20, '#f2e7c9', 'center');
}

/** The keeper, old Zhou: cap, white beard, blue coat, readable by silhouette. */
function drawKeeper(ctx, state) {
  const { x, y, h } = KEEPER;
  const top = y - h;
  // The keeper breathes: a small, slow rise and fall of the whole figure.
  const bob = Math.sin(state.time * 1.1) * 1.5;
  ctx.save();
  ctx.translate(0, bob);
  // Coat.
  ctx.fillStyle = COLORS.keeperCoat;
  ctx.beginPath();
  ctx.moveTo(x - 52, y);
  ctx.quadraticCurveTo(x - 62, top + 90, x - 38, top + 62);
  ctx.lineTo(x + 38, top + 62);
  ctx.quadraticCurveTo(x + 62, top + 90, x + 52, y);
  ctx.closePath();
  ctx.fill();
  // Arms.
  ctx.strokeStyle = COLORS.keeperCoat;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 36, top + 84);
  ctx.lineTo(x - 58, top + 150);
  ctx.moveTo(x + 36, top + 84);
  ctx.lineTo(x + 56, top + 140);
  ctx.stroke();
  // Head, beard and cap.
  ctx.fillStyle = COLORS.keeperSkin;
  ctx.beginPath();
  ctx.arc(x, top + 36, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.keeperBeard;
  ctx.beginPath();
  ctx.moveTo(x - 26, top + 44);
  ctx.quadraticCurveTo(x, top + 96, x + 26, top + 44);
  ctx.quadraticCurveTo(x, top + 62, x - 26, top + 44);
  ctx.fill();
  ctx.fillStyle = COLORS.keeperCap;
  ctx.beginPath();
  ctx.arc(x, top + 18, 31, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 34, top + 14, 68, 8);
  // Eyes.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(x - 11, top + 32, 3, 0, Math.PI * 2);
  ctx.arc(x + 11, top + 32, 3, 0, Math.PI * 2);
  ctx.fill();
  // A small wave when the lamp is lit.
  if (state.lampLit) {
    ctx.strokeStyle = COLORS.keeperSkin;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x + 36, top + 84);
    ctx.lineTo(x + 78, top + 46);
    ctx.stroke();
  }
  text(ctx, '守塔人老周', x, y + 26, 20, '#f2e7c9', 'center');
  // The pipe, with its smoke: the keeper is off duty until you need him.
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 34, top + 56);
  ctx.lineTo(x + 58, top + 44);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x + 54, top + 34, 12, 12);
  drawSmoke(ctx, state);
  ctx.restore();
}

/** The shelf with the oil can, the drawer with the sleeping cat, the bell rope. */
function drawRoomProps(ctx, state) {
  // Shelf and oil can.
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(SHELF.x, SHELF.y, SHELF.w, SHELF.h);
  if (!state.hasOil) {
    ctx.fillStyle = '#3f6b4f';
    ctx.beginPath();
    ctx.moveTo(OIL_CAN.x, OIL_CAN.y + OIL_CAN.h);
    ctx.lineTo(OIL_CAN.x, OIL_CAN.y + 14);
    ctx.lineTo(OIL_CAN.x + 18, OIL_CAN.y);
    ctx.lineTo(OIL_CAN.x + OIL_CAN.w - 8, OIL_CAN.y);
    ctx.lineTo(OIL_CAN.x + OIL_CAN.w, OIL_CAN.y + 16);
    ctx.lineTo(OIL_CAN.x + OIL_CAN.w, OIL_CAN.y + OIL_CAN.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d8c27a';
    ctx.fillRect(OIL_CAN.x + 30, OIL_CAN.y - 12, 22, 14);
    text(ctx, '煤油壶', OIL_CAN.x + OIL_CAN.w / 2, OIL_CAN.y + OIL_CAN.h + 18, 18, '#f2e7c9', 'center');
  }

  // Drawer cabinet: pulled open once the matches are gone, a dark gap inside.
  const pulled = state.hasMatches;
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(DRAWER.x + (pulled ? 14 : 0), DRAWER.y, DRAWER.w - (pulled ? 14 : 0), DRAWER.h);
  if (pulled) {
    ctx.fillStyle = 'rgba(8, 10, 12, 0.8)';
    ctx.fillRect(DRAWER.x, DRAWER.y + 6, 14, DRAWER.h - 12);
  }
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(DRAWER.x + 8 + (pulled ? 14 : 0), DRAWER.y + 8, DRAWER.w - 16 - (pulled ? 14 : 0), DRAWER.h - 16);
  ctx.fillStyle = '#d8c27a';
  ctx.beginPath();
  ctx.arc(DRAWER.x + DRAWER.w / 2 + (pulled ? 14 : 0), DRAWER.y + DRAWER.h / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '抽屉', DRAWER.x + DRAWER.w / 2 + (pulled ? 14 : 0), DRAWER.y + DRAWER.h + 18, 18, '#f2e7c9', 'center');

  // The cat asleep on the drawer.
  ctx.fillStyle = '#d98a3d';
  ctx.beginPath();
  ctx.ellipse(CAT.x + CAT.w / 2, CAT.y + CAT.h / 2, CAT.w / 2, CAT.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CAT.x + 10, CAT.y + 4, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d98a3d';
  ctx.beginPath();
  ctx.moveTo(CAT.x + 2, CAT.y - 2);
  ctx.lineTo(CAT.x + 6, CAT.y - 14);
  ctx.lineTo(CAT.x + 12, CAT.y - 2);
  ctx.closePath();
  ctx.fill();
  text(ctx, '阿橘', CAT.x + CAT.w / 2, CAT.y - 18, 16, '#f2e7c9', 'center');

  // The fog-bell rope, hanging from the ceiling — swinging while the bell's answer rings.
  const swing = state.bellAnswered && state.endTimer < 3
    ? Math.sin(state.endTimer * 9) * 10 * (1 - state.endTimer / 3)
    : 0;
  ctx.save();
  ctx.translate(BELL_ROPE.x + BELL_ROPE.w / 2, BELL_ROPE.y);
  ctx.rotate((swing * Math.PI) / 180);
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, BELL_ROPE.h - 30);
  ctx.stroke();
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.arc(0, BELL_ROPE.h - 18, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  text(ctx, '雾钟绳', BELL_ROPE.x + BELL_ROPE.w / 2, BELL_ROPE.y + BELL_ROPE.h + 14, 18, '#f2e7c9', 'center');
}

/** Golden rings on the hotspots, with the hovered one's action named and its key shown. */
function drawHotspots(ctx, state) {
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 3);
  for (let index = 0; index < HOTSPOTS.length; index += 1) {
    const h = HOTSPOTS[index];
    // The oil can leaves the shelf once taken; its ring goes with it.
    if (h.id === 'oil' && state.hasOil) continue;
    const hovered = state.hover === h.id;
    ctx.save();
    ctx.strokeStyle = hovered ? '#ffd678' : `rgba(232, 179, 75, ${0.45 + pulse * 0.3})`;
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, h.x, h.y, h.w, h.h, 12);
    ctx.stroke();
    ctx.restore();
    // The key badge: the same number on the keyboard activates this hotspot.
    ctx.fillStyle = 'rgba(20, 28, 34, 0.85)';
    roundRect(ctx, h.x - 4, h.y - 4, 22, 22, 6);
    ctx.fill();
    text(ctx, String(index + 1), h.x + 7, h.y + 7, 14, COLORS.accent, 'center', 'bold');
    if (hovered) {
      const label = h.hint;
      ctx.font = '20px "Microsoft YaHei", "PingFang SC", sans-serif';
      const w = ctx.measureText(label).width + 24;
      const lx = Math.min(Math.max(h.x + h.w / 2 - w / 2, 8), VIEW_W - w - 8);
      const ly = Math.max(h.y - 36, 8);
      ctx.fillStyle = 'rgba(20, 28, 34, 0.92)';
      roundRect(ctx, lx, ly, w, 30, 8);
      ctx.fill();
      text(ctx, label, lx + w / 2, ly + 16, 20, '#ffd678', 'center');
    }
  }
}

/** The idle hint: a slow golden halo on the hotspot the story wants next. */
function drawHintHalo(ctx, state, hintId) {
  if (!hintId) return;
  const h = HOTSPOTS.find((spot) => spot.id === hintId);
  if (!h) return;
  const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.2);
  ctx.save();
  ctx.strokeStyle = `rgba(127, 201, 127, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 3 + pulse * 2;
  ctx.setLineDash([]);
  roundRect(ctx, h.x - 6 - pulse * 4, h.y - 6 - pulse * 4, h.w + 12 + pulse * 8, h.h + 12 + pulse * 8, 16);
  ctx.stroke();
  ctx.restore();
}

/**
 * Achievement toasts: small banners that slide in at the top, linger, and fade.
 * `toasts` is a live list managed by main.js; each item { text, born } uses the run
 * clock, so a screenshot at a staged time shows nothing extra.
 */
function drawToasts(ctx, toasts) {
  const now = performance.now() / 1000;
  for (let i = 0; i < toasts.length; i += 1) {
    const toast = toasts[i];
    const age = now - toast.born;
    if (age > 4) continue;
    const slide = age < 0.25 ? 1 - age / 0.25 : age > 3.5 ? (age - 3.5) / 0.5 : 0;
    const alpha = 1 - slide;
    const w = 320;
    const x0 = (VIEW_W - w) / 2;
    const y0 = 18 + i * 52 - slide * 40;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(16, 24, 30, 0.94)';
    roundRect(ctx, x0, y0, w, 40, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    roundRect(ctx, x0, y0, w, 40, 10);
    ctx.stroke();
    text(ctx, toast.text, VIEW_W / 2, y0 + 20, 19, COLORS.accent, 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}

/** The dialogue box: who is speaking, and the line itself. */
function drawDialogue(ctx, state) {
  ctx.fillStyle = 'rgba(16, 24, 30, 0.92)';
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 179, 75, 0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 12);
  ctx.stroke();
  const speaker = lineSpeaker(state.dialogueKind);
  const textX = DIALOGUE.x + 24;
  if (speaker) {
    text(ctx, speaker, textX, DIALOGUE.y + 26, 20, COLORS.accent, 'left', 'bold');
    wrapText(ctx, state.dialogue, textX, DIALOGUE.y + 58, DIALOGUE.w - 48, 22, COLORS.paper);
  } else {
    wrapText(ctx, state.dialogue, textX, DIALOGUE.y + DIALOGUE.h / 2, DIALOGUE.w - 48, 22, COLORS.paper);
  }
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `${size}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const chars = [...str];
  let line = '';
  let lines = 0;
  for (const ch of chars) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * (size + 6));
      line = ch;
      lines += 1;
    } else {
      line += ch;
    }
  }
  if (line) ctx.fillText(line, x, y + lines * (size + 6));
}

/** The inventory strip: two slots, filled with what the player holds. */
function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(16, 24, 30, 0.92)';
  roundRect(ctx, INVENTORY.x, INVENTORY.y, INVENTORY.w, INVENTORY.h, 12);
  ctx.fill();
  text(ctx, '行囊', INVENTORY.x + 20, INVENTORY.y + INVENTORY.h / 2 + 1, 20, COLORS.accent, 'left', 'bold');
  const items = inventoryItems(state);
  items.forEach((item, i) => {
    const sx = INVENTORY.x + 92 + i * 190;
    const sy = INVENTORY.y + 8;
    ctx.strokeStyle = item.held ? COLORS.accent : 'rgba(242, 231, 201, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash(item.held ? [] : [5, 5]);
    roundRect(ctx, sx, sy, 176, 40, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    if (item.held) {
      drawItemIcon(ctx, item.id, sx + 24, sy + 20);
      text(ctx, `${item.name} · ${item.verb}`, sx + 48, sy + 21, 18, COLORS.paper);
    } else {
      text(ctx, '空', sx + 88, sy + 21, 18, 'rgba(242, 231, 201, 0.5)', 'center');
    }
  });
  // Clock and steps, top-right of the strip.
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  const clock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  text(ctx, `用时 ${clock}   步数 ${state.steps}   弯路 ${state.wrongTries}`, INVENTORY.x + INVENTORY.w - 20, INVENTORY.y + INVENTORY.h / 2 + 1, 18, COLORS.paper, 'right');
  // The journal hint, mid-strip: J opens the keeper's log.
  text(ctx, 'J 日志', INVENTORY.x + INVENTORY.w - 20, INVENTORY.y + INVENTORY.h / 2 + 1 - 26, 16, 'rgba(232, 179, 75, 0.8)', 'right');
}

/** Tiny icons for the two inventory objects. */
function drawItemIcon(ctx, id, x, y) {
  if (id === 'oil') {
    ctx.fillStyle = '#3f6b4f';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 8);
    ctx.lineTo(x - 12, y - 4);
    ctx.lineTo(x + 10, y - 4);
    ctx.lineTo(x + 12, y + 8);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#a34d2d';
    ctx.fillRect(x - 12, y - 7, 24, 14);
    ctx.fillStyle = '#f2e7c9';
    ctx.fillRect(x - 12, y - 7, 24, 4);
  }
}

/** The title card over the scene, and the end banner when the ship comes in. */
function drawOverlays(ctx, state, screen) {
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(10, 16, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, '雾港灯塔', VIEW_W / 2, 240, 84, COLORS.paper, 'center', 'bold');
    text(ctx, 'FOG HARBOR LIGHTHOUSE', VIEW_W / 2, 310, 26, COLORS.accent, 'center');
    text(ctx, '雾起来了，归雁号今晚进港，可灯灭了。', VIEW_W / 2, 380, 26, COLORS.paper, 'center');
    text(ctx, '点一点发光的东西：找油、找火柴、点灯、拉响雾钟。', VIEW_W / 2, 424, 22, 'rgba(242, 231, 201, 0.8)', 'center');
    text(ctx, '点击开始  ·  数字键 1-6 也可以点  ·  R 重来', VIEW_W / 2, 500, 20, COLORS.accent, 'center');
    return;
  }
  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(10, 16, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = 'rgba(16, 24, 30, 0.95)';
    roundRect(ctx, VIEW_W / 2 - 330, 220, 660, 220, 16);
    ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 3;
    roundRect(ctx, VIEW_W / 2 - 330, 220, 660, 220, 16);
    ctx.stroke();
    text(ctx, '雾散了 · 船进港了', VIEW_W / 2, 288, 44, COLORS.paper, 'center', 'bold');
    const mins = Math.floor(state.time / 60);
    const secs = Math.floor(state.time % 60);
    text(ctx, `用时 ${mins} 分 ${secs} 秒   ·   ${state.steps} 步`, VIEW_W / 2, 352, 24, COLORS.accent, 'center');
    const tries = state.wrongTries === 0 ? '一次弯路都没走，老周直夸你。' : `走过 ${state.wrongTries} 次弯路，也算雾夜的一部分。`;
    text(ctx, tries, VIEW_W / 2, 396, 20, 'rgba(242, 231, 201, 0.85)', 'center');
    // The last line depends on how the night went: a perfect run gets the cat's blessing.
    const lastLine = state.wrongTries === 0 && state.catPetted
      ? '阿橘蹲在门口送你——这一夜，灯塔和猫都满意。'
      : '归雁号靠岸了，老周请你喝了一碗热姜汤。';
    text(ctx, lastLine, VIEW_W / 2, 430, 20, 'rgba(242, 231, 201, 0.85)', 'center');
  }
}

/** Paint one frame. `screen` is title, play or over; `t` is seconds for animation.
 * `extras` carries the idle-hint hotspot id and the live toast list, both optional. */
export function draw(ctx, state, screen, t = 0, extras = {}) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // The room.
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.wallDark;
  ctx.fillRect(0, 0, 40, VIEW_H);
  ctx.fillRect(VIEW_W - 40, 0, 40, VIEW_H);
  drawWindowView(ctx, state, t);
  drawSill(ctx);
  drawLamp(ctx, state);
  // The floor.
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = COLORS.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(VIEW_W, FLOOR_Y);
  ctx.stroke();
  drawKeeper(ctx, state);
  drawRoomProps(ctx, state);
  if (screen !== SCREEN_TITLE) {
    drawHotspots(ctx, state);
    if (extras.hintId && state.idleTime >= 40 && !state.bellAnswered) drawHintHalo(ctx, state, extras.hintId);
  }
  drawDialogue(ctx, state);
  drawInventory(ctx, state);
  drawOverlays(ctx, state, screen);
  if (extras.toasts && extras.toasts.length > 0) drawToasts(ctx, extras.toasts);
}
