// main.js — Lantern Cove game loop: cast, wait, hook, fight, land, log, shop.
// Input (mouse + keyboard), the phase machine, and frame orchestration live
// here; drawing is delegated to render-scene / render-fish / render-hud.

import { SPOTS, rollCatch } from './species.js';
import { freshDay, advanceClock, recordCatch, buyGear, gearTier, dayScore } from './state.js';
import { drawCove, drawRipples, drawBobber, drawSplash, W, H, WATER_Y } from './render-scene.js';
import { drawFish, drawFishShadow } from './render-fish.js';
import {
  drawTopBar, drawSpotTabs, drawHelpLine, drawPowerMeter, drawTensionMeter,
  drawBiteMark, drawCatchCard, drawLogPanel, drawShopPanel, drawDaySummary, drawToast,
} from './render-hud.js';
import { sfx, toggleMute, isMuted, wakeAudio } from './audio.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('cove');
const ctx = canvas.getContext('2d');

// Where each spot wants the cast to land (fraction of full power).
const SWEET_SPOT = { dock: [0.35, 0.78], reeds: [0.22, 0.58], channel: [0.62, 1.0] };

let bestDay = 0;
try { bestDay = Number(localStorage.getItem('lantern-cove-best') || 0); } catch { /* private mode */ }

let state = freshDay(bestDay);
const rt = {
  t: 0,
  aimAngle: -0.62,
  power: 0,
  charging: false,
  holding: false,          // space / mouse held (charge + reel share it)
  bobber: { x: 760, y: WATER_Y + 66 },
  castFrac: 0.5,
  fly: null,               // { fromX, fromY, toX, toY, p }
  waitTimer: 0,
  biteIn: 0,
  nibbleIn: 0,
  shadow: null,            // circling fish before the bite { species, angle }
  biteTimer: 0,
  pending: null,           // catch record decided at bite time
  fight: null,             // { record, tension, stamina, distance, surging, surgeIn, jump }
  caught: null,
  caughtIsBest: false,
  ripples: [],
  drops: [],
  reelClickIn: 0,
  frozen: false,           // screenshot scenes hold their pose
  fishJump: 0,
};

function toast(message, seconds = 2.6) {
  state.message = message;
  state.messageUntil = rt.t + seconds;
}

function addRipple(x, y, life = 1.1) {
  rt.ripples.push({ x, y, age: 0, life });
}

function burstSplash(x, y, count = 26, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const v = (90 + Math.random() * 190) * power;
    rt.drops.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + Math.random() * 3.2, age: 0, life: 0.55 + Math.random() * 0.4,
    });
  }
}

function spot() { return SPOTS[state.spotIndex]; }

function landingFor(power) {
  const reach = gearTier(state, 'rod').reach;
  const frac = Math.min(1, power * reach);
  return { x: 470 + frac * 700, y: WATER_Y + 34 + frac * 118, frac };
}

// ---- phase transitions ----------------------------------------------------

function startCharge() {
  if (state.phase !== 'aim' || state.panel) return;
  state.phase = 'charging';
  rt.power = 0;
  rt.charging = true;
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  rt.charging = false;
  const land = landingFor(Math.max(0.12, rt.power));
  rt.castFrac = land.frac;
  rt.fly = { fromX: 520, fromY: 250, toX: land.x, toY: land.y, p: 0 };
  state.phase = 'flying';
  sfx.castWhoosh();
}

function bobberLands() {
  rt.bobber = { x: rt.fly.toX, y: rt.fly.toY };
  rt.fly = null;
  state.phase = 'waiting';
  const lureTier = gearTier(state, 'lure').tier;
  const [lo, hi] = SWEET_SPOT[spot().id];
  const inSweet = rt.castFrac >= lo && rt.castFrac <= hi;
  rt.biteIn = (2.4 + Math.random() * 4.2) * (inSweet ? 0.72 : 1.25) * (1 - lureTier * 0.12);
  rt.nibbleIn = rt.biteIn * (0.35 + Math.random() * 0.3);
  rt.shadow = null;
  addRipple(rt.bobber.x, rt.bobber.y, 1.4);
  burstSplash(rt.bobber.x, rt.bobber.y, 12, 0.55);
  sfx.plop();
  if (inSweet) toast('🎯 perfect spot — something will notice', 1.8);
}

