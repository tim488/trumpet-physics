// The model trumpet, computed once and shared by the figures.
import { instrument, sweep, peaks } from '../physics/acoustics.js';
import { trumpetBore, DIM } from '../physics/trumpet.js';
import { pulse, steepen, stretchedLength, harmonics } from '../physics/steepening.js';
import { fitModes } from '../physics/lips.js';

export const OPTIONS = { T: 30, tol: 0.04 }; // warm air inside the instrument
const once = (f) => { let v; return () => (v ??= f()); };
export const trumpet = once(() => instrument(trumpetBore(), OPTIONS));
export const curve = once(() => sweep(trumpet(), 30, 1700, 2));
export const resonances = once(() => peaks(curve()).filter((p) => p.f < 1450));
export const modes = once(() => {
  const s = curve(), pick = (a) => a.filter((_, i) => i % 2 === 0);
  return fitModes({ f: pick(s.f), re: pick(s.re), im: pick(s.im) }, peaks(s).slice(0, 13));
});
// The "fundamental" of the instrument: spacing of the playable resonances.
export const fundamental = once(() => resonances()[3].f / 4);

// Loudness of the partials outside for given partials inside the mouthpiece.
export const radiated = (f, inside) => inside.map((a, i) => a * Math.sqrt(trumpet().energy((i + 1) * f).radiatedPerPa2));
// A plain, synthetic brass-like tone where no simulation is involved.
export const plainTone = (f) => radiated(f, Array.from({ length: 20 }, (_, i) => (i + 1) ** -2.2));

// A loud note as heard outside: a steep pulse, steepened further on its way through the tube.
export const loudTone = (f) => {
  const a = trumpet().air, T = 1 / f, z = stretchedLength(trumpetBore(), DIM.xBackbore);
  return radiated(f, harmonics(steepen(pulse(5000, 2.5e-4, T, 1024), T, z, a), 20).slice(1).map((q) => Math.hypot(...q)));
};
