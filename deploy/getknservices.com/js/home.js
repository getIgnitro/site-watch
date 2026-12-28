// home.js - the home page engine (28 Dec 2026): one gesture = one scene, forward and back. No library: every movement is a
// transform or an opacity handed to the browser (element.animate), so it keeps running while the page is busy.
// Phones (700 px and under) have ten scenes: "See it for your trade" leaves the plans screen and gets its own. Their
// choices are sideways rows of cards (.deck): up and down changes the subject, sideways shows the next card.
// Each scene stands in a frame (.fr). A change slides the new frame over the old one behind a thin orange line while the
// scene inside moves against it. The next scene is laid out, loaded and parked just outside the screen before it is asked for;
// nothing further ahead is touched. The page's own scroll position follows at rest, so scroll-depth statistics keep working.
// home-fx.js: the living pictures, the orange marker, headlines, figures. home-desk.js (701 px and up): the film wall,
// the reel wall, the cursor. samples.html keeps js/main.js.
import * as fx from './home-fx.js?v=2';
import { start as startEarn } from './home-earn.js?v=1';

const html = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const PHONE_MQ = matchMedia('(max-width: 700px)');
// a slow phone, or a visitor who saves data: stills and plain fades (also ?calm=1, to look at it)
const net = navigator.connection || {};
const SLOW = !!net.saveData || /2g/.test(net.effectiveType || '') || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2 || /[?&]calm=1/.test(location.search);
const CALM = RM || SLOW;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const idle = (f, t = 1200) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: t }) : setTimeout(f, 60));
if (CALM) html.classList.add('calm');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// ---------- the scenes ----------
const ALL = [   // key, name (step indicator, for screen readers), the ground, the film behind it (home-desk.js)
  { k: 'hero',     name: 'Start',                  film: 'opening', dim: 0.42 },
  { k: 'problem',  name: 'The problem',            film: 'opening', dim: 0.8 },
  { k: 'tools',    name: 'Free tools and guides',  light: 'stone', color: '#E4DDD0' },
  { k: 'build',    name: 'What we build',          film: 'opening', dim: 0.8 },
  { k: 'plans',    name: 'Website plans',          light: 'stone', color: '#E4DDD0' },
  { k: 'trade',    name: 'See it for your trade',  light: 'stone', color: '#E4DDD0', phone: true },
  { k: 'social',   name: 'Social media',           film: 'opening', dim: 0.8 },
  { k: 'software', name: 'Software and CRM',       light: 'stone', color: '#E4DDD0' },
  { k: 'earn',     name: 'Earn with KN',           film: 'opening', dim: 0.5 },
  { k: 'end',      name: 'Get started',            light: 'paper', color: '#F3EEE4' },
];
let DEFS = ALL, N = 0, small = null;
const at = (k) => Math.max(0, DEFS.findIndex((d) => d.k === k));
const layer = $('#layer');
const FR = {}; ALL.forEach((d) => { FR[d.k] = $(`.fr[data-k="${d.k}"]`, layer); });
const frame = (i) => FR[DEFS[i].k];
function listScenes() {
  small = PHONE_MQ.matches;
  DEFS = ALL.filter((d) => !d.phone || small); N = DEFS.length;
  const tw = $('.tw'), home = $(small ? '.scene--trade .in' : '.scene--plans .sp');
  if (tw.parentNode !== home) home.appendChild(tw);
  $('#track').style.height = `${N * 100}vh`;
}
// every address that ever pointed at a screen of this page still lands on the right scene
const ADDRESS = { top: 'hero', problem: 'problem', tools: 'tools', build: 'build', plans: 'plans', trade: 'trade', work: 'trade', bakery: 'trade', more: 'trade', social: 'social', software: 'software', earn: 'earn', end: 'end' };
const sceneOf = (id) => at(DEFS.some((d) => d.k === ADDRESS[id]) ? ADDRESS[id] : 'plans');   // the trade samples sit on the plans screen on desktop

