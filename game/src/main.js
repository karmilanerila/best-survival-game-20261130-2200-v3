// FROSTFALL boot: canvas, loop, and the wiring between input, player,
// wolves, weather and the renderer. Nothing here knows how a wolf thinks
// or a pine draws — it only calls the modules that do.
import { VIEW_H, VIEW_W } from './config.js';
import { createGame, advanceClock } from './state.js';
import { createInput, endFrame, wasPressed } from './input.js';
import { updatePlayer } from './player.js';
import { updateWolves } from './wolves.js';
import { initSnow, updateWeather } from './weather.js';
import { render } from './render.js';
import { createSfx } from './audio.js';
import { stageShot } from './shots.js';
import { runSelfTest } from './selftest.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const game = createGame(seed);
const input = createInput(canvas);
const sfx = createSfx();
initSnow(game, 130);

// Camera: the player aims with the mouse, so aim needs world coordinates.
function updateAim() {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  const mx = (input.mouseX - 0) * scaleX;
  const my = (input.mouseY - 0) * scaleY;
  const camX = Math.max(0, Math.min(2400 - VIEW_W, game.player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(1700 - VIEW_H, game.player.y - VIEW_H / 2));
  game.player.aimX = camX + mx;
  game.player.aimY = camY + my;
}

const shot = Number(params.get('shot') || 0);
if (params.get('selftest') === '1') {
  runSelfTest(game);
} else if (shot >= 1 && shot <= 4) {
  stageShot(game, shot);
  // Let the staged scene settle one frame before the screenshot lands.
  game.time += 0.4;
} else if (params.get('autoplay') === '1') {
  game.screen = 'play';
}

function startGame() {
  if (game.screen !== 'title') return;
  game.screen = 'play';
  sfx.unlock();
  sfx.play('pickup');
}

canvas.addEventListener('mousedown', () => {
  sfx.unlock();
  startGame();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && game.screen === 'title') startGame();
  if (e.code === 'KeyR' && (game.screen === 'won' || game.screen === 'lost')) {
    window.location.reload();
  }
  if (e.code === 'KeyM') {
    game.muted = !game.muted;
    sfx.setMuted(game.muted);
  }
});

let last = performance.now();
let wonPlayed = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateAim();
  // E gathers like a click, for players who prefer the keyboard.
  if (wasPressed(input, 'KeyE') && game.screen === 'play') input.clicked = true;
  if (game.screen === 'play') {
    advanceClock(game, dt);
    updatePlayer(game, input, dt, (n) => sfx.play(n));
    updateWolves(game, dt, (n) => sfx.play(n));
    updateWeather(game, dt);
    if (game.screen === 'won' && !wonPlayed) {
      wonPlayed = true;
      sfx.play('win');
    }
  } else {
    // Title and end screens still let the snow fall.
    updateWeather(game, dt);
  }
  render(ctx, game);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
