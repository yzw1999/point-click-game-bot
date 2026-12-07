// The game's state: one lamp room, one story, played forward in fixed steps.
// Nothing here touches the DOM or the canvas, so the rules can be tested in Node.
import { END_DELAY, HOTSPOTS, STEP } from './config.js';
import { LINES, PET_LINES, keeperLine } from './dialogue.js';
import { makeStars } from './ambient.js';

/** A fresh story state. */
export function freshState() {
  return {
    phase: 'title', // title | play | over
    time: 0, // seconds since the run started (play phase only)
    steps: 0, // clicks that did something
    wrongTries: 0, // clicks the story refused: lamp without oil or matches, bell too early
    catPets: 0, // how many times the cat has been petted this run
    idleTime: 0, // seconds since the last story milestone, for the gentle hint halo
    hasOil: false,
    hasMatches: false,
    lampLit: false,
    bellAnswered: false,
    bellRungEarly: false,
    catPetted: false,
    dialogue: '',
    dialogueKind: 'keeper', // keeper | narration
    hover: null, // hotspot id under the cursor
    endTimer: 0,
    beamAngle: -0.5, // the lamp beam sweeps while the lamp is lit
    said: new Set(),
  };
}

/** mulberry32: a tiny seeded RNG so fog drift is the same every run. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = 1) {
    this.random = makeRandom(seed);
    this.fogSeed = Array.from({ length: 24 }, () => this.random());
    // Distant lightning: a fixed schedule of flash times, drawn from the seeded stream so
    // every run of a seed sees the same storms, and a screenshot never surprises anyone.
    this.lightningTimes = Array.from({ length: 10 }, (_, i) => 22 + this.random() * 26 + i * 46);
    this.state = freshState();
    this.state.stars = makeStars(this.random);
    this.state.dialogue = keeperLine(this.state, this.state.said);
  }

  /**
   * How lit the sky is right now from a lightning flash, 0 to 1: a flash ramps up over
   * 0.12 s, hangs a moment, and fades over 0.6 s. Null between flashes.
   */
  get flashAlpha() {
    const t = this.state.time;
    for (const at of this.lightningTimes) {
      const dt = t - at;
      if (dt < 0 || dt > 0.72) continue;
      if (dt < 0.12) return dt / 0.12;
      return 1 - (dt - 0.12) / 0.6;
    }
    return 0;
  }

  /** True the moment a flash begins, so the caller can start its rumble exactly once. */
  flashJustStarted() {
    const t = this.state.time;
    return this.lightningTimes.some((at) => t >= at && t - at <= STEP * 2);
  }

  reset() {
    this.state = freshState();
    this.state.stars = makeStars(this.random);
    this.state.dialogue = keeperLine(this.state, this.state.said);
  }

  /** Start the run from the title screen. */
  startRun() {
    this.state.phase = 'play';
    this.state.time = 0;
    this.state.steps = 0;
    this.state.dialogue = keeperLine(this.state, this.state.said);
    this.state.dialogueKind = 'keeper';
  }

  /** One fixed step of the clock: the beam sweeps, the end banner counts down. */
  step(dt = STEP) {
    const s = this.state;
    if (s.phase === 'play') s.time += dt;
    if (s.phase === 'play') s.idleTime += dt;
    if (s.lampLit) s.beamAngle = -0.5 + 0.9 * (0.5 + 0.5 * Math.sin(s.time * 0.45));
    if (s.phase === 'play' && s.bellAnswered) {
      s.endTimer += dt;
      if (s.endTimer >= END_DELAY) s.phase = 'over';
    }
  }

  /**
   * The hotspot id a stuck player should try next, or null when the run is over:
   * the story's own order — oil, matches, lamp, bell — one step at a time.
   */
  get nextHintId() {
    const s = this.state;
    if (s.bellAnswered) return null;
    if (!s.hasOil) return 'oil';
    if (!s.hasMatches) return 'drawer';
    if (!s.lampLit) return 'lamp';
    return 'bell';
  }

  /** Seconds idle since the last milestone; the halo only shows after this. */
  static get HINT_AFTER_SECONDS() {
    return 40;
  }

  /** The hotspot under a point, or null. Later hotspots win ties (drawn on top). */
  hotspotAt(x, y) {
    for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
      const h = HOTSPOTS[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
    }
    return null;
  }

  /** Move the cursor: only the hovered hotspot changes. */
  hoverAt(x, y) {
    this.state.hover = this.hotspotAt(x, y);
    return this.state.hover;
  }

  /** Say a line. `kind` is 'keeper' (the keeper talks) or 'narration'. */
  say(text, kind = 'narration') {
    this.state.dialogue = text;
    this.state.dialogueKind = kind;
  }

  /** Talk to the keeper: he remembers where the story stands. */
  talkToKeeper() {
    const s = this.state;
    const line = keeperLine(s, s.said);
    if (!s.hasOil && !s.hasMatches && !s.lampLit) s.said.add('intro-repeat');
    this.say(line, 'keeper');
    return line;
  }

  /**
   * Click a hotspot. Returns true when the click did something (and counts a step).
   * The lamp only lights when the player holds both oil and matches, in that order:
   * the puzzle is solved from the story, not by combining everything with everything.
   */
  activate(id) {
    const s = this.state;
    if (s.phase !== 'play') return false;
    switch (id) {
      case 'oil': {
        if (s.hasOil) {
          this.say(LINES.oilAlready);
          return false;
        }
        s.hasOil = true;
        s.steps += 1;
        s.idleTime = 0;
        this.say(LINES.oilTaken);
        return true;
      }
      case 'drawer': {
        if (s.hasMatches) {
          this.say(LINES.drawerEmpty);
          return false;
        }
        s.hasMatches = true;
        s.steps += 1;
        s.idleTime = 0;
        this.say(LINES.drawerMatches);
        return true;
      }
      case 'lamp': {
        if (s.lampLit) {
          this.say(LINES.lampAlready);
          return false;
        }
        if (!s.hasOil) {
          s.wrongTries += 1;
          this.say(LINES.lampNoOil, 'keeper');
          return false;
        }
        if (!s.hasMatches) {
          s.wrongTries += 1;
          this.say(LINES.lampNoMatches, 'keeper');
          return false;
        }
        s.lampLit = true;
        s.steps += 1;
        s.idleTime = 0;
        this.say(LINES.lampLit);
        return true;
      }
      case 'bell': {
        if (!s.lampLit) {
          s.bellRungEarly = true;
          s.wrongTries += 1;
          this.say(LINES.bellEarly, 'keeper');
          return false;
        }
        if (s.bellAnswered) return false;
        s.bellAnswered = true;
        s.steps += 1;
        s.idleTime = 0;
        this.say(LINES.bellAnswered);
        return true;
      }
      case 'keeper': {
        this.talkToKeeper();
        s.steps += 1;
        return true;
      }
      case 'cat': {
        s.catPetted = true;
        s.catPets = Math.min(s.catPets + 1, PET_LINES.length);
        s.steps += 1;
        this.say(PET_LINES[s.catPets - 1]);
        return true;
      }
      default:
        return false;
    }
  }

  /** Click at a point in logical pixels. */
  clickAt(x, y) {
    const id = this.hotspotAt(x, y);
    if (!id) return false;
    return this.activate(id);
  }

  /** The run is won once the lamp is lit and the bell has been answered. */
  get won() {
    const s = this.state;
    return s.lampLit && s.bellAnswered;
  }

  /** Seconds on the clock, whole, for the end screen. */
  get clockSeconds() {
    return Math.floor(this.state.time);
  }
}
