// Nonlinear steepening of a loud wave: crests travel faster than troughs.
//
// Simple wave in a duct: ∂p/∂z = β p/(ρc³) ∂p/∂τ, β = (γ+1)/2, τ = t - x/c, with the
// stretched distance z = ∫ D0/D dx for a widening tube (Pyle & Myers 2006; Gilbert et
// al. 2007). Solved exactly, shocks included, with the Hopf-Lax formula. Wall losses
// are left out, so real waves steepen a little less.
import { radiusAt, boreLength } from './bore.js';

export function stretchedLength(bore, from, to = boreLength(bore), n = 2000) {
  const r0 = radiusAt(bore, from), dx = (to - from) / n;
  let z = 0;
  for (let i = 0; i < n; i++) z += (r0 / radiusAt(bore, from + (i + 0.5) * dx)) * dx;
  return z;
}

const beta = (a) => (a.gamma + 1) / 2;

// Distance after which a wave with steepest rise `slope` (Pa/s) forms a shock.
export const shockDistance = (slope, a) => (a.rho * a.c ** 3) / (beta(a) * slope);

export function maxSlope(p, period) {
  const n = p.length, dt = period / n;
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, (p[(i + 1) % n] - p[i]) / dt);
  return m;
}

// One period p[0..n-1] of the travelling wave after stretched distance z.
export function steepen(p, period, z, a) {
  const n = p.length, dt = period / n, k = -beta(a) / (a.rho * a.c ** 3);
  if (z <= 0) return Float64Array.from(p);
  const mean = p.reduce((s, v) => s + v, 0) / n;
  const q = Float64Array.from(p, (v) => k * (v - mean));
  // potential of q (periodic because its mean is zero)
  const phi = new Float64Array(n);
  for (let i = 1; i < n; i++) phi[i] = phi[i - 1] + ((q[i - 1] + q[i]) / 2) * dt;
  const reach = Math.min(n, Math.ceil((Math.max(...q.map(Math.abs)) * z) / dt) + 2);
  const out = new Float64Array(n);
  const F = (i, j) => phi[((j % n) + n) % n] + ((i - j) * dt) ** 2 / (2 * z);
  for (let i = 0; i < n; i++) {
    let best = Infinity, at = i;
    for (let j = i - reach; j <= i + reach; j++) {
      const v = F(i, j);
      if (v < best) { best = v; at = j; }
    }
    // sub-sample position of the minimum
    const l = F(i, at - 1), r = F(i, at + 1), c = l - 2 * best + r;
    const y = at + (c > 0 ? Math.max(-0.5, Math.min(0.5, (l - r) / (2 * c))) : 0);
    out[i] = ((i - y) * dt) / z / k + mean;
  }
  return out;
}

// Complex amplitudes c[1..count] with p(t) = Re Σ c_n exp(2πi n t/T); c[0] is the mean.
export function harmonics(p, count) {
  const n = p.length, out = [];
  for (let h = 0; h <= count; h++) {
    let re = 0, im = 0;
    for (let i = 0; i < n; i++) {
      const w = (2 * Math.PI * h * i) / n;
      re += p[i] * Math.cos(w); im -= p[i] * Math.sin(w);
    }
    const s = (h ? 2 : 1) / n;
    out.push([re * s, im * s]);
  }
  return out;
}

export function fromHarmonics(c, n) {
  const p = new Float64Array(n);
  c.forEach(([re, im], h) => {
    for (let i = 0; i < n; i++) {
      const w = (2 * Math.PI * h * i) / n;
      p[i] += re * Math.cos(w) - im * Math.sin(w);
    }
  });
  return p;
}

// One period of a zero-mean pressure pulse: smooth rise, plateau, fall twice as slow.
export function pulse(peak, rise, period, n = 1024) {
  const s = (x) => { const c = Math.max(0, Math.min(1, x)); return (1 - Math.cos(Math.PI * c)) / 2; };
  const p = Float64Array.from({ length: n }, (_, i) => {
    const t = (i / n) * period - 0.15 * period;
    return peak * (s(t / rise) - s((t - 0.45 * period) / (2 * rise)));
  });
  const mean = p.reduce((a, b) => a + b, 0) / n;
  return p.map((v) => v - mean);
}