function beginBite() {
  rt.pending = rollCatch(Math.random, {
    spotId: spot().id, hour: state.hour, castFrac: rt.castFrac,
    lureTier: gearTier(state, 'lure').tier,
  });
  state.phase = 'bite';
  rt.biteTimer = 0.95 - rt.pending.species.rarity * 0.07;
  burstSplash(rt.bobber.x, rt.bobber.y, 18, 0.8);
  addRipple(rt.bobber.x, rt.bobber.y, 0.9);
  sfx.biteDing();
}

function setHook() {
  if (state.phase !== 'bite') return;
  const record = rt.pending;
  rt.pending = null;
  rt.shadow = null;
  rt.fight = {
    record,
    tension: 0.3,
    stamina: 1,
    distance: Math.max(0.35, rt.castFrac),
    surging: false,
    surgeIn: 1.2 + Math.random() * 1.6,
    surgeFor: 0,
    jump: 0,
  };
  state.phase = 'reeling';
  burstSplash(rt.bobber.x, rt.bobber.y, 30, 1);
  sfx.hookSet();
  sfx.splash();
}

function missBite() {
  rt.pending = null;
  rt.shadow = null;
  state.phase = 'aim';
  toast('💨 too slow — it spat the hook');
}

function landFish() {
  const record = rt.fight.record;
  rt.fight = null;
  rt.caught = record;
  rt.caughtIsBest = recordCatch(state, record);
  state.phase = 'caught';
  burstSplash(430, WATER_Y + 30, 36, 1.1);
  sfx.catchJingle(record.species.rarity);
  sfx.coin();
}

function loseFish(reason) {
  rt.fight = null;
  rt.shadow = null;
  state.phase = 'aim';
  toast(reason, 3);
}

function endDay() {
  state.phase = 'dayover';
  state.panel = null;
  const score = dayScore(state);
  if (score > bestDay) {
    bestDay = score;
    try { localStorage.setItem('lantern-cove-best', String(bestDay)); } catch { /* ignore */ }
  }
  state.bestDay = bestDay;
}

function dismissCatch() {
  rt.caught = null;
  if (state.hour >= 20) endDay();
  else state.phase = 'aim';
}

// ---- per-frame updates ------------------------------------------------------

function updateFight(dt) {
  const f = rt.fight;
  const strength = gearTier(state, 'line').strength;
  const headroom = gearTier(state, 'rod').headroom;
  const fightPower = f.record.species.fight * (0.6 + f.record.kg / 6);

  f.surgeIn -= dt;
  if (!f.surging && f.surgeIn <= 0) {
    f.surging = true;
    f.surgeFor = 0.7 + Math.random() * 0.9;
    f.jump = 1;
    const pos = fishPosition();
    burstSplash(pos.x, WATER_Y + 40 + f.distance * 90, 22, 0.9);
    sfx.splash();
  }
  if (f.surging) {
    f.surgeFor -= dt;
    if (f.surgeFor <= 0) { f.surging = false; f.surgeIn = 1.4 + Math.random() * 2.2 / fightPower; }
  }
  f.jump = Math.max(0, f.jump - dt * 1.5);

  if (rt.holding) {
    const reelRate = 0.17 - fightPower * 0.045 + (1 - f.stamina) * 0.09;
    f.distance -= reelRate * dt * (f.surging ? 0.25 : 1);
    f.tension += (dt * (f.surging ? 0.62 : 0.21) * fightPower) / (strength + headroom);
    rt.reelClickIn -= dt;
    if (rt.reelClickIn <= 0) { sfx.reelClick(); rt.reelClickIn = 0.09; }
  } else {
    f.tension -= dt * 0.5;
    if (f.surging) f.distance += dt * 0.11 * fightPower;
  }
  // Steady pressure in the green-to-amber band tires the fish fastest.
  if (f.tension > 0.3 && f.tension < 0.85) f.stamina -= dt * (0.055 + fightPower * 0.02);
  else if (rt.holding) f.stamina -= dt * 0.025;
  f.stamina = Math.max(0, f.stamina);
  f.tension = Math.max(0, f.tension);

  if (f.tension >= 1) { sfx.lineSnap(); loseFish('💥 the line snapped! ease off during surges'); return; }
  if (f.distance >= 1.18) { loseFish('🌊 it ran for the deep and shook free'); return; }
  if (f.distance <= 0.04 || (f.stamina <= 0 && f.distance <= 0.22)) landFish();
}

