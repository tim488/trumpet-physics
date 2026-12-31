// The model trumpet used on the whole page: a B-flat trumpet, no valves pressed.
//
// Published dimensions: bore 11.66 mm (0.459", Bach ML), bell about 122.5 mm,
// leadpipe venturi about 0.345", mouthpiece throat 3.66 mm, Bessel-like bell with
// flare exponent 0.5-0.65 (Benade 1973), 4½ ft of tube. What is not published
// (where the bell starts, cup shape, leadpipe length) was fitted so that the
// resonances match a measured trumpet (Chen, Smith & Wolfe 2012). See docs/model.md.
import { cylinder, cone, smooth, besselHorn } from './bore.js';

export const DIM = {
  rCup: 0.0083, rThroat: 0.00183, cupDepth: 0.0115, xBackbore: 0.087,
  rLeadIn: 0.0044, xLeadEnd: 0.315, rBore: 0.00583, xBell: 0.85,
  rBell: 0.0613, flare: 0.5, length: 1.39,
};

// `extra` metres of cylindrical tube are inserted in the middle (the valves).
// `funnel: true` replaces the round cup by a straight cone of the same depth.
export function trumpetBore(extra = 0, changes = {}) {
  const d = { ...DIM, ...changes }, c = d.cupDepth;
  const half = (d.rCup + d.rThroat) / 2;
  const cup = d.funnel
    ? [cone(0, c / 2, d.rCup, half), cone(c / 2, c, half, d.rThroat)]
    : [cylinder(0, 0.15 * c, d.rCup), smooth(0.15 * c, c, d.rCup, d.rThroat)];
  return [
    ...cup,
    cylinder(c, c + 0.004, d.rThroat),
    cone(c + 0.004, d.xBackbore, d.rThroat, d.rLeadIn),
    cone(d.xBackbore, d.xLeadEnd, d.rLeadIn, d.rBore),
    cylinder(d.xLeadEnd, d.xBell + extra, d.rBore),
    besselHorn(d.xBell + extra, d.length + extra, d.rBore, d.rBell, d.flare),
  ];
}

// The same length of tube in three stages of construction, for comparison.
export const pipeOnly = () => [cylinder(0, DIM.length, DIM.rBore)];
export const pipeAndBell = () => [
  cylinder(0, DIM.xBell, DIM.rBore),
  besselHorn(DIM.xBell, DIM.length, DIM.rBore, DIM.rBell, DIM.flare),
];

// Three bells of equal length and equal rim that differ only in where they open.
export const BELLS = { early: { flare: 1 }, trumpet: {}, late: { flare: 0.35 } };

// Bessel-horn "barrier": below the cutoff a wave of frequency f stops being a
// wave where r''/r exceeds k². Position measured along the wall (Hélie).
export function hornFunction(bore, x) {
  const bell = bore.at(-1);
  const r = bell.r(x), D = bell.x1 - x + bell.y0;
  const r1 = (bell.alpha * r) / D, r2 = (bell.alpha * (bell.alpha + 1) * r) / (D * D);
  // d²r/dℓ² for arc length ℓ: r'' / (1 + r'²)²
  return r2 / (1 + r1 * r1) ** 2 / r;
}

// The mouthpiece on its own: the first four pieces of the bore.
export const mouthpieceOnly = (changes) => trumpetBore(0, changes).slice(0, 4);

export function volume(bore, x0 = 0, x1 = Infinity) {
  let V = 0;
  for (const s of bore) {
    const a = Math.max(s.x0, x0), b = Math.min(s.x1, x1), n = 400;
    if (b > a) for (let i = 0; i < n; i++) V += (Math.PI * s.r(a + ((i + 0.5) / n) * (b - a)) ** 2 * (b - a)) / n;
  }
  return V;
}

// Share of the arriving sound power the bell sends back at frequency f (no wall losses).
export function bellReflection(bell, f, a) {
  const [x, y] = bell.inputImpedance(f), Zc = (a.rho * a.c) / (Math.PI * bell.rIn ** 2);
  return ((x - Zc) ** 2 + y * y) / ((x + Zc) ** 2 + y * y);
}

// Distance of the valves from the mouthpiece rim in metres (IWK Vienna; pistons: at least 75 cm).
export const VALVES_AT = { rotary: 0.23, piston: 0.75 };

// Pressure swing at x compared with the largest one in the tube behind the mouthpiece.
export function pressureShare(field, x) {
  const size = (q) => Math.hypot(...q.p), i = field.findIndex((q) => q.x >= x), a = field[i - 1], b = field[i];
  const here = size(a) + ((size(b) - size(a)) * (x - a.x)) / (b.x - a.x);
  return Math.min(1, here / Math.max(...field.filter((q) => q.x > 0.1 && q.x < 0.9).map(size)));
}
