// home.js - the home page engine (27 Dec 2026): nine scenes, one gesture = one scene, forward and back.
// The other scene page (samples.html) keeps js/main.js. Shared parts: ./ui/build.js (block builds), hud, lens, feed, type,
// and the wall itself, ./stage.js (phones and reduced motion: ./stage-stub.js, or ?stub=1).
// Phones (700 px and under) have ten scenes: "See it for your trade" leaves the plans screen and gets its own. Their
// choices are sideways rows of cards (.deck): up and down changes the subject, sideways shows the next card.
// There is one number: S.t, the scene position (0 = first screen, the last = close). A step plays it from one whole number to
// the next; the wall flips with it, the old scene's content leaves at once and the new content builds at half way.
// The page's own scroll position follows it, so scroll-depth statistics keep working. When something else moves the
// page (the scrollbar, a script, the browser itself) it is the other way round: the scene follows the scroll position.
import { prepareDom, setRoots, hideSnap, showSnap, snapIn, snapOut, rollIn, setRolls, shuffled } from './ui/build.js';
import { createLensGate } from './ui/lens.js?v=2';
import { createHud } from './ui/hud.js?v=1005';
import { createFeed } from './ui/feed.js?v=1007';
import { initType } from './ui/type.js?v=2';

const gsap = window.gsap;
const html = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const PHONE_MQ = matchMedia('(max-width: 700px)');
const FAST = PHONE_MQ.matches && !RM;   // phones: paint the first screen at once, the wall builds behind it
const params = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
gsap.config({ nullTargetWarn: false });

html.dataset.state = 'intro';
html.dataset.mode = 'hero';
html.classList.add('is-locked');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// ---------- the scenes ----------
const FILM = { video: 'assets/scenes/opening.mp4', videoPhone: 'assets/scenes/m/opening.mp4', poster: 'assets/scenes/opening.jpg', color: '#0B0B0C' };
const ALL = [   // key, name (step indicator, for screen readers), the wall behind it, the flip into it
  { k: 'hero',     name: 'Start',                  wall: { ...FILM, dim: 0.42 } },
  { k: 'problem',  name: 'The problem',            wall: { ...FILM, dim: 0.8 }, flip: 'rows' },
  { k: 'tools',    name: 'Free tools and guides',  wall: { color: '#E4DDD0', dim: 0 }, flip: 'diagonal', light: 'stone' },
  { k: 'build',    name: 'What we build',          wall: { ...FILM, dim: 0.8 }, flip: 'radial' },
  { k: 'plans',    name: 'Website plans',          wall: { ...FILM, dim: 0.8 }, flip: 'rows' },
  { k: 'trade',    name: 'See it for your trade',  wall: { ...FILM, dim: 0.8 }, flip: 'radial', phone: true },
  { k: 'social',   name: 'Social media',           wall: { color: '#E4DDD0', dim: 0 }, flip: 'diagonal', light: 'stone' },
  { k: 'software', name: 'Software and CRM',       wall: { video: 'assets/scenes/software.mp4', videoPhone: 'assets/scenes/m/software.mp4', poster: 'assets/scenes/software.jpg', color: '#0B0B0C', dim: 0.55 }, flip: 'radial' },
  { k: 'earn',     name: 'Earn with KN',           wall: { ...FILM, dim: 0.5 }, flip: 'rows' },
  { k: 'end',      name: 'Get started',            wall: { color: '#F3EEE4', dim: 0 }, flip: 'diagonal', light: 'paper' },
];
const WALLS = ALL.filter((d) => !d.phone || PHONE_MQ.matches);   // the walls are made once, for the window the page opened in
let DEFS = ALL, N = 0, small = null;   // the scenes of this window: ten on a phone, nine from 701 px
const at = (k) => Math.max(0, DEFS.findIndex((d) => d.k === k));
function listScenes() {
  small = PHONE_MQ.matches;
  DEFS = ALL.filter((d) => !d.phone || small); N = DEFS.length;
  const tw = $('.tw'), home = $(small ? '.scene--trade .in' : '.scene--plans .sp');
  if (tw.parentNode !== home) home.appendChild(tw);
  $('#track').style.height = `${N * 100}vh`;
}
// the wall's own position for a scene position: the same number unless the window crossed 700 px after the page opened
function wallAt(t) {
  const w = (i) => { const k = WALLS.findIndex((d) => d.k === DEFS[i].k); return k < 0 ? WALLS.findIndex((d) => d.k === 'plans') : k; };
  const i = Math.floor(t), f = t - i, a = w(i);
  if (!f) return a;
  const b = w(Math.min(N - 1, i + 1));
  return b === a ? a : b - 1 + f;
}
const sel = (i) => `.scene--${DEFS[i].k}`;
// every address that ever pointed at a screen of this page still lands on the right scene
const ADDRESS = { top: 'hero', problem: 'problem', tools: 'tools', build: 'build', plans: 'plans', trade: 'trade', work: 'trade', bakery: 'trade', more: 'trade', social: 'social', software: 'software', earn: 'earn', end: 'end' };
const sceneOf = (id) => at(DEFS.some((d) => d.k === ADDRESS[id]) ? ADDRESS[id] : 'plans');   // the trade samples sit on the plans screen on desktop

