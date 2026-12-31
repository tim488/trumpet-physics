// The simplest resonator: air pumped into a tube that is closed at the pump and open
// at the far end. Every wave comes back upside down after `delay`, weakened to `R`.
// Pressures are relative to an endless tube without echo.
export const R = 0.85;

// Pressure of the outgoing wave at the pump, t seconds after switching on.
export function outgoing(t, f, delay, r = R) {
  let s = 0, k = 1;
  for (let n = 0; n * delay <= t && Math.abs(k) > 1e-4; n++, k *= -r) s += k * Math.sin(2 * Math.PI * f * (t - n * delay));
  return s;
}
// Pressure at relative position x (0 = pump, 1 = open end): outgoing plus returning wave.
export const pressureAt = (x, t, f, delay, r = R) =>
  r ** (x / 2) * outgoing(t - (x * delay) / 2, f, delay, r) - r ** (1 - x / 2) * outgoing(t - (1 - x / 2) * delay, f, delay, r);

// Final strength of the pressure at the pump.
export function response(f, delay, r = R) {
  const w = 2 * Math.PI * f * delay, c = r * Math.cos(w), s = r * Math.sin(w);
  return Math.hypot(1 - c, s) / Math.hypot(1 + c, s);
}

// A swing pushed briefly every `every` seconds. Deflection 1 = one single push.
export function pushedSwing({ period, every, seconds, Q = 9, dt = 0.004 }) {
  const w = (2 * Math.PI) / period, x = new Float32Array(Math.round(seconds / dt)), pushes = [];
  let y = 0, v = 0, next = 0;
  for (let i = 0; i < x.length; i++) {
    if (i * dt >= next) { pushes.push({ t: i * dt, along: v > -0.02 * w }); v += w; next += every; }
    v -= dt * (w * w * y + (w / Q) * v);
    y += dt * v;
    x[i] = y;
  }
  return { x, pushes, dt };
}
