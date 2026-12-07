// Starfall Surveyor — the world: ship physics, planets to survey, salvage
// to collect, asteroids and solar flares to survive, and the mission log.
import {
  ASTEROIDS, FUEL, HULL, MAP, PLANETS, SALVAGE, SCORE, SHIP, STAR, STATION,
} from './config.js';
import { makeRandom, pickRange } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_OVER = 'over';

/** A fresh, empty mission state for a seed. */
function freshState(seed) {
  const rand = makeRandom(seed);
  const stars = [];
  for (let i = 0; i < 240; i += 1) {
    stars.push({
      x: rand() * MAP.width,
      y: rand() * MAP.height,
      r: pickRange(rand, 0.6, 2.2),
      tw: pickRange(rand, 0, Math.PI * 2),
    });
  }
  // An asteroid belt runs diagonally across the map.
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS; i += 1) {
    const t = rand();
    asteroids.push({
      x: 300 + t * 2000 + pickRange(rand, -120, 120),
      y: 1150 - t * 700 + pickRange(rand, -120, 120),
      r: pickRange(rand, 12, 30),
      vx: pickRange(rand, -14, 14),
      vy: pickRange(rand, -10, 10),
      rot: pickRange(rand, 0, Math.PI * 2),
      spin: pickRange(rand, -0.6, 0.6),
    });
  }
  const salvage = [];
  for (let i = 0; i < SALVAGE; i += 1) {
    salvage.push({
      x: pickRange(rand, 200, MAP.width - 200),
      y: pickRange(rand, 200, MAP.height - 200),
      taken: false,
      bob: pickRange(rand, 0, Math.PI * 2),
    });
  }
  return {
    seed,
    time: 0,
    score: 0,
    credits: 0,
    fuel: FUEL.max,
    hull: HULL.max,
    surveyed: 0,
    ship: { x: STATION.x, y: STATION.y + 130, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    target: null,
    planets: PLANETS.map((p) => ({ ...p, done: false, scan: 0 })),
    asteroids,
    salvage,
    stars,
    flare: 0,
    flareTimer: 6,
    invulnerable: 0,
    log: [
      'Survey ship STARLING launched from Halo Waystation.',
      'Six worlds to survey. Fly close and hold E to scan.',
    ],
    over: false,
    won: false,
    nearMissAt: -10,
  };
}