function fishPosition() {
  const f = rt.fight;
  const x = 430 + f.distance * 620;
  const waterY = WATER_Y + 44 + f.distance * 96;
  const jump = rt.frozen ? rt.fishJump : f.jump;
  const y = waterY - Math.sin(Math.min(1, jump) * Math.PI) * 175;
  return { x, y, waterY, jump };
}

function update(dt) {
  rt.t += dt;
  for (const r of rt.ripples) r.age += dt;
  rt.ripples = rt.ripples.filter((r) => r.age < r.life);
  for (const d of rt.drops) {
    d.age += dt;
    d.vy += 620 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }
  rt.drops = rt.drops.filter((d) => d.age < d.life);

  if (rt.frozen) return;
  if (state.phase !== 'dayover' && !state.panel) {
    const dayDone = advanceClock(state, dt);
    if (dayDone && ['aim', 'charging', 'waiting'].includes(state.phase)) endDay();
  }

  switch (state.phase) {
    case 'charging':
      rt.power = Math.min(1, rt.power + dt * 0.85);
      break;
    case 'flying':
      rt.fly.p += dt * 1.7;
      if (rt.fly.p >= 1) bobberLands();
      break;
    case 'waiting': {
      rt.biteIn -= dt;
      rt.nibbleIn -= dt;
      if (rt.nibbleIn <= 0 && rt.biteIn > 0.4) {
        rt.nibbleIn = 0.9 + Math.random() * 1.4;
        if (!rt.shadow) {
          rt.shadow = { angle: Math.random() * Math.PI * 2 };
          toast('👀 a shadow circles the bobber…', 1.6);
        }
        addRipple(rt.bobber.x + (Math.random() - 0.5) * 46, rt.bobber.y + 6, 0.8);
        sfx.nibble();
      }
      if (rt.shadow) rt.shadow.angle += dt * 1.6;
      if (Math.random() < dt * 0.7) addRipple(rt.bobber.x, rt.bobber.y, 1.2);
      if (rt.biteIn <= 0) beginBite();
      break;
    }
    case 'bite':
      rt.biteTimer -= dt;
      if (rt.biteTimer <= 0) missBite();
      break;
    case 'reeling':
      updateFight(dt);
      break;
    default:
      break;
  }
}

// ---- drawing ----------------------------------------------------------------

function drawLine(ctx2, tip, endX, endY, taut) {
  ctx2.strokeStyle = 'rgba(245,245,240,0.85)';
  ctx2.lineWidth = 1.8;
  const sag = taut ? 6 : 46;
  ctx2.beginPath();
  ctx2.moveTo(tip.x, tip.y);
  ctx2.quadraticCurveTo((tip.x + endX) / 2, Math.max(tip.y, endY) + sag, endX, endY);
  ctx2.stroke();
}

