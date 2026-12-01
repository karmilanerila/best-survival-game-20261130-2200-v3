// The warden: movement, the cold/hunger clock, and every verb — chop,
// mine, gather, fish, eat, stoke the fire, build, light the pyre, flare.
import {
  BUILD_CAMP_RANGE, BUSH_FOOD, BUSH_REGROW, CAMP, COLD_HP_DRAIN,
  FIRE_FUEL_BURN, FIRE_RADIUS, FLARE_COST_WOOD, FLARE_RADIUS, FLARE_TIME,
  HATCHET_ARC, HATCHET_DAMAGE, HATCHET_RANGE, HEAT_DRAIN_BLIZZARD,
  HEAT_DRAIN_DAY, HEAT_DRAIN_NIGHT, HEAT_NEAR_FIRE, HOLE_CHANNEL,
  HOLE_COOLDOWN, HOLE_FOOD, HUNGER_DRAIN, INTERACT_RANGE,
  LIGHT_COST_WOOD, PLAYER_RADIUS, PLAYER_SPEED, PYRE_COST_STONE,
  PYRE_COST_WOOD, PYRE_SITE, ROCK_HITS, STARVE_HP_DRAIN, STOKE_FUEL,
  STOKE_WOOD, TREE_HITS, WINDBREAK_COST_WOOD, WINDBREAK_RADIUS,
  WORLD_H, WORLD_W, WOLF_MEAT,
} from './config.js';
import { addFloater, clampVitals, daylight, isNight, setBanner } from './state.js';
import { axis, wasPressed } from './input.js';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function nearFire(g) {
  return g.fire.lit && dist(g.player.x, g.player.y, g.fire.x, g.fire.y) < FIRE_RADIUS;
}

function nearWindbreak(g) {
  return g.windbreaks.some((w) => dist(g.player.x, g.player.y, w.x, w.y) < WINDBREAK_RADIUS);
}

export function nearestInteractable(g) {
  const p = g.player;
  let best = null;
  let bestD = INTERACT_RANGE;
  const consider = (kind, x, y, ref) => {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = { kind, x, y, ref }; }
  };
  for (const t of g.world.trees) if (t.hp > 0) consider('tree', t.x, t.y, t);
  for (const r of g.world.rocks) if (r.hp > 0) consider('rock', r.x, r.y, r);
  for (const b of g.world.bushes) if (b.food > 0) consider('bush', b.x, b.y, b);
  for (const h of g.world.holes) if (h.cooldown <= 0) consider('hole', h.x, h.y, h);
  return best;
}

function chop(g, target, sfx) {
  const p = g.player;
  p.swing = 1;
  p.swingT = 0;
  sfx('chop');
  if (target.kind === 'tree') {
    target.ref.hp -= 1;
    g.inv.wood += 1;
    g.gathered += 1;
    g.stats.chopped += 1;
    addFloater(g, target.x, target.y - 30, '+1 wood', '#ffd27a');
    if (target.ref.hp <= 0) addFloater(g, target.x, target.y - 52, 'pine felled', '#cfe8ff');
  } else if (target.kind === 'rock') {
    target.ref.hp -= 1;
    g.inv.stone += 1;
    g.gathered += 1;
    g.stats.mined += 1;
    addFloater(g, target.x, target.y - 26, '+1 stone', '#cfd6dd');
  } else if (target.kind === 'bush') {
    target.ref.food -= 1;
    g.inv.food += 1;
    g.gathered += 1;
    addFloater(g, target.x, target.y - 24, '+1 berries', '#ff9db1');
    if (target.ref.food <= 0) target.ref.regrow = BUSH_REGROW;
  }
}

function updateVitals(g, dt) {
  const p = g.player;
  const night = isNight(g);
  let drain = night ? HEAT_DRAIN_NIGHT : HEAT_DRAIN_DAY;
  if (g.blizzard > 0) drain = HEAT_DRAIN_BLIZZARD;
  if (nearWindbreak(g)) drain *= 0.5;
  if (nearFire(g)) p.heat += HEAT_NEAR_FIRE * dt;
  else p.heat -= drain * dt;
  p.hunger -= HUNGER_DRAIN * dt;
  if (p.heat <= 0) p.hp -= COLD_HP_DRAIN * dt;
  if (p.hunger <= 0) p.hp -= STARVE_HP_DRAIN * dt;
  if (p.hp <= 0) {
    g.screen = 'lost';
    g.loseReason = p.heat <= 0 ? 'The cold took you.' : 'Hunger took you.';
  }
  clampVitals(g);
}

