// Screenshot staging: ?shot=1..4 sets up a complete, readable scene with
// the game's own systems — day phase, weather, inventory, buildings and
// wolves — so the cover shows every checklist element at once.
import { CAMP, CYCLE_LEN, DAY_LEN, DUSK_LEN, NIGHT_LEN, PYRE_SITE } from './config.js';
import { phaseOf } from './state.js';

// Put the clock at the wanted phase: day 0.25, dusk 0.97, night 0.5, dawn 0.9.
function setPhase(g, phase, day) {
  const base = (day - 1) * CYCLE_LEN;
  if (phase === 'day') g.time = base + DAY_LEN * 0.25;
  else if (phase === 'dusk') g.time = base + DAY_LEN + DUSK_LEN * 0.7;
  else if (phase === 'night') g.time = base + DAY_LEN + DUSK_LEN + NIGHT_LEN * 0.45;
  else g.time = base + DAY_LEN + DUSK_LEN + NIGHT_LEN + 12;
  g.day = day;
}

function placeWolves(g, spots) {
  g.wolves = spots.map(([x, y]) => ({
    x, y, hp: 100, state: 'stalk', biteT: 0, flee: 0,
    wander: 0, howlT: 99, face: Math.atan2(g.player.y - y, g.player.x - x),
  }));
}

export function stageShot(g, n) {
  const p = g.player;
  g.screen = 'play';
  if (n === 1) {
    // COVER — dusk on Beacon Hill: low sun, first aurora, the built pyre
    // and a windbreak in frame, wolves closing in, full inventory.
    setPhase(g, 'dusk', 2);
    p.x = PYRE_SITE.x - 130; p.y = PYRE_SITE.y + 130;
    p.hp = 86; p.hunger = 72; p.heat = 91;
    g.inv = { wood: 9, stone: 5, food: 4, flare: 2 };
    g.pyre.stage = 1;
    g.windbreaks = [{ x: PYRE_SITE.x - 210, y: PYRE_SITE.y + 60 }];
    g.fire.fuel = 68; g.fire.lit = true;
    placeWolves(g, [
      [PYRE_SITE.x + 260, PYRE_SITE.y - 60],
      [PYRE_SITE.x - 330, PYRE_SITE.y - 120],
      [PYRE_SITE.x + 330, PYRE_SITE.y + 220],
    ]);
    g.blizzard = 0;
  } else if (n === 2) {
    // NIGHT — aurora overhead, wolves closing on the firelight.
    setPhase(g, 'night', 2);
    p.x = CAMP.x - 30; p.y = CAMP.y + 60;
    p.hp = 74; p.hunger = 58; p.heat = 63;
    g.inv = { wood: 5, stone: 2, food: 3, flare: 1 };
    g.pyre.stage = 0;
    g.fire.fuel = 44; g.fire.lit = true;
    g.flares = [{ x: CAMP.x + 150, y: CAMP.y - 60, t: 4 }];
    placeWolves(g, [
      [CAMP.x + 210, CAMP.y - 120],
      [CAMP.x - 190, CAMP.y + 40],
      [CAMP.x + 90, CAMP.y - 240],
      [CAMP.x - 320, CAMP.y - 180],
    ]);
    g.blizzard = 0;
  } else if (n === 3) {
    // DAY BLIZZARD — gathering in the storm: chopping a pine by the lake.
    setPhase(g, 'day', 3);
    p.x = 760; p.y = 620;
    p.hp = 92; p.hunger = 81; p.heat = 55;
    g.inv = { wood: 6, stone: 3, food: 2, flare: 1 };
    g.pyre.stage = 0;
    g.fire.fuel = 30; g.fire.lit = true;
    g.blizzard = 22;
    g.blizzardTimer = 999;
    placeWolves(g, []);
  } else if (n === 4) {
    // DAWN — the pyre burns on Beacon Hill, rescue at first light.
    setPhase(g, 'dawn', 3);
    p.x = PYRE_SITE.x - 90; p.y = PYRE_SITE.y + 110;
    p.hp = 68; p.hunger = 49; p.heat = 77;
    g.inv = { wood: 2, stone: 1, food: 5, flare: 0 };
    g.pyre.stage = 2;
    g.fire.fuel = 52; g.fire.lit = true;
    g.windbreaks = [{ x: PYRE_SITE.x - 160, y: PYRE_SITE.y + 60 }];
    placeWolves(g, [[PYRE_SITE.x + 260, PYRE_SITE.y + 190]]);
    g.blizzard = 0;
    g.banner = { text: 'THE PYRE BURNS — hold till dawn', t: 0 };
  }
  return phaseOf(g);
}