export function createWorld(seed) {
  const world = {
    state: freshState(seed),
    reset() {
      world.state = freshState(world.state.seed);
    },
  };

  function addLog(state, text) {
    state.log.push(text);
    if (state.log.length > 5) state.log.shift();
  }

  function nearestPlanet(state) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.planets) {
      if (p.done) continue;
      const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.r;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return { planet: best, gap: bestD };
  }

  /** One fixed step of the mission. Input is the shared input object. */
  world.update = function update(input, dt) {
    const s = world.state;
    if (s.over) return;
    s.time += dt;

    // The star flares on a slow cycle: its glow swells, then fades.
    s.flareTimer -= dt;
    if (s.flareTimer <= 0) {
      s.flare = s.flare > 0.5 ? 0 : 1;
      s.flareTimer = s.flare > 0.5 ? 4 : 7;
      if (s.flare > 0.5) addLog(s, 'WARNING: Helios is flaring — keep clear of the glow.');
    }

    const ship = s.ship;
    const dir = input.thrustDir();
    ship.thrusting = false;
    if (dir) {
      ship.vx += dir.x * SHIP.thrust * dt;
      ship.vy += dir.y * SHIP.thrust * dt;
      ship.angle = Math.atan2(dir.y, dir.x);
      ship.thrusting = true;
      s.fuel = Math.max(0, s.fuel - FUEL.thrustDrain * dt);
      s.target = null;
    } else if (s.target) {
      // Autopilot: steer gently toward the clicked waypoint.
      const dx = s.target.x - ship.x;
      const dy = s.target.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < 24) {
        s.target = null;
      } else {
        const want = Math.atan2(dy, dx);
        let diff = want - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += Math.max(-SHIP.turnToTarget * dt, Math.min(SHIP.turnToTarget * dt, diff));
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * 0.55 * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * 0.55 * dt;
        ship.thrusting = true;
        s.fuel = Math.max(0, s.fuel - FUEL.thrustDrain * 0.5 * dt);
      }
    }
    s.fuel = Math.max(0, s.fuel - FUEL.idleDrain * dt);

    // Drag and speed cap, then move, clamped to the map.
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.max(20, Math.min(MAP.width - 20, ship.x + ship.vx * dt));
    ship.y = Math.max(20, Math.min(MAP.height - 20, ship.y + ship.vy * dt));

    if (s.invulnerable > 0) s.invulnerable -= dt;

    // Asteroids drift, spin and hurt on impact.
    for (const a of s.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.spin * dt;
      if (a.x < 0) a.x += MAP.width;
      if (a.x > MAP.width) a.x -= MAP.width;
      if (a.y < 0) a.y += MAP.height;
      if (a.y > MAP.height) a.y -= MAP.height;
      const d = Math.hypot(ship.x - a.x, ship.y - a.y);
      if (d < a.r + SHIP.radius) {
        if (s.invulnerable <= 0) {
          s.hull -= HULL.asteroidHit;
          s.invulnerable = HULL.invulnerable;
          const push = Math.atan2(ship.y - a.y, ship.x - a.x);
          ship.vx += Math.cos(push) * 220;
          ship.vy += Math.sin(push) * 220;
          addLog(s, `Hull hit! Asteroid strike — hull ${Math.max(0, Math.round(s.hull))}%.`);
        }
      } else if (d < a.r + SHIP.radius + 26 && s.time - s.nearMissAt > 3) {
        s.nearMissAt = s.time;
        s.score += SCORE.nearMiss;
        addLog(s, 'Near miss! +10 survey points for threading the belt.');
      }
    }

    // The star's flare glow burns the hull.
    const starD = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
    if (s.flare > 0.5 && starD < STAR.flareR) {
      s.hull -= HULL.flareDrain * dt;
    }

    // The waystation refuels and repairs.
    const stD = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
    if (stD < STATION.r + 60) {
      if (s.fuel < FUEL.max) s.fuel = Math.min(FUEL.max, s.fuel + FUEL.refillRate * dt);
      if (s.hull < HULL.max) s.hull = Math.min(HULL.max, s.hull + HULL.repairRate * dt);
    }

    // Salvage pickups: credits and a little fuel.
    for (const c of s.salvage) {
      if (c.taken) continue;
      c.bob += dt;
      if (Math.hypot(ship.x - c.x, ship.y - c.y) < SHIP.pickupRange + 12) {
        c.taken = true;
        s.score += SCORE.salvage;
        s.credits += 25;
        s.fuel = Math.min(FUEL.max, s.fuel + FUEL.pickupFuel);
        addLog(s, 'Salvage recovered: +25 pts, +25 CR, fuel topped up.');
      }
    }

    // Scanning: hold E near an unsurveyed planet to fill its scan ring.
    const near = nearestPlanet(s);
    if (near.planet && near.gap < SHIP.scanRange && input.scanning()) {
      near.planet.scan += dt / SHIP.scanSeconds;
      if (near.planet.scan >= 1) {
        near.planet.done = true;
        near.planet.scan = 0;
        s.surveyed += 1;
        s.score += SCORE.survey;
        s.credits += near.planet.credit;
        addLog(s, `Surveyed ${near.planet.name}: ${near.planet.resource} found — +${near.planet.credit} CR, +150 pts.`);
        if (s.surveyed >= PLANETS.length) {
          s.won = true;
          s.over = true;
          addLog(s, 'All six worlds surveyed. Mission complete!');
        }
      }
    } else if (near.planet) {
      near.planet.scan = Math.max(0, near.planet.scan - dt * 0.4);
    }

    // Stranded without fuel, or hull gone: the mission ends.
    if (s.fuel <= 0 && speed < 12) {
      s.over = true;
      addLog(s, 'Out of fuel, adrift in the dark. Mission failed.');
    }
    if (s.hull <= 0) {
      s.hull = 0;
      s.over = true;
      addLog(s, 'Hull breached. The Starling is lost.');
    }
  };

  /** The planet the ship is close enough to scan, if any. */
  world.scanTarget = function scanTarget() {
    const s = world.state;
    const near = nearestPlanet(s);
    return near.planet && near.gap < SHIP.scanRange ? near.planet : null;
  };

  world.addLog = addLog;
  return world;
}
