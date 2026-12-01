// Weather: falling snow, blizzard fronts that cut visibility and freeze
// faster, and the aurora that ribbons across the night sky.
import { VIEW_W, VIEW_H } from './config.js';
import { isNight } from './state.js';

export function initSnow(g, count) {
  g.snow = [];
  for (let i = 0; i < count; i++) {
    g.snow.push({
      x: Math.random() * VIEW_W,
      y: Math.random() * VIEW_H,
      s: 1 + Math.random() * 2.4,
      v: 24 + Math.random() * 46,
      drift: Math.random() * Math.PI * 2,
    });
  }
}

export function updateWeather(g, dt) {
  // Blizzard fronts roll in on a timer, more often after day 2.
  g.blizzardTimer -= dt;
  if (g.blizzardTimer <= 0 && g.blizzard <= 0) {
    g.blizzard = 16 + Math.random() * 14;
    g.blizzardTimer = 70 + Math.random() * 60;
    g.banner = { text: 'BLIZZARD — get to the fire!', t: 0 };
  }
  if (g.blizzard > 0) g.blizzard -= dt;

  const wind = g.blizzard > 0 ? 150 : 26;
  const fall = g.blizzard > 0 ? 2.4 : 1;
  for (const f of g.snow) {
    f.y += f.v * fall * dt;
    f.x += (wind * dt * 0.4) + Math.sin(f.drift + g.time * 1.4) * 14 * dt;
    if (f.y > VIEW_H + 4) { f.y = -4; f.x = Math.random() * VIEW_W; }
    if (f.x > VIEW_W + 4) f.x = -4;
    if (f.x < -4) f.x = VIEW_W + 4;
  }
}

// How much of the world the player can see right now (1 = clear day).
export function visibility(g) {
  let v = 1;
  if (isNight(g)) v = 0.62;
  if (g.blizzard > 0) v = 0.38;
  return v;
}

// Aurora ribbons: three slow sine bands, only at night.
export function auroraBands(t) {
  const bands = [];
  for (let i = 0; i < 3; i++) {
    bands.push({
      baseY: 60 + i * 52,
      amp: 26 + i * 9,
      speed: 0.11 + i * 0.05,
      phase: i * 2.1,
      hue: 150 + i * 28,
      alpha: 0.16 - i * 0.035,
    });
  }
  return bands.map((b) => ({ ...b, t }));
}
