// shots.js — deterministic scenes behind ?shot=cover|reel|catch|log.
// Each one seeds a believable mid-day state so the entry screenshots are real
// renders of the game code: same renderer, same HUD, posed moment.

import { speciesById } from './species.js';

function record(id, kg, cm, value, trophy = false) {
  return { species: speciesById(id), kg, cm, value, trophy };
}

// A morning's worth of catches already in the log.
const SEEDED_LOG = [
  record('perch', 0.62, 24, 9),
  record('minnow', 0.18, 12, 2),
  record('bream', 1.24, 34, 23),
  record('trout', 1.86, 47, 64),
  record('pike', 2.7, 68, 72),
  record('perch', 0.81, 27, 12),
  record('catfish', 3.4, 72, 84),
];

export function shotScene(name) {
  switch (name) {
    case 'cover':
      // Golden hour, deep channel, the lantern koi airborne on the line.
      return {
        hour: 18.35, spotIndex: 2, phase: 'reeling', coins: 196, earnings: 486,
        catches: [...SEEDED_LOG, record('koi-sun', 2.2, 54, 132)],
        gear: { rod: 1, line: 1, lure: 1 },
        fight: { record: record('koi-lantern', 3.85, 78, 539, true), tension: 0.62, stamina: 0.38, distance: 0.55, surging: false },
        fishJump: 0.55, bobberX: 905, aimAngle: -0.72,
      };
    case 'reel':
      // Morning trout surging, needle in the red.
      return {
        hour: 9.6, spotIndex: 0, phase: 'reeling', coins: 74, earnings: 158,
        catches: SEEDED_LOG.slice(0, 4),
        gear: { rod: 0, line: 0, lure: 0 },
        fight: { record: record('trout', 2.31, 52, 79), tension: 0.86, stamina: 0.55, distance: 0.68, surging: true },
        fishJump: 0.45, bobberX: 820, aimAngle: -0.6,
      };
    case 'catch':
      // The sunset koi catch card at dusk.
      return {
        hour: 18.9, spotIndex: 1, phase: 'caught', coins: 318, earnings: 512,
        catches: [...SEEDED_LOG, record('koi-sun', 2.94, 61, 178, true)],
        gear: { rod: 1, line: 1, lure: 2 },
        caught: record('koi-sun', 2.94, 61, 178, true), caughtIsBest: true,
        bobberX: 760, aimAngle: -0.5,
      };
    case 'log':
      // Collection log with seven species filled in.
      return {
        hour: 16.4, spotIndex: 1, phase: 'aim', panel: 'log', coins: 212, earnings: 448,
        catches: [...SEEDED_LOG, record('eel', 0.84, 82, 46)],
        gear: { rod: 1, line: 1, lure: 1 },
        bobberX: 700, aimAngle: -0.55,
      };
    default:
      return null;
  }
}
