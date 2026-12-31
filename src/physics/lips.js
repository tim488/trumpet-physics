// The player's lips as an outward-striking valve, coupled to the air column.
//
//   h'' + (ω/Q) h' + ω² (h - H) = (pm - p)/μ          lips: mass on a spring
//   u   = w·max(h,0)·sgn(pm-p)·√(2|pm-p|/ρ)           Bernoulli flow
//   p   = 2 Re Σ Pn ,  Pn' = sn Pn + Cn u             air column as a sum of modes
//
// Same "elementary model" as Velut et al. 2017 and Mattéoli et al. 2021, plus lip
// contact: closed lips are stiffer and strongly damped (as in Adachi & Sato 1996).

// Solve A x = b (Gaussian elimination, in place).
function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let m = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let j = i + 1; j < n; j++) {
      const q = A[j][i] / A[i][i];
      if (q === 0) continue;
      for (let k = i; k < n; k++) A[j][k] -= q * A[i][k];
      b[j] -= q * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let k = i + 1; k < n; k++) b[i] -= A[i][k] * b[k];
    b[i] /= A[i][i];
  }
  return b;
}

// Fit Z(f) with N complex mode pairs: Z = Σ C/(iω - s) + C*/(iω - s*).
// Gauss-Newton with damping, started from the peaks of |Z|.
export function fitModes(sw, pk, iterations = 25) {
  const N = pk.length, W = 1000; // frequency scale
  const q = [];
  pk.forEach(({ f, z }) => {
    const Q = 12 + f / 60, sr = -f / (2 * Q);
    q.push(sr / W, f / W, ((z * -sr) / W) / 1e8, 0);
  });
  const M = sw.f.length;
  const evaluate = (v, jac) => {
    let err = 0;
    const A = jac && Array.from({ length: 4 * N }, () => new Float64Array(4 * N));
    const g = jac && new Array(4 * N).fill(0);
    const Jr = new Float64Array(4 * N), Ji = new Float64Array(4 * N);
    for (let m = 0; m < M; m++) {
      const x = sw.f[m] / W, wt = 1 / (Math.hypot(sw.re[m], sw.im[m]) / 1e8 + 0.1);
      let zr = 0, zi = 0;
      for (let n = 0; n < N; n++) {
        const [a, b, cr, ci] = v.slice(4 * n, 4 * n + 4);
        // 1/(ix - s) with s = a + ib, and 1/(ix - s*)
        const d1 = a * a + (x - b) ** 2, d2 = a * a + (x + b) ** 2;
        const pr = -a / d1, pi = -(x - b) / d1, qr = -a / d2, qi = -(x + b) / d2;
        zr += cr * pr - ci * pi + cr * qr + ci * qi;
        zi += cr * pi + ci * pr + cr * qi - ci * qr;
        if (!jac) continue;
        const p2r = pr * pr - pi * pi, p2i = 2 * pr * pi, q2r = qr * qr - qi * qi, q2i = 2 * qr * qi;
        const Dr = cr * p2r - ci * p2i, Di = cr * p2i + ci * p2r; // C/(ix-s)²
        const Er = cr * q2r + ci * q2i, Ei = cr * q2i - ci * q2r; // C*/(ix-s*)²
        Jr[4 * n] = Dr + Er; Ji[4 * n] = Di + Ei;
        Jr[4 * n + 1] = -Di + Ei; Ji[4 * n + 1] = Dr - Er;
        Jr[4 * n + 2] = pr + qr; Ji[4 * n + 2] = pi + qi;
        Jr[4 * n + 3] = -pi + qi; Ji[4 * n + 3] = pr - qr;
      }
      const er = sw.re[m] / 1e8 - zr, ei = sw.im[m] / 1e8 - zi;
      err += (er * er + ei * ei) * wt * wt;
      if (jac) for (let i = 0; i < 4 * N; i++) {
        g[i] += (Jr[i] * er + Ji[i] * ei) * wt * wt;
        for (let j = 0; j <= i; j++) A[i][j] += (Jr[i] * Jr[j] + Ji[i] * Ji[j]) * wt * wt;
      }
    }
    if (jac) for (let i = 0; i < 4 * N; i++) for (let j = 0; j < i; j++) A[j][i] = A[i][j];
    return { err, A, g };
  };
  let v = q, lam = 1e-2, cur = evaluate(v, true);
  for (let it = 0; it < iterations; it++) {
    const A = cur.A.map((r, i) => { const c = Array.from(r); c[i] *= 1 + lam; c[i] += 1e-12; return c; });
    const step = solve(A, cur.g.slice());
    const nv = v.map((x, i) => x + step[i]);
    const stable = nv.every((x, i) => i % 4 !== 0 || x < 0);
    if (stable && evaluate(nv, false).err < cur.err) {
      v = nv; lam /= 4; cur = evaluate(v, true);
    } else lam *= 6;
  }
  const modes = [], k = 2 * Math.PI * W;
  for (let n = 0; n < N; n++) {
    modes.push({ sr: v[4 * n] * k, si: v[4 * n + 1] * k, cr: v[4 * n + 2] * 1e8 * k, ci: v[4 * n + 3] * 1e8 * k });
  }
  return modes;
}

