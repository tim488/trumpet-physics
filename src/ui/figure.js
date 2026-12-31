// Lifecycle of the interactive figures: built when they come near the screen,
// animated only while visible and while animation is switched on.
import { onLang, both, tr } from './lang.js';

const figures = [];
export const motion = { on: !matchMedia('(prefers-reduced-motion: reduce)').matches };
const css = () => getComputedStyle(document.documentElement);
export let colors = {};
const NAMES = ['surface', 'ink', 'ink2', 'grid', 's1', 's2', 's3', 's4', 's5', 'brass', 'brass-fill', 'pos', 'neg', 'mid', 'lip'];
export function readColors() {
  const c = css();
  colors = Object.fromEntries(NAMES.map((n) => [n, c.getPropertyValue(`--${n}`).trim()]));
}

export function register(id, build) {
  const root = document.getElementById(id);
  figures.push({ root, build, fig: null, visible: false });
}

function redraw(f) { if (f.fig) f.fig.draw(f.time ?? 0); }
function build(f) {
  if (f.fig) return;
  f.time = 0;
  f.fig = f.build(f.root, () => redraw(f));
  redraw(f);
}
export const redrawAll = () => figures.forEach(redraw);

export function start() {
  readColors();
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    const f = figures.find((x) => x.root === e.target);
    if (e.isIntersecting) build(f);
  }), { rootMargin: '600px' });
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    figures.find((x) => x.root === e.target).visible = e.isIntersecting;
  }));
  figures.forEach((f) => { near.observe(f.root); seen.observe(f.root); });
  // A figure adds height when it is built. Build all of them before a jump, or the target moves away.
  const buildAll = () => figures.forEach(build);
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) buildAll(); }, true);
  if (location.hash.length > 1) {
    buildAll();
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }
  onLang(redrawAll);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); redrawAll(); });
  addEventListener('resize', redrawAll);
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const f of figures) {
      if (f.fig && f.visible && (f.fig.animated || f.fig.busy?.()) && (motion.on || f.fig.busy?.())) {
        f.time += dt;
        f.fig.draw(f.time, dt);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

export function canvas(root, height, de, en) {
  const c = el('canvas');
  c.dataset.height = height;
  c.setAttribute('role', 'img');
  const label = () => c.setAttribute('aria-label', tr(de, en));
  label(); onLang(label);
  root.append(c);
  return c;
}

export const controls = (root) => root.appendChild(el('div', 'controls'));

export function slider(parent, { de, en, min, max, step, value, format, log }, onInput) {
  const wrap = el('label', 'slider', `<span class="name">${both(de, en)}</span>`);
  const out = el('output'), input = el('input');
  input.type = 'range';
  const to = log ? Math.log : (x) => x, from = log ? Math.exp : (x) => x;
  Object.assign(input, { min: to(min), max: to(max), step: log ? 'any' : step });
  input.value = to(value);
  const show = () => { out.textContent = format(from(+input.value)); input.setAttribute('aria-valuetext', out.textContent); };
  input.addEventListener('input', () => { show(); onInput(from(+input.value)); });
  onLang(show);
  wrap.append(out, input);
  parent.append(wrap);
  show();
  return { set: (v) => { input.value = to(v); show(); } };
}

export function button(parent, de, en, onClick, cls = '') {
  const b = el('button', cls, both(de, en));
  b.type = 'button';
  b.addEventListener('click', onClick);
  parent.append(b);
  return b;
}

// A row of mutually exclusive buttons.
export function choice(parent, items, value, onChange, labelDe, labelEn) {
  const g = el('div', 'choice');
  g.setAttribute('role', 'group');
  if (labelDe) g.append(el('span', 'name', both(labelDe, labelEn)));
  const bs = items.map(([v, de, en]) => button(g, de, en ?? de, () => { set(v); onChange(v); }));
  const set = (v) => bs.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === v)));
  set(value);
  parent.append(g);
  return { set };
}

// An on/off switch for the view of a drawing.
export function toggle(parent, de, en, onChange) {
  let on = false;
  const b = button(parent, de, en, () => { on = !on; b.setAttribute('aria-checked', String(on)); onChange(on); }, 'switch');
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-checked', 'false');
  b.prepend(el('i'));
}

// Round keys that are pressed and released one by one, like the valves themselves.
export function valveKeys(parent, valves, onPress, cls = '') {
  const g = el('div', `choice keys ${cls}`);
  g.setAttribute('role', 'group');
  g.append(el('span', 'name', both('Ventile drücken', 'Press valves')));
  const keys = valves.map((v) => button(g, `<span class="sr">Ventil </span>${v}`, `<span class="sr">Valve </span>${v}`, () => onPress(v)));
  parent.append(g);
  return keys;
}

// Names for the colours of a drawing: [css variable, German, English].
export function legend(root, de, en, items) {
  root.append(el('ul', 'legend', `<li>${both(de, en)}</li>` + items.map(([v, de, en]) => `<li><i style="background: color-mix(in srgb, var(--${v}) 65%, var(--surface))"></i>${both(de, en)}</li>`).join('')));
}

export function readout(root) {
  const r = el('p', 'readout');
  r.setAttribute('aria-live', 'polite');
  root.append(r);
  return (html) => { if (r.innerHTML !== html) r.innerHTML = html; };
}
