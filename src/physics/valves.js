// Valves add tube. Each valve is tuned on its own; pressed together they add up to
// too little, which is why low D and C sharp are sharp on every trumpet.
import { trumpetBore } from './trumpet.js';
import { instrument } from './acoustics.js';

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
