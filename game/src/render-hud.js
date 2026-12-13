// render-hud.js — everything readable: the top bar, meters, cards and panels.
// Panels stay at the edges and centre only when open, so the water keeps the
// frame. Numbers are big enough to read at thumbnail size.

import { W, H } from './render-scene.js';
import { drawFish } from './render-fish.js';
import { SPECIES, SPOTS } from './species.js';
import { GEAR, clockLabel, dayPartName, dayScore, finestCatch, speciesSeenCount } from './state.js';

const INK = '#f6efdd';
const PANEL = 'rgba(16,26,42,0.82)';
const GOLD = '#ffd166';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, { size = 18, colour = INK, weight = 600, align = 'left', font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}

// Top bar: title, clock with a sun-arc, purse, catch count, earnings.
export function drawTopBar(ctx, state) {
  panel(ctx, 16, 14, W - 32, 62, 16);
  text(ctx, '🏮 Lantern Cove', 36, 46, { size: 27, weight: 700, colour: GOLD });
  // clock + day arc
  const arcX = 430;
  ctx.strokeStyle = 'rgba(246,239,221,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(arcX, 58, 30, Math.PI, Math.PI * 2); ctx.stroke();
  const frac = (state.hour - 6) / 14;
  const a = Math.PI + frac * Math.PI;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(arcX + Math.cos(a) * 30, 58 + Math.sin(a) * 30, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, clockLabel(state.hour), arcX + 48, 38, { size: 26, weight: 700 });
  text(ctx, dayPartName(state.hour), arcX + 48, 62, { size: 15, colour: '#c8d4e2' });
  // purse / catches / earnings
  const stats = [
    ['🪙 purse', `${state.coins}`],
    ['🐟 caught', `${state.catches.length}`],
    ['💰 day earnings', `${state.earnings}`],
    ['📖 species', `${speciesSeenCount(state)}/10`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 700 + i * 142;
    text(ctx, label, x, 34, { size: 14.5, colour: '#c8d4e2' });
    text(ctx, value, x, 60, { size: 25, weight: 700, colour: i === 2 ? GOLD : INK });
  });
}

// Spot selector tabs along the bottom-left, with the active spot lit.
export function drawSpotTabs(ctx, state) {
  SPOTS.forEach((spot, i) => {
    const x = 16 + i * 196;
    const y = H - 64;
    const active = i === state.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.92)' : PANEL;
    roundRect(ctx, x, y, 184, 50, 12);
    ctx.fill();
    text(ctx, `${i + 1} · ${spot.name}`, x + 92, y + 17, {
      size: 18, weight: 700, align: 'center', colour: active ? '#33240a' : INK,
    });
    text(ctx, spot.hint, x + 92, y + 37, {
      size: 13, align: 'center', colour: active ? '#5c4514' : '#aebdd0',
    });
  });
}

export function drawHelpLine(ctx, state, muted) {
  const hints = {
    aim: 'Aim with mouse · hold SPACE / mouse to charge cast · 1/2/3 spot · L log · B shop',
    charging: 'Release to cast — longer charge, longer cast!',
    flying: '…',
    waiting: 'Watch the bobber… shadows mean a fish is circling',
    bite: 'NOW! Click / SPACE to set the hook!',
    reeling: 'Hold to reel · ease off when it surges · keep tension out of the red',
    caught: 'Click / SPACE to cast again',
    dayover: 'Press R for a new day',
  };
  const label = `${hints[state.phase] ?? ''}   ·   M ${muted ? 'unmute' : 'mute'}`;
  ctx.font = '600 15.5px Georgia, serif';
  const w = ctx.measureText(label).width;
  panel(ctx, W - w - 64, H - 122, w + 48, 44, 12);
  text(ctx, label, W - 40, H - 100, { size: 15.5, align: 'right', colour: '#e8eef6' });
}

