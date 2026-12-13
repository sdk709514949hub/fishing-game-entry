// species.js — the ten fish of Lantern Cove and where/when each one bites.
// Every species carries its own silhouette parameters so the renderer can draw
// a fish that actually looks like itself: body depth, tail fork, fin shape,
// stripe pattern, and palette.

export const SPOTS = [
  { id: 'dock',    name: 'Old Dock',     hint: 'easy casts, honest fish' },
  { id: 'reeds',   name: 'Reed Beds',    hint: 'shallow, shy, colourful' },
  { id: 'channel', name: 'Deep Channel', hint: 'far casts, heavy shadows' },
];

// hour: [first, last] on the day clock (6 = dawn, 20 = dusk).
// spots: bite weight per spot id. depth: 0 surface .. 1 deep (cast distance favours it).
// fight: stamina + surge strength. price: coins per kilogram.
export const SPECIES = [
  { id: 'perch',  name: 'Dawn Perch',    rarity: 1, hour: [6, 11],  spots: { dock: 5, reeds: 3, channel: 1 },
    kg: [0.2, 0.9],  cm: [14, 28], price: 14, fight: 0.35,
    body: '#e8a33d', belly: '#f7e3b0', fin: '#c96a2b', stripe: '#8a4d1d', pattern: 'bars', depth: 0.62, tail: 'round' },
  { id: 'minnow', name: 'Silver Minnow', rarity: 1, hour: [6, 20],  spots: { dock: 4, reeds: 5, channel: 1 },
    kg: [0.05, 0.3], cm: [8, 16],  price: 10, fight: 0.2,
    body: '#c9d6dd', belly: '#f2f7f9', fin: '#8fa8b4', stripe: '#6f8b99', pattern: 'line', depth: 0.34, tail: 'fork' },
  { id: 'bream',  name: 'Amber Bream',   rarity: 2, hour: [8, 16],  spots: { dock: 3, reeds: 4, channel: 2 },
    kg: [0.5, 1.8],  cm: [22, 40], price: 18, fight: 0.5,
    body: '#d98e4a', belly: '#f3d9ae', fin: '#a55f2c', stripe: '#b57a3a', pattern: 'scales', depth: 0.78, tail: 'round' },
  { id: 'pike',   name: 'Reed Pike',     rarity: 3, hour: [7, 13],  spots: { dock: 1, reeds: 5, channel: 2 },
    kg: [1.2, 4.5],  cm: [45, 85], price: 26, fight: 0.85,
    body: '#5d7d4f', belly: '#d9e2c0', fin: '#3f5a36', stripe: '#e5e8c8', pattern: 'spots', depth: 0.36, tail: 'fork' },
  { id: 'trout',  name: 'Cove Trout',    rarity: 3, hour: [6, 10],  spots: { dock: 2, reeds: 2, channel: 4 },
    kg: [0.6, 2.6],  cm: [28, 55], price: 34, fight: 0.8,
    body: '#7d9bb3', belly: '#f0e6da', fin: '#c46a7a', stripe: '#e08a9a', pattern: 'rainbow', depth: 0.44, tail: 'fork' },
  { id: 'catfish', name: 'Mud Catfish',  rarity: 3, hour: [12, 20], spots: { dock: 3, reeds: 1, channel: 5 },
    kg: [1.5, 6.0],  cm: [40, 90], price: 24, fight: 0.95,
    body: '#5b5f73', belly: '#b9bcc9', fin: '#43465a', stripe: '#43465a', pattern: 'plain', depth: 0.5, tail: 'round', whiskers: true },
  { id: 'koi-sun', name: 'Sunset Koi',   rarity: 4, hour: [15, 20], spots: { dock: 1, reeds: 4, channel: 2 },
    kg: [0.8, 3.2],  cm: [35, 65], price: 60, fight: 0.75,
    body: '#f4efe4', belly: '#ffffff', fin: '#e8e0cc', stripe: '#e2543e', pattern: 'patches', depth: 0.48, tail: 'veil' },
  { id: 'eel',    name: 'Glass Eel',     rarity: 4, hour: [17, 20], spots: { dock: 2, reeds: 3, channel: 4 },
    kg: [0.3, 1.4],  cm: [50, 110], price: 55, fight: 0.9,
    body: '#9fc6c0', belly: '#e2f2ee', fin: '#6fa39b', stripe: '#d8efe9', pattern: 'glowline', depth: 0.2, tail: 'ribbon' },
  { id: 'sturgeon', name: 'Channel Sturgeon', rarity: 5, hour: [9, 18], spots: { dock: 0, reeds: 0, channel: 5 },
    kg: [4, 14],     cm: [90, 170], price: 48, fight: 1.3,
    body: '#6b7686', belly: '#cfd4dc', fin: '#4d5566', stripe: '#e8e2c8', pattern: 'scutes', depth: 0.42, tail: 'shark' },
  { id: 'koi-lantern', name: 'Lantern Koi', rarity: 5, hour: [18, 20], spots: { dock: 0, reeds: 1, channel: 3 },
    kg: [1.5, 5.0],  cm: [50, 90], price: 140, fight: 1.15,
    body: '#f7b733', belly: '#ffe9b0', fin: '#f08c1e', stripe: '#e86a2a', pattern: 'lantern', depth: 0.52, tail: 'veil' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Weighted pick of what just bit: spot, hour, cast distance and lure quality
// all move the odds. Returns a fresh catch record (species + size roll).
export function rollCatch(rng, { spotId, hour, castFrac, lureTier }) {
  const pool = [];
  for (const sp of SPECIES) {
    const spotW = sp.spots[spotId] ?? 0;
    if (spotW <= 0) continue;
    const inHours = hour >= sp.hour[0] && hour <= sp.hour[1];
    let w = spotW * (inHours ? 1 : 0.12);
    // Deep species want a long cast; shallow ones punish overshooting.
    const deepLove = sp.id === 'sturgeon' || sp.id === 'catfish' || sp.id === 'koi-lantern';
    w *= deepLove ? 0.35 + castFrac * 1.5 : 1.25 - castFrac * 0.55;
    // Better lures tilt the table toward rarity.
    w *= 1 + lureTier * 0.45 * (sp.rarity - 1);
    w *= Math.pow(0.62, sp.rarity - 1);
    pool.push([sp, w]);
  }
  let total = pool.reduce((a, [, w]) => a + w, 0);
  let pick = rng() * total;
  let chosen = pool[0][0];
  for (const [sp, w] of pool) { pick -= w; if (pick <= 0) { chosen = sp; break; } }
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are trophies
  const kg = chosen.kg[0] + (chosen.kg[1] - chosen.kg[0]) * t;
  const cm = Math.round(chosen.cm[0] + (chosen.cm[1] - chosen.cm[0]) * Math.sqrt(t));
  const value = Math.max(1, Math.round(kg * chosen.price * (0.9 + rng() * 0.25)));
  return { species: chosen, kg: Math.round(kg * 100) / 100, cm, value, trophy: t > 0.86 };
}
