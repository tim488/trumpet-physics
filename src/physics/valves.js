// Valves add tube. Each valve is tuned on its own; pressed together they add up to
// too little, which is why low D and C sharp are sharp on every trumpet.
import { trumpetBore } from './trumpet.js';
import { instrument } from './acoustics.js';
import { air } from './air.js';

export const VALVE_SEMITONES = { 1: 2, 2: 1, 3: 3 };
export const cents = (f, ref) => 1200 * Math.log2(f / ref);

// Frequency of the impedance peak near `guess` (golden-section search).
export function peakNear(inst, guess, spread = 0.06) {
  const z = (f) => Math.hypot(...inst.inputImpedance(f));
  // coarse scan first so the search starts on the right peak
  let best = guess, top = 0;
  for (let i = -8; i <= 8; i++) {
    const f = guess * (1 + (spread * i) / 8), v = z(f);
    if (v > top) { top = v; best = f; }
  }
  let a = best * (1 - spread / 8), b = best * (1 + spread / 8);
  const g = (Math.sqrt(5) - 1) / 2;
  while (b - a > 0.02) {
    const c = b - g * (b - a), d = a + g * (b - a);
    if (z(c) > z(d)) b = d; else a = c;
  }
  return (a + b) / 2;
}

// Tube length that lowers resonance n by exactly `semitones`.
export function valveLength(semitones, options, n = 4, open = null) {
  const f0 = open ?? peakNear(instrument(trumpetBore(), options), n * 115.5);
  const target = f0 * 2 ** (-semitones / 12);
  let L = 1.45 * (2 ** (semitones / 12) - 1);
  for (let i = 0; i < 4; i++) {
    const f = peakNear(instrument(trumpetBore(L), options), target);
    L += ((f - target) / f) * (1.45 + L);
  }
  return L;
}

// Temperature, tuning slide and valves. The trumpet is in tune at 20 °C with the
// tuning slide pulled out by PULL_START; each valve alone is exact there.
export const OPEN_LENGTH = 1.45; // effective length of the open tube, metres
export const PULL_START = 0.01, PULL_MAX = 0.04, VALVE_PULL_MAX = 0.045;
export const COMBOS = ['', '2', '1', '12', '23', '13', '123']; // 0 to 6 semitones down
const part = (v) => OPEN_LENGTH * (2 ** (VALVE_SEMITONES[v] / 12) - 1);
const speed = (T) => air(T).c / air(20).c;

// How far the tuning slide must be out for the open notes to be right, within its travel.
export const pullFor = (T) => Math.min(PULL_MAX, Math.max(0, PULL_START + (OPEN_LENGTH * (speed(T) - 1)) / 2));
// How far each valve slide must be out to keep its share of the tube; it cannot go further in.
export const valvePull = (v, pull) => (part(v) * Math.max(0, (2 * (pull - PULL_START)) / OPEN_LENGTH)) / 2;
// The slide used to correct a combination: the third if that valve is down, else the first.
export const slideOf = (combo) => (combo.includes('3') ? '3' : '1');
// How much further that slide must come out to bring the combination to zero (it can only lower a note).
export function correction(combo, T, pull = PULL_START, moveValves = false) {
  const d = deviations(T, pull, moveValves)[COMBOS.indexOf(combo)];
  const wanted = speed(T) * OPEN_LENGTH * 2 ** (COMBOS.indexOf(combo) / 12); // length that would be in tune
  const v = slideOf(combo), room = VALVE_PULL_MAX - (moveValves ? valvePull(v, pull) : 0);
  return Math.min(room, Math.max(0, (wanted * (1 - 2 ** (-d / 1200))) / 2));
}
// Deviation of every combination from equal temperament, in cents.
// `extra`: additional pull of single valve slides, for example { 3: 0.017 }.
export function deviations(T, pull = PULL_START, moveValves = false, extra = {}) {
  const open = OPEN_LENGTH + 2 * (pull - PULL_START);
  return COMBOS.map((combo, k) => {
    const added = [...combo].reduce((sum, v) => sum + part(v) + (moveValves ? 2 * valvePull(v, pull) : 0) + 2 * (extra[v] ?? 0), 0);
    return cents(speed(T) * OPEN_LENGTH * 2 ** (k / 12), open + added);
  });
}