function draw() {
  const bend = state.phase === 'reeling' && rt.fight ? rt.fight.tension
    : state.phase === 'charging' ? rt.power * 0.5 : 0.08;
  const rodAngle = state.phase === 'reeling' ? -0.78 : rt.aimAngle;
  const { tip } = drawCove(ctx, {
    hour: state.hour, spotId: spot().id, t: rt.t, rodAngle, bend,
  });

  // Aim guide: dotted arc to the predicted landing ring.
  if (state.phase === 'aim' || state.phase === 'charging') {
    const land = landingFor(state.phase === 'charging' ? Math.max(0.12, rt.power) : 0.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.setLineDash([3, 9]);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + land.x) / 2, Math.min(tip.y, land.y) - 130, land.x, land.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const [lo, hi] = SWEET_SPOT[spot().id];
    const sweet = land.frac >= lo && land.frac <= hi;
    ctx.strokeStyle = sweet ? 'rgba(140,240,170,0.95)' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(land.x, land.y, 30 + Math.sin(rt.t * 4) * 4, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawRipples(ctx, rt.ripples);

  if (state.phase === 'flying' && rt.fly) {
    const p = rt.fly.p;
    const x = rt.fly.fromX + (rt.fly.toX - rt.fly.fromX) * p;
    const y = rt.fly.fromY + (rt.fly.toY - rt.fly.fromY) * p - Math.sin(p * Math.PI) * 190;
    drawLine(ctx, tip, x, y, false);
    drawBobber(ctx, x, y);
  }

  if (['waiting', 'bite'].includes(state.phase)) {
    const bobY = rt.bobber.y + Math.sin(rt.t * 2.4) * 3;
    if (rt.shadow) {
      const sx = rt.bobber.x + Math.cos(rt.shadow.angle) * 74;
      const sy = bobY + 26 + Math.sin(rt.shadow.angle) * 15;
      const heading = rt.shadow.angle + Math.PI / 2;
      drawFishShadow(ctx, { depth: 0.45 }, sx, sy, 120, heading, Math.sin(rt.t * 6), 0.34);
    }
    drawLine(ctx, tip, rt.bobber.x, bobY - 12, state.phase === 'bite');
    const dip = state.phase === 'bite' ? 9 : Math.max(0, Math.sin(rt.t * 2.4)) * 2;
    drawBobber(ctx, rt.bobber.x, bobY, dip);
    if (state.phase === 'bite') drawBiteMark(ctx, rt.bobber.x, bobY, rt.t);
  }

  if (state.phase === 'reeling' && rt.fight) {
    const pos = fishPosition();
    const sp = rt.fight.record.species;
    const len = 120 + Math.min(190, rt.fight.record.kg * 26);
    // wake + shadow under the fighting fish
    drawFishShadow(ctx, sp, pos.x, pos.waterY + 22, len * 0.95, Math.PI, Math.sin(rt.t * 7), 0.3);
    if (Math.random() < 0.25) addRipple(pos.x, pos.waterY + 8, 0.8);
    // Nose toward the angler (flip), arcing up then down through the jump.
    const angle = pos.jump > 0.05
      ? 0.45 - pos.jump * 0.9
      : Math.sin(rt.t * 3) * 0.1;
    drawFish(ctx, sp, pos.x, pos.y, len, angle, Math.sin(rt.t * 11), rt.fight.record.cm, true);
    const mouthX = pos.x - Math.cos(angle) * len * 0.5;
    const mouthY = pos.y - Math.sin(angle) * len * 0.5;
    drawLine(ctx, tip, mouthX, mouthY, true);
    drawBobber(ctx, pos.x - len * 0.62, pos.waterY + Math.sin(rt.t * 5) * 3, 2);
  }

  drawSplash(ctx, rt.drops);
  drawTopBar(ctx, state);
  drawSpotTabs(ctx, state);
  if (!state.panel && state.phase !== 'dayover') drawHelpLine(ctx, state, isMuted());
  if (state.phase === 'charging') drawPowerMeter(ctx, rt.power, SWEET_SPOT[spot().id]);
  if (state.phase === 'reeling' && rt.fight) drawTensionMeter(ctx, rt.fight);
  if (state.message && rt.t < state.messageUntil && state.phase !== 'caught') {
    drawToast(ctx, state.message, Math.min(1, (state.messageUntil - rt.t) / 0.5));
  }
  if (state.phase === 'caught' && rt.caught) drawCatchCard(ctx, rt.caught, rt.caughtIsBest, rt.t);
  if (state.panel === 'log') drawLogPanel(ctx, state);
  if (state.panel === 'shop') drawShopPanel(ctx, state);
  if (state.phase === 'dayover') drawDaySummary(ctx, state);
}

// ---- input --------------------------------------------------------------------

function pressAction() {
  wakeAudio();
  if (state.panel) return;
  if (state.phase === 'aim') startCharge();
  else if (state.phase === 'bite') setHook();
  else if (state.phase === 'caught') dismissCatch();
}

function releaseAction() {
  if (state.phase === 'charging') releaseCast();
}

canvas.addEventListener('mousedown', (e) => {
  rt.holding = true;
  pressAction();
  e.preventDefault();
});
window.addEventListener('mouseup', () => {
  rt.holding = false;
  releaseAction();
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * W;
  const my = ((e.clientY - rect.top) / rect.height) * H;
  if (state.phase === 'aim' || state.phase === 'charging') {
    const a = Math.atan2(my - 330, mx - 290);
    rt.aimAngle = Math.max(-1.15, Math.min(-0.12, a));
  }
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  wakeAudio();
  if (key === ' ' || key === 'spacebar') {
    rt.holding = true;
    pressAction();
    e.preventDefault();
  } else if (key === 'arrowup') {
    rt.aimAngle = Math.max(-1.15, rt.aimAngle - 0.07);
  } else if (key === 'arrowdown') {
    rt.aimAngle = Math.min(-0.12, rt.aimAngle + 0.07);
  } else if (key === 'a' || key === 'arrowleft') {
    if (state.phase === 'aim') { state.spotIndex = (state.spotIndex + 2) % 3; sfx.uiClick(); }
  } else if (key === 'd' || key === 'arrowright') {
    if (state.phase === 'aim') { state.spotIndex = (state.spotIndex + 1) % 3; sfx.uiClick(); }
  } else if (['1', '2', '3'].includes(key)) {
    if (state.phase === 'aim' && !state.panel) { state.spotIndex = Number(key) - 1; sfx.uiClick(); }
  } else if (key === 'l') {
    state.panel = state.panel === 'log' ? null : 'log';
    sfx.uiClick();
  } else if (key === 'b') {
    state.panel = state.panel === 'shop' ? null : 'shop';
    sfx.uiClick();
  } else if (key === 'escape') {
    state.panel = null;
  } else if (key === 'm') {
    toast(toggleMute() ? '🔇 muted' : '🔊 sound on', 1.4);
  } else if (key === 'r' && state.phase === 'dayover') {
    state = freshDay(bestDay);
    rt.caught = null;
    rt.fight = null;
  } else if (state.panel === 'shop' && ['4', '5', '6'].includes(key)) {
    const gearId = ['rod', 'line', 'lure'][Number(key) - 4];
    const result = buyGear(state, gearId);
    if (result.ok) { toast(`✨ bought ${result.bought.name}`); sfx.coin(); }
    else { toast(`cannot buy — ${result.why}`); sfx.denied(); }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    rt.holding = false;
    releaseAction();
  }
});

// ---- screenshot scenes ---------------------------------------------------------

function applyShot(name) {
  const scene = shotScene(name);
  if (!scene) return;
  state.hour = scene.hour;
  state.spotIndex = scene.spotIndex;
  state.phase = scene.phase;
  state.panel = scene.panel ?? null;
  state.coins = scene.coins;
  state.earnings = scene.earnings;
  state.catches = scene.catches;
  state.gear = scene.gear;
  for (const c of scene.catches) {
    const entry = state.log[c.species.id] ?? { count: 0, bestKg: 0 };
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, c.kg);
    state.log[c.species.id] = entry;
  }
  rt.aimAngle = scene.aimAngle;
  rt.bobber = { x: scene.bobberX, y: WATER_Y + 78 };
  rt.fishJump = scene.fishJump ?? 0;
  if (scene.fight) {
    rt.fight = { ...scene.fight, surgeIn: 99, surgeFor: 0, jump: scene.fishJump ?? 0 };
    // Seed splash + ripples around the jumping fish for a lived-in frame.
    const pos = fishPosition();
    burstSplash(pos.x, pos.waterY + 6, 34, 1);
    addRipple(pos.x, pos.waterY + 10, 2.2);
    addRipple(pos.x - 60, pos.waterY + 22, 2.6);
  }
  if (scene.caught) {
    rt.caught = scene.caught;
    rt.caughtIsBest = scene.caughtIsBest;
  }
  rt.t = 12.4;
  rt.frozen = true;
}

// The shot name normally rides the query string; the screenshot harness may
// also inject it as window.MAKEFUN_SHOT when it inlines the page.
const shotName = new URLSearchParams(location.search).get('shot') || window.MAKEFUN_SHOT;
if (shotName) applyShot(shotName);

// ---- loop -----------------------------------------------------------------------

let last = performance.now();
let framesPainted = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  framesPainted += 1;
  // Signal for the screenshot harness: the posed scene is on screen.
  if (shotName && framesPainted >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
