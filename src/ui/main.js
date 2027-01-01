import { register, start, motion } from './figure.js';
import { setLang, initialLang, onLang, tr } from './lang.js';
import { stop } from './audio.js';
import { initTheme } from './theme.js';
import string from './figures/string.js';
import family from './figures/family.js';
import slide from './figures/slide.js';
import cone from './figures/cone.js';
import position from './figures/position.js';
import fourth from './figures/fourth.js';
import riddle from './figures/riddle.js';
import lengths from './figures/lengths.js';
import hertz from './figures/hertz.js';
import mixer from './figures/mixer.js';
import swing from './figures/swing.js';
import echo from './figures/echo.js';
import onset from './figures/onset.js';
import unroll from './figures/unroll.js';
import particles from './figures/particles.js';
import pulse from './figures/pulse.js';
import standing from './figures/standing.js';
import fanfare from './figures/fanfare.js';
import build from './figures/build.js';
import bell from './figures/bell.js';
import mouthpiece from './figures/mouthpiece.js';
import explore from './figures/explore.js';
import lips from './figures/lips.js';
import regime from './figures/regime.js';
import valves from './figures/valves.js';
import temperature from './figures/temperature.js';
import steepen from './figures/steepen.js';
import directivity from './figures/directivity.js';
import check from './figures/check.js';

const all = { unroll, riddle, lengths, hertz, particles, mixer, pulse, string, standing, fanfare, swing, echo, build, bell, mouthpiece, explore, lips, regime, valves, temperature, steepen, directivity, onset, position, fourth, family, slide, cone, check };
for (const [id, f] of Object.entries(all)) register(`fig-${id}`, f);

setLang(initialLang() === 'en' ? 'en' : 'de');
initTheme();
for (const b of document.querySelectorAll('[data-set-lang]')) b.addEventListener('click', () => {
  setLang(b.dataset.setLang);
  // keep the address in step, so that a copied link opens in the same language
  const url = new URL(location.href);
  url.searchParams.set('lang', b.dataset.setLang);
  history.replaceState(null, '', url);
});

const m = document.getElementById('motion');
const show = () => {
  m.title = motion.on ? tr('Animation anhalten', 'Pause animation') : tr('Animation abspielen', 'Play animation');
  m.setAttribute('aria-label', m.title);
  m.querySelector('.pause').style.display = motion.on ? '' : 'none';
  m.querySelector('.play').style.display = motion.on ? 'none' : '';
};
m.addEventListener('click', () => { motion.on = !motion.on; show(); });
onLang(show);
show();
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
start();

// on narrow screens the table of contents opens from the bar
const toc = document.getElementById('toc'), opener = document.getElementById('contents');
const openToc = (on) => { toc.classList.toggle('open', on); opener.setAttribute('aria-expanded', String(on)); };
opener.addEventListener('click', () => openToc(!toc.classList.contains('open')));
document.addEventListener('click', (e) => { if (!opener.contains(e.target) && (!toc.contains(e.target) || e.target.closest('a'))) openToc(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toc.classList.contains('open')) { openToc(false); opener.focus(); } });

// highlight the current chapter in the table of contents
const links = [...document.querySelectorAll('nav.toc a')];
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  for (const a of links) {
    if (a.hash !== `#${e.target.id}`) { a.removeAttribute('aria-current'); continue; }
    a.setAttribute('aria-current', 'true');
    // the list can be taller than the window: keep the current chapter in sight
    if (a.offsetTop < toc.scrollTop || a.offsetTop + a.offsetHeight > toc.scrollTop + toc.clientHeight) toc.scrollTop = a.offsetTop - toc.clientHeight / 2;
  }
}), { rootMargin: '-20% 0px -70% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