// ---------- DOM ----------
const fin = $('#layer');
listScenes();
if (small) $('.hero__one', fin).classList.add('js-snap');
splitHeadline();
prepareDom(fin);
setRoots(fin, null);
const hud = createHud({ fine: FINE, rm: RM });
const feed = createFeed(fin, { rm: RM, late: true });   // the reel wall's pictures and films wait until they are near
initType(fin, { rm: RM });
initTrades();
$$('.deck', fin).forEach(initDeck);

// The first screen's headline, letter by letter for the build. The words stay plain text in the page itself.
function splitHeadline() {
  const h = $('.hx', fin);
  h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
  const walk = (node) => Array.from(node.childNodes).forEach((n) => {
    if (n.nodeType === 1) { walk(n); return; }
    const f = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(' ')); return; }
      for (const c of w) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; f.appendChild(s); }
    });
    n.replaceWith(f);
  });
  walk(h);
}

// ---------- decks (phones): one card per view, the next one showing at the edge, dots underneath ----------
// The row is the browser's own sideways scrolling with snap points (css/home.css). From 701 px up the same elements are
// the grids they always were and the dots are not shown.
function initDeck(deck) {
  const cards = Array.from(deck.children), dots = document.createElement('div');
  dots.className = 'dots'; dots.setAttribute('role', 'group'); dots.setAttribute('aria-label', 'Cards');
  cards.forEach((c, i) => {
    const b = document.createElement('button'), t = $('h3', c) || $('p', c);
    b.type = 'button'; b.setAttribute('aria-label', t.textContent.trim());
    b.addEventListener('click', () => show(i));
    dots.appendChild(b);
  });
  deck.after(dots);
  const show = (i) => deck.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: RM ? 'auto' : 'smooth' });
  let on = -1, raf = 0;
  // A short swipe turns the card too. The browser's own momentum does it as a rule; only when the row is on its way
  // back 60 ms after the lift does this send it on, always one card from where the finger went down.
  let g = null;
  deck.addEventListener('touchstart', (e) => { g = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, i: on } : null; }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    const s = g; g = null;
    if (!s || !small || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y, j = s.i + (dx < 0 ? 1 : -1), x = deck.scrollLeft;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) || !cards[j]) return;
    setTimeout(() => { if (!g && (deck.scrollLeft - x) * dx >= 0) show(j); }, 60);
  }, { passive: true });
  const paint = () => {
    raf = 0;
    const x = deck.scrollLeft, max = deck.scrollWidth - deck.clientWidth;
    let j = 0;
    if (max > 4 && x >= max - 2) j = cards.length - 1;
    else cards.forEach((c, i) => { if (Math.abs(c.offsetLeft - cards[0].offsetLeft - x) < Math.abs(cards[j].offsetLeft - cards[0].offsetLeft - x)) j = i; });
    if (j === on) return;
    on = j;
    cards.forEach((c, i) => c.classList.toggle('is-on', i === j));
    Array.from(dots.children).forEach((b, i) => { if (i === j) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  };
  deck.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  paint();
}

// ---------- "See it for your trade": a tap changes the sample beside the prices ----------
function initTrades() {
  const btns = $$('.tw__t button', fin), imgs = $$('.tw__s img', fin), url = $('.tw__url', fin);
  btns.forEach((b, i) => b.addEventListener('click', () => {
    const im = imgs[i];
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    url.textContent = b.dataset.url;
    if (im.classList.contains('is-on')) return;
    const show = () => {
      if (btns[i].getAttribute('aria-pressed') !== 'true') return;   // another trade was tapped while this one loaded
      const was = imgs.find((x) => x.classList.contains('is-on'));
      imgs.forEach((x) => x.classList.remove('is-in'));
      im.classList.add('is-on', 'is-in');
      setTimeout(() => { if (btns[i].getAttribute('aria-pressed') === 'true') imgs.forEach((x) => { if (x !== im) x.classList.remove('is-on', 'is-in'); }); }, 440);
      if (was === im) im.classList.remove('is-in');
    };
    if (im.dataset.tap) { im.src = PHONE_MQ.matches ? im.dataset.tapS : im.dataset.tap; delete im.dataset.tap; }
    if (im.complete && im.naturalWidth) show(); else im.addEventListener('load', show, { once: true });
  }));
}
// Pictures of a scene load before the visitor gets there: the next two scenes and the one before.
const feedShown = () => $('.feed', fin).offsetParent !== null;   // phones drop the reel strip when there is no room for it
function loadNear(i) {
  for (let k = Math.max(0, i - 1); k <= Math.min(N - 1, i + 2); k++) loadScene(k);
}
function loadScene(k) {
  $$(`${sel(k)} img[data-src]`, fin).forEach((im) => {
    im.loading = 'eager';   // the cards further along a deck are outside the window; they must be there before the swipe
    if (im.closest('.art')) {   // until a picture is there (or if it is missing) its panel shows the quiet glow
      im.addEventListener('load', () => im.classList.add('is-in'), { once: true });
      im.addEventListener('error', () => im.classList.remove('is-in'), { once: true });
    }
    im.src = (PHONE_MQ.matches && im.dataset.srcS) || im.dataset.src; im.removeAttribute('data-src');
  });
  if (DEFS[k].k === 'social' && feedShown()) feed.load();
}

// ---------- fit: every scene inside the window ----------
// css/home.css lays each scene out for its window. Only where a window is still too small (a phone on its side,
// a very low browser window) the scene's content is scaled down as a whole, never cut and never scrolled.
function fit() {
  DEFS.forEach((d, i) => {
    const sc = $(sel(i), fin), box = $('.in', sc);
    const over = () => {
      const r = box.getBoundingClientRect();
      if (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) return true;
      return $$('.bx, .door, .rws, .tw, .tl, .tri, .sp, .er, .stp, .swp', box).some((e) => {
        if (e.scrollHeight > e.clientHeight + 1 || (e.scrollWidth > e.clientWidth + 1 && !(small && !e.matches('.bx, .door')))) return true;   // a deck is wider than the window on purpose
        return e.getBoundingClientRect().bottom > r.bottom + 1.5;
      });
    };
    sc.style.setProperty('--z', '1');
    if (!over()) { sc.dataset.z = '1'; return; }
    let lo = 0.4, hi = 1;
    for (let n = 0; n < 8; n++) { const m = (lo + hi) / 2; sc.style.setProperty('--z', m.toFixed(3)); if (over()) hi = m; else lo = m; }
    sc.style.setProperty('--z', lo.toFixed(3)); sc.dataset.z = lo.toFixed(3);
  });
  feed.measure();
}

// ---------- unbuilt states ----------
function initialStates() {
  gsap.set('.logo', { opacity: 0 });
  heroUnbuilt();
  scenesUnbuilt();
}
function heroUnbuilt() {
  if (RM) gsap.set('.hx', { autoAlpha: 0 });
  else if (!FAST) gsap.set('.hx .ch', { clipPath: 'inset(-10% 110% -20% -10%)' });
  if (!FAST) hideSnap('.scene--hero .js-snap', RM);
}
function scenesUnbuilt() {
  gsap.set('.scene--trade', { autoAlpha: 0 });
  DEFS.forEach((d, i) => {
    if (!i) return;
    gsap.set(sel(i), { autoAlpha: 0 });
    hideSnap(`${sel(i)} .js-snap, ${sel(i)} .js-c, ${sel(i)} .js-e`, RM);
    setRolls(sel(i), RM);
  });
  gsap.set('.tiles i', { opacity: RM ? 1 : 0 });
  gsap.set('.reel__tiles i', { opacity: RM ? 0 : 1 });
  gsap.set('.fs__t', { '--sk': RM ? 1 : 0 });
}

// ---------- the wall ----------
function logoUrl() {   // the logo geometry is inlined in the page, so the intro never waits on the network
  const el = document.getElementById('kn-logo-data'), txt = el && el.textContent.trim();
  return txt ? 'data:application/json,' + encodeURIComponent(txt) : 'assets/logo/kn-build-mark.json';
}
async function makeStage() {
  let canvas = $('#stage');
  const LITE = !FINE || PHONE_MQ.matches || window.innerWidth < 900;   // lighter films and canvas for phones and touch screens
  const scenes = WALLS.map(({ k, wall }) => ({ id: k, ...wall, ...(LITE && wall.videoPhone ? { video: wall.videoPhone } : {}) }));
  const cfg = { scenes, logo: logoUrl(), ink: '#0B0B0C', peri: '#9CBEFE', signal: '#EB7E3B', reducedMotion: RM, dprCap: LITE ? 1.5 : 2, idleSkip: !FINE, fastIntro: FAST };
  if (!params.has('stub') && !PHONE_MQ.matches && !RM) {   // phones and reduced motion get the stills, never the film engine
    try {
      const m = await import('./stage.js?v=1007');
      const st = await m.createStage(canvas, cfg);
      if (st) return st;
    } catch (e) { console.warn('stage.js failed, using the stub', e); }
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas = fresh;
  }
  const m = await import('./stage-stub.js?v=1009');
  return m.createStage(canvas, cfg);
}

// ---------- the opening: the logo builds, the wall lands, the words are set ----------
function heroBuild(tl) {
  if (FAST) {
    gsap.set('.scene--hero .js-snap', { autoAlpha: 1 });
    gsap.set('.scene--hero .blk', { scaleX: 0 });
    return;
  }
  if (RM) {
    tl.to('.hx', { autoAlpha: 1, duration: 0.3 }, 0);
    snapIn(tl, '.scene--hero .js-snap', 0.1, { rm: true, d: 0.15, st: 0.02 });
    return;
  }
  const chars = $$('.hx .ch', fin), st = 0.017;
  snapIn(tl, '.hero__fear', 0, { d: 0.1 });
  chars.forEach((ch, i) => tl.fromTo(ch, { clipPath: 'inset(-10% 110% -20% -10%)' }, { clipPath: 'inset(-10% -10% -20% -10%)', duration: 0.12, ease: 'steps(3)', immediateRender: false }, 0.06 + i * st));
  const end = 0.06 + chars.length * st;
  tl.set(chars, { clipPath: 'none' }, end + 0.16);   // overhangs of the italic stay whole at rest
  snapIn(tl, '.factb .badge', end - 0.25, { d: 0.07, st: 0.06 });
  snapIn(tl, '.doors li.js-snap', end - 0.15, { d: 0.12, st: 0.1 });
  snapIn(tl, '.fx__chat', end + 0.2, { d: 0.1 });
}
function runIntro(stage) {
  return new Promise((resolve) => {
    const r = $('.logo--paper', fin).getBoundingClientRect();
    const rect = new DOMRect(r.left, r.top, r.width || 64, r.height || 30);
    const heroTl = gsap.timeline({ paused: true });
    heroBuild(heroTl);
    let ended = false;
    const showLogo = () => gsap.set('.logo--paper', { opacity: 1 });
    stage.on('logo-done', showLogo);
    stage.on('wall-start', () => heroTl.play());
    const t0 = performance.now();
    const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    const off = () => evs.forEach((ev) => window.removeEventListener(ev, onSkip, true));
    const finish = () => {
      if (ended) return;
      ended = true; off(); heroTl.progress(1); showLogo(); resolve();
    };
    function onSkip() {
      if (performance.now() - t0 < 1000 || ended) return;
      off();
      if (typeof stage.skipIntro === 'function') stage.skipIntro(); else stage.playIntro({ logoTargetRect: rect, skip: true });
      setTimeout(finish, 160);
    }
    evs.forEach((ev) => window.addEventListener(ev, onSkip, { capture: true, passive: true }));
    stage.on('live', finish);
    const p = stage.playIntro({ logoTargetRect: rect, skip: RM });
    if (p && typeof p.then === 'function') p.then(finish, finish);
    setTimeout(finish, 7500);   // never strand the visitor
  });
}

// ---------- scene builds (seconds) ----------
const T = () => gsap.timeline({ paused: true, defaults: { ease: 'none' } });
function pop(tl, els, at, each, seed, from = 0, to = 1) {
  shuffled(els.length, seed).forEach((k, i) => tl.fromTo(els[k], { opacity: from }, { opacity: to, duration: 0.02, ease: 'steps(1)', immediateRender: false }, at + i * each));
  return at + els.length * each;
}
// A block surface: its tiles pop in, the surface goes solid, then its parts snap in and the digits roll.
function buildBlock(tl, box, at, seed) {
  const tiles = $$(':scope > .tiles i', box);
  if (!RM && tiles.length) {
    const t = pop(tl, tiles, at, 0.005, seed), surf = getComputedStyle(tiles[0]).backgroundColor;
    tl.fromTo(box, { backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: surf, duration: 0.02, ease: 'steps(1)', immediateRender: false }, t);
  }
  snapIn(tl, $$('.js-c', box), at + 0.1, { d: 0.055, st: 0.035, rm: RM });
  rollIn(tl, box, at + 0.16, { d: 0.6, st: 0.06, rm: RM });
}
function sceneTl(i) {
  const s = sel(i), tl = T();
  tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, immediateRender: false }, 0);
  // the fear line first, then its block strike wipes across as the answer builds beneath it
  if ($(`${s} .fs`, fin)) {
    snapIn(tl, `${s} .fs__fear`, 0.06, { d: 0.07, rm: RM });
    if (!RM) tl.fromTo($$(`${s} .fs__t`, fin), { '--sk': 0 }, { '--sk': 1, duration: 0.44, ease: 'steps(14)', immediateRender: false }, 0.28);
    snapIn(tl, `${s} .fs__sol`, 0.3, { d: 0.08, rm: RM });
  }
  const lines = $$(`${s} .js-snap, ${s} .js-e`, fin).filter((e) => !e.matches('.fs__fear, .fs__sol'));
  snapIn(tl, lines, 0, { d: 0.07, st: Math.min(0.06, 0.55 / Math.max(1, lines.length)), rm: RM });
  $$(`${s} .js-tiles`, fin).forEach((b, n) => buildBlock(tl, b, 0.08 + n * 0.075, 3 + n + i * 7));
  if (DEFS[i].k === 'earn') rollIn(tl, `${s} .er__h`, 0.12, { d: 0.9, st: 0.1, rm: RM });
  if (DEFS[i].k === 'social' && !RM) feed.tiles().forEach((t, n) => pop(tl, Array.from(t.children), 0.06 + (n % 6) * 0.07, 0.006, 50 + n, 1, 0));
  return tl;
}
function heroOutTl() {
  const tl = T();
  if (RM) tl.fromTo('.hx', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1, immediateRender: false }, 0);
  else {
    const ch = $$('.hx .ch', fin);
    shuffled(ch.length, 11).forEach((k, i) => tl.fromTo(ch[k], { clipPath: 'inset(-10% -10% -20% -10%)' }, { clipPath: i % 2 ? 'inset(-10% -10% -20% 110%)' : 'inset(110% -10% -20% -10%)', duration: 0.09, ease: 'steps(3)', immediateRender: false }, i * 0.005));
  }
  snapOut(tl, '.scene--hero .js-snap', 0, { d: 0.07, st: 0.02, rm: RM });
  tl.fromTo('.scene--hero', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.01, immediateRender: false }, 0.4);
  return tl;
}