// Vertical power meter beside the angler while charging a cast.
export function drawPowerMeter(ctx, power, sweetSpot) {
  const x = 392, y = 250, h = 210;
  panel(ctx, x - 12, y - 44, 62, h + 76, 12);
  text(ctx, 'CAST', x + 19, y - 26, { size: 15, weight: 700, align: 'center', colour: GOLD });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, 26, h, 8); ctx.fill();
  // sweet-spot band for the current spot
  ctx.fillStyle = 'rgba(120,230,160,0.5)';
  const bandY = y + h * (1 - sweetSpot[1]);
  ctx.fillRect(x, bandY, 26, h * (sweetSpot[1] - sweetSpot[0]));
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fd08c');
  grad.addColorStop(0.7, '#ffd166');
  grad.addColorStop(1, '#ef6f53');
  ctx.fillStyle = grad;
  const filled = h * power;
  roundRect(ctx, x, y + h - filled, 26, filled, 8); ctx.fill();
  text(ctx, `${Math.round(power * 100)}%`, x + 13, y + h + 20, { size: 16, weight: 700, align: 'center' });
}

// The fight meter: tension needle, danger zone, fish stamina + distance.
export function drawTensionMeter(ctx, fight) {
  const x = W / 2 - 300, y = 96, w = 600;
  panel(ctx, x - 18, y - 16, w + 36, 108, 16);
  text(ctx, `🎣 ${fight.record.species.name}`, x, y + 4, { size: 21, weight: 700, colour: GOLD });
  text(ctx, fight.surging ? '⚠ IT SURGES — ease off!' : 'hold to reel', x + w, y + 4, {
    size: 17, weight: 700, align: 'right', colour: fight.surging ? '#ff9d7a' : '#c8d4e2',
  });
  // tension bar
  const barY = y + 26;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, barY, w, 24, 10); ctx.fill();
  ctx.fillStyle = 'rgba(239,80,60,0.55)';
  roundRect(ctx, x + w * 0.78, barY, w * 0.22, 24, 10); ctx.fill();
  const t = Math.min(1, fight.tension);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08c');
  grad.addColorStop(0.6, '#ffd166');
  grad.addColorStop(1, '#ef503c');
  ctx.fillStyle = grad;
  if (t > 0.01) { roundRect(ctx, x, barY, w * t, 24, 10); ctx.fill(); }
  text(ctx, 'LINE TENSION', x, barY + 12, { size: 13, weight: 700, colour: '#20303f' });
  if (t > 0.78) text(ctx, 'SNAP RISK!', x + w - 8, barY + 12, { size: 14, weight: 800, align: 'right', colour: '#fff' });
  // stamina + distance
  const sy = barY + 38;
  text(ctx, 'fish stamina', x, sy + 8, { size: 13.5, colour: '#c8d4e2' });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 104, sy, 210, 15, 7); ctx.fill();
  ctx.fillStyle = '#6fc3df';
  roundRect(ctx, x + 104, sy, 210 * Math.max(0, fight.stamina), 15, 7); ctx.fill();
  text(ctx, 'distance', x + 340, sy + 8, { size: 13.5, colour: '#c8d4e2' });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 412, sy, 188, 15, 7); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + 412, sy, 188 * Math.max(0, Math.min(1, fight.distance)), 15, 7); ctx.fill();
}

// The bite moment: a huge bouncing ! over the bobber.
export function drawBiteMark(ctx, x, y, t) {
  const bounce = Math.abs(Math.sin(t * 14)) * 14;
  ctx.save();
  ctx.translate(x, y - 64 - bounce);
  ctx.fillStyle = '#ef503c';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, '!', 0, 2, { size: 42, weight: 900, align: 'center', colour: '#fff', font: 'Arial, sans-serif' });
  ctx.restore();
}

