// The relatives of the trumpet. Tube lengths are the usual nominal ones, without valves
// or slide; the natural notes are ideal (exact multiples of the nominal fundamental).
export const FAMILY = [
  { id: 'piccolo', de: 'Piccolotrompete in B', en: 'B♭ piccolo trumpet', length: 0.7, f: 233.08, top: 6, max: 8 },
  { id: 'trumpet', de: 'Trompete in B', en: 'B♭ trumpet', length: 1.4, f: 116.54, top: 8 },
  { id: 'trombone', de: 'Tenorposaune in B', en: 'B♭ tenor trombone', length: 2.7, f: 58.27, top: 8 },
  { id: 'euphonium', de: 'Euphonium in B', en: 'B♭ euphonium', length: 2.7, f: 58.27, top: 8 },
  { id: 'horn', de: 'Horn in F', en: 'F horn', length: 3.7, f: 43.65, top: 16 },
  { id: 'tuba', de: 'Tuba in B', en: 'B♭ tuba', length: 5.5, f: 29.14, top: 8 },
];

// Trombone: how far the slide is pulled out (m) to play `semitones` lower. The slide has
// two legs, so the tube grows by twice that. Effective length = c / 2f.
export const slideOut = (semitones, f = 58.27, c = 343.4) => ((c / (2 * f)) * (2 ** (semitones / 12) - 1)) / 2;

// Resonances of a tube closed at its narrow end and open at the wide one, in units of
// c/2L. ratio = narrow/wide radius: 1 is a cylinder, near 0 a complete cone.
// Truncated cone: sin(kL) + k R1 cos(kL) = 0 with R1 the distance from the missing tip.
export function coneMode(n, ratio) {
  if (ratio >= 1) return n - 0.5;
  const a = ratio / (1 - ratio), s = n % 2 ? 1 : -1;
  let lo = (n - 0.5) * Math.PI, hi = n * Math.PI;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (s * (Math.sin(m) + m * a * Math.cos(m)) > 0) lo = m; else hi = m;
  }
  return lo / Math.PI;
}

// How far a set of valves lowers the pitch (semitones), when each valve alone is exact:
// the lengths add up, the semitones do not.
export const lowered = (steps) => 12 * Math.log2(1 + steps.reduce((x, s) => x + 2 ** (s / 12) - 1, 0));