// ---------- the stepper: one gesture = one scene ----------
const FLIP_S = 0.8;
function createStepper(stage) {
  const S = { t: 0 };
  let cur = 0, tl = null, lockUntil = 0, queued = null, qTimer = 0;
  let seen = new Set([0]), shown = new Array(N).fill(false);
  shown[0] = true;
  let tls = DEFS.map((d, i) => (i ? sceneTl(i) : heroOutTl()));

  // content: a scene is up while it is the target and the wall is at least half way to it
  function content() {
    for (let i = 0; i < N; i++) {
      const on = i === cur && Math.abs(S.t - i) < 0.5;
      if (on === shown[i]) continue;
      shown[i] = on;
      const play = i ? on : !on, z = tls[i];
      if (play) z.timeScale(1).play(); else z.timeScale(Math.max(2, z.time() / 0.34)).reverse();
      if (DEFS[i].k === 'social') feed.setOn(on && feedShown());
    }
  }
  const nav = document.createElement('nav');   // the indicator: blue = seen, one orange = current; each block jumps to its scene
  nav.className = 'stepnav'; nav.setAttribute('aria-label', 'Sections');
  function fillNav() {
    nav.textContent = '';
    DEFS.forEach((d, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', d.name);
      b.appendChild(document.createElement('i'));
      b.addEventListener('click', () => goTo(i));
      nav.appendChild(b);
    });
  }
  fillNav();
  document.body.appendChild(nav);
  function paint() {
    Array.from(nav.children).forEach((b, i) => {
      b.classList.toggle('is-on', i === cur);
      b.classList.toggle('is-seen', i !== cur && seen.has(i));
      if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }
  let mode = 'hero', ground = '';
  function dress() {   // header colours and the indicator follow the ground on screen
    const g = DEFS[Math.round(S.t)].light || 'dark';
    if (g === ground) return;
    ground = g; html.dataset.ground = g;
    const m = g === 'dark' ? 'hero' : 'ink';
    if (m === mode) return;
    mode = m; html.dataset.mode = m;
    const d = RM ? 0 : 0.26;
    gsap.to('.logo--ink', { opacity: m === 'ink' ? 1 : 0, duration: d, ease: 'steps(2)', overwrite: true });
    gsap.to('.logo--paper', { opacity: m === 'ink' ? 0 : 1, duration: d, ease: 'steps(2)', overwrite: true });
  }
  let following = false, wroteY = 0, wroteH = 0, alignTimer = 0;
  function align() {   // the page's scroll position onto the scene; what was written is kept, to know our own scroll events
    window.scrollTo(0, Math.round(S.t * window.innerHeight));
    wroteY = window.scrollY; wroteH = window.innerHeight;
  }
  function put() {
    stage.setScenePosition(wallAt(S.t));
    if (!following) align();
    hud.scrollAt(S.t * 100);
    dress(); content();
  }

  function run(j, follow = false) {
    if (tl) { tl.kill(); tl = null; }
    following = follow;
    clearTimeout(qTimer); queued = null;
    const n = Math.abs(j - S.t);
    cur = j; seen.add(j); paint(); loadNear(j);
    if (RM) { S.t = j; put(); lockUntil = performance.now() + 250; }
    else {
      const d = follow ? 0.6 : n > 1.01 ? Math.min(2, 0.75 + 0.2 * n) : FLIP_S;
      if (stage.holdFilms) stage.holdFilms(n > 1.01);   // scenes only passed on the way do not start their films
      tl = gsap.to(S, { t: j, duration: d, ease: n > 1.01 ? 'power2.inOut' : 'none', onUpdate: put, onComplete: () => { tl = null; if (stage.holdFilms) stage.holdFilms(false); put(); } });
      lockUntil = performance.now() + d * 1000 + 40;
    }
    qTimer = setTimeout(() => { const q = queued; queued = null; if (q) { if ('to' in q) goTo(q.to); else step(q.dir); } }, lockUntil - performance.now() + 20);
  }
  // The window crossed 700 px (a phone turned on its side): the other list of scenes, resting on the same subject.
  function relist() {
    if (tl) { tl.kill(); tl = null; }
    clearTimeout(qTimer); queued = null; following = false;
    const k = DEFS[cur].k;
    tls.forEach((z) => z.kill());
    listScenes(); fillNav();
    cur = at(k === 'trade' && !small ? 'plans' : k); S.t = cur;
    seen = new Set(DEFS.map((d, i) => i).filter((i) => i <= cur));
    shown = new Array(N).fill(false); shown[cur] = true;
    gsap.set('.scene--hero', { autoAlpha: 1 }); showSnap('.scene--hero .js-snap'); gsap.set('.hx', { autoAlpha: 1 }); gsap.set('.hx .ch', { clipPath: 'none' });
    scenesUnbuilt();
    tls = DEFS.map((d, i) => (i ? sceneTl(i) : heroOutTl()));
    if (cur) { tls[0].progress(1); tls[cur].progress(1); }
    feed.setOn(DEFS[cur].k === 'social' && feedShown());
    paint(); loadNear(cur);
  }
  // One step forward or back. While a scene change plays the input is locked; one step is kept for after it.
  function step(dir) {
    if (performance.now() < lockUntil) { queued = { dir }; return; }
    const j = cur + dir;
    if (j >= 0 && j < N) run(j);
  }
  function goTo(j) {
    if (performance.now() < lockUntil) { queued = { to: j }; return; }
    if (j !== cur && j >= 0 && j < N) run(j);
  }

  // The page was moved by something other than a step: go to the scene nearest to where it is now. It is never pulled
  // back while it still moves (a scrollbar in the hand); once it rests, it is set exactly onto the scene.
  let restY = -1;
  function settle() {   // at rest = the same position on two looks in a row (a busy page can deliver its scroll events late)
    if (tl || window.scrollY !== restY) { restY = window.scrollY; alignTimer = setTimeout(settle, 90); return; }
    following = false; align();
  }
  window.addEventListener('scroll', () => {
    if (window.innerHeight !== wroteH) return;   // the window is changing size: boot's relayout sets the position again
    if (Math.abs(window.scrollY - wroteY) <= 2) return;   // our own
    const j = Math.max(0, Math.min(N - 1, Math.round(window.scrollY / window.innerHeight)));
    if (j !== cur || (tl && !following)) run(j, true); else following = true;
    wroteY = window.scrollY;
    clearTimeout(alignTimer); restY = -1; alignTimer = setTimeout(settle, 120);
  }, { passive: true });

  // Wheel and trackpad. A new gesture starts after 200 ms of silence. Inside one unbroken stream a second step needs
  // the lock to be over AND a clear rise out of the tail (a second swipe) or equal wheel notches (a wheel kept turning),
  // so a swipe's inertia never skips a scene.
  let wAt = 0, wPrev = 0, wS = 0, wLow = 0;
  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    if (small && Math.abs(e.deltaY) < Math.abs(e.deltaX) && e.target.closest && e.target.closest('.deck')) return;   // a trackpad moves the cards itself
    if (e.cancelable) e.preventDefault();
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 32 : 1), fresh = now - wAt > 200;
    wAt = now;
    let go = false;
    if (fresh) { go = d >= 2; wS = d; wLow = d; }
    else {
      wS += (d - wS) * 0.5;
      if (now < lockUntil || wS < wLow) wLow = wS;
      else if ((wS > wLow * 2.5 && wS > wLow + 20) || (d >= 50 && d === wPrev)) go = true;
    }
    wPrev = d;
    if (go) step(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target && e.target.closest ? e.target : null;
    if (el && el.closest('input, textarea, select, [contenteditable="true"]')) return;
    let dir = 0, jump = -1;
    switch (e.key) {
      case 'PageDown': case 'ArrowDown': dir = 1; break;
      case 'PageUp': case 'ArrowUp': dir = -1; break;
      case ' ': if (el && el.closest('a, button')) return; dir = e.shiftKey ? -1 : 1; break;
      case 'Home': jump = 0; break;
      case 'End': jump = N - 1; break;
      default: return;
    }
    e.preventDefault();
    if (e.repeat) return;
    if (jump >= 0) goTo(jump); else step(dir);
  });

  // Touch: one vertical swipe = one scene, however long or fast. It starts as the finger passes 30 px; a short quick
  // flick counts on the lift. The page itself never pans, so it cannot rest between two scenes. The angle decides: on a
  // deck a swipe flatter than about 50 degrees belongs to the cards (the browser scrolls them), anything steeper to the scenes.
  let tch = null;
  window.addEventListener('touchstart', (e) => {
    tch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, at: performance.now(), dir: '', done: false, flat: small && e.target.closest && e.target.closest('.deck') ? 1.2 : 1 } : null;
  }, { passive: true });
  window.addEventListener('touchmove', (e) => {
    if (!tch) return;
    if (e.touches.length > 1) { tch = null; return; }   // a pinch is not a swipe
    const dx = e.touches[0].clientX - tch.x, dy = e.touches[0].clientY - tch.y;
    if (!tch.dir) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; tch.dir = Math.abs(dy) >= Math.abs(dx) * tch.flat ? 'y' : 'x'; }
    if (tch.dir === 'x') return;
    if (e.cancelable) e.preventDefault();
    if (!tch.done && Math.abs(dy) > 30) { tch.done = true; step(dy < 0 ? 1 : -1); }
  }, { passive: false });
  window.addEventListener('touchend', (e) => {
    const g = tch; tch = null;
    if (!g || g.done || g.dir !== 'y' || !e.changedTouches.length) return;
    const dy = e.changedTouches[0].clientY - g.y;
    if (Math.abs(dy) > 12 && performance.now() - g.at < 300) step(dy < 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('touchcancel', () => { tch = null; }, { passive: true });

  paint(); loadNear(0); put();
  return { step, goTo, put, relist, index: () => cur, busy: () => !!tl || performance.now() < lockUntil, list: () => DEFS.map((d) => d.k) };
}

// ---------- boot ----------
async function boot() {
  await Promise.race([document.fonts.ready, wait(2500)]);
  fit();
  initialStates();
  const stage = await makeStage();
  WALLS.forEach((d, i) => { if (i) stage.setFlipStyle(i - 1, d.flip); });
  stage.setScenePosition(0);
  stage.setLensEnabled(false);
  await runIntro(stage);

  html.classList.remove('is-locked');
  html.classList.add('is-step');
  fit();   // fonts that landed during the intro
  const stepper = createStepper(stage);
  window.__kn = { stage, step: stepper };
  hud.showHints();

  const gate = createLensGate(stage, fin, { hero: ['.fx', '.doors'] });
  gsap.ticker.add(() => gate(stepper.index() === 0 && !stepper.busy() ? 'hero' : null));
  if (FINE && !RM) {   // the headline drifts a little against the pointer
    const to = { x: 0, y: 0 }, at = { x: 0, y: 0 }, h = $('.hx', fin), sx = gsap.quickSetter(h, 'x', 'px'), sy = gsap.quickSetter(h, 'y', 'px');
    window.addEventListener('pointermove', (e) => { to.x = -(e.clientX / window.innerWidth - 0.5) * 10; to.y = -(e.clientY / window.innerHeight - 0.5) * 6; }, { passive: true });
    gsap.ticker.add(() => { at.x += (to.x - at.x) * 0.05; at.y += (to.y - at.y) * 0.05; sx(at.x); sy(at.y); });
  }
  html.dataset.state = 'live';
  setTimeout(() => ['tools', 'build'].forEach((k) => loadScene(at(k))), 1200);   // the first screen's doors jump straight to these

  // in-page links, links from other pages (/#plans) and the address bar all land on their scene
  const land = (h) => { const k = decodeURIComponent(h.replace(/^#/, '')); if (k in ADDRESS) stepper.goTo(sceneOf(k)); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault(); land(a.getAttribute('href'));
  });
  window.addEventListener('hashchange', () => land(location.hash));
  if (location.hash) land(location.hash);

  // a resize, or a font that lands late: fit again and rest on the same scene, never under a scene change
  let rz = 0;
  const relayout = () => { clearTimeout(rz); rz = setTimeout(function again() {
    if (stepper.busy()) { rz = setTimeout(again, 300); return; }
    if (small !== PHONE_MQ.matches) stepper.relist();
    fit(); stepper.put();
  }, 150); };
  window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', relayout);
}
boot();
