// Plays periodic sounds from harmonic amplitudes; everything is level-matched and quiet.
let ctx, current = [];

export function stop() {
  for (const { gain, osc } of current) {
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    osc.stop(ctx.currentTime + 0.15);
  }
  current = [];
}

// harmonics: amplitudes of partials 1, 2, 3, …; when = delay in seconds; to = frequency to glide to
export function tone(f, harmonics, { seconds = 1.4, level = 0.12, when = 0, keep = false, to } = {}) {
  ctx ??= new AudioContext();
  ctx.resume();
  if (!keep) stop();
  const n = Math.min(harmonics.length, Math.floor(16000 / f));
  const re = new Float32Array(n + 1), im = new Float32Array(n + 1);
  let e = 0;
  for (let i = 0; i < n; i++) e += harmonics[i] ** 2;
  for (let i = 0; i < n; i++) im[i + 1] = harmonics[i] / Math.sqrt(e || 1);
  const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + when;
  osc.setPeriodicWave(ctx.createPeriodicWave(re, im, { disableNormalization: true }));
  osc.frequency.value = f;
  if (to) { osc.frequency.setValueAtTime(f, t + 0.3); osc.frequency.exponentialRampToValueAtTime(to, t + seconds - 0.3); }
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level, t + 0.04);
  gain.gain.setValueAtTime(level, t + seconds - 0.12);
  gain.gain.linearRampToValueAtTime(0, t + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + seconds + 0.05);
  const note = { osc, gain };
  current.push(note);
  osc.onended = () => { current = current.filter((q) => q !== note); };
}
