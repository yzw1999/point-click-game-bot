// The screenshot scenes behind ?shot=start|play|lit|end. Each one plays the real
// rules forward from a fresh world, clicking the hotspots with the world's own
// activate(), so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Advance the world by `seconds` in fixed steps. */
function wait(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Unknown names are the start scene. The cover is the lit lamp: the painted
 * scene, the keeper, the hotspots, a dialogue line and a full inventory strip.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-game: oil and matches in the bag, the keeper mid-story, the lamp
    // still out and the bell rope waiting.
    world.startRun();
    world.activate('oil');
    world.activate('drawer');
    world.talkToKeeper();
    world.hoverAt(640, 170);
    wait(world, 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'lit') {
    // The lamp lit, the beam sweeping, the ship clear in the fog.
    world.startRun();
    world.activate('oil');
    world.activate('drawer');
    world.activate('lamp');
    world.hoverAt(1150, 200);
    wait(world, 4);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // The bell answered, the run over: the end banner over the lit scene.
    world.startRun();
    world.activate('oil');
    world.activate('drawer');
    world.activate('lamp');
    world.activate('bell');
    wait(world, 2);
    return { screen: SCREEN_OVER };
  }
  // start: the title card over the room, the lamp out, the keeper waiting.
  return { screen: SCREEN_TITLE };
}
