// render-scene.js — Lantern Cove itself: sky, hills, water, dock, angler.
// The palette is a function of the day clock, so dawn, midday, golden hour and
// dusk each repaint the whole cove. The three spots redress the foreground.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const ANGLER = { x: 238, feetY: 486 };

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Keyframed palettes across the day; interpolated between stops.
const SKY_STOPS = [
  { hour: 6,  top: '#3d4a7a', mid: '#c97b6a', low: '#f6c177', water: '#2e5f74', deep: '#173c4e', sun: '#ffd9a0', hill: '#4a5578', hillFar: '#6d7396' },
  { hour: 9,  top: '#4a90c4', mid: '#8fc3e0', low: '#dff0f2', water: '#2f7f96', deep: '#1b5568', sun: '#fff3c4', hill: '#4d7a63', hillFar: '#7ba48b' },
  { hour: 13, top: '#3d84c6', mid: '#7fb8dd', low: '#e8f4f0', water: '#2b8aa0', deep: '#175a6e', sun: '#fff8d8', hill: '#47755c', hillFar: '#74a184' },
  { hour: 17, top: '#4a6fa5', mid: '#d99a6c', low: '#f7c873', water: '#2c6e7e', deep: '#173f52', sun: '#ffcf87', hill: '#4c5f5e', hillFar: '#7d8577' },
  { hour: 19, top: '#2e3560', mid: '#b45a68', low: '#f09a5c', water: '#274f68', deep: '#122e42', sun: '#ffb37a', hill: '#363e5c', hillFar: '#5c5f7e' },
  { hour: 20, top: '#1c2342', mid: '#4a4468', low: '#c97b6a', water: '#1d3d54', deep: '#0d2436', sun: '#ff9d6b', hill: '#272f4c', hillFar: '#454a68' },
];

export function paletteForHour(hour) {
  let a = SKY_STOPS[0];
  let b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hour >= SKY_STOPS[i].hour && hour <= SKY_STOPS[i + 1].hour) {
      a = SKY_STOPS[i]; b = SKY_STOPS[i + 1]; break;
    }
  }
  const t = b.hour === a.hour ? 0 : (hour - a.hour) / (b.hour - a.hour);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'water', 'deep', 'sun', 'hill', 'hillFar']) {
    out[key] = mix(a[key], b[key], Math.max(0, Math.min(1, t)));
  }
  out.duskiness = Math.max(0, Math.min(1, (hour - 17.5) / 2.5)) +
    Math.max(0, Math.min(1, (7.5 - hour) / 1.5)) * 0.7;
  return out;
}

