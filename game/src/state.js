// Game state: one object holds the whole run — clock, vitals, inventory,
// fire, pyre, beasts and weather — so any module can read it and the
// screenshot stager can set it up in one place.
import {
  CAMP, CYCLE_LEN, DAWN_LEN, DAY_LEN, DUSK_LEN, FIRE_START_FUEL,
  NIGHT_LEN, PYRE_SITE,
} from './config.js';
import { buildWorld } from './world.js';

export function createGame(seed) {
  return {
    seed,
    world: buildWorld(seed),
    time: 0,
    day: 1,
    player: {
      x: CAMP.x + 60, y: CAMP.y + 40,
      vx: 0, vy: 0, face: -Math.PI / 2, aim: -Math.PI / 2,
      hp: 100, hunger: 100, heat: 100,
      swing: 0, swingT: 0, hurtT: 0, fishing: 0, fishHole: null,
      moving: false,
    },
    inv: { wood: 2, stone: 0, food: 2, flare: 1 },
    fire: { x: CAMP.x, y: CAMP.y, fuel: FIRE_START_FUEL, lit: true },
    pyre: { x: PYRE_SITE.x, y: PYRE_SITE.y, stage: 0 }, // 0 none, 1 built, 2 lit
    windbreaks: [],
    flares: [],
    wolves: [],
    wolvesKilled: 0,
    gathered: 0,
    built: 0,
    blizzard: 0, // seconds left
    blizzardTimer: 55,
    snow: [],
    floaters: [], // {x, y, text, color, t}
    banner: null, // {text, t}
    screen: 'title', // title | play | won | lost
    loseReason: '',
    winDay: 0,
    muted: false,
    stats: { chopped: 0, mined: 0, eaten: 0, stoked: 0 },
  };
}

export function cycleT(g) {
  return g.time % CYCLE_LEN;
}

// 'day' | 'dusk' | 'night' | 'dawn'
export function phaseOf(g) {
  const t = cycleT(g);
  if (t < DAY_LEN) return 'day';
  if (t < DAY_LEN + DUSK_LEN) return 'dusk';
  if (t < DAY_LEN + DUSK_LEN + NIGHT_LEN) return 'night';
  return 'dawn';
}

// 0 at dawn, 1 at next dawn — drives the sun/moon dial and the light.
export function dayFraction(g) {
  return cycleT(g) / CYCLE_LEN;
}

export function isNight(g) {
  const p = phaseOf(g);
  return p === 'night' || p === 'dusk';
}

export function daylight(g) {
  const p = phaseOf(g);
  if (p === 'day') return 1;
  if (p === 'night') return 0;
  const t = cycleT(g);
  if (p === 'dusk') return 1 - (t - DAY_LEN) / DUSK_LEN;
  return (t - DAY_LEN - DUSK_LEN - NIGHT_LEN) / DAWN_LEN;
}

export function advanceClock(g, dt) {
  const before = g.day;
  g.time += dt;
  g.day = Math.floor(g.time / CYCLE_LEN) + 1;
  if (g.day !== before) {
    // A new dawn: a lit pyre means the rescue skiff is already on its way.
    if (g.pyre.stage === 2 && g.screen === 'play') {
      g.screen = 'won';
      g.winDay = g.day;
    }
    return true;
  }
  return false;
}

export function addFloater(g, x, y, text, color) {
  g.floaters.push({ x, y, text, color: color || '#fff', t: 0 });
  if (g.floaters.length > 24) g.floaters.shift();
}

export function setBanner(g, text) {
  g.banner = { text, t: 0 };
}

export function clampVitals(g) {
  const p = g.player;
  p.hp = Math.max(0, Math.min(100, p.hp));
  p.hunger = Math.max(0, Math.min(100, p.hunger));
  p.heat = Math.max(0, Math.min(100, p.heat));
}
