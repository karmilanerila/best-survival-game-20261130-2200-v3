// World layout: where the pines, rocks, berry bushes and ice holes stand.
// Generated once from the seed; the camp, the frozen lake and the beacon
// hill are fixed landmarks so the player can learn the valley.
import { CAMP, LAKE, PYRE_SITE, WORLD_W, WORLD_H } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

function farFromLandmarks(x, y) {
  const dc = Math.hypot(x - CAMP.x, y - CAMP.y);
  const dl = Math.hypot((x - LAKE.x) / 1.4, (y - LAKE.y) / 1.4);
  const dp = Math.hypot(x - PYRE_SITE.x, y - PYRE_SITE.y);
  return dc > 220 && dl > 190 && dp > 170;
}

function scatter(rng, count, margin, test) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const x = range(rng, margin, WORLD_W - margin);
    const y = range(rng, margin, WORLD_H - margin);
    if (test && !test(x, y)) continue;
    out.push({ x, y });
  }
  return out;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const trees = scatter(rng, 64, 60, farFromLandmarks).map((p) => ({
    ...p,
    hp: 3,
    size: range(rng, 0.85, 1.25),
    sway: rng() * Math.PI * 2,
  }));
  const rocks = scatter(rng, 26, 60, farFromLandmarks).map((p) => ({
    ...p,
    hp: 3,
    size: range(rng, 0.8, 1.4),
  }));
  const bushes = scatter(rng, 22, 80, farFromLandmarks).map((p) => ({
    ...p,
    food: 3,
    regrow: 0,
  }));
  const holes = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + range(rng, -0.4, 0.4);
    holes.push({
      x: LAKE.x + Math.cos(a) * LAKE.rx * 0.55,
      y: LAKE.y + Math.sin(a) * LAKE.ry * 0.55,
      cooldown: 0,
    });
  }
  // Snow drifts: soft bumps the renderer shades, purely decorative.
  const drifts = scatter(rng, 90, 40, null).map((p) => ({
    ...p,
    rx: range(rng, 26, 90),
    ry: range(rng, 12, 34),
    shade: range(rng, -8, 10),
  }));
  // Pine clusters near the map edges, so the treeline reads as a forest.
  const treeline = [];
  for (let i = 0; i < 46; i++) {
    const edge = rangeInt(rng, 0, 3);
    let x, y;
    if (edge === 0) { x = range(rng, 0, WORLD_W); y = range(rng, 8, 60); }
    else if (edge === 1) { x = range(rng, 0, WORLD_W); y = range(rng, WORLD_H - 60, WORLD_H - 8); }
    else if (edge === 2) { x = range(rng, 8, 60); y = range(rng, 0, WORLD_H); }
    else { x = range(rng, WORLD_W - 60, WORLD_W - 8); y = range(rng, 0, WORLD_H); }
    treeline.push({ x, y, size: range(rng, 1.0, 1.5), sway: rng() * 6 });
  }
  return { trees, rocks, bushes, holes, drifts, treeline };
}
