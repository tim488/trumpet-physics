// Where the sound goes after it has left the bell: an open, thin-walled tube end as wide as the bell
// (Levine & Schwinger 1948). Exact for a plain tube up to ka = 3.83; a flared bell only comes close to it.
const N = 240;

// Bessel functions J1 and Y1 from their integral forms.
export function bessel1(x) {
  let j = 0, y = 0;
  for (let i = 0; i < 200; i++) { const t = ((i + 0.5) * Math.PI) / 200, s = x * Math.sin(t) - t; j += Math.cos(s); y += Math.sin(s); }
  const end = Math.asinh(40 / x), h = end / 1000; // the rest of the integral is below e^-40
  let tail = 0;
  for (let i = 0; i < 1000; i++) { const t = (i + 0.5) * h; tail += 2 * Math.sinh(t) * Math.exp(-x * Math.sinh(t)); }
  return { j: j / 200, y: y / 200 - (tail * h) / Math.PI };
}
const phase = (x) => { const { j, y } = bessel1(x); return Math.atan2(j, -y); };

// Sound power per solid angle in direction `theta` (0 = straight ahead), relative to an even spread.
export function directivity(ka) {
  const u = Array.from({ length: N }, (_, i) => ((i + 0.5) * Math.PI) / 2 / N), h = Math.PI / 2 / N;
  const x = u.map((a) => ka * Math.sin(a)), f = x.map(phase);
  const R = Math.exp(((-2 * ka) / Math.PI) * x.reduce((sum, v, i) => sum + (f[i] / v) * h, 0));
  return (theta) => {
    const sin = Math.max(1e-3, Math.sin(theta)), s = ka * sin, { j, y } = bessel1(s), fs = phase(s);
    // the principal value of the subtracted part is zero, which removes the singularity
    const I = x.reduce((sum, v, i) => { const d = v * v - s * s; return Math.abs(d) < 1e-9 ? sum : sum + ((v * f[i] - s * fs) / d) * h; }, 0);
    return ((4 / (Math.PI * sin * sin)) * (j / Math.hypot(j, y)) * R * Math.exp(((2 * ka * Math.cos(theta)) / Math.PI) * I)) / (1 - R * R);
  };
}