// Catch result card: the fish, big, with weight / length / value / rarity.
export function drawCatchCard(ctx, record, isBest, t) {
  const w = 560, h = 400, x = W / 2 - w / 2, y = 150;
  ctx.fillStyle = 'rgba(8,14,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 22);
  const sp = record.species;
  text(ctx, record.trophy ? '🏆 TROPHY CATCH!' : '🎉 Caught!', W / 2, y + 42, {
    size: 30, weight: 800, align: 'center', colour: GOLD,
  });
  // fish portrait in a watery oval
  const oval = ctx.createRadialGradient(W / 2, y + 150, 20, W / 2, y + 150, 240);
  oval.addColorStop(0, 'rgba(90,170,200,0.5)');
  oval.addColorStop(1, 'rgba(30,80,110,0.15)');
  ctx.fillStyle = oval;
  ctx.beginPath(); ctx.ellipse(W / 2, y + 152, 240, 88, 0, 0, Math.PI * 2); ctx.fill();
  const wag = Math.sin(t * 7) * 0.8;
  drawFish(ctx, sp, W / 2, y + 152, 340, Math.sin(t * 2.2) * 0.06, wag, record.cm);
  text(ctx, sp.name, W / 2, y + 262, { size: 34, weight: 800, align: 'center' });
  text(ctx, rarityStars(sp.rarity), W / 2, y + 294, { size: 24, align: 'center', colour: GOLD });
  const facts = [
    ['weight', `${record.kg.toFixed(2)} kg`],
    ['length', `${record.cm} cm`],
    ['sold for', `${record.value} 🪙`],
  ];
  facts.forEach(([label, value], i) => {
    const fx = x + 110 + i * 172;
    text(ctx, label, fx, y + 332, { size: 15, align: 'center', colour: '#c8d4e2' });
    text(ctx, value, fx, y + 360, { size: 26, weight: 800, align: 'center', colour: i === 2 ? GOLD : INK });
  });
  if (isBest) {
    text(ctx, '✨ new personal best for this species!', W / 2, y + h - 18, {
      size: 16.5, align: 'center', colour: '#9fe8b0',
    });
  }
}

// Collection log: every species, caught or still a silhouette, best weights,
// and what the day is worth so far.
export function drawLogPanel(ctx, state) {
  const w = 880, h = 560, x = W / 2 - w / 2, y = 96;
  ctx.fillStyle = 'rgba(8,14,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 22);
  text(ctx, '📖 Collection Log', x + 36, y + 44, { size: 31, weight: 800, colour: GOLD });
  text(ctx, `${speciesSeenCount(state)}/10 species · ${state.catches.length} caught`, x + w - 36, y + 44, {
    size: 19, align: 'right', colour: '#c8d4e2',
  });
  SPECIES.forEach((sp, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = x + 36 + col * 428;
    const cy = y + 86 + row * 78;
    const entry = state.log[sp.id];
    ctx.fillStyle = entry ? 'rgba(255,209,102,0.1)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, cx, cy, 412, 68, 12); ctx.fill();
    if (entry) {
      drawFish(ctx, sp, cx + 78, cy + 34, 92, 0, 0.2, sp.cm[0]);
      text(ctx, sp.name, cx + 152, cy + 22, { size: 20, weight: 700 });
      text(ctx, `${rarityStars(sp.rarity)}  ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`,
        cx + 152, cy + 48, { size: 15.5, colour: '#c8d4e2' });
    } else {
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawFish(ctx, { ...sp, body: '#8fa3b5', belly: '#8fa3b5', fin: '#8fa3b5', stripe: '#8fa3b5', pattern: 'plain' },
        cx + 78, cy + 34, 92, 0, 0.2, 1);
      ctx.restore();
      text(ctx, '???', cx + 152, cy + 22, { size: 20, weight: 700, colour: '#8fa3b5' });
      text(ctx, `bites ${sp.hour[0]}:00–${sp.hour[1]}:00 · ${rarityStars(sp.rarity)}`,
        cx + 152, cy + 48, { size: 15.5, colour: '#8fa3b5' });
    }
  });
  const footY = y + h - 40;
  text(ctx, `💰 Day earnings ${state.earnings} 🪙   ·   variety bonus ${speciesSeenCount(state) * 25}   ·   day score ${dayScore(state)}`,
    W / 2, footY, { size: 21, weight: 800, align: 'center', colour: GOLD });
}

