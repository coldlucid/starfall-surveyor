// Starfall Surveyor — the loop: title, flight, mission complete, ship
// lost. ?shot=start|explore|scan|complete renders one staged frame for
// screenshots and sets window.__shotReady when it has painted twice.
import { BEST_KEY, FIELD, MAP, STEP } from './config.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function writeBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode: the best score simply does not persist.
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = canvas.width + 'px';
  canvas.style.height = canvas.height + 'px';
}

function toLogical(input, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = FIELD.width / rect.width;
  return { x: (event.x - rect.left) * scale, y: (event.y - rect.top) * scale };
}

function main() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? 7) || 7;
  const world = createWorld(seed);
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let lastSurveyed = 0;
  let lastHull = 100;

  if (shot) {
    const staged = stageShot(shot, world);
    screen = staged.screen;
    best = staged.best;
    let painted = 0;
    const paint = () => {
      fitCanvas();
      const ctx = canvas.getContext('2d');
      ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
      renderer.draw(world.state, screen, best);
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    };
    requestAnimationFrame(paint);
    return;
  }

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;

    // Clicks: launch from a menu, set an autopilot waypoint in flight.
    const click = input.consumeClick();
    if (click) {
      audio.unlock();
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_COMPLETE || screen === SCREEN_OVER) {
        world.reset();
        screen = SCREEN_PLAY;
        lastSurveyed = 0;
        lastHull = 100;
      } else if (screen === SCREEN_PLAY) {
        const p = toLogical(input, click);
        // Clicks inside the map set a waypoint; clicks on the HUD do not.
        if (p.y > 70) world.state.target = { x: p.x + camX(), y: p.y + camY() };
      }
    }
    function camX() {
      return Math.max(0, Math.min(MAP.width - FIELD.width, world.state.ship.x - FIELD.width / 2));
    }
    function camY() {
      return Math.max(0, Math.min(MAP.height - FIELD.height, world.state.ship.y - FIELD.height / 2));
    }

    if (input.consumePressed('enter')) {
      audio.unlock();
      if (screen === SCREEN_TITLE) screen = SCREEN_PLAY;
      else if (screen === SCREEN_COMPLETE || screen === SCREEN_OVER) {
        world.reset();
        screen = SCREEN_PLAY;
        lastSurveyed = 0;
        lastHull = 100;
      }
    }
    if (input.consumePressed('r')) {
      world.reset();
      screen = SCREEN_PLAY;
      lastSurveyed = 0;
      lastHull = 100;
    }
    if (input.consumePressed('m')) audio.toggleMute();
    if (input.consumePressed('p') && screen === SCREEN_PLAY) screen = SCREEN_TITLE;

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        world.update(input, STEP);
        accumulator -= STEP;
      }
      const s = world.state;
      if (s.surveyed > lastSurveyed) {
        audio.scanDone();
        lastSurveyed = s.surveyed;
      }
      if (s.hull < lastHull - 5) {
        audio.hit();
        lastHull = s.hull;
      } else if (s.hull > lastHull) {
        lastHull = s.hull;
      }
      if (s.over) {
        screen = s.won ? SCREEN_COMPLETE : SCREEN_OVER;
        if (s.score > best) {
          best = s.score;
          writeBest(best);
        }
        if (s.won) audio.win();
      }
    }
    input.endFrame();
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
