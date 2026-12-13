// audio.js — every sound is synthesized with WebAudio oscillators and noise.
// No audio files, no network. The context wakes on the first user gesture.

let audioCtx = null;
let muted = false;

function ensureContext() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
export function wakeAudio() { ensureContext(); }

function tone({ freq = 440, end = null, type = 'sine', dur = 0.15, gain = 0.12, delay = 0 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.25, gain = 0.1, from = 1200, to = 300, delay = 0 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noiseBurst({ dur: 0.35, gain: 0.07, from: 500, to: 2200 }); },
  plop() {
    tone({ freq: 320, end: 90, type: 'sine', dur: 0.18, gain: 0.16 });
    noiseBurst({ dur: 0.12, gain: 0.05, from: 900, to: 400 });
  },
  nibble() { tone({ freq: 700, end: 520, type: 'triangle', dur: 0.07, gain: 0.05 }); },
  biteDing() {
    tone({ freq: 1320, type: 'sine', dur: 0.22, gain: 0.14 });
    tone({ freq: 1980, type: 'sine', dur: 0.3, gain: 0.09, delay: 0.05 });
  },
  hookSet() { noiseBurst({ dur: 0.15, gain: 0.09, from: 1800, to: 700 }); },
  reelClick() { tone({ freq: 2400, type: 'square', dur: 0.025, gain: 0.02 }); },
  splash() { noiseBurst({ dur: 0.4, gain: 0.11, from: 1400, to: 350 }); },
  lineSnap() {
    tone({ freq: 900, end: 180, type: 'sawtooth', dur: 0.25, gain: 0.1 });
    noiseBurst({ dur: 0.2, gain: 0.08, from: 3000, to: 600 });
  },
  catchJingle(rarity = 1) {
    const notes = [523, 659, 784, 1047, 1319];
    const count = Math.min(notes.length, 2 + rarity);
    for (let i = 0; i < count; i++) {
      tone({ freq: notes[i], type: 'triangle', dur: 0.28, gain: 0.12, delay: i * 0.09 });
    }
  },
  coin() {
    tone({ freq: 1568, type: 'square', dur: 0.08, gain: 0.05 });
    tone({ freq: 2093, type: 'square', dur: 0.16, gain: 0.05, delay: 0.07 });
  },
  uiClick() { tone({ freq: 880, type: 'triangle', dur: 0.06, gain: 0.05 }); },
  denied() { tone({ freq: 220, end: 160, type: 'triangle', dur: 0.18, gain: 0.08 }); },
};
