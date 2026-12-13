// render-fish.js — draws a fish that looks like its species.
// One parametric body (length, depth, tail style, pattern, palette) covers the
// whole cove: perch bars, trout rainbow band, koi patches, eel ribbon, the
// sturgeon's scute plates and the lantern koi's glow.

function bodyPath(ctx, len, depth) {
  const h = (len * depth) / 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);                                  // nose
  ctx.bezierCurveTo(len * 0.28, -h * 1.05, -len * 0.18, -h, -len * 0.42, -h * 0.28);
  ctx.lineTo(-len * 0.42, h * 0.28);
  ctx.bezierCurveTo(-len * 0.18, h, len * 0.28, h * 1.05, len * 0.5, 0);
  ctx.closePath();
}

function drawTail(ctx, sp, len, depth, wag) {
  const h = (len * depth) / 2;
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  const bx = -len * 0.4;
  const sway = wag * len * 0.06;
  if (sp.tail === 'fork' || sp.tail === 'shark') {
    const top = sp.tail === 'shark' ? 1.25 : 1;
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx - len * 0.16, -h * 0.5, bx - len * 0.24, -h * 1.05 * top + sway);
    ctx.quadraticCurveTo(bx - len * 0.13, -h * 0.1, bx - len * 0.16, sway * 0.4);
    ctx.quadraticCurveTo(bx - len * 0.13, h * 0.15, bx - len * 0.22, h * 0.9 + sway);
    ctx.quadraticCurveTo(bx - len * 0.14, h * 0.4, bx, 0);
  } else if (sp.tail === 'veil' || sp.tail === 'ribbon') {
    ctx.moveTo(bx, -h * 0.22);
    ctx.bezierCurveTo(bx - len * 0.2, -h * 0.95 + sway, bx - len * 0.34, -h * 0.55 + sway, bx - len * 0.3, sway);
    ctx.bezierCurveTo(bx - len * 0.34, h * 0.55 + sway, bx - len * 0.2, h * 0.95 + sway, bx, h * 0.22);
    ctx.closePath();
  } else {
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx - len * 0.2, -h * 0.95 + sway, bx - len * 0.26, sway);
    ctx.quadraticCurveTo(bx - len * 0.2, h * 0.95 + sway, bx, 0);
  }
  ctx.fill();
}

function drawPattern(ctx, sp, len, depth, seed) {
  const h = (len * depth) / 2;
  ctx.save();
  bodyPath(ctx, len, depth);
  ctx.clip();
  if (sp.pattern === 'bars') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * (0.3 - i * 0.15);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 1.05, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'line' || sp.pattern === 'glowline') {
    ctx.strokeStyle = sp.stripe;
    ctx.lineWidth = Math.max(2, len * 0.03);
    ctx.globalAlpha = sp.pattern === 'glowline' ? 0.95 : 0.7;
    if (sp.pattern === 'glowline') { ctx.shadowColor = '#bff5e8'; ctx.shadowBlur = 12; }
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(0, h * 0.15, len * 0.48, -h * 0.05);
    ctx.stroke();
  } else if (sp.pattern === 'spots' || sp.pattern === 'rainbow') {
    if (sp.pattern === 'rainbow') {
      const band = ctx.createLinearGradient(0, -h, 0, h);
      band.addColorStop(0, 'rgba(125,155,179,0)');
      band.addColorStop(0.45, 'rgba(224,138,154,0.85)');
      band.addColorStop(0.62, 'rgba(240,180,90,0.7)');
      band.addColorStop(1, 'rgba(240,230,218,0)');
      ctx.fillStyle = band;
      ctx.fillRect(-len / 2, -h, len, h * 2);
    }
    ctx.fillStyle = sp.pattern === 'spots' ? sp.stripe : '#3c4a55';
    ctx.globalAlpha = 0.75;
    let s = seed * 7919 + 13;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 26; i++) {
      const x = -len * 0.4 + rand() * len * 0.82;
      const y = (rand() * 2 - 1) * h * 0.75;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.012 + rand() * 0.02), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'patches' || sp.pattern === 'lantern') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = sp.pattern === 'lantern' ? 0.5 : 0.9;
    const blobs = [[0.22, -0.35, 0.13], [-0.02, 0.3, 0.16], [-0.26, -0.25, 0.11], [0.36, 0.25, 0.08]];
    for (const [bx, by, r] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by, len * r, h * r * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (sp.pattern === 'lantern') {
      const glow = ctx.createRadialGradient(len * 0.05, 0, 2, len * 0.05, 0, len * 0.55);
      glow.addColorStop(0, 'rgba(255,230,160,0.95)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.fillRect(-len / 2, -h, len, h * 2);
    }
  } else if (sp.pattern === 'scutes') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 7; i++) {
      const x = len * (0.34 - i * 0.12);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.32);
      ctx.lineTo(x + len * 0.045, 0);
      ctx.lineTo(x, h * 0.32);
      ctx.lineTo(x - len * 0.045, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.stripe;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + i * len * 0.1 + (row % 2) * len * 0.05, row * h * 0.38, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// Draw species `sp` centred at (x, y), nose pointing along `angle`.
// len is nose-to-tail-base in pixels; wag in [-1, 1] swings the tail.
export function drawFish(ctx, sp, x, y, len, angle = 0, wag = 0, seed = 1, flip = false) {
  const depth = sp.depth;
  const h = (len * depth) / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1); // nose points left, dorsal fin stays up
  if (sp.pattern === 'lantern') { ctx.shadowColor = 'rgba(255,190,70,0.9)'; ctx.shadowBlur = 26; }

  drawTail(ctx, sp, len, depth, wag);

  // dorsal fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.18, -h * 0.82);
  ctx.quadraticCurveTo(-len * 0.05, -h * 1.22, -len * 0.3, -h * 0.7);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.92, len * 0.18, -h * 0.82);
  ctx.fill();

  // body with a belly gradient
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.55, sp.body);
  grad.addColorStop(1, sp.belly);
  bodyPath(ctx, len, depth);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;

  drawPattern(ctx, sp, len, depth, seed);

  // pectoral fin, gill curve, eye, mouth
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.42, len * 0.07, h * 0.24, 0.7 + wag * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.78, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.37, -h * 0.28, Math.max(2.5, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16202b';
  ctx.beginPath(); ctx.arc(len * 0.385, -h * 0.28, Math.max(1.4, len * 0.02), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.1, len * 0.045, 0.3, 2.2);
  ctx.stroke();
  if (sp.whiskers) {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(1.5, len * 0.01);
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.12);
      ctx.quadraticCurveTo(len * 0.62, h * (0.3 + 0.25 * dir), len * 0.58, h * (0.75 * dir + 0.2));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// A dark underwater silhouette of the same fish (shadows under the bobber).
export function drawFishShadow(ctx, sp, x, y, len, angle, wag, alpha = 0.35) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#0b2233';
  const depth = sp.depth;
  const h = (len * depth) / 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h, -len * 0.2, -h, -len * 0.42, -h * 0.25);
  ctx.lineTo(-len * 0.42, h * 0.25);
  ctx.bezierCurveTo(-len * 0.2, h, len * 0.28, h, len * 0.5, 0);
  ctx.fill();
  ctx.beginPath();
  const sway = wag * len * 0.07;
  ctx.moveTo(-len * 0.4, 0);
  ctx.lineTo(-len * 0.66, -h * 0.9 + sway);
  ctx.lineTo(-len * 0.6, sway);
  ctx.lineTo(-len * 0.66, h * 0.9 + sway);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