function updateFire(g, dt) {
  if (!g.fire.lit) return;
  g.fire.fuel -= FIRE_FUEL_BURN * dt;
  if (g.fire.fuel <= 0) {
    g.fire.fuel = 0;
    g.fire.lit = false;
    setBanner(g, 'THE FIRE DIED — stoke it with wood (F)');
  }
}

function tryBuild(g, input, sfx) {
  const p = g.player;
  if (wasPressed(input, 'Digit1')) {
    if (g.inv.wood < WINDBREAK_COST_WOOD) {
      setBanner(g, `Windbreak needs ${WINDBREAK_COST_WOOD} wood`);
    } else if (dist(p.x, p.y, CAMP.x, CAMP.y) > BUILD_CAMP_RANGE) {
      setBanner(g, 'Windbreaks go up around the camp');
    } else {
      g.inv.wood -= WINDBREAK_COST_WOOD;
      g.windbreaks.push({ x: p.x, y: p.y });
      g.built += 1;
      sfx('build');
      addFloater(g, p.x, p.y - 30, 'windbreak raised', '#9fe8c0');
    }
  }
  if (wasPressed(input, 'Digit2')) {
    if (g.pyre.stage !== 0) return;
    if (dist(p.x, p.y, PYRE_SITE.x, PYRE_SITE.y) > 130) {
      setBanner(g, 'The pyre belongs on the beacon hill (north-east)');
    } else if (g.inv.wood < PYRE_COST_WOOD || g.inv.stone < PYRE_COST_STONE) {
      setBanner(g, `Pyre needs ${PYRE_COST_WOOD} wood + ${PYRE_COST_STONE} stone`);
    } else {
      g.inv.wood -= PYRE_COST_WOOD;
      g.inv.stone -= PYRE_COST_STONE;
      g.pyre.stage = 1;
      g.built += 1;
      sfx('build');
      setBanner(g, 'Pyre built — light it (3) and survive till dawn');
    }
  }
  if (wasPressed(input, 'Digit3')) {
    if (g.pyre.stage !== 1) return;
    if (dist(p.x, p.y, PYRE_SITE.x, PYRE_SITE.y) > 130) {
      setBanner(g, 'Stand at the pyre to light it');
    } else if (g.inv.wood < LIGHT_COST_WOOD) {
      setBanner(g, `Lighting the pyre needs ${LIGHT_COST_WOOD} wood`);
    } else {
      g.inv.wood -= LIGHT_COST_WOOD;
      g.pyre.stage = 2;
      sfx('flare');
      setBanner(g, 'THE PYRE BURNS — hold till dawn for rescue');
    }
  }
}

function updateFishing(g, dt, sfx) {
  const p = g.player;
  if (p.fishing <= 0) return;
  p.fishing -= dt;
  if (p.fishing <= 0 && p.fishHole) {
    const hole = p.fishHole;
    hole.cooldown = HOLE_COOLDOWN;
    g.inv.food += HOLE_FOOD;
    g.gathered += HOLE_FOOD;
    sfx('pickup');
    addFloater(g, hole.x, hole.y - 24, `+${HOLE_FOOD} fish`, '#9fd8ff');
    p.fishHole = null;
  }
}

