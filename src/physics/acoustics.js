// Linear acoustics of a bore: transfer matrices with viscous and thermal wall
// losses (Zwikker-Kosten) and unflanged radiation at the bell.
//
// Two wavefront models:
//   'plane'  flat wavefronts, position measured along the axis (Webster)
//   'curved' position measured along the wall (Hélie, JASA 114, 2003), which
//            describes the strongly flaring end of a bell better
import { air } from './air.js';
import { slices } from './bore.js';

// J1(z)/J0(z) for z = m·exp(-iπ/4), m > 0. Returns [re, im].
export function besselRatio(m) {
  const zr = m * Math.SQRT1_2, zi = -zr;
  if (m < 14) {
    // continued fraction z/(2 - z²/(4 - z²/(6 - …))), evaluated backwards; z² = -i m²
    let dr = 2 * Math.ceil(m + 14), di = 0;
    for (let n = dr / 2 - 1; n >= 1; n--) {
      const d2 = dr * dr + di * di;
      // -z²/d = i m² / d = i m² (dr - i di)/|d|²
      const nr = 2 * n + (m * m * di) / d2;
      di = (m * m * dr) / d2;
      dr = nr;
    }
    const d2 = dr * dr + di * di;
    return [(zr * dr + zi * di) / d2, (zi * dr - zr * di) / d2];
  }
  // Hankel's asymptotic series; the growing exponential dominates completely
  const series = (nu) => {
    let tr = 1, ti = 0, sr = 1, si = 0;
    for (let k = 1; k <= 6; k++) {
      const a = (4 * nu * nu - (2 * k - 1) ** 2) / (8 * k);
      // term *= i·a/z ; 1/z = conj(z)/m²
      const qr = (a * zr) / (m * m), qi = (-a * zi) / (m * m);
      const ir = -qi, ii = qr;
      [tr, ti] = [tr * ir - ti * ii, tr * ii + ti * ir];
      sr += tr; si += ti;
    }
    return [sr, si];
  };
  const [ar, ai] = series(1), [br, bi] = series(0);
  const d2 = br * br + bi * bi;
  const qr = (ar * br + ai * bi) / d2, qi = (ai * br - ar * bi) / d2;
  return [qi, -qr]; // times -i
}

function csqrt(a, b) {
  const m = Math.hypot(a, b);
  const re = Math.sqrt((m + a) / 2);
  return [re, (b < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (m - a) / 2))];
}

// Propagation constant and characteristic impedance of a lossy tube, radius r.
export function tube(f, r, a, losses = true) {
  const w = 2 * Math.PI * f, S = Math.PI * r * r;
  let fvr = 0, fvi = 0, ftr = 0, fti = 0;
  if (losses) {
    const F = (m) => { // 2 J1(z) / (z J0(z))
      const [jr, ji] = besselRatio(m);
      const zr = m * Math.SQRT1_2, zi = -zr;
      return [(2 * (jr * zr + ji * zi)) / (m * m), (2 * (ji * zr - jr * zi)) / (m * m)];
    };
    [fvr, fvi] = F(r * Math.sqrt((w * a.rho) / a.mu));
    [ftr, fti] = F(r * Math.sqrt((w * a.rho * a.Cp) / a.kappa));
  }
  // series impedance Zv = iωρ/S / (1-Fv), shunt admittance Yt = iωS/(ρc²)·(1+(γ-1)Ft)
  const er = 1 - fvr, ei = -fvi, e2 = er * er + ei * ei;
  const zs = (w * a.rho) / S, ys = (w * S) / (a.rho * a.c * a.c);
  const zr = (zs * ei) / e2, zi = (zs * er) / e2;
  const yr = -ys * (a.gamma - 1) * fti, yi = ys * (1 + (a.gamma - 1) * ftr);
  let [gr, gi] = csqrt(zr * yr - zi * yi, zr * yi + zi * yr);
  if (gr < 0 || gi < 0) { gr = -gr; gi = -gi; }
  // Zc = Zv / Γ
  const g2 = gr * gr + gi * gi;
  return { gr, gi, zr: (zr * gr + zi * gi) / g2, zi: (zi * gr - zr * gi) / g2 };
}

// Reflection at an unflanged open end: Dalmont, Nederveen & Joly (JSV 244, 2001).
export function openEnd(ka) {
  const x = Math.min(ka, 3.5), x2 = x * x;
  const mag = (1 + 0.2 * x - 0.084 * x2) / (1 + 0.2 * x + (0.5 - 0.084) * x2);
  const delta = 0.6133 * ((1 + 0.044 * x2) / (1 + 0.19 * x2) - 0.02 * Math.sin(2 * x) ** 2);
  return { mag, delta }; // R = -mag·exp(-2i·ka·delta); delta = end correction / radius
}

export function radiationImpedance(f, r, a) {
  const k = (2 * Math.PI * f) / a.c, ka = k * r;
  const { mag, delta } = openEnd(ka);
  const Zc = (a.rho * a.c) / (Math.PI * r * r);
  const rr = -mag * Math.cos(2 * ka * delta), ri = mag * Math.sin(2 * ka * delta);
  const dr = 1 - rr, di = -ri, d2 = dr * dr + di * di;
  return [(Zc * ((1 + rr) * dr + ri * di)) / d2, (Zc * (ri * dr - (1 + rr) * di)) / d2];
}

