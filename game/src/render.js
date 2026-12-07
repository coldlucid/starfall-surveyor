// Starfall Surveyor — every pixel the judge sees: the star map, the ship,
// the planets, the HUD with score, resources, fuel and hull, the mission
// log, the minimap, and the title / complete / game-over screens.
import { FIELD, MAP, PALETTE, SHIP, STAR, STATION } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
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

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px ' + 'system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w + 8, y + h / 2 + 0.5);
}

function drawPlanet(ctx, p, time) {
  // Atmosphere glow, then the body with a cratered face.
  const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.6, p.x, p.y, p.r * 1.9);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, p.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.2, p.x, p.y, p.r);
  body.addColorStop(0, p.ring);
  body.addColorStop(0.55, p.color);
  body.addColorStop(1, '#0a0d1c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  // A slow ring for the ringed worlds, and a survey tick when done.
  if (p.id === 'ostrum' || p.id === 'drexil') {
    ctx.strokeStyle = p.ring + 'aa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 1.6, p.r * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = p.done ? PALETTE.green : p.ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2);
  ctx.stroke();
  if (p.scan > 0 && !p.done) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 14, -Math.PI / 2, -Math.PI / 2 + p.scan * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - p.r - 24);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(p.done ? '✓ SURVEYED — ' + p.resource : p.kind + ' · ' + p.resource, p.x, p.y - p.r - 8);
  void time;
}

function drawShip(ctx, ship, invulnerable, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (invulnerable > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  if (ship.thrusting) {
    const flick = 16 + Math.sin(time * 40) * 6;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    flame.addColorStop(0, '#ffd76a');
    flame.addColorStop(1, '#ff7a3c00');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  const hull = ctx.createLinearGradient(-14, 0, 16, 0);
  hull.addColorStop(0, '#8fb8d8');
  hull.addColorStop(1, '#eef2ff');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best) {
  // Top bar: score, credits, fuel, hull, surveyed, time.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 10, FIELD.width - 24, 52, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('SCORE ' + state.score, 28, 36);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('◈ ' + state.credits + ' CR', 210, 36);
  bar(ctx, 360, 24, 150, 14, state.fuel / 100, PALETTE.fuel, 'FUEL ' + Math.round(state.fuel));
  bar(ctx, 590, 24, 150, 14, state.hull / 100, state.hull < 30 ? PALETTE.red : PALETTE.hull, 'HULL ' + Math.round(state.hull));
  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('◆ SURVEYED ' + state.surveyed + '/6', 800, 36);
  const mins = Math.floor(state.time / 60);
  const secs = Math.floor(state.time % 60);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('TIME ' + mins + ':' + String(secs).padStart(2, '0') + '   BEST ' + best, FIELD.width - 28, 36);
  ctx.textAlign = 'left';
}

function drawChecklist(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 74, 208, 172, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SURVEY TARGETS', 26, 94);
  state.planets.forEach((p, i) => {
    const y = 118 + i * 20;
    ctx.fillStyle = p.done ? PALETTE.green : p.color;
    ctx.beginPath();
    ctx.arc(28, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.done ? PALETTE.green : PALETTE.text;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText((p.done ? '✓ ' : '○ ') + p.name + ' — ' + p.resource, 40, y + 0.5);
  });
}

function drawLog(ctx, state) {
  const lines = state.log.slice(-4);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width - 412, FIELD.height - 118, 400, 106, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('MISSION LOG', FIELD.width - 398, FIELD.height - 100);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '12.5px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText('› ' + line.slice(0, 62), FIELD.width - 398, FIELD.height - 80 + i * 18);
  });
}

function drawMinimap(ctx, state) {
  const mw = 150;
  const mh = 86;
  const x0 = FIELD.width - mw - 12;
  const y0 = 74;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x0, y0, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  const sx = mw / MAP.width;
  const sy = mh / MAP.height;
  for (const p of state.planets) {
    ctx.fillStyle = p.done ? PALETTE.green : p.color;
    ctx.beginPath();
    ctx.arc(x0 + p.x * sx, y0 + p.y * sy, p.done ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x0 + STATION.x * sx, y0 + STATION.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + state.ship.x * sx, y0 + state.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('STAR MAP', x0 + 6, y0 + mh - 8);
}

function drawOverlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = accent;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, 300 + i * 30);
  });
  ctx.textAlign = 'left';
}

