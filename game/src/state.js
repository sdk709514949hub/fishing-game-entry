// state.js — one day at Lantern Cove: the clock, the purse, the gear, the log.
// Pure data and rules; rendering and input live elsewhere.

import { SPECIES } from './species.js';

export const DAY_START = 6;   // 06:00, first light
export const DAY_END = 20;    // 20:00, lanterns take over
const DAY_SECONDS = 420;      // a full day in seven real minutes

// Three tackle lines, three tiers each. Rod = cast reach + tension headroom,
// line = how much abuse the tension needle can take, lure = rarity tilt.
export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: [
    { name: 'Bamboo Pole',    cost: 0,   reach: 0.72, headroom: 0 },
    { name: 'Willow Rod',     cost: 90,  reach: 0.88, headroom: 0.12 },
    { name: 'Lantern Rod',    cost: 260, reach: 1.0,  headroom: 0.25 },
  ] },
  { id: 'line', name: 'Line', tiers: [
    { name: 'Twine',          cost: 0,   strength: 1.0 },
    { name: 'Braided Silk',   cost: 70,  strength: 1.35 },
    { name: 'Moonthread',     cost: 220, strength: 1.8 },
  ] },
  { id: 'lure', name: 'Lure', tiers: [
    { name: 'Bread Crumb',    cost: 0,   tier: 0 },
    { name: 'Copper Spoon',   cost: 80,  tier: 1 },
    { name: 'Glow Moth',      cost: 240, tier: 2 },
  ] },
];

export function freshDay(bestDay = 0) {
  return {
    phase: 'aim',            // aim | charging | flying | waiting | bite | reeling | caught | dayover
    panel: null,             // null | 'log' | 'shop'
    spotIndex: 0,
    hour: DAY_START + 0.4,
    coins: 0,                // spendable purse (earnings minus shop spend)
    earnings: 0,             // gross value of everything caught today
    catches: [],
    log: {},                 // speciesId -> { count, bestKg }
    gear: { rod: 0, line: 0, lure: 0 },
    bestDay,
    message: '',
    messageUntil: 0,
  };
}

export function gearTier(state, id) {
  return GEAR.find((g) => g.id === id).tiers[state.gear[id]];
}

export function advanceClock(state, dt) {
  const span = DAY_END - DAY_START;
  state.hour = Math.min(DAY_END, state.hour + (dt / DAY_SECONDS) * span);
  return state.hour >= DAY_END;
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPartName(hour) {
  if (hour < 8) return 'Dawn';
  if (hour < 11.5) return 'Morning';
  if (hour < 14.5) return 'Midday';
  if (hour < 17.5) return 'Afternoon';
  if (hour < 19.2) return 'Golden hour';
  return 'Dusk';
}

// Record a landed fish: purse, earnings, collection log. Returns whether it
// set a new personal best for its species.
export function recordCatch(state, record) {
  state.catches.push(record);
  state.coins += record.value;
  state.earnings += record.value;
  const entry = state.log[record.species.id] ?? { count: 0, bestKg: 0 };
  const isBest = record.kg > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, record.kg);
  state.log[record.species.id] = entry;
  return isBest;
}

export function buyGear(state, gearId) {
  const line = GEAR.find((g) => g.id === gearId);
  const next = line.tiers[state.gear[gearId] + 1];
  if (!next) return { ok: false, why: 'already the finest' };
  if (state.coins < next.cost) return { ok: false, why: `needs ${next.cost} coins` };
  state.coins -= next.cost;
  state.gear[gearId] += 1;
  return { ok: true, bought: next };
}

export function speciesSeenCount(state) {
  return Object.keys(state.log).length;
}

// The day's worth: earnings plus a variety bonus for every species logged.
export function dayScore(state) {
  return state.earnings + speciesSeenCount(state) * 25;
}

export function finestCatch(state) {
  return state.catches.reduce((best, c) => (!best || c.value > best.value ? c : best), null);
}

export function uncaughtSpecies(state) {
  return SPECIES.filter((sp) => !state.log[sp.id]);
}
