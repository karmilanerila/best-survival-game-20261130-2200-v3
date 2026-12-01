// Every pixel: the valley, the warden, the wolves, the firelight, the
// aurora, and the HUD — drawn on one canvas in the world's own palette
// (snow blue, pine green, ember orange) so the HUD reads as part of it.
import {
  CAMP, FIRE_RADIUS, LAKE, PLAYER_RADIUS, PYRE_SITE, VIEW_H, VIEW_W,
  WORLD_H, WORLD_W,
} from './config.js';
import { dayFraction, daylight, isNight, phaseOf } from './state.js';
import { auroraBands, visibility } from './weather.js';
import { contextHint } from './player.js';
import { wolvesNear } from './wolves.js';

const INK = '#16222e';
const SNOW = '#dfe9f2';
const SNOW_SHADE = '#c3d4e4';
const PINE = '#1e4d3a';
const PINE_SNOW = '#dcebf5';
const EMBER = '#ff9a3c';
const FLAME = '#ffc46b';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#23384a';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    rr(ctx, x, y, Math.max(6, w * frac), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(frac * 100)}`, x + w - 6, y + h / 2 + 0.5);
}

function drawPine(ctx, x, y, s, sway, t) {
  const lean = Math.sin(t * 0.9 + sway) * 1.5;
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 14 * s);
  ctx.fillStyle = PINE;
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 8) * s;
    const yy = y - (8 + i * 16) * s;
    ctx.beginPath();
    ctx.moveTo(x + lean * (i + 1) * 0.3 - w / 2, yy + 12 * s);
    ctx.lineTo(x + lean * (i + 1) * 0.3, yy - 8 * s);
    ctx.lineTo(x + lean * (i + 1) * 0.3 + w / 2, yy + 12 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PINE_SNOW;
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y - 34 * s);
  ctx.lineTo(x, y - 46 * s);
  ctx.lineTo(x + 11 * s, y - 34 * s);
  ctx.closePath();
  ctx.fill();
}

