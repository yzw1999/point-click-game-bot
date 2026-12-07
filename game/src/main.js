// Fog Harbor Lighthouse — boot, resize, the game loop and the ?shot= scenes.
// A ?shot=start|play|lit|end URL paints one fixed frame for screenshots; any
// other URL is the live game, starting on the title screen. The keeper's journal
// rides along: it folds the story flags into log entries and opens with J.
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { Sound } from './audio.js';
import { attachInput } from './input.js';
import { freshJournal, journalComplete, updateJournal, drawJournal } from './journal.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = new World(1);
const sound = new Sound();

let screen = SCREEN_TITLE;
let shotMode = false;
let last = performance.now();
let acc = 0;

// The keeper's journal: its stamps fold in as the story advances; J shows the page.
const journal = freshJournal();

// Achievement toasts: a short live list, each drawn for four seconds at the top.
const toasts = [];
const shownToasts = new Set();
function toast(text) {
  toasts.push({ text, born: performance.now() / 1000 });
  sound.chime();
  if (toasts.length > 3) toasts.shift();
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * window.devicePixelRatio);
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
}

/** Announce a line for screen readers: the given one, else the current dialogue. */
function announce(message) {
  if (status) status.textContent = message ?? world.state.dialogue;
}

/** Fold the story flags into the journal; a newly stamped page turns with a flick. */
function journalCheck() {
  const newly = updateJournal(journal, world.state, world.state.time);
  if (newly.length > 0) sound.page();
}

function startRun() {
  world.reset();
  world.startRun();
  screen = SCREEN_PLAY;
  journal.open = false;
  journalCheck();
  announce();
}

function restart() {
  world.reset();
  journal.stamps.clear();
  journal.open = false;
  screen = SCREEN_TITLE;
  announce();
}

attachInput(canvas, world, sound, {
  onStart: () => {
    sound.click();
    startRun();
  },
  onRestart: () => {
    sound.click();
    restart();
  },
  onToggleMute: () => {
    const muted = sound.toggleMute();
    try {
      window.localStorage.setItem('fog-harbor.muted', muted ? '1' : '0');
    } catch {
      // Storage can be off (private windows): the mute choice lasts this visit only.
    }
  },
  onToggleJournal: () => {
    journal.open = !journal.open;
    sound.page();
    announce(journal.open ? '守塔日志已打开。' : '守塔日志已收起。');
  },
});

// While the journal is open, any click just closes it: the page is the room's only door.
const originalClickAt = world.clickAt.bind(world);
world.clickAt = (x, y) => {
  if (journal.open) {
    journal.open = false;
    sound.page();
    return false;
  }
  return originalClickAt(x, y);
};

// The bell and the horn answer at once when the ship hears the bell; the cat purrs on
// the third stroke; toasts celebrate the small feats of a fog night.
const originalActivate = world.activate.bind(world);
world.activate = (id) => {
  const done = originalActivate(id);
  const s = world.state;
  if (done && id === 'lamp') sound.strike();
  if (done && id === 'bell') {
    sound.bell();
    setTimeout(() => sound.horn(), 700);
  }
  if (done && id === 'cat') {
    sound.purr();
    if (s.catPets >= 3 && !shownToasts.has('cat-friend')) {
      shownToasts.add('cat-friend');
      toast('成就 · 老周的伙伴：阿橘认可了你');
    }
  }
  if (done && id === 'lamp' && s.time <= 60 && !shownToasts.has('fast-lamp')) {
    shownToasts.add('fast-lamp');
    toast('成就 · 雾夜明灯：一分钟内点亮了油灯');
  }
  if (journalComplete(journal) && !shownToasts.has('full-journal')) {
    shownToasts.add('full-journal');
    toast('成就 · 完整的一夜：守塔日志写满了');
  }
  journalCheck();
  announce();
  return done;
};

// Mute is a preference: bring back what the last visit chose, if any.
try {
  if (window.localStorage.getItem('fog-harbor.muted') === '1') sound.muted = true;
} catch {
  // Storage can be off; the default (audible) stands.
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // A screenshot URL: paint one fixed frame and stop the clock.
  shotMode = true;
  const staged = stageShot(shot, world);
  screen = staged.screen;
  if (shot === 'start') screen = SCREEN_TITLE;
  world.state.flashAlpha = world.flashAlpha;
  journalCheck();
  resize();
  draw(ctx, world.state, screen, 2);
  announce();
} else {
  resize();
  window.addEventListener('resize', resize);
  let rumbledFor = -1;
  let criedFor = -1;
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
    // Thunder answers the sky's flash, once per flash, a beat behind the light.
    world.state.flashAlpha = world.flashAlpha;
    const flashAt = world.lightningTimes.find((at) => world.state.time >= at && world.state.time - at <= STEP * 2);
    if (flashAt !== undefined && rumbledFor !== flashAt) {
      rumbledFor = flashAt;
      sound.rumble();
    }
    // A gull cries a while after each flash settles, on the same seeded schedule.
    const gullAt = world.lightningTimes.find((at) => world.state.time >= at + 12 && world.state.time - (at + 12) <= STEP * 2);
    if (gullAt !== undefined && criedFor !== gullAt) {
      criedFor = gullAt;
      sound.gull();
    }
    if (world.state.phase === 'over') screen = SCREEN_OVER;
    draw(ctx, world.state, screen, world.state.time, {
      hintId: world.nextHintId,
      toasts,
    });
    if (journal.open && screen !== SCREEN_TITLE) drawJournal(ctx, journal);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export { shotMode };
