// Headless play-test (?selftest=1): drives the real update functions with
// a scripted fake input for a few hundred ticks and reports what happened
// into the page, so a headless run can prove the game plays — chop a pine,
// mine a rock, eat, stoke, build, survive a night, meet a wolf.
// Not part of normal play; the game never loads it unless asked.
import { PYRE_SITE } from './config.js';
import { advanceClock, isNight } from './state.js';
import { updatePlayer } from './player.js';
import { updateWolves } from './wolves.js';
import { updateWeather } from './weather.js';

function fakeInput() {
  return {
    keys: new Set(), mouseX: 0, mouseY: 0,
    mouseDown: false, clicked: false, pressed: new Set(),
  };
}

function press(input, code) {
  input.keys.add(code);
  input.pressed.add(code);
}

function release(input, code) {
  input.keys.delete(code);
}

function tick(g, input, dt, sfx) {
  g.player.aimX = g.player.x + 100;
  g.player.aimY = g.player.y;
  advanceClock(g, dt);
  updatePlayer(g, input, dt, sfx);
  updateWolves(g, dt, sfx);
  updateWeather(g, dt);
  input.pressed.clear();
  input.clicked = false;
}

export function runSelfTest(g) {
  const noop = () => {};
  const input = fakeInput();
  const out = { steps: [] };
  const step = (name, ok, detail) => out.steps.push({ name, ok, detail });
  g.screen = 'play';
  const dt = 1 / 60;

  // Walk right for 2 seconds.
  const x0 = g.player.x;
  press(input, 'KeyD');
  for (let i = 0; i < 120; i++) tick(g, input, dt, noop);
  release(input, 'KeyD');
  step('move', g.player.x > x0 + 100, `x ${Math.round(x0)} -> ${Math.round(g.player.x)}`);

  // Chop the nearest tree until wood grows.
  const wood0 = g.inv.wood;
  const tree = g.world.trees.find((t) => t.hp > 0);
  g.player.x = tree.x - 40;
  g.player.y = tree.y;
  for (let i = 0; i < 400 && g.inv.wood < wood0 + 3; i++) {
    input.clicked = true;
    tick(g, input, dt, noop);
  }
  step('chop', g.inv.wood > wood0, `wood ${wood0} -> ${g.inv.wood}`);

  // Mine a rock.
  const stone0 = g.inv.stone;
  const rock = g.world.rocks.find((r) => r.hp > 0);
  g.player.x = rock.x - 40;
  g.player.y = rock.y;
  for (let i = 0; i < 400 && g.inv.stone < stone0 + 3; i++) {
    input.clicked = true;
    tick(g, input, dt, noop);
  }
  step('mine', g.inv.stone > stone0, `stone ${stone0} -> ${g.inv.stone}`);

  // Eat: hunger must rise.
  g.player.hunger = 50;
  g.inv.food = 2;
  press(input, 'KeyQ');
  tick(g, input, dt, noop);
  step('eat', g.player.hunger > 50, `hunger 50 -> ${Math.round(g.player.hunger)}`);

  // Stoke: fire fuel must rise.
  g.player.x = g.fire.x + 40;
  g.player.y = g.fire.y + 40;
  g.fire.fuel = 20;
  g.inv.wood = 5;
  press(input, 'KeyF');
  tick(g, input, dt, noop);
  step('stoke', g.fire.fuel > 20, `fuel 20 -> ${Math.round(g.fire.fuel)}`);

  // Build a windbreak, then the pyre, then light it.
  g.inv.wood = 20;
  g.inv.stone = 10;
  press(input, 'Digit1');
  tick(g, input, dt, noop);
  step('windbreak', g.windbreaks.length === 1, `windbreaks ${g.windbreaks.length}`);
  g.player.x = PYRE_SITE.x;
  g.player.y = PYRE_SITE.y + 40;
  press(input, 'Digit2');
  tick(g, input, dt, noop);
  step('pyre-build', g.pyre.stage === 1, `stage ${g.pyre.stage}`);
  press(input, 'Digit3');
  tick(g, input, dt, noop);
  step('pyre-light', g.pyre.stage === 2, `stage ${g.pyre.stage}`);

  // Survive a full night: jump to night, run 100 seconds, stay alive.
  // (Un-light the pyre first, or the dawn would end the run as a win.)
  g.pyre.stage = 1;
  g.time = 120 + 15 + 5; // night, day 1
  g.player.hp = 100;
  g.player.heat = 100;
  g.player.x = g.fire.x + 30;
  g.player.y = g.fire.y + 30;
  for (let i = 0; i < 6000; i++) tick(g, input, dt, noop);
  step('night-alive', g.screen === 'play' && isNight(g) === false, `screen ${g.screen} day ${g.day} hp ${Math.round(g.player.hp)}`);

  // Wolves appear at night and can be hurt.
  g.time = 120 + 15 + 5;
  g.player.x = g.fire.x + 200;
  g.player.y = g.fire.y;
  for (let i = 0; i < 600; i++) tick(g, input, dt, noop);
  const wolves = g.wolves.filter((w) => w.hp > 0).length;
  step('wolves-spawn', wolves > 0, `wolves alive ${wolves}`);
  if (wolves > 0) {
    // Nearest wolf, so the test never chases one that fled to the edge.
    const w = g.wolves.reduce((a, b) =>
      Math.hypot(a.x - g.player.x, a.y - g.player.y) < Math.hypot(b.x - g.player.x, b.y - g.player.y) ? a : b);
    g.player.x = w.x - 40;
    g.player.y = w.y;
    g.player.aimX = w.x;
    g.player.aimY = w.y;
    const hp0 = w.hp;
    input.clicked = true;
    tick(g, input, dt, noop);
    step('hatchet-hit', w.hp < hp0, `wolf hp ${hp0} -> ${w.hp}`);
  }

  out.ok = out.steps.every((s) => s.ok);
  out.screen = g.screen;
  out.day = g.day;
  out.inv = g.inv;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = JSON.stringify(out);
  document.body.appendChild(pre);
  document.title = out.ok ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  return out;
}
