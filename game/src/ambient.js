// The room's quiet ambience, painted from seeded data so every run of a seed sees the
// same night. Three small systems live here:
//   makeStars   a fixed field of twinkling stars for the window's upper sky
//   drawStars   the stars themselves, blinking slowly on the run clock
//   drawSmoke   the keeper's pipe: little translucent puffs that rise and thin out
// None of it touches the story state — ambience reads the clock and paints.
import { KEEPER, WINDOW } from './config.js';

/** The window's star field: `count` stars, upper two-thirds of the sky, seeded. */
export function makeStars(random, count = 26) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: WINDOW.x + 10 + random() * (WINDOW.w - 20),
      y: WINDOW.y + 10 + random() * 240,
      size: 1 + random() * 1.8,
      phase: random() * Math.PI * 2,
      speed: 0.8 + random() * 1.4,
    });
  }
  return stars;
}

/** Paint the stars; a star blinks on its own phase, dimmer low in the sky. */
export function drawStars(ctx, stars, t) {
  ctx.fillStyle = '#f4f0e2';
  for (const star of stars) {
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
    const heightFade = 1 - (star.y - WINDOW.y) / 320;
    ctx.globalAlpha = Math.max(0.08, twinkle * Math.max(0.15, heightFade));
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

/** The keeper's pipe: a puff every few seconds, rising and thinning, never random.
 * Once the lamp is lit the keeper relaxes — the puffs come quicker. */
export function drawSmoke(ctx, state) {
  const cycle = state.lampLit ? 3.4 : 5.2;
  const since = state.time % cycle;
  if (since < 0.4) return; // nothing visible just as a puff is born
  const { x, y, h } = KEEPER;
  const baseX = x + 60;
  const baseY = y - h + 46;
  for (let i = 0; i < 3; i += 1) {
    const age = since - i * 0.55;
    if (age <= 0) continue;
    const rise = age * 26;
    const drift = Math.sin(age * 1.8 + i) * 8;
    const size = 4 + age * 7;
    const alpha = Math.max(0, 0.32 - age * 0.11);
    if (alpha <= 0.01) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfd6da';
    ctx.beginPath();
    ctx.arc(baseX + drift, baseY - rise - i * 6, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