function drawWolf(ctx, w, t) {
  const bob = Math.sin(t * 9 + w.x) * 1.5;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.3);
  ctx.rotate(w.face || 0);
  ctx.fillStyle = 'rgba(10,18,28,0.25)';
  ctx.beginPath();
  ctx.ellipse(-2, 10, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d3dd';
  ctx.beginPath();
  ctx.ellipse(-16, -4, 16, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Head, ears, snout.
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath();
  ctx.arc(24, -2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -10); ctx.lineTo(21, -19); ctx.lineTo(26, -10);
  ctx.moveTo(26, -11); ctx.lineTo(30, -19); ctx.lineTo(33, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d5dde6';
  ctx.beginPath();
  ctx.ellipse(33, 1, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(38, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Eyes glow red after dark.
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(24, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, g, camX, camY) {
  const p = g.player;
  const x = p.x - camX;
  const y = p.y - camY;
  const walk = p.moving ? Math.sin(g.time * 12) * 3 : 0;
  ctx.fillStyle = 'rgba(10,18,28,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Parka body.
  ctx.fillStyle = p.hurtT > 0 && Math.floor(g.time * 12) % 2 === 0 ? '#ff6b5e' : '#2e6f6a';
  ctx.beginPath();
  ctx.ellipse(x, y + 2 + walk * 0.3, 13, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // Red scarf.
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(x - 12, y - 6, 24, 5);
  // Hooded head.
  ctx.fillStyle = '#274b47';
  ctx.beginPath();
  ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x + Math.cos(p.face) * 3, y - 15 + Math.sin(p.face) * 3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Lantern glow dot at the belt.
  ctx.fillStyle = FLAME;
  ctx.beginPath();
  ctx.arc(x + 10, y + 8, 3, 0, Math.PI * 2);
  ctx.fill();
  // Hatchet swing arc.
  if (p.swing > 0) {
    const a0 = p.aim - 0.9;
    const a1 = p.aim + 0.9;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34, a0, a1);
    ctx.stroke();
    const hx = x + Math.cos(p.aim) * 34;
    const hy = y + Math.sin(p.aim) * 34;
    ctx.fillStyle = '#8a97a3';
    ctx.fillRect(hx - 4, hy - 4, 8, 8);
  }
  // Fishing line.
  if (p.fishing > 0 && p.fishHole) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(p.fishHole.x - camX, p.fishHole.y - camY);
    ctx.stroke();
  }
}

function drawFire(ctx, g, camX, camY) {
  const f = g.fire;
  const x = f.x - camX;
  const y = f.y - camY;
  if (x < -80 || x > VIEW_W + 80 || y < -80 || y > VIEW_H + 80) return;
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d2c1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 4); ctx.lineTo(x + 18, y + 10);
  ctx.moveTo(x + 18, y + 4); ctx.lineTo(x - 18, y + 10);
  ctx.stroke();
  if (f.lit) {
    const fl = 1 + Math.sin(g.time * 9) * 0.14 + Math.sin(g.time * 23) * 0.08;
    for (let i = 0; i < 3; i++) {
      const h = (26 - i * 7) * fl * (0.7 + f.fuel / 140);
      ctx.fillStyle = i === 0 ? EMBER : i === 1 ? FLAME : '#fff3c4';
      ctx.beginPath();
      ctx.moveTo(x - (10 - i * 3), y + 6);
      ctx.quadraticCurveTo(x - (8 - i * 2), y - h * 0.6, x, y - h);
      ctx.quadraticCurveTo(x + (8 - i * 2), y - h * 0.6, x + (10 - i * 3), y + 6);
      ctx.closePath();
      ctx.fill();
    }
    // Smoke.
    ctx.fillStyle = 'rgba(200,210,220,0.35)';
    for (let i = 0; i < 4; i++) {
      const sy = y - 30 - ((g.time * 22 + i * 26) % 90);
      const sx = x + Math.sin(g.time * 2 + i * 2.4) * 8 + i * 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + i * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Fuel meter when near.
  const p = g.player;
  if (Math.hypot(p.x - f.x, p.y - f.y) < 260) {
    ctx.fillStyle = 'rgba(10,18,28,0.62)';
    rr(ctx, x - 40, y + 22, 80, 12, 5);
    ctx.fill();
    ctx.fillStyle = f.lit ? EMBER : '#7b8a99';
    rr(ctx, x - 38, y + 24, 76 * Math.max(0, f.fuel / 100), 8, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.lit ? 'FIRE' : 'FIRE OUT — F to stoke', x, y + 28);
  }
}

function drawPyre(ctx, g, camX, camY) {
  const py = g.pyre;
  const x = py.x - camX;
  const y = py.y - camY;
  // Stone ring marks the site even before it is built.
  ctx.strokeStyle = '#8fa3b5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 44, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const labelY = py.stage === 2 ? y - 102 : y - 66;
  ctx.fillText(py.stage === 0 ? 'BEACON HILL — pyre site' : py.stage === 1 ? 'PYRE — press 3 to light' : 'PYRE LIT', x, labelY);
  if (py.stage === 0) return;
  ctx.fillStyle = '#6b4a2a';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI;
    ctx.fillRect(x - 26 + i * 11, y - 8 - Math.sin(a) * 4, 10, 6);
  }
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(x - 20, y - 22, 40, 14);
  if (py.stage === 2) {
    const fl = 1 + Math.sin(g.time * 8) * 0.12;
    ctx.fillStyle = EMBER;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 20);
    ctx.quadraticCurveTo(x - 14, y - 78 * fl, x, y - 92 * fl);
    ctx.quadraticCurveTo(x + 14, y - 78 * fl, x + 22, y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = FLAME;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 20);
    ctx.quadraticCurveTo(x - 7, y - 58 * fl, x, y - 66 * fl);
    ctx.quadraticCurveTo(x + 7, y - 58 * fl, x + 12, y - 20);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHud(ctx, g) {
  const p = g.player;
  const phase = phaseOf(g);
  // Top-left: day badge + sun/moon dial.
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  rr(ctx, 12, 12, 208, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`DAY ${g.day}`, 24, 36);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#bcd2e6';
  ctx.fillText(phase === 'day' ? 'Daylight — gather' : phase === 'dusk' ? 'Dusk — wolves wake' : phase === 'night' ? 'Night — aurora cold' : 'Dawn — rescue nears', 24, 54);
  // Dial: sun/moon arc.
  const cx = 196;
  const cy = 38;
  ctx.strokeStyle = '#5b7a94';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, Math.PI, 0);
  ctx.stroke();
  const frac = dayFraction(g);
  const ang = Math.PI + frac * Math.PI;
  const sx = cx + Math.cos(ang) * 16;
  const sy = cy + Math.sin(ang) * 16;
  ctx.fillStyle = phase === 'night' || phase === 'dusk' ? '#e8eef7' : '#ffd76b';
  ctx.beginPath();
  ctx.arc(sx, sy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Top-center: objective.
  const obj = g.pyre.stage === 0
    ? 'Build the signal pyre on Beacon Hill (NE) — 8 wood + 4 stone'
    : g.pyre.stage === 1
      ? 'Light the pyre (3) — then survive till dawn'
      : 'PYRE LIT — survive till dawn for rescue';
  ctx.font = 'bold 14px system-ui, sans-serif';
  const ow = ctx.measureText(obj).width + 28;
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  rr(ctx, (VIEW_W - ow) / 2, 12, ow, 34, 10);
  ctx.fill();
  ctx.fillStyle = g.pyre.stage === 2 ? '#ffc46b' : '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(obj, VIEW_W / 2, 34);

  // Top-right: warnings.
  let warnY = 12;
  if (g.blizzard > 0) {
    ctx.fillStyle = 'rgba(120,40,30,0.85)';
    rr(ctx, VIEW_W - 232, warnY, 220, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLIZZARD — heat drains fast', VIEW_W - 122, warnY + 20);
    warnY += 38;
  }
  if (wolvesNear(g)) {
    ctx.fillStyle = 'rgba(120,40,30,0.85)';
    rr(ctx, VIEW_W - 232, warnY, 220, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WOLVES CLOSE — fire or flare!', VIEW_W - 122, warnY + 20);
  }

  // Bottom-left: vitals.
  bar(ctx, 12, VIEW_H - 108, 240, 20, p.hp / 100, '#e0524a', 'HEALTH', '♥');
  bar(ctx, 12, VIEW_H - 80, 240, 20, p.hunger / 100, '#e8913a', 'HUNGER', '◐');
  bar(ctx, 12, VIEW_H - 52, 240, 20, p.heat / 100, p.heat < 25 ? '#ff5a4e' : '#3fa7d6', 'HEAT', '♦');
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  rr(ctx, 12, VIEW_H - 26, 240, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#bcd2e6';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(g.fire.lit ? `Campfire burning — ${Math.round(g.fire.fuel)} fuel` : 'Campfire OUT — stoke it (F)', 20, VIEW_H - 14);

  // Bottom-right: inventory chips.
  const items = [
    ['WOOD', g.inv.wood, '#c98f4e'],
    ['STONE', g.inv.stone, '#9aa7b3'],
    ['FOOD', g.inv.food, '#e8913a'],
    ['FLARE', g.inv.flare, '#ff5a4e'],
  ];
  let ix = VIEW_W - 12;
  ctx.font = 'bold 13px system-ui, sans-serif';
  for (let i = items.length - 1; i >= 0; i--) {
    const [name, n, color] = items[i];
    const w = 30 + ctx.measureText(name).width + 26;
    ix -= w + 8;
    ctx.fillStyle = 'rgba(10,18,28,0.62)';
    rr(ctx, ix, VIEW_H - 52, w, 40, 9);
    ctx.fill();
    ctx.fillStyle = color;
    rr(ctx, ix + 8, VIEW_H - 42, 20, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(String(n), ix + 18, VIEW_H - 28);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dbe7f2';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(name, ix + 34, VIEW_H - 28);
    ctx.font = 'bold 13px system-ui, sans-serif';
  }
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  rr(ctx, VIEW_W - 212, VIEW_H - 100, 200, 40, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('INVENTORY', VIEW_W - 112, VIEW_H - 84);
  ctx.fillStyle = '#bcd2e6';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('1 windbreak • 2 pyre • 3 light • G flare', VIEW_W - 112, VIEW_H - 68);

  // Bottom-center: context hint.
  const hint = contextHint(g);
  ctx.font = '13px system-ui, sans-serif';
  const hw = ctx.measureText(hint).width + 24;
  ctx.fillStyle = 'rgba(10,18,28,0.55)';
  rr(ctx, (VIEW_W - hw) / 2, VIEW_H - 34, hw, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#eaf3fb';
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 17);

  // Banner.
  if (g.banner) {
    ctx.globalAlpha = Math.min(1, 4 - g.banner.t);
    ctx.font = 'bold 17px system-ui, sans-serif';
    const bw = ctx.measureText(g.banner.text).width + 32;
    ctx.fillStyle = 'rgba(10,18,28,0.78)';
    rr(ctx, (VIEW_W - bw) / 2, 58, bw, 34, 9);
    ctx.fill();
    ctx.fillStyle = '#ffc46b';
    ctx.textAlign = 'center';
    ctx.fillText(g.banner.text, VIEW_W / 2, 80);
    ctx.globalAlpha = 1;
  }
  // Floaters are world-space; drawn by the world pass.
}

function drawWorld(ctx, g, camX, camY) {
  const dl = daylight(g);
  // Sky-ground: snow tinted by the hour.
  const skyTop = dl > 0.6 ? '#b8d2e8' : dl > 0.25 ? '#7d90b8' : '#1d2f4d';
  const skyBot = dl > 0.6 ? SNOW : dl > 0.25 ? '#a9bcd4' : '#2c4266';
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Frozen lake.
  const lx = LAKE.x - camX;
  const ly = LAKE.y - camY;
  ctx.fillStyle = '#a8c8de';
  ctx.beginPath();
  ctx.ellipse(lx, ly, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(lx - 180 + i * 80, ly - 60 + i * 12);
    ctx.lineTo(lx - 120 + i * 70, ly + 40 - i * 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#dfe9f2';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (ly - LAKE.ry - 12 > 16) ctx.fillText('FROZEN LAKE — fish the holes', lx, ly - LAKE.ry - 12);

  // Beacon hill mound.
  const hx = PYRE_SITE.x - camX;
  const hy = PYRE_SITE.y - camY;
  ctx.fillStyle = '#cdd9e6';
  ctx.beginPath();
  ctx.ellipse(hx, hy + 10, 130, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8f0f8';
  ctx.beginPath();
  ctx.ellipse(hx - 10, hy - 4, 90, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Snow drifts.
  for (const d of g.world.drifts) {
    const x = d.x - camX;
    const y = d.y - camY;
    if (x < -100 || x > VIEW_W + 100 || y < -60 || y > VIEW_H + 60) continue;
    ctx.fillStyle = d.shade >= 0 ? 'rgba(255,255,255,0.35)' : 'rgba(140,165,195,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, d.rx, d.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Camp clearing.
  const cx = CAMP.x - camX;
  const cy = CAMP.y - camY;
  ctx.fillStyle = 'rgba(90,70,50,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 120, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAMP', cx, cy + 66);

  // Resources, sorted by y so near things overlap far ones.
  const drawables = [];
  for (const t of g.world.trees) if (t.hp > 0) drawables.push({ y: t.y, fn: () => drawPine(ctx, t.x - camX, t.y - camY, t.size, t.sway, g.time) });
  for (const r of g.world.rocks) if (r.hp > 0) drawables.push({
    y: r.y,
    fn: () => {
      const x = r.x - camX;
      const y = r.y - camY;
      ctx.fillStyle = '#8b98a5';
      ctx.beginPath();
      ctx.moveTo(x - 18 * r.size, y + 6);
      ctx.lineTo(x - 8 * r.size, y - 16 * r.size);
      ctx.lineTo(x + 10 * r.size, y - 12 * r.size);
      ctx.lineTo(x + 18 * r.size, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8f0f8';
      ctx.beginPath();
      ctx.moveTo(x - 8 * r.size, y - 16 * r.size);
      ctx.lineTo(x + 10 * r.size, y - 12 * r.size);
      ctx.lineTo(x + 4 * r.size, y - 6 * r.size);
      ctx.lineTo(x - 4 * r.size, y - 6 * r.size);
      ctx.closePath();
      ctx.fill();
    },
  });
  for (const b of g.world.bushes) if (b.food > 0) drawables.push({
    y: b.y,
    fn: () => {
      const x = b.x - camX;
      const y = b.y - camY;
      ctx.fillStyle = '#274d33';
      ctx.beginPath();
      ctx.arc(x, y - 6, 16, 0, Math.PI * 2);
      ctx.arc(x - 12, y, 11, 0, Math.PI * 2);
      ctx.arc(x + 12, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a6e';
      for (let i = 0; i < b.food; i++) {
        ctx.beginPath();
        ctx.arc(x - 10 + i * 10, y - 8 + (i % 2) * 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });
  for (const h of g.world.holes) drawables.push({
    y: h.y,
    fn: () => {
      const x = h.x - camX;
      const y = h.y - camY;
      ctx.fillStyle = '#16324a';
      ctx.beginPath();
      ctx.ellipse(x, y, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7fb2d9';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (h.cooldown > 0) {
        ctx.fillStyle = '#bcd2e6';
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('fished', x, y - 18);
      }
    },
  });
  for (const w of g.world.treeline) drawables.push({ y: w.y, fn: () => drawPine(ctx, w.x - camX, w.y - camY, w.size, w.sway, g.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Windbreaks.
  for (const w of g.windbreaks) {
    const x = w.x - camX;
    const y = w.y - camY;
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(x - 30, y - 26, 60, 8);
    ctx.fillRect(x - 30, y - 14, 60, 8);
    ctx.fillStyle = '#5a4225';
    ctx.fillRect(x - 28, y - 26, 4, 34);
    ctx.fillRect(x + 24, y - 26, 4, 34);
    ctx.fillStyle = '#e8f0f8';
    ctx.fillRect(x - 30, y - 28, 60, 4);
  }

  drawFire(ctx, g, camX, camY);
  drawPyre(ctx, g, camX, camY);

  // Burning flares: a red-orange flame and a smoke curl, so the throw
  // reads on screen and not just in the light cutout.
  for (const f of g.flares) {
    const fx = f.x - camX;
    const fy = f.y - camY;
    if (fx < -40 || fx > VIEW_W + 40 || fy < -40 || fy > VIEW_H + 40) continue;
    ctx.fillStyle = 'rgba(255,90,60,0.25)';
    ctx.beginPath();
    ctx.arc(fx, fy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff6b3d';
    ctx.beginPath();
    ctx.moveTo(fx - 6, fy + 4);
    ctx.quadraticCurveTo(fx - 4, fy - 16, fx, fy - 20);
    ctx.quadraticCurveTo(fx + 4, fy - 16, fx + 6, fy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(fx, fy - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wolves, then the warden on top.
  for (const w of g.wolves) {
    if (w.hp <= 0) continue;
    ctx.save();
    ctx.translate(-camX, -camY);
    drawWolf(ctx, w, g.time);
    ctx.restore();
  }
  drawPlayer(ctx, g, camX, camY);

  // Floaters.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - camX, f.y - camY - f.t * 26);
  }
  ctx.globalAlpha = 1;

  // Aurora ribbons across the night sky.
  if (dl < 0.45) {
    const bands = auroraBands(g.time);
    const strength = 1 - dl / 0.45;
    for (const b of bands) {
      ctx.save();
      ctx.globalAlpha = b.alpha * strength * 2.2;
      ctx.strokeStyle = `hsl(${b.hue}, 80%, 60%)`;
      ctx.lineWidth = 16;
      ctx.beginPath();
      for (let x = 0; x <= VIEW_W; x += 16) {
        const y = b.baseY + Math.sin(x * 0.008 + g.time * b.speed + b.phase) * b.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // Night + blizzard darkness with light cutouts around the warden and fires.
  const dark = (1 - dl) * 0.55 + (g.blizzard > 0 ? 0.25 : 0);
  if (dark > 0.02) {
    const light = document.createElement('canvas');
    light.width = VIEW_W;
    light.height = VIEW_H;
    const lctx = light.getContext('2d');
    lctx.fillStyle = `rgba(8,16,32,${Math.min(0.88, dark)})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = 'destination-out';
    const cut = (x, y, r) => {
      const grad2 = lctx.createRadialGradient(x, y, 6, x, y, r);
      grad2.addColorStop(0, 'rgba(0,0,0,0.95)');
      grad2.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad2;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    };
    const px = g.player.x - camX;
    const py = g.player.y - camY;
    cut(px, py, 190);
    if (g.fire.lit) cut(g.fire.x - camX, g.fire.y - camY, FIRE_RADIUS + 60);
    if (g.pyre.stage === 2) cut(g.pyre.x - camX, g.pyre.y - camY, 260);
    for (const f of g.flares) cut(f.x - camX, f.y - camY, 150);
    ctx.drawImage(light, 0, 0);
  }

  // Snowfall, screen space.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const f of g.snow) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (g.blizzard > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const y = ((i * 53 + g.time * 260) % (VIEW_H + 40)) - 20;
      const x = ((i * 197 + g.time * 120) % (VIEW_W + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 46, y + 12);
      ctx.stroke();
    }
  }

  // Cold vignette.
  const vis = visibility(g);
  if (vis < 1) {
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    vg.addColorStop(0, 'rgba(8,16,32,0)');
    vg.addColorStop(1, `rgba(8,16,32,${(1 - vis) * 0.5})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawTitle(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#16283e');
  grad.addColorStop(0.55, '#2c4a6b');
  grad.addColorStop(1, '#0e1a2a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Aurora ribbons behind the title.
  const bands = auroraBands(12);
  for (const b of bands) {
    ctx.save();
    ctx.globalAlpha = b.alpha * 2;
    ctx.strokeStyle = `hsl(${b.hue}, 80%, 60%)`;
    ctx.lineWidth = 18;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = b.baseY + 40 + Math.sin(x * 0.008 + 12 * b.speed + b.phase) * b.amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Snow on the title screen.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const f of g.snow) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('FROSTFALL', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffc46b';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Hold the last light — survive the white silence', VIEW_W / 2, 296);
  ctx.fillStyle = '#dbe7f2';
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'Gather wood and stone by day. Keep the campfire burning — the cold never sleeps.',
    'At night the frostwolves hunt under the aurora. Fire and flares keep them off.',
    'Build the signal pyre on Beacon Hill, light it, and hold till dawn for rescue.',
    '',
    'WASD move  •  mouse aim  •  click chop / mine / fish / fight',
    'Q eat  •  F stoke fire  •  1 windbreak  •  2 pyre  •  3 light  •  G flare',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 350 + i * 28));
  const pulse = 0.6 + Math.sin(g.time * 3) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', VIEW_W / 2, 590);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, g, won) {
  ctx.fillStyle = won ? 'rgba(20,50,40,0.82)' : 'rgba(40,16,20,0.85)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(won ? 'RESCUED' : 'THE COLD WINS', VIEW_W / 2, 260);
  ctx.fillStyle = '#ffc46b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(
    won ? `The skiff came at dawn of Day ${g.winDay}. You held the light.` : g.loseReason,
    VIEW_W / 2, 306,
  );
  ctx.fillStyle = '#dbe7f2';
  ctx.font = '17px system-ui, sans-serif';
  const p = g.player;
  ctx.fillText(`Days survived: ${g.day}   •   Gathered: ${g.gathered}   •   Built: ${g.built}   •   Wolves driven off: ${g.wolvesKilled}`, VIEW_W / 2, 360);
  ctx.fillText(`Wood ${g.inv.wood}  •  Stone ${g.inv.stone}  •  Food ${g.inv.food}`, VIEW_W / 2, 392);
  ctx.globalAlpha = 0.6 + Math.sin(g.time * 3) * 0.4;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 470);
  ctx.globalAlpha = 1;
}

export function render(ctx, g) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (g.screen === 'title') {
    drawTitle(ctx, g);
    return;
  }
  const camX = Math.max(0, Math.min(WORLD_W - VIEW_W, g.player.x - VIEW_W / 2));
  const camY = Math.max(0, Math.min(WORLD_H - VIEW_H, g.player.y - VIEW_H / 2));
  drawWorld(ctx, g, camX, camY);
  drawHud(ctx, g);
  if (g.screen === 'won') drawEnd(ctx, g, true);
  if (g.screen === 'lost') drawEnd(ctx, g, false);
}