export function updatePlayer(g, input, dt, sfx) {
  const p = g.player;
  if (g.screen !== 'play') return;

  // Movement (WASD / arrows), clamped to the valley.
  const mx = axis(input, 'KeyA', 'KeyD') + axis(input, 'ArrowLeft', 'ArrowRight');
  const my = axis(input, 'KeyW', 'KeyS') + axis(input, 'ArrowUp', 'ArrowDown');
  const len = Math.hypot(mx, my) || 1;
  const slow = p.fishing > 0 ? 0 : 1;
  p.vx = (mx / len) * PLAYER_SPEED * slow;
  p.vy = (my / len) * PLAYER_SPEED * slow;
  p.moving = (mx !== 0 || my !== 0) && slow === 1;
  if (p.moving) p.face = Math.atan2(p.vy, p.vx);
  p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, p.x + p.vx * dt));
  p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, p.y + p.vy * dt));

  // Aim follows the mouse (screen space -> world space handled by caller).
  p.aim = Math.atan2(p.aimY - p.y, p.aimX - p.x);
  if (p.swingT > 0) p.swingT -= dt;
  if (p.swingT <= 0) p.swing = 0;
  if (p.hurtT > 0) p.hurtT -= dt;

  // Swing the hatchet: hits wolves first, then the nearest resource.
  if (input.clicked && p.swingT <= 0 && p.fishing <= 0) {
    let hitWolf = false;
    for (const w of g.wolves) {
      if (w.hp <= 0) continue;
      const d = dist(p.x, p.y, w.x, w.y);
      if (d < HATCHET_RANGE + 14) {
        const ang = Math.atan2(w.y - p.y, w.x - p.x);
        let diff = Math.abs(ang - p.aim);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < HATCHET_ARC) {
          w.hp -= HATCHET_DAMAGE;
          w.flee = 1.2;
          hitWolf = true;
          sfx('hit');
          addFloater(g, w.x, w.y - 24, `-${HATCHET_DAMAGE}`, '#ff8f8f');
          if (w.hp <= 0) {
            g.wolvesKilled += 1;
            g.inv.food += WOLF_MEAT;
            addFloater(g, w.x, w.y - 44, `+${WOLF_MEAT} meat`, '#ffb199');
          }
        }
      }
    }
    if (!hitWolf) {
      const target = nearestInteractable(g);
      if (target && target.kind === 'hole') {
        p.fishing = HOLE_CHANNEL;
        p.fishHole = target.ref;
        sfx('splash');
      } else if (target) {
        chop(g, target, sfx);
      } else {
        p.swing = 1;
        p.swingT = 0.28;
        sfx('swing');
      }
    } else {
      p.swing = 1;
      p.swingT = 0.28;
    }
  }

  // Eat (Q), stoke (F), flare (G).
  if (wasPressed(input, 'KeyQ')) {
    if (g.inv.food > 0 && (p.hunger < 100 || p.hp < 100)) {
      g.inv.food -= 1;
      p.hunger = Math.min(100, p.hunger + 26);
      p.hp = Math.min(100, p.hp + 6);
      g.stats.eaten += 1;
      sfx('eat');
      addFloater(g, p.x, p.y - 34, '+26 food', '#ffb199');
    } else if (g.inv.food <= 0) setBanner(g, 'No food — gather berries or fish the ice holes');
  }
  if (wasPressed(input, 'KeyF')) {
    if (!nearFire(g)) setBanner(g, 'Stand by the campfire to stoke it');
    else if (g.inv.wood < STOKE_WOOD) setBanner(g, 'No wood to stoke with');
    else {
      g.inv.wood -= STOKE_WOOD;
      g.fire.fuel = Math.min(100, g.fire.fuel + STOKE_FUEL);
      g.fire.lit = true;
      g.stats.stoked += 1;
      sfx('stoke');
      addFloater(g, g.fire.x, g.fire.y - 40, 'fire stoked', '#ffb347');
    }
  }
  if (wasPressed(input, 'KeyG')) {
    if (g.inv.wood < FLARE_COST_WOOD) setBanner(g, 'A flare costs 1 wood');
    else {
      g.inv.wood -= FLARE_COST_WOOD;
      g.flares.push({ x: p.x + Math.cos(p.aim) * 46, y: p.y + Math.sin(p.aim) * 46, t: FLARE_TIME });
      sfx('flare');
    }
  }

  tryBuild(g, input, sfx);
  updateFishing(g, dt, sfx);
  updateFire(g, dt);
  updateVitals(g, dt);

  // Bushes regrow; holes cool down; flares burn out.
  for (const b of g.world.bushes) {
    if (b.food <= 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.food = 3;
    }
  }
  for (const h of g.world.holes) if (h.cooldown > 0) h.cooldown -= dt;
  for (const f of g.flares) f.t -= dt;
  g.flares = g.flares.filter((f) => f.t > 0);
  for (const f of g.floaters) f.t += dt;
  g.floaters = g.floaters.filter((f) => f.t < 1.4);
  if (g.banner) {
    g.banner.t += dt;
    if (g.banner.t > 4) g.banner = null;
  }
}

// One-line hint for the bottom of the screen, from what is in reach.
export function contextHint(g) {
  const p = g.player;
  if (p.fishing > 0) return 'Fishing… hold still';
  if (nearFire(g)) return 'F — stoke fire (1 wood)   •   Q — eat   •   1 — windbreak (4 wood)';
  const t = nearestInteractable(g);
  if (t) {
    if (t.kind === 'tree') return 'Click — chop pine (+1 wood)';
    if (t.kind === 'rock') return 'Click — mine stone (+1 stone)';
    if (t.kind === 'bush') return 'Click — pick berries (+1 food)';
    if (t.kind === 'hole') return 'Click — fish the ice hole';
  }
  if (g.pyre.stage === 0 && dist(p.x, p.y, PYRE_SITE.x, PYRE_SITE.y) < 130) {
    return '2 — build the signal pyre (8 wood + 4 stone)';
  }
  if (g.pyre.stage === 1 && dist(p.x, p.y, PYRE_SITE.x, PYRE_SITE.y) < 130) {
    return '3 — light the pyre (3 wood)';
  }
  if (g.pyre.stage === 2) return 'Pyre lit — survive till dawn!';
  return 'WASD move • Click chop / fight • E gather • G flare (1 wood)';
}
