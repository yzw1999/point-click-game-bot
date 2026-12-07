// Mouse, touch and keyboard input, translated into logical canvas pixels.
// Clicking a hotspot does its thing; hovering one names its action; keys 1-6
// activate the hotspots in order, R restarts, M mutes, Enter starts.
import { HOTSPOTS, VIEW_H, VIEW_W } from './config.js';

/** Scale a client point on the canvas into the game's logical pixels. */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

/**
 * Wire the canvas and keyboard to a world and a sound player.
 * `hooks` carries onStart, onRestart, onToggleMute and onToggleJournal for the keys
 * the world does not handle itself.
 */
export function attachInput(canvas, world, sound, hooks) {
  const click = (clientX, clientY) => {
    const p = toLogical(canvas, clientX, clientY);
    if (world.state.phase === 'title') {
      hooks.onStart();
      return;
    }
    if (world.state.phase === 'over') {
      hooks.onRestart();
      return;
    }
    const id = world.hotspotAt(p.x, p.y);
    if (id) {
      sound.click();
      world.clickAt(p.x, p.y);
    }
  };

  canvas.addEventListener('click', (e) => click(e.clientX, e.clientY));
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    const hovered = world.hoverAt(p.x, p.y);
    canvas.style.cursor = hovered ? 'pointer' : 'default';
  });
  canvas.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    if (touch) click(touch.clientX, touch.clientY);
    e.preventDefault();
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= String(HOTSPOTS.length)) {
      if (world.state.phase !== 'play') return;
      const id = HOTSPOTS[Number(e.key) - 1].id;
      sound.click();
      world.activate(id);
      return;
    }
    if (e.key === 'Enter' && world.state.phase === 'title') hooks.onStart();
    else if ((e.key === 'r' || e.key === 'R') && world.state.phase !== 'title') hooks.onRestart();
    else if (e.key === 'm' || e.key === 'M') hooks.onToggleMute();
    else if ((e.key === 'j' || e.key === 'J') && world.state.phase !== 'title') hooks.onToggleJournal();
  });
}