export function modalImpedance(modes, f) {
  const w = 2 * Math.PI * f;
  let zr = 0, zi = 0;
  for (const { sr, si, cr, ci } of modes) {
    const d1 = sr * sr + (w - si) ** 2, d2 = sr * sr + (w + si) ** 2;
    const pr = -sr / d1, pi = -(w - si) / d1, qr = -sr / d2, qi = -(w + si) / d2;
    zr += cr * pr - ci * pi + cr * qr + ci * qi;
    zi += cr * pi + ci * pr + cr * qi - ci * qr;
  }
  return [zr, zi];
}

// Effective lip parameters. Q, and the rest opening shrinking as 1/f, follow
// Mattéoli et al. 2021; mass and width were scaled from their trombone values so that
// thresholds fall in the range Fletcher & Tarnopolsky measured on trumpets (4-8 Pa/Hz).
export const LIPS = { Q: 7, muInv: 0.2, width: 0.009, restAt: 0.09, contactK: 3, contactD: 1 };
export const restOpening = (fLip, L = LIPS) => L.restAt / fLip;

// Integrate the coupled system. pm may be a number or a function of time.
export function play(modes, { fLip, pm, seconds = 1, rate = 44100, over = 4, rho = 1.17, lips = LIPS }) {
  const dt = 1 / (rate * over), n = Math.floor(seconds * rate);
  const w = 2 * Math.PI * fLip, H = restOpening(fLip, lips), N = modes.length;
  const er = [], ei = [], gr = [], gi = [];
  modes.forEach(({ sr, si, cr, ci }) => { // exact step for u held constant over dt
    const e = Math.exp(sr * dt), a = e * Math.cos(si * dt), b = e * Math.sin(si * dt);
    const s2 = sr * sr + si * si, qr = ((a - 1) * sr + b * si) / s2, qi = (b * sr - (a - 1) * si) / s2;
    er.push(a); ei.push(b); gr.push(cr * qr - ci * qi); gi.push(cr * qi + ci * qr);
  });
  const Pr = new Float64Array(N), Pi = new Float64Array(N);
  const p = new Float32Array(n), u = new Float32Array(n), h = new Float32Array(n);
  const pmOf = typeof pm === 'function' ? pm : () => pm;
  let y = H, v = 0, P = 0;
  for (let i = 0; i < n; i++) {
    const pmi = pmOf(i / rate);
    let U = 0;
    for (let o = 0; o < over; o++) {
      const dp = pmi - P;
      const shut = y < 0; // lips press against each other: stiffer and strongly damped
      v += dt * (dp * lips.muInv - (w / lips.Q) * v - w * w * (y - H)
        - (shut ? lips.contactK * w * w * y + lips.contactD * w * v : 0));
      y += dt * v;
      U = y > 0 ? lips.width * y * Math.sign(dp) * Math.sqrt((2 * Math.abs(dp)) / rho) : 0;
      P = 0;
      for (let k = 0; k < N; k++) {
        const a = er[k] * Pr[k] - ei[k] * Pi[k] + gr[k] * U;
        Pi[k] = er[k] * Pi[k] + ei[k] * Pr[k] + gi[k] * U;
        Pr[k] = a;
        P += 2 * a;
      }
    }
    p[i] = P; u[i] = U; h[i] = y;
  }
  return { p, u, h, rate };
}