// Tackle shop: three upgrade lines bought with the day's earnings.
export function drawShopPanel(ctx, state) {
  const w = 880, h = 470, x = W / 2 - w / 2, y = 130;
  ctx.fillStyle = 'rgba(8,14,24,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 22);
  text(ctx, '🛒 Tackle Shop', x + 36, y + 46, { size: 31, weight: 800, colour: GOLD });
  text(ctx, `purse ${state.coins} 🪙`, x + w - 36, y + 46, { size: 22, weight: 700, align: 'right' });
  const blurbs = {
    rod: 'longer casts, more tension headroom',
    line: 'the needle can ride higher before it snaps',
    lure: 'rarer fish come to look',
  };
  GEAR.forEach((line, i) => {
    const cy = y + 96 + i * 104;
    const owned = state.gear[line.id];
    const current = line.tiers[owned];
    const next = line.tiers[owned + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 36, cy, w - 72, 90, 14); ctx.fill();
    text(ctx, line.name, x + 60, cy + 28, { size: 17, weight: 700, colour: '#c8d4e2' });
    text(ctx, current.name, x + 60, cy + 60, { size: 25, weight: 800 });
    text(ctx, blurbs[line.id], x + 330, cy + 46, { size: 16.5, colour: '#aebdd0' });
    // tier pips
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= owned ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 336 + p * 26, cy + 68, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      const afford = state.coins >= next.cost;
      ctx.fillStyle = afford ? 'rgba(127,208,140,0.9)' : 'rgba(255,255,255,0.14)';
      roundRect(ctx, x + w - 316, cy + 16, 244, 58, 12); ctx.fill();
      text(ctx, `↑ ${next.name}`, x + w - 194, cy + 34, {
        size: 19, weight: 800, align: 'center', colour: afford ? '#14301a' : '#8fa3b5',
      });
      text(ctx, `${next.cost} 🪙  ·  press ${i + 4}`, x + w - 194, cy + 58, {
        size: 15, align: 'center', colour: afford ? '#24502c' : '#8fa3b5',
      });
    } else {
      text(ctx, '✦ finest in the cove', x + w - 194, cy + 46, {
        size: 18, weight: 700, align: 'center', colour: GOLD,
      });
    }
  });
  text(ctx, 'press 4 / 5 / 6 to buy · B or Esc to close', W / 2, y + h - 30, {
    size: 16, align: 'center', colour: '#c8d4e2',
  });
}

// End of day: what the day was worth.
export function drawDaySummary(ctx, state) {
  const w = 640, h = 500, x = W / 2 - w / 2, y = 110;
  ctx.fillStyle = 'rgba(8,12,26,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, x, y, w, h, 24);
  text(ctx, '🏮 Dusk falls on Lantern Cove', W / 2, y + 52, { size: 30, weight: 800, align: 'center', colour: GOLD });
  const finest = finestCatch(state);
  if (finest) {
    drawFish(ctx, finest.species, W / 2, y + 140, 300, 0, 0.3, finest.cm);
    text(ctx, `finest catch — ${finest.species.name}, ${finest.kg.toFixed(2)} kg (${finest.value} 🪙)`,
      W / 2, y + 208, { size: 18.5, align: 'center', colour: '#e8eef6' });
  } else {
    text(ctx, 'the cove kept its secrets today…', W / 2, y + 150, { size: 20, align: 'center', colour: '#c8d4e2' });
  }
  const rows = [
    ['fish caught', `${state.catches.length}`],
    ['species logged', `${speciesSeenCount(state)} / 10`],
    ['day earnings', `${state.earnings} 🪙`],
    ['variety bonus', `${speciesSeenCount(state) * 25} 🪙`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 252 + i * 40;
    text(ctx, label, x + 90, ry, { size: 20, colour: '#c8d4e2' });
    text(ctx, value, x + w - 90, ry, { size: 22, weight: 800, align: 'right' });
  });
  ctx.strokeStyle = 'rgba(255,209,102,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 70, y + 418); ctx.lineTo(x + w - 70, y + 418); ctx.stroke();
  const score = dayScore(state);
  text(ctx, `day score  ${score}${score >= state.bestDay && score > 0 ? '  ★ new best day!' : `   (best ${state.bestDay})`}`,
    W / 2, y + 448, { size: 26, weight: 800, align: 'center', colour: GOLD });
  text(ctx, 'press R to fish a new day', W / 2, y + h - 22, { size: 16, align: 'center', colour: '#c8d4e2' });
}

// Transient toast message (line snapped, fish escaped, purchase…).
export function drawToast(ctx, message, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = '700 24px Georgia, serif';
  const w = ctx.measureText(message).width + 56;
  panel(ctx, W / 2 - w / 2, 92, w, 52, 14);
  text(ctx, message, W / 2, 119, { size: 24, weight: 700, align: 'center', colour: '#ffe9b0' });
  ctx.restore();
}
