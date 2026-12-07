// Starfall Surveyor — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The survey map is bigger than one screen; the camera follows the ship.
export const MAP = { width: 2600, height: 1500 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 340,
  maxSpeed: 320,
  turnToTarget: 6.5,
  drag: 0.6,
  scanRange: 150,
  scanSeconds: 2.5,
  pickupRange: 34,
};

export const FUEL = {
  max: 100,
  thrustDrain: 7,
  idleDrain: 0.9,
  refillRate: 26,
  pickupFuel: 22,
};

export const HULL = {
  max: 100,
  asteroidHit: 18,
  flareDrain: 9,
  repairRate: 12,
  invulnerable: 1.2,
};

export const SCORE = {
  survey: 150,
  salvage: 25,
  nearMiss: 10,
  flareBonus: 40,
};

/** Six worlds worth reaching, each with its own resource. */
export const PLANETS = [
  { id: 'veyla', name: 'VEYLA', kind: 'Ember world', x: 420, y: 300, r: 52, color: '#e07840', ring: '#f2a65e', resource: 'Helium-3', value: 120, credit: 120 },
  { id: 'ostrum', name: 'OSTRUM', kind: 'Ice world', x: 1150, y: 210, r: 46, color: '#7ec8e8', ring: '#bfe6f5', resource: 'Xenocrystals', value: 160, credit: 160 },
  { id: 'kethra', name: 'KETHRA', kind: 'Volcanic world', x: 2050, y: 330, r: 58, color: '#d84a3a', ring: '#f08a6a', resource: 'Magma ore', value: 140, credit: 140 },
  { id: 'nimbos', name: 'NIMBOS', kind: 'Storm world', x: 700, y: 1080, r: 50, color: '#9a7ee0', ring: '#c3aef2', resource: 'Storm cells', value: 130, credit: 130 },
  { id: 'solmara', name: 'SOLMARA', kind: 'Garden world', x: 1650, y: 1150, r: 62, color: '#58b368', ring: '#8fd694', resource: 'Bio-samples', value: 180, credit: 180 },
  { id: 'drexil', name: 'DREXIL', kind: 'Relic world', x: 2320, y: 1050, r: 44, color: '#e8c85a', ring: '#f5dd8a', resource: 'Ancient relic', value: 220, credit: 220 },
];

/** The refuel and repair station. */
export const STATION = { name: 'HALO WAYSTATION', x: 1300, y: 760, r: 46 };

/** The star that flares: standing in its glow hurts the hull. */
export const STAR = { name: 'HELIOS', x: 1300, y: 60, r: 70, flareR: 260 };

export const ASTEROIDS = 26;

export const SALVAGE = 8;

export const PALETTE = {
  space: '#070a18',
  nebulaA: '#1b1440',
  nebulaB: '#0e2a3a',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelEdge: '#2c3a5e',
  text: '#eef2ff',
  muted: '#9aa7c7',
  gold: '#f2c94c',
  green: '#58d68d',
  red: '#e5534b',
  cyan: '#4fc3f7',
  fuel: '#f2a65e',
  hull: '#58d68d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-surveyor.best';
