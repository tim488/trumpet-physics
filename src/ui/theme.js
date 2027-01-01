// Light or dark. Follows the system until the reader chooses; choosing what the system
// has anyway goes back to following it. index.html applies a stored choice before the first paint.
import { onLang, tr } from './lang.js';

const KEY = 'trumpet-theme', SYSTEM = '(prefers-color-scheme: dark)';
const sheet = document.getElementById('dark'), system = matchMedia(SYSTEM);
const listeners = new Set();
export const onTheme = (f) => listeners.add(f);
const isDark = () => matchMedia(sheet.media).matches;

function choose(dark) {
  const own = dark !== system.matches;
  sheet.media = own ? (dark ? 'all' : 'not all') : SYSTEM;
  try { if (own) localStorage.setItem(KEY, dark ? 'dark' : 'light'); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}

export function initTheme() {
  const b = document.getElementById('theme');
  const show = () => {
    const dark = isDark(), label = dark ? tr('Helles Design einschalten', 'Switch to light mode') : tr('Dunkles Design einschalten', 'Switch to dark mode');
    b.setAttribute('aria-label', label);
    b.title = label;
    b.querySelector('.moon').style.display = dark ? 'none' : '';
    b.querySelector('.sun').style.display = dark ? '' : 'none';
  };
  const update = () => { show(); listeners.forEach((f) => f()); };
  b.addEventListener('click', () => { choose(!isDark()); update(); });
  system.addEventListener('change', update);
  sheet.addEventListener('load', update); // clicked before the dark colours had arrived
  onLang(show);
  show();
}