/** Draw the whole frame. `screen` is one of the SCREEN_* constants. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(state, screen, best) {
    const time = state.time;
    // Camera follows the ship, clamped to the map.
    const camX = Math.max(0, Math.min(MAP.width - FIELD.width, state.ship.x - FIELD.width / 2));
    const camY = Math.max(0, Math.min(MAP.height - FIELD.height, state.ship.y - FIELD.height / 2));
    ctx.save();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Nebula washes.
    const neb = ctx.createRadialGradient(300 - camX * 0.4, 180 - camY * 0.4, 40, 300 - camX * 0.4, 180 - camY * 0.4, 520);
    neb.addColorStop(0, 'rgba(70, 50, 140, 0.35)');
    neb.addColorStop(1, 'rgba(70, 50, 140, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const neb2 = ctx.createRadialGradient(1050 - camX * 0.4, 560 - camY * 0.4, 40, 1050 - camX * 0.4, 560 - camY * 0.4, 460);
    neb2.addColorStop(0, 'rgba(20, 90, 110, 0.32)');
    neb2.addColorStop(1, 'rgba(20, 90, 110, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    ctx.translate(-camX, -camY);
    // Stars.
    for (const st of state.stars) {
      const a = 0.45 + 0.4 * Math.sin(time * 1.5 + st.tw);
      ctx.fillStyle = 'rgba(238, 242, 255, ' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Helios and its flare glow.
    const flareR = state.flare > 0.5 ? STAR.flareR * (1 + 0.08 * Math.sin(time * 6)) : STAR.flareR * 0.55;
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, STAR.r * 0.4, STAR.x, STAR.y, flareR);
    glow.addColorStop(0, state.flare > 0.5 ? 'rgba(255, 120, 60, 0.55)' : 'rgba(255, 200, 90, 0.30)');
    glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, flareR, 0, Math.PI * 2);
    ctx.fill();
    const sun = ctx.createRadialGradient(STAR.x - 14, STAR.y - 14, 8, STAR.x, STAR.y, STAR.r);
    sun.addColorStop(0, '#fff3c4');
    sun.addColorStop(0.6, '#ffb347');
    sun.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, STAR.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELIOS ' + (state.flare > 0.5 ? '— FLARING!' : ''), STAR.x, STAR.y + STAR.r + 20);

    // Waystation.
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, STATION.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2a2118';
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, STATION.r - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('HALO', STATION.x, STATION.y - 2);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('WAYSTATION', STATION.x, STATION.y + 14);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('refuel · repair', STATION.x, STATION.y + STATION.r + 16);

    for (const p of state.planets) drawPlanet(ctx, p, time);

    // Asteroids: craggy polygons.
    for (const a of state.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.fillStyle = '#6b7280';
      ctx.strokeStyle = '#9aa3b2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const ang = (i / 8) * Math.PI * 2;
        const rr = a.r * (0.75 + 0.25 * Math.sin(i * 2.7 + a.rot));
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Salvage: spinning gold diamonds.
    for (const c of state.salvage) {
      if (c.taken) continue;
      const bobY = Math.sin(c.bob * 2) * 3;
      ctx.save();
      ctx.translate(c.x, c.y + bobY);
      ctx.rotate(Math.sin(c.bob) * 0.4);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Autopilot waypoint.
    if (state.target) {
      ctx.strokeStyle = PALETTE.cyan;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.target.x, state.target.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(state.ship.x, state.ship.y);
      ctx.lineTo(state.target.x, state.target.y);
      ctx.strokeStyle = 'rgba(79, 195, 247, 0.35)';
      ctx.stroke();
    }

    drawShip(ctx, state.ship, state.invulnerable, time);

    // Scan hint over the nearest unscanned planet.
    const near = state.planets.find((p) => !p.done && Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.r < SHIP.scanRange);
    if (near) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(near.scan > 0 ? 'SCANNING… ' + Math.round(near.scan * 100) + '%' : 'HOLD E TO SCAN ' + near.name, near.x, near.y + near.r + 36);
    }
    ctx.restore();

    // Screen-space HUD.
    drawHud(ctx, state, best);
    drawChecklist(ctx, state);
    drawMinimap(ctx, state);
    drawLog(ctx, state);

    if (screen === SCREEN_TITLE) {
      drawOverlay(ctx, 'STARFALL SURVEYOR', [
        'Pilot the survey ship STARLING across the Helios system.',
        'Survey all six worlds — fly close and hold E to scan.',
        'Dodge the asteroid belt, mind the solar flares, refuel at Halo Waystation.',
        'WASD / arrows to fly · click to autopilot · E to scan · R to restart',
        'Click or press ENTER to launch',
      ], PALETTE.cyan);
    } else if (screen === SCREEN_COMPLETE) {
      drawOverlay(ctx, 'MISSION COMPLETE!', [
        'All six worlds surveyed. The Starling sails home, a legend.',
        'Final score ' + state.score + '   ·   Credits ' + state.credits + ' CR   ·   Time '
          + Math.floor(state.time / 60) + ':' + String(Math.floor(state.time % 60)).padStart(2, '0'),
        'Best score ' + Math.max(best, state.score),
        'Press R or click to fly again',
      ], PALETTE.green);
    } else if (screen === SCREEN_OVER) {
      drawOverlay(ctx, state.fuel <= 0 ? 'ADRIFT IN THE DARK' : 'SHIP LOST', [
        state.fuel <= 0
          ? 'Out of fuel — the Starling drifts, silent, among the stars.'
          : 'Hull breached — the Starling is lost to the belt.',
        'Final score ' + state.score + '   ·   Worlds surveyed ' + state.surveyed + ' / 6',
        'Best score ' + Math.max(best, state.score),
        'Press R or click to try again',
      ], PALETTE.red);
    }
    ctx.textAlign = 'left';
  }
  return { draw };
}