// ---------- decks (phones): one card per view, the next one showing at the edge, dots underneath ----------
function initDeck(deck) {
  if (deck._show) return;
  const cards = Array.from(deck.children), dots = document.createElement('div');
  dots.className = 'dots'; dots.setAttribute('role', 'group'); dots.setAttribute('aria-label', 'Cards');
  cards.forEach((c, i) => {
    const b = document.createElement('button'), t = $('h3', c) || $('p', c);
    b.type = 'button'; b.setAttribute('aria-label', t.textContent.trim());
    b.addEventListener('click', () => show(i));
    dots.appendChild(b);
  });
  deck.after(dots);
  const rests = cards.map(() => { const s = document.createElement('i'); s.className = 'snp'; s.setAttribute('aria-hidden', 'true'); return s; });
  let on = -1, raf = 0, lefts = null, max = 0;
  const measure = () => {
    rests.forEach((s) => { if (!small) s.remove(); else if (!s.parentNode) deck.appendChild(s); });
    lefts = cards.map((c) => c.offsetLeft - cards[0].offsetLeft); max = deck.scrollWidth - deck.clientWidth; rests.forEach((s, i) => { s.style.left = `${cards[i].offsetLeft}px`; }); };
  const show = deck._show = (i) => deck.scrollTo({ left: Math.min(max, lefts[i]), behavior: RM ? 'auto' : 'smooth' });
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
    setTimeout(() => { if (!g && on === s.i && deck._live) show(j); }, 420);
  }, { passive: true });
  const paint = () => {
    raf = 0;
    const x = deck.scrollLeft;
    let j = 0;
    if (max > 4 && x >= max - 2) j = cards.length - 1;
    else lefts.forEach((l, i) => { if (Math.abs(l - x) < Math.abs(lefts[j] - x)) j = i; });
    if (j === on) return;
    on = j;
    cards.forEach((c, i) => { c.classList.toggle('is-on', i === j); c.classList.toggle('is-before', i < j); });
    Array.from(dots.children).forEach((b, i) => { if (i === j) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (small && deck._live) fx.card(cards[j]);
  };
  deck.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  deck._fit = () => { measure(); on = -1; paint(); };
  deck._card = () => cards[Math.max(0, on)];
}

// ---------- "See it for your trade": a tap slides the sample out and the new one in, from the side of the tap ----------
function initTrades() {
  const btns = $$('.tw__t button'), imgs = $$('.tw__s img'), url = $('.tw__url');
  let cur = 0;
  btns.forEach((b, i) => b.addEventListener('click', () => {
    const im = imgs[i];
    if (i === cur) return;
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    const was = imgs[cur], dir = i > cur ? 1 : -1; cur = i;
    const show = () => {
      if (cur !== i) return;   // another trade was tapped while this one loaded
      imgs.forEach((x) => { if (x !== was && x !== im) x.classList.remove('is-on'); });
      im.classList.add('is-on');
      fx.swap(was, im, dir, () => { if (cur === i) { was.classList.remove('is-on'); if (small) fx.pan(im); } });
      fx.name(url, b.dataset.url);
    };
    if (im.dataset.tap) { im.src = small ? im.dataset.tapS : im.dataset.tap; delete im.dataset.tap; }
    im.decode().then(show, show);
  }));
}

// ---------- a scene is made ready one step ahead: laid out, fitted, its pictures loaded ----------
const ready = new Set();
function loadScene(i) {
  const f = frame(i);
  $$('img[data-src]', f).forEach((im) => {
    if (im.closest('.art') && !CALM && fx.PARTS) return;   // these come in parts: home-fx.js
    im.loading = 'eager'; im.decoding = 'async';
    if (im.closest('.art, .door')) im.addEventListener('load', () => im.classList.add('is-in'), { once: true });   // until then the panel shows its quiet glow; a door's object steps onto it
    im.src = (small && im.dataset.srcS) || im.dataset.src; im.removeAttribute('data-src');
  });
}
function prep(i) {
  if (i < 0 || i >= N) return;
  const f = frame(i), k = DEFS[i].k;
  if (ready.has(k)) return;
  ready.add(k);
  f.classList.add('is-near');
  loadScene(i); edge(f);
  $$('.deck', f).forEach((d) => { initDeck(d); });
  fit(i);
  $$('.deck', f).forEach((d) => d._fit());
  fx.prepare(f, { small, calm: CALM });
  if (desk) desk.near(k, f);
  if (k === 'earn' && !earn) earn = startEarn(f, CALM);
}
// The scene before and the scene after wait just outside the screen, already painted, so a gesture only has to move them.
// They stay "visible": switching that on or off would make the browser go through every element of the scene.
function around() {
  ALL.forEach((d) => {
    const f = FR[d.k], i = DEFS.indexOf(d), near = !CALM && ready.has(d.k);
    f.classList.toggle('is-parked', near && i === cur + 1); f.classList.toggle('is-past', near && i === cur - 1);
    if (i !== cur) { f.classList.remove('is-on'); if (ready.has(d.k)) fx.rest(f); }
  });
}
const unpark = (f) => f.classList.remove('is-parked', 'is-past');

// ---------- fit: every scene inside the window ----------
// css/home.css lays each scene out for its window. Only where a window is still too small (a phone on its side,
// a very low browser window) the scene's content is scaled down as a whole, never cut and never scrolled.
function fit(i) {
  const sc = $('.scene', frame(i)), box = $('.in', sc);
  const over = () => {
    const r = box.getBoundingClientRect();
    if (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) return true;
    return $$('.bx, .door, .rws, .tw, .tl, .tri, .sp, .er, .stp, .swp', box).some((e) => {
      if (e.scrollHeight > e.clientHeight + 1 || (e.scrollWidth > e.clientWidth + 1 && !(small && !e.matches('.bx, .door')))) return true;   // a deck is wider than the window on purpose
      return e.offsetHeight && e.getBoundingClientRect().bottom > r.bottom + 1.5 && !e.closest('.deck > *');
    });
  };
  sc.style.setProperty('--z', '1'); sc.classList.add('is-fit');
  if (!over()) { sc.dataset.z = '1'; sc.classList.remove('is-fit'); return; }
  let lo = 0.4, hi = 1;
  for (let n = 0; n < 8; n++) { const m = (lo + hi) / 2; sc.style.setProperty('--z', m.toFixed(3)); if (over()) hi = m; else lo = m; }
  sc.style.setProperty('--z', lo.toFixed(3)); sc.dataset.z = lo.toFixed(3); sc.classList.remove('is-fit');
}

// ---------- the stepper: one gesture = one scene ----------
const MOVE = 520, EASE = 'cubic-bezier(.62,.02,.18,1)';
let cur = 0, lockUntil = 0, queued = null, qTimer = 0, moving = null, desk = null, prepTimer = 0, earn = null;
let seen = new Set([0]);
// The page carries the styles of the first screen; the full sheet comes right after it. A gesture before that is kept.
const sheet = $('#home-css');
let styled = !sheet || (sheet.media !== 'print' && !!sheet.sheet);
const whenStyled = new Promise((ok) => { if (styled) ok(); else { const f = () => { styled = true; ok(); }; sheet.addEventListener('load', f, { once: true }); sheet.addEventListener('error', f, { once: true }); } });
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
function paint() {
  Array.from(nav.children).forEach((b, i) => {
    b.classList.toggle('is-on', i === cur);
    b.classList.toggle('is-seen', i !== cur && seen.has(i));
    if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
}
function dress(i) { const g = DEFS[i].light || 'dark'; nav.classList.toggle('is-light', g !== 'dark'); html.dataset.mode = g === 'dark' ? 'hero' : 'ink'; html.dataset.at = DEFS[i].k; }   // header colours follow the ground
let wroteY = 0, wroteH = 0, following = false, alignTimer = 0;
function align() {   // the page's scroll position onto the scene; what was written is kept, to know our own scroll events
  window.scrollTo(0, Math.round(cur * window.innerHeight));
  wroteY = window.scrollY; wroteH = window.innerHeight;
}

function edge(f) { let bl = $('.bl', f); if (!bl) { bl = document.createElement('i'); bl.className = 'bl'; f.appendChild(bl); } return bl; }   // the orange edge
function run(j, follow = false) {
  if (moving) moving();
  clearTimeout(qTimer); clearTimeout(prepTimer); queued = null; following = follow;
  const from = cur, A = frame(from), fwd = j > from, B = frame(j);
  cur = j; seen.add(j); paint();
  prep(j);
  unpark(B);
  if (desk) desk.leave(DEFS[from].k);
  $$('.deck', A).forEach((d) => { d._live = false; });
  B.classList.add('is-on'); A.style.zIndex = 1; B.style.zIndex = 2;
  const anims = [], dur = CALM ? 260 : MOVE;
  let turn = dur / 2;
  if (CALM) anims.push(B.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'linear' }));
  else {
    const side = Math.max(from, j) % 2 === 0, ax = side ? 'X' : 'Y', s = fwd ? 1 : -1;   // up, sideways, up, sideways
    const go = (el, a, b) => el && anims.push(el.animate([{ transform: `translate${ax}(${a}%)` }, { transform: `translate${ax}(${b}%)` }], { duration: dur, easing: EASE, fill: 'backwards' }));
    go(B, 100 * s, 0); go($('.scene', B), -72 * s, 0);
    const old = $('.scene', A).animate([{ transform: 'none' }, { transform: `translate${ax}(${-9 * s}%)` }], { duration: dur, easing: EASE, fill: 'forwards' }); anims.push(old);
    const bl = edge(B);
    bl.dataset.e = side ? (fwd ? 'l' : 'r') : (fwd ? 't' : 'b');
    anims.push(bl.animate([{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }], { duration: dur + 120, fill: 'forwards' }));
    turn = side ? dur * 0.42 : fwd ? dur * 0.62 : dur * 0.14;   // when the edge passes the header
  }
  const tDress = setTimeout(() => dress(j), turn);
  lockUntil = performance.now() + dur + 20;
  $$('.deck', B).forEach((d) => { d._live = true; });
  fx.arrive(B, DEFS[j].k, { small, calm: CALM, delay: dur, nav: nav.children[j] });
  if (desk) desk.arrive(DEFS[j].k, B);
  if (earn) { if (DEFS[j].k === 'earn') earn.play(dur * 0.7); else if (DEFS[from].k === 'earn') earn.stop(); }
  const done = () => {
    clearTimeout(tEnd); clearTimeout(tDress); dress(j); moving = null;
    A.classList.remove('is-on'); A.style.zIndex = ''; B.style.zIndex = '';
    if (!CALM) A.classList.add(fwd ? 'is-past' : 'is-parked');
    anims.forEach((a) => a.cancel());
    if (desk) desk.landed(DEFS[j].k, B);
    if (!following && !small) align();   // phones: with the next step, because a finger cannot move the page itself
    prepTimer = setTimeout(() => idle(() => ahead(j)), 1000);   // after the picture has played
  };
  const tEnd = setTimeout(done, dur + 10);
  moving = done;
  qTimer = setTimeout(() => { const q = queued; queued = null; if (q) { if ('to' in q) goTo(q.to); else step(q.dir); } }, dur + 30);
}
function ahead(i) {
  if (i !== cur || moving) return;
  if (small && !following) align();
  prep(i + 1);
  requestAnimationFrame(() => {
    if (i !== cur || moving) return;
    around();
    [i + 1, i - 1].forEach((n) => { if (n >= 0 && n < N && ready.has(DEFS[n].k)) fx.measure(frame(n), DEFS[n].k); });
  });
}
// One step forward or back. While a scene change plays the input is locked; one step is kept for after it.
function step(dir) {
  if (!styled) { queued = { dir }; return; }
  if (performance.now() < lockUntil) { queued = { dir }; return; }
  const j = cur + dir;
  if (j >= 0 && j < N) run(j);
}
function goTo(j) {
  if (!styled) { queued = { to: j }; return; }
  if (performance.now() < lockUntil) { queued = { to: j }; return; }
  if (j !== cur && j >= 0 && j < N) run(j);
}

function listen() {
  // The page was moved by something other than a step: go to the scene nearest to where it is now. It is never pulled
  // back while it still moves (a scrollbar in the hand); once it rests, it is set exactly onto the scene.
  let restY = -1;
  function settle() {
    if (moving || window.scrollY !== restY) { restY = window.scrollY; alignTimer = setTimeout(settle, 90); return; }
    following = false; align();
  }
  window.addEventListener('scroll', () => {
    if (window.innerHeight !== wroteH) return;   // the window is changing size: relayout sets the position again
    if (Math.abs(window.scrollY - wroteY) <= 2) return;   // our own
    const j = Math.max(0, Math.min(N - 1, Math.round(window.scrollY / window.innerHeight)));
    if (j !== cur) run(j, true); else following = true;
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

  // in-page links, links from other pages (/#plans) and the address bar all land on their scene
  const land = (h) => { const k = decodeURIComponent(h.replace(/^#/, '')); if (k in ADDRESS) goTo(sceneOf(k)); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault(); land(a.getAttribute('href'));
  });
  // a finger or a pointer on a link to another scene: that scene starts loading before the tap is over
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'), k = a && a.getAttribute('href').slice(1);
    if (k && k in ADDRESS) loadScene(sceneOf(k));
  }, { passive: true });
  // the Tab key walked past the last link of a scene: that is a step too
  document.addEventListener('focusin', (e) => {
    const f = e.target.closest && e.target.closest('.fr');
    if (!f || f.classList.contains('is-on')) return;
    for (let p = f.parentElement; p; p = p.parentElement) if (p !== html && (p.scrollTop || p.scrollLeft)) p.scrollTop = p.scrollLeft = 0;
    goTo(DEFS.findIndex((d) => d.k === f.dataset.k));
  });
  window.addEventListener('hashchange', () => land(location.hash));

  // a resize, or a font that lands late: fit again and rest on the same scene, never under a scene change
  let rz = 0;
  const relayout = () => { clearTimeout(rz); rz = setTimeout(function again() {
    if (moving) { rz = setTimeout(again, 300); return; }
    if (small !== PHONE_MQ.matches) relist();
    DEFS.forEach((d, i) => { if (ready.has(d.k)) { fit(i); $$('.deck', frame(i)).forEach((x) => x._fit && x._fit()); } });
    fx.forget(); align(); fx.settle(frame(cur), DEFS[cur].k, { small, calm: CALM, nav: nav.children[cur] });
    if (desk) desk.measure();
  }, 150); };
  window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', relayout);
}
// The window crossed 700 px (a phone turned on its side): the other list of scenes, resting on the same subject.
function relist() {
  const k = DEFS[cur].k;
  frame(cur).classList.remove('is-on');
  fx.forget(); Object.values(FR).forEach((f) => { unpark(f); f.classList.remove('is-on'); fx.clear(f); });
  listScenes(); fillNav(); ready.clear();
  cur = at(k === 'trade' && !small ? 'plans' : k);
  seen = new Set(DEFS.map((d, i) => i).filter((i) => i <= cur));
  prep(cur); frame(cur).classList.add('is-on'); dress(cur); paint();
  fx.still(frame(cur));
  startDesk();
  prepTimer = setTimeout(() => ahead(cur), 600);
}

// ---------- the film wall, the reel wall, the cursor: only from 701 px up, only after the first screen is done ----------
let deskAsked = false;
function startDesk() {
  if (small || deskAsked) return;
  deskAsked = true;
  import('./home-desk.js?v=2').then((m) => {
    desk = m.start({ defs: () => DEFS, at: () => DEFS[cur].k, frame: (k) => FR[k], calm: CALM, rm: RM, fine: FINE });
    ready.forEach((k) => desk.near(k, FR[k]));
    desk.landed(DEFS[cur].k, frame(cur));
  }).catch((e) => console.warn('home-desk.js', e));
}

// ---------- boot ----------
function boot() {
  listScenes(); fillNav();
  document.body.appendChild(nav);
  initTrades();
  dress(0); paint(); listen(); align();
  html.classList.add('is-step'); html.dataset.state = 'live';
  ready.add('hero');
  window.__kn = { step, goTo, index: () => cur, busy: () => !!moving, list: () => DEFS.map((d) => d.k), fit };
  const k = decodeURIComponent(location.hash.slice(1));
  if (k in ADDRESS && sceneOf(k) !== 0) whenStyled.then(() => {   // a link from another page: that scene, at once
    frame(0).classList.remove('is-on'); cur = sceneOf(k); seen.add(cur);
    prep(cur); frame(cur).classList.add('is-on'); dress(cur); paint(); align();
    $$('.deck', frame(cur)).forEach((d) => { d._live = true; });
    fx.arrive(frame(cur), DEFS[cur].k, { small, calm: CALM, delay: 0, nav: nav.children[cur] });
    if (DEFS[cur].k === 'earn') earn.play(300);
  });
  else whenStyled.then(() => { const q = queued; queued = null; if (q) { if ('to' in q) goTo(q.to); else step(q.dir); } });
  const later = () => idle(() => {
    loadScene(0);   // the objects on the doors: after everything the first screen needs
    if (cur === 0) { fit(0); fx.first(frame(0), { small, calm: CALM, nav: nav.children[0] }); }
    startDesk();
    setTimeout(() => idle(() => ahead(cur)), 500);
  });
  if (document.readyState === 'complete') later(); else window.addEventListener('load', () => whenStyled.then(later), { once: true });
}
boot();