function drawSky(ctx, pal, hour, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.55, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Sun arcs from the left hills to the right; at dusk it kisses the water.
  const dayFrac = (hour - 6) / 14;
  const sunX = 180 + dayFrac * 920;
  const sunY = WATER_Y - 40 - Math.sin(dayFrac * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.18, pal.sun + '');
  glow.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();

  // Drifting clouds, tinted by the hour.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const clouds = [[0.12, 150, 1], [0.42, 118, 0.7], [0.68, 168, 1.2], [0.88, 126, 0.8]];
  for (const [fx, cy, s] of clouds) {
    const cx = ((fx * W + t * 6 * s) % (W + 320)) - 160;
    ctx.globalAlpha = 0.5 - pal.duskiness * 0.25;
    for (const [dx, dy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -18, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Birds at dawn and dusk.
  if (hour < 9 || hour > 17) {
    ctx.strokeStyle = 'rgba(30,35,55,0.7)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = 700 + i * 64 + Math.sin(t * 0.7 + i) * 8;
      const by = 120 + (i % 3) * 26 + Math.cos(t * 1.3 + i * 2) * 5;
      const flap = Math.sin(t * 6 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, 300, 520, 392);
  ctx.quadraticCurveTo(760, 318, 1010, 386);
  ctx.quadraticCurveTo(1160, 340, W, 396);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(150, 352, 380, 418);
  ctx.quadraticCurveTo(700, 368, 960, 424);
  ctx.quadraticCurveTo(1140, 386, W, 420);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();

  // Pine silhouettes along the near ridge.
  ctx.fillStyle = 'rgba(18,32,34,0.55)';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 23);
    const baseY = 424 - Math.sin(i * 1.35) * 16 - (i % 4) * 3;
    const hgt = 26 + ((i * 53) % 22);
    ctx.beginPath();
    ctx.moveTo(x, baseY - hgt);
    ctx.lineTo(x - 9, baseY);
    ctx.lineTo(x + 9, baseY);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, pal, hour, t, spotId) {
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, pal.water);
  water.addColorStop(1, pal.deep);
  ctx.fillStyle = water;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path.
  const dayFrac = (hour - 6) / 14;
  const sunX = 180 + dayFrac * 920;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const row = i / 46;
    const y = WATER_Y + 8 + row * (H - WATER_Y - 24);
    const spread = 26 + row * 150;
    const wob = Math.sin(t * 2.2 + i * 2.7) * spread * 0.55;
    const len = 14 + row * 52 * (0.6 + 0.4 * Math.sin(t * 3 + i * 4.1));
    ctx.globalAlpha = 0.34 * (1 - row * 0.55);
    ctx.fillRect(sunX + wob - len / 2, y, len, 2.6);
  }
  ctx.globalAlpha = 1;

  // Layered wavelets.
  ctx.lineWidth = 2;
  for (let layer = 0; layer < 4; layer++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.16 - layer * 0.03})`;
    ctx.beginPath();
    const baseY = WATER_Y + 26 + layer * 58;
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin(x * 0.014 + t * (1.1 + layer * 0.35) + layer * 2) * (3 + layer);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  if (spotId === 'channel') {
    // Channel buoys marking the deep water.
    for (const bx of [760, 1010]) {
      const by = WATER_Y + 34 + Math.sin(t * 1.8 + bx) * 3;
      ctx.fillStyle = '#c94f42';
      ctx.beginPath();
      ctx.moveTo(bx - 13, by); ctx.lineTo(bx + 13, by); ctx.lineTo(bx + 7, by + 16); ctx.lineTo(bx - 7, by + 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f3e2c7';
      ctx.fillRect(bx - 3, by - 20, 6, 20);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(bx, by - 24, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLanterns(ctx, pal, t) {
  // Paper lanterns strung over the dock; they take over as light fails.
  const lit = 0.25 + pal.duskiness * 0.75;
  ctx.strokeStyle = 'rgba(20,24,40,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 196);
  ctx.quadraticCurveTo(230, 262, 452, 208);
  ctx.stroke();
  const colours = ['#ff9d6b', '#ffd166', '#ff7b7b', '#ffe3a3', '#ff9d6b', '#ffd166'];
  for (let i = 0; i < 6; i++) {
    const f = 0.08 + i * 0.17;
    const x = 28 + (452 - 28) * f;
    const y = 196 + (208 - 196) * f + Math.sin(f * Math.PI) * 34 + Math.sin(t * 1.4 + i * 2) * 2;
    const glow = ctx.createRadialGradient(x, y + 16, 2, x, y + 16, 44);
    glow.addColorStop(0, `rgba(255,190,90,${0.55 * lit})`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 46, y - 30, 92, 92);
    ctx.fillStyle = colours[i];
    ctx.globalAlpha = 0.55 + lit * 0.45;
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(120,50,20,0.5)';
    ctx.lineWidth = 1.2;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * 0.4, y + 16, Math.max(2, 13 - Math.abs(dx) * 1.2), 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 6, y - 3, 12, 5);
    ctx.fillRect(x - 6, y + 30, 12, 5);
  }
}

function drawDockAndAngler(ctx, spotId, t, rodAngle, bend) {
  // Shore / dock the angler stands on, dressed per spot.
  if (spotId === 'reeds') {
    ctx.fillStyle = '#3d5c46';
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, 512);
    ctx.quadraticCurveTo(240, 472, 430, 522);
    ctx.quadraticCurveTo(300, 600, 330, H);
    ctx.closePath(); ctx.fill();
  } else {
    // Wooden dock planks reaching into the cove.
    ctx.fillStyle = '#6e4a2f';
    ctx.fillRect(0, ANGLER.feetY, 392, 16);
    ctx.fillStyle = '#7d5636';
    for (let i = 0; i < 9; i++) ctx.fillRect(6 + i * 44, ANGLER.feetY + 2, 38, 12);
    ctx.fillStyle = '#54371f';
    for (const px of [52, 196, 352]) ctx.fillRect(px, ANGLER.feetY + 14, 16, 92);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, ANGLER.feetY + 16, 392, 5);
    // Tackle crate + bucket of the day's catch.
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(96, ANGLER.feetY - 34, 52, 34);
    ctx.strokeStyle = '#5f4126'; ctx.lineWidth = 3;
    ctx.strokeRect(96, ANGLER.feetY - 34, 52, 34);
    ctx.beginPath(); ctx.moveTo(96, ANGLER.feetY - 17); ctx.lineTo(148, ANGLER.feetY - 17); ctx.stroke();
    ctx.fillStyle = '#9db4bd';
    ctx.beginPath();
    ctx.moveTo(318, ANGLER.feetY - 30); ctx.lineTo(356, ANGLER.feetY - 30);
    ctx.lineTo(350, ANGLER.feetY); ctx.lineTo(324, ANGLER.feetY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfe3ea';
    ctx.beginPath(); ctx.ellipse(337, ANGLER.feetY - 30, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // The angler: a warm silhouette with a straw hat, leaning into the cast.
  const { x, feetY } = ANGLER;
  const lean = Math.sin(rodAngle) * 6;
  const hipY = feetY - 62;
  const shoulder = { x: x + 8 + lean, y: feetY - 118 };
  ctx.lineCap = 'round';
  // legs + boots
  ctx.strokeStyle = '#2c3a4a'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 16, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#22303e';
  ctx.fillRect(x - 28, feetY - 8, 26, 8);
  ctx.fillRect(x + 12, feetY - 8, 28, 8);
  // coat body
  ctx.strokeStyle = '#b8542f'; ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(x + 2, hipY + 6); ctx.lineTo(shoulder.x, shoulder.y + 8); ctx.stroke();
  ctx.strokeStyle = '#a34a28'; ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(x + 2, hipY + 6); ctx.lineTo(x + 4 + lean * 0.5, feetY - 88); ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(shoulder.x + 4, shoulder.y - 16, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e6c56a';
  ctx.beginPath(); ctx.ellipse(shoulder.x + 4, shoulder.y - 26, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulder.x + 4, shoulder.y - 30, 16, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8542f';
  ctx.fillRect(shoulder.x - 12, shoulder.y - 32, 32, 5);

  // Rod: handle in both hands, tip bends under load.
  const hand = { x: shoulder.x + 30, y: shoulder.y + 26 };
  const rodLen = 252;
  const tip = {
    x: hand.x + Math.cos(rodAngle) * rodLen,
    y: hand.y + Math.sin(rodAngle) * rodLen + bend * 46,
  };
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hand.x - Math.cos(rodAngle) * 34, hand.y - Math.sin(rodAngle) * 34);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(
    hand.x + Math.cos(rodAngle) * rodLen * 0.55,
    hand.y + Math.sin(rodAngle) * rodLen * 0.55 + bend * 14,
    tip.x, tip.y,
  );
  ctx.stroke();
  // arms to the handle
  ctx.strokeStyle = '#b8542f'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(shoulder.x + 4, shoulder.y + 12); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y + 18); ctx.lineTo(hand.x - 14, hand.y + 8); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 7, 0, Math.PI * 2); ctx.fill();
  // reel
  ctx.fillStyle = '#d9b45b';
  ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 13, 4, 0, Math.PI * 2); ctx.fill();

  return { tip, hand };
}

function drawReeds(ctx, t, dense) {
  const clumps = dense ? [470, 560, 660, 880, 1080, 1200] : [1120, 1210];
  for (const baseX of clumps) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 11 + ((i * 29) % 7);
      const hgt = 92 + ((i * 47) % 58);
      const sway = Math.sin(t * 1.2 + i * 1.3 + baseX) * 7;
      ctx.strokeStyle = i % 3 ? '#3f6b4a' : '#54855c';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 66);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 66 - hgt * 0.6, x + sway, WATER_Y + 66 - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y + 60 - hgt, 5, 17, sway * 0.01, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// Full backdrop. Returns the rod tip so the caller can hang the line from it.
export function drawCove(ctx, { hour, spotId, t, rodAngle, bend }) {
  const pal = paletteForHour(hour);
  drawSky(ctx, pal, hour, t);
  drawHills(ctx, pal);
  drawWater(ctx, pal, hour, t, spotId);
  drawLanterns(ctx, pal, t);
  const rod = drawDockAndAngler(ctx, spotId, t, rodAngle, bend);
  drawReeds(ctx, t, spotId === 'reeds');
  return { ...rod, pal };
}

// Expanding ripple rings where something touched the water.
export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + r.age * 46, (8 + r.age * 46) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The red-and-white bobber, dipping by `dip` pixels when a fish mouths it.
export function drawBobber(ctx, x, y, dip = 0) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 7, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93b2f';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -19); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -21, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Splash droplets bursting from a point (bite, jump, landing).
export function drawSplash(ctx, drops) {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const d of drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