// One prepared instrument: solve(f) walks from the bell back to the lips.
export function instrument(bore, { T = 25, wavefronts = 'curved', losses = true, tol = 0.02 } = {}) {
  const a = air(T);
  const parts = slices(bore, tol);
  const rBell = bore.at(-1).r(bore.at(-1).x1);
  const rIn = bore[0].r(bore[0].x0);
  const lengthOf = (s) => (wavefronts === 'curved' ? s.len : s.dx);

  // State at the bell for unit pressure there; optionally records p and u at every slice.
  function walk(f, record) {
    const [Rr, Ri] = radiationImpedance(f, rBell, a);
    const R2 = Rr * Rr + Ri * Ri;
    let pr = 1, pi = 0, ur = Rr / R2, ui = -Ri / R2;
    const uBell = [ur, ui];
    if (record) record(parts.at(-1).x + parts.at(-1).dx, pr, pi, ur, ui);
    for (let i = parts.length - 1; i >= 0; i--) {
      const s = parts[i], L = lengthOf(s);
      const t = tube(f, s.r, a, losses);
      const steps = record && s.dx > 0.01 ? Math.ceil(s.dx / 0.005) : 1;
      const l = L / steps;
      const x = t.gr * l, y = t.gi * l;
      const chr = Math.cosh(x) * Math.cos(y), chi = Math.sinh(x) * Math.sin(y);
      const shr = Math.sinh(x) * Math.cos(y), shi = Math.cosh(x) * Math.sin(y);
      const zsr = t.zr * shr - t.zi * shi, zsi = t.zr * shi + t.zi * shr;
      const z2 = t.zr * t.zr + t.zi * t.zi;
      const ysr = (shr * t.zr + shi * t.zi) / z2, ysi = (shi * t.zr - shr * t.zi) / z2;
      for (let n = steps - 1; n >= 0; n--) {
        const npr = chr * pr - chi * pi + zsr * ur - zsi * ui;
        const npi = chr * pi + chi * pr + zsr * ui + zsi * ur;
        const nur = ysr * pr - ysi * pi + chr * ur - chi * ui;
        const nui = ysr * pi + ysi * pr + chr * ui + chi * ur;
        pr = npr; pi = npi; ur = nur; ui = nui;
        if (record) record(s.x + (n * s.dx) / steps, pr, pi, ur, ui);
      }
    }
    return { pr, pi, ur, ui, uBell, Rr };
  }

  const inputImpedance = (f) => {
    const { pr, pi, ur, ui } = walk(f);
    const u2 = ur * ur + ui * ui;
    return [(pr * ur + pi * ui) / u2, (pi * ur - pr * ui) / u2];
  };

  return {
    air: a, bore, rBell, rIn,
    inputImpedance,

    // Pressure and flow along the bore for 1 Pa amplitude (phase 0) at the lips.
    field(f) {
      const pts = [];
      const { pr, pi } = walk(f, (x, a1, b1, a2, b2) => pts.push([x, a1, b1, a2, b2]));
      const m = pr * pr + pi * pi;
      return pts.reverse().map(([x, a1, b1, a2, b2]) => ({
        x,
        p: [(a1 * pr + b1 * pi) / m, (b1 * pr - a1 * pi) / m],
        u: [(a2 * pr + b2 * pi) / m, (b2 * pr - a2 * pi) / m],
      }));
    },

    // Where the acoustic energy fed in at frequency f goes.
    energy(f) {
      const { pr, pi, ur, ui, uBell, Rr } = walk(f);
      const input = 0.5 * (pr * ur + pi * ui);
      const radiated = 0.5 * (uBell[0] ** 2 + uBell[1] ** 2) * Rr;
      return {
        radiatedFraction: radiated / input,
        // radiated power per (Pa amplitude at the lips)²
        radiatedPerPa2: radiated / (pr * pr + pi * pi),
      };
    },
  };
}

// Impedance magnitude on a frequency grid.
export function sweep(inst, f0, f1, df) {
  const f = [], z = [], re = [], im = [];
  for (let x = f0; x <= f1 + 1e-9; x += df) {
    const [a, b] = inst.inputImpedance(x);
    f.push(x); re.push(a); im.push(b); z.push(Math.hypot(a, b));
  }
  return { f, z, re, im };
}

// Peaks of |Z|, refined by a parabola through the three highest points.
export function peaks({ f, z }) {
  const out = [];
  for (let i = 1; i < z.length - 1; i++) {
    if (z[i] > z[i - 1] && z[i] >= z[i + 1]) {
      const d = (z[i - 1] - z[i + 1]) / (2 * (z[i - 1] - 2 * z[i] + z[i + 1]));
      out.push({ f: f[i] + d * (f[1] - f[0]), z: z[i] - ((z[i - 1] - z[i + 1]) * d) / 4 });
    }
  }
  return out;
}
