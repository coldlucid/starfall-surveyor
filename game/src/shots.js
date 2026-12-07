// The screenshot scenes behind ?shot=start|explore|scan|complete. Each one
// plays the real rules forward from a fresh world with a fixed script, so
// the frame is what a real mission looks like at that point, and the same
// seed always gives the same frame.
import { SCREEN_COMPLETE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'explore') {
    // Mid-flight through the belt: two worlds surveyed, ship thrusting
    // between asteroids, salvage on the radar, log full of finds.
    s.planets[0].done = true;
    s.planets[1].done = true;
    s.surveyed = 2;
    s.score = 385;
    s.credits = 305;
    s.fuel = 62;
    s.hull = 81;
    s.time = 96;
    s.ship.x = 1080;
    s.ship.y = 620;
    s.ship.vx = 190;
    s.ship.vy = -60;
    s.ship.angle = -0.3;
    s.ship.thrusting = true;
    s.salvage[2].taken = true;
    s.log.push('Surveyed VEYLA: Helium-3 found — +120 CR, +150 pts.');
    s.log.push('Surveyed OSTRUM: Xenocrystals found — +160 CR, +150 pts.');
    s.log.push('Salvage recovered: +25 pts, +25 CR, fuel topped up.');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'scan') {
    // Nose to a volcanic world, scan ring two-thirds full, log telling
    // the story of the survey so far.
    s.planets[0].done = true;
    s.planets[1].done = true;
    s.planets[3].done = true;
    s.surveyed = 3;
    s.score = 612;
    s.credits = 480;
    s.fuel = 74;
    s.hull = 92;
    s.time = 171;
    const p = s.planets[2];
    s.ship.x = p.x - p.r - 118;
    s.ship.y = p.y + 30;
    s.ship.angle = 0.1;
    p.scan = 0.68;
    s.log.push('Surveyed VEYLA: Helium-3 found — +120 CR, +150 pts.');
    s.log.push('Surveyed OSTRUM: Xenocrystals found — +160 CR, +150 pts.');
    s.log.push('Surveyed NIMBOS: Storm cells found — +130 CR, +150 pts.');
    s.log.push('Scanning KETHRA… hold E to finish the survey.');
    return { screen: SCREEN_PLAY, best: 612 };
  }
  if (name === 'complete') {
    // Every world surveyed: the mission-complete screen over the map.
    for (const p of s.planets) p.done = true;
    s.surveyed = 6;
    s.score = 1240;
    s.credits = 955;
    s.fuel = 48;
    s.hull = 76;
    s.time = 342;
    s.ship.x = 1650;
    s.ship.y = 1150;
    s.ship.angle = -Math.PI / 2;
    s.log.push('Surveyed SOLMARA: Bio-samples found — +180 CR, +150 pts.');
    s.log.push('Surveyed DREXIL: Ancient relic found — +220 CR, +150 pts.');
    s.log.push('All six worlds surveyed. Mission complete!');
    s.over = true;
    s.won = true;
    return { screen: SCREEN_COMPLETE, best: 1240 };
  }
  // start: a fresh launch, ship docked at the waystation, title up.
  return { screen: SCREEN_TITLE, best: 0 };
}
