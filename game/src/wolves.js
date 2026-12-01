// Frostwolves: they den at the treeline, stalk by night, and only the
// fire's light, a burning flare, or a hatchet keeps them off the warden.
import {
  CAMP, FIRE_RADIUS, FLARE_RADIUS, WOLF_BITE, WOLF_HP,
  WOLF_SPEED, WOLF_STALK_SPEED, WORLD_H, WORLD_W,
} from './config.js';
import { isNight } from './state.js';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function spawnWolves(g) {
  const want = isNight(g) ? Math.min(2 + g.day, 6) : 0;
  const alive = g.wolves.filter((w) => w.hp > 0).length;
  if (alive >= want) return;
  const edge = Math.floor(Math.random() * 4);
  let x, y;
  if (edge === 0) { x = Math.random() * WORLD_W; y = 30; }
  else if (edge === 1) { x = Math.random() * WORLD_W; y = WORLD_H - 30; }
  else if (edge === 2) { x = 30; y = Math.random() * WORLD_H; }
  else { x = WORLD_W - 30; y = Math.random() * WORLD_H; }
  g.wolves.push({
    x, y, hp: WOLF_HP, state: 'stalk', biteT: 0, flee: 0,
    wander: Math.random() * Math.PI * 2, howlT: 2 + Math.random() * 4,
  });
}

function wolfAfraid(g, w) {
  if (g.fire.lit && dist(w.x, w.y, g.fire.x, g.fire.y) < FIRE_RADIUS + 30) return true;
  return g.flares.some((f) => dist(w.x, w.y, f.x, f.y) < FLARE_RADIUS);
}

export function updateWolves(g, dt, sfx) {
  spawnWolves(g);
  const p = g.player;
  for (const w of g.wolves) {
    if (w.hp <= 0) continue;
    if (w.flee > 0) w.flee -= dt;
    if (w.biteT > 0) w.biteT -= dt;
    if (w.howlT > 0) {
      w.howlT -= dt;
      if (w.howlT <= 0) { sfx('howl'); w.howlT = 9 + Math.random() * 8; }
    }
    const d = dist(w.x, w.y, p.x, p.y);
    const afraid = wolfAfraid(g, w);
    let speed = 0;
    let tx = w.x;
    let ty = w.y;
    if (w.flee > 0 || afraid) {
      // Run from the warden and the light.
      const away = Math.atan2(w.y - p.y, w.x - p.x);
      tx = w.x + Math.cos(away) * 100;
      ty = w.y + Math.sin(away) * 100;
      speed = WOLF_SPEED * 1.15;
      w.state = 'flee';
    } else if (d < 260) {
      tx = p.x; ty = p.y;
      speed = WOLF_SPEED;
      w.state = 'chase';
    } else if (d < 520) {
      tx = p.x; ty = p.y;
      speed = WOLF_STALK_SPEED;
      w.state = 'stalk';
    } else {
      w.wander += (Math.random() - 0.5) * 2 * dt;
      tx = w.x + Math.cos(w.wander) * 100;
      ty = w.y + Math.sin(w.wander) * 100;
      speed = WOLF_STALK_SPEED * 0.6;
      w.state = 'stalk';
    }
    const dx = tx - w.x;
    const dy = ty - w.y;
    const len = Math.hypot(dx, dy) || 1;
    w.x += (dx / len) * speed * dt;
    w.y += (dy / len) * speed * dt;
    // Wolves den in the valley — never let one run off the map, or the
    // player could never reach it.
    w.x = Math.max(24, Math.min(WORLD_W - 24, w.x));
    w.y = Math.max(24, Math.min(WORLD_H - 24, w.y));
    w.face = Math.atan2(dy, dx);
    // Bite when close enough, then back off a beat.
    if (d < 34 && w.biteT <= 0 && w.flee <= 0 && g.screen === 'play') {
      p.hp -= WOLF_BITE;
      p.hurtT = 0.5;
      w.biteT = 1.4;
      w.flee = 0.5;
      sfx('bite');
      if (p.hp <= 0) {
        g.screen = 'lost';
        g.loseReason = 'The frostwolves got you.';
      }
    }
  }
  g.wolves = g.wolves.filter((w) => w.hp > 0);
}

export function wolvesNear(g) {
  const p = g.player;
  return g.wolves.some((w) => w.hp > 0 && dist(w.x, w.y, p.x, p.y) < 420);
}