// Pressure answer of the air column, starting from rest. `flow(i, P)` gives the flow at
// step i while the pressure in the mouthpiece is P.
export function respond(modes, flow, n, rate, over = 4) {
  const dt = 1 / (rate * over), p = new Float32Array(n), u = new Float32Array(n);
  const m = modes.map(({ sr, si, cr, ci }) => {
    const e = Math.exp(sr * dt), a = e * Math.cos(si * dt), b = e * Math.sin(si * dt), s2 = sr * sr + si * si;
    const qr = ((a - 1) * sr + b * si) / s2, qi = (b * sr - (a - 1) * si) / s2;
    return { a, b, gr: cr * qr - ci * qi, gi: cr * qi + ci * qr, x: 0, y: 0 };
  });
  let P = 0, U = 0;
  for (let i = 0; i < n * over; i++) {
    U = flow(i / over, P);
    P = 0;
    for (const q of m) {
      [q.x, q.y] = [q.a * q.x - q.b * q.y + q.gr * U, q.a * q.y + q.b * q.x + q.gi * U];
      P += 2 * q.x;
    }
    if (i % over === over - 1) { p[(i / over) | 0] = P; u[(i / over) | 0] = U; }
  }
  return { p, u };
}
// Flow through a lip opening h between mouth pressure pm and mouthpiece pressure p.
export const lipFlow = (h, pm, p, rho, L = LIPS) => (h > 0 ? L.width * h * Math.sign(pm - p) * Math.sqrt((2 * Math.abs(pm - p)) / rho) : 0);

// Lowest mouth pressure at which silence becomes unstable, and the frequency that
// then starts to grow (linear stability analysis). Z: function f -> [re, im].
export function threshold(Z, fLip, { rho = 1.17, lips = LIPS, pMax = 40000 } = {}) {
  const wl = 2 * Math.PI * fLip, H = restOpening(fLip, lips);
  const grid = [];
  for (let f = fLip * 0.75; f < fLip * 1.35; f += 0.5) {
    const [a, b] = Z(f), m = a * a + b * b, w = 2 * Math.PI * f;
    const dr = wl * wl - w * w, di = (w * wl) / lips.Q, d2 = dr * dr + di * di;
    grid.push([f, a / m, -b / m, (lips.muInv * dr) / d2, (-lips.muInv * di) / d2]);
  }
  // oscillation grows if somewhere Im D = 0 while Re D < 0, D = Y + U0 (G/he + 1/2pm)
  const unstableAt = (pm) => {
    const he = H + (pm * lips.muInv) / (wl * wl), U0 = lips.width * he * Math.sqrt((2 * pm) / rho);
    let last = null, best = null;
    for (const [f, yr, yi, gr, gi] of grid) {
      const Dr = yr + U0 * (gr / he + 1 / (2 * pm)), Di = yi + (U0 * gi) / he;
      if (last && last[2] * Di <= 0) {
        const t = last[2] / (last[2] - Di), re = last[1] + t * (Dr - last[1]);
        if (re < 0 && (!best || re < best.re)) best = { re, f: last[0] + t * (f - last[0]) };
      }
      last = [f, Dr, Di];
    }
    return best;
  };
  let lo = 0, hi = 0;
  for (let pm = 100; pm <= pMax; pm *= 1.12) if (unstableAt(pm)) { hi = pm; break; } else lo = pm;
  if (!hi) return null;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (unstableAt(m)) hi = m; else lo = m; }
  return { pm: hi, f: unstableAt(hi).f };
}

// Frequency of a steady periodic signal by autocorrelation, looking near `near`.
export function frequencyOf(x, rate, lo = 60, hi = 1600) {
  const n = Math.min(x.length, 8192), s = x.subarray(x.length - n);
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const ac = (lag) => { // normalised, so growing notes do not favour long lags
    let c = 0, e0 = 0, e1 = 0;
    for (let i = 0; i < n / 2; i++) {
      const a = s[i] - mean, b = s[i + lag] - mean;
      c += a * b; e0 += a * a; e1 += b * b;
    }
    return c / Math.sqrt(e0 * e1 || 1);
  };
  const l0 = Math.floor(rate / hi), l1 = Math.min(Math.ceil(rate / lo), n / 2 - 2), c = [];
  for (let l = l0; l <= l1; l++) c.push(ac(l));
  const max = Math.max(...c);
  if (!(max > 0.5)) return 0;
  for (let i = 1; i < c.length - 1; i++) {
    if (c[i] > 0.9 * max && c[i] >= c[i - 1] && c[i] >= c[i + 1]) {
      const d = (c[i - 1] - c[i + 1]) / (2 * (c[i - 1] - 2 * c[i] + c[i + 1]));
      return rate / (l0 + i + d);
    }
  }
  return 0;
}
