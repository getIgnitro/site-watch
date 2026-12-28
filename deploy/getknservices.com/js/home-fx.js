// home-fx.js - what moves inside a scene of the home page (28 Dec 2026). Only transform and opacity, all through
// element.animate with the resting state written in the page: if anything is interrupted, what is left is the finished picture.
//   living pictures: the object settles, the orange piece lifts off it, its line draws, its label lands (parts: home-pics.js)
//   the orange marker: one dot that travels from scene to scene to the thing that matters and draws its line there
//   headlines rise from behind a mask, the italic last; figures roll up once; the pay switch turns prices like a flap board
import PICS from './home-pics.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const OUT = 'cubic-bezier(.16,.84,.28,1)';
const div = (c, p, tag = 'i') => { const e = document.createElement(tag); e.className = c; if (p) p.appendChild(e); return e; };
export const PARTS = !!(window.CSS && CSS.supports && CSS.supports('width', '1cqw') && Element.prototype.animate);
let calm = false, small = false;

// ---------- getting a scene ready (one step before it is asked for) ----------
export function prepare(f, o) {
  calm = o.calm; small = o.small;
  $$('.js-roll', f).forEach((e) => e.setAttribute('aria-hidden', 'true'));   // the figure's own label is read out
  if (calm) return;
  $$(HEADS, f).forEach(split);
  if (PARTS) $$('.art', f).forEach(build);
}
// words in masks, so a line can rise from behind it
function split(h) {
  if (h._w) return;
  h._w = [];
  const walk = (node) => Array.from(node.childNodes).forEach((n) => {
    if (n.nodeType === 1) { if (n.tagName === 'EM') wrap(n, Array.from(n.childNodes)); else walk(n); return; }
    if (n.nodeType !== 3 || !n.textContent.trim()) return;
    const fr = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { fr.appendChild(document.createTextNode(' ')); return; }
      const m = div('w', fr, 'span'), i = div('wi', m, 'span'); i.textContent = w; h._w.push(i);
    });
    n.replaceWith(fr);
  });
  const wrap = (el, kids) => { const m = div('w w--em', null, 'span'), i = div('wi', m, 'span'); el.insertBefore(m, kids[0]); kids.forEach((k) => i.appendChild(k)); h._w.push(i); };
  walk(h);
}

// ---------- the living pictures ----------
function build(art) {
  const img = $('img', art), src = img && (img.dataset.src || img.dataset.was);
  if (!src || art._pic) return;
  const name = src.split('/').pop().replace('-1600.webp', '') + (small ? '-m' : '-d'), D = PICS[name];
  if (!D) return;
  const base = `assets/art/${name}`, pic = div('pic pre', null, 'div'), cam = div('pic__c', pic, 'div'), u = (n) => `calc(${n} * var(--u))`;
  if (small && D.w < 1200) { pic.classList.add('pic--up'); pic.style.setProperty('--ob', `url("${new URL(`${base}-obj.webp`, document.baseURI)}")`); }
  pic.setAttribute('aria-hidden', 'true'); pic.style.setProperty('--w', D.w);
  const ob = new Image(), li = new Image(); ob.className = 'pic__o'; ob.alt = ''; ob.decoding = li.decoding = 'async';
  cam.appendChild(ob);
  const x0 = Math.min(...D.p.map((p) => p[0])), x1 = Math.max(...D.p.map((p) => p[0] + p[2])), y0 = Math.min(...D.p.map((p) => p[1])), y1 = Math.max(...D.p.map((p) => p[1] + p[3]));
  const gl = div('pic__g', cam); gl.style.cssText = `left:${u(x0 - 60)};top:${u(y0 - 60)};width:${u(x1 - x0 + 120)};height:${u(y1 - y0 + 120)}`;
  const lf = div('pic__l', cam, 'div');
  const pieces = D.p.map(([x, y, w, h, ax, ay, aw, ah]) => {
    const e = div('pc', lf);
    e.style.cssText = `left:${u(x)};top:${u(y)};width:${u(w)};height:${u(h)};background-size:${(D.a[0] / aw * 100).toFixed(3)}% ${(D.a[1] / ah * 100).toFixed(3)}%;background-position:${D.a[0] > aw ? (ax / (D.a[0] - aw) * 100).toFixed(3) : 0}% ${D.a[1] > ah ? (ay / (D.a[1] - ah) * 100).toFixed(3) : 0}%`;
    return e;
  });
  const wires = D.l.map((pts, i) => {
    const segs = pts.slice(1).map((b, k) => {
      const a = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = div('sg', lf);
      s.style.cssText = `left:${u(a[0])};top:${u(a[1])};width:${u(L.toFixed(1))};transform:translateY(-50%) rotate(${(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI).toFixed(2)}deg)`;
      return { e: div('', s), L };
    });
    const d = div('dt', lf); d.style.cssText = `left:${u(D.o[i][0])};top:${u(D.o[i][1])}`;
    return { segs, d };
  });
  const tags = D.t.map(([t, x, y]) => { const e = div('tg', lf, 'span'); e.textContent = t; e.style.cssText = `left:${u(x)};top:${u(y)}`; return e; });
  art.appendChild(pic); art._pic = pic;
  const P = pic._p = { cam, gl, lf, pieces, wires, tags, name, played: false };
  // one request each: the object, and the sheet with the lifted pieces
  ob.src = `${base}-obj.webp`; li.src = `${base}-lift.webp`;
  P.ok = Promise.all([ob.decode(), li.decode()]).then(() => { pieces.forEach((e) => { e.style.backgroundImage = `url("${li.src}")`; }); art.classList.add('is-parts'); }, () => {
    pic.remove(); art._pic = null;   // a part is missing: the whole still
    img.addEventListener('load', () => img.classList.add('is-in'), { once: true });
    if (img.dataset.src) { img.src = (small && img.dataset.srcS) || img.dataset.src; img.dataset.was = img.dataset.src; img.removeAttribute('data-src'); }
  });
}
function play(art, delay = 0) {
  const P = art && art._pic && art._pic._p;
  if (!P || P.played) return;
  P.played = true;
  const t0 = performance.now(), my = P.run = {};
  P.ok.then(() => {
    if (P.run !== my || !art._pic) return;
    const d = Math.max(0, delay - (performance.now() - t0)), pic = art._pic, B = 'backwards', n = P.pieces.length;
    pic.classList.remove('pre');
    P.cam.animate([{ transform: 'perspective(900px) rotateX(13deg) scale(1.1)' }, { transform: 'perspective(900px) rotateX(0deg) scale(1)' }], { duration: 950, delay: d, easing: OUT, fill: B });
    const gap = n > 1 ? Math.min(120, 420 / n) : 0;
    P.pieces.forEach((e, i) => {
      const chip = P.name.startsWith('tool-scorecard') && i > 2;   // the three fixes come out of the dial
      e.animate([{ opacity: 0, transform: chip ? 'translate(-14%,0) scale(.94)' : 'translate(-3%,16%) scale(.9)' }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }], { duration: 640, delay: d + 300 + i * gap, easing: 'cubic-bezier(.2,1.3,.35,1)', fill: B });
    });
    P.gl.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 1200, delay: d + 340, easing: 'ease-out' });
    let end = 0;
    P.wires.forEach((w, i) => {
      let t = d + 640 + i * 150;
      w.d.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(0)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 200, delay: t, easing: 'cubic-bezier(.2,1.6,.4,1)', fill: B });
      const all = w.segs.reduce((s, q) => s + q.L, 0); t += 90;
      w.segs.forEach((q) => { const k = 300 * q.L / all; q.e.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: k, delay: t, easing: 'linear', fill: B }); t += k; });
      if (P.tags[i]) land(P.tags[i], t - 60);
      end = t;
    });
    P.tags.slice(P.wires.length).forEach((e) => land(e, end));
  });
  function land(e, t) { e.animate([{ opacity: 0, transform: 'translateY(45%)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: t, easing: OUT, fill: 'backwards' }); }
}
const reset = (art) => { const P = art._pic && art._pic._p; if (P) { P.played = false; P.run = null; art._pic.classList.add('pre'); } };

// ---------- figures ----------
// Digits roll up like an odometer, once; then the plain figure stands there again.
function spin(el, dur = 900, delay = 0) {
  if (calm || el._spun) return;
  el._spun = true;
  const txt = el.dataset.to || el.textContent, cols = [];
  el.textContent = '';
  for (const c of txt) {
    if (!/\d/.test(c)) { el.appendChild(document.createTextNode(c)); continue; }
    const w = div('od', el, 'span'), g = div('od__g', w, 'span'), k = div('od__c', w, 'span'); g.textContent = c;
    const n = +c + 10 * (cols.length % 2), list = []; for (let v = 0; v <= n; v++) list.push(v % 10);
    k.textContent = list.join('\n'); cols.push([k, n]);
  }
  const done = cols.map(([k, n], i) => (n ? k.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-100 * n / (n + 1)}%)` }], { duration: dur + i * 90, delay, easing: 'cubic-bezier(.12,.75,.2,1)', fill: 'both' }).finished : 0));
  const tidy = () => { if (el.querySelector('.od')) el.textContent = el.dataset.to || txt; };
  Promise.all(done).then(tidy, tidy);
}
// The pay switch: each digit turns over, old one down, new one in.
window.__knFlip = (el, prev, to) => {
  el._spun = true; el.textContent = to;
  if (calm || !el.offsetParent) return;
  el.textContent = '';
  const cells = (t, host) => t.split('').map((c) => { const s = div('fl', host, 'span'); s.textContent = c; return s; });
  const now = cells(to, el), old = div('fl__o', el, 'span'), was = cells(prev || '', old);
  was.forEach((e, i) => e.animate([{ transform: 'perspective(400px) rotateX(0deg)', opacity: 1 }, { transform: 'perspective(400px) rotateX(-90deg)', opacity: 0 }], { duration: 150, delay: i * 45, easing: 'ease-in', fill: 'both' }));
  const a = now.map((e, i) => e.animate([{ transform: 'perspective(400px) rotateX(90deg)', opacity: 0 }, { transform: 'perspective(400px) rotateX(0deg)', opacity: 1 }], { duration: 260, delay: 140 + i * 45, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'both' }).finished);
  const mine = el._flip = {};
  Promise.all(a).then(() => { if (el._flip === mine) el.textContent = to; }, () => {});
};

// ---------- the orange marker ----------
const mk = div('mk', document.body, 'div'), mx = div('mk__x', mk, 'div'), dot = div('mk__d', mx), line = div('mk__l', mk);
mk.setAttribute('aria-hidden', 'true');
const pos = { x: null, y: 0 };
let mkRun = null;
// where the marker goes and how the headline breaks, measured one step ahead (js/home.js ahead)
let known = new WeakMap();
const HEADS = '.hh, .end__h2 .l, .er__h > .js-snap:not(.fig)';
const lines = (f) => $$(HEADS, f).map((h) => (h._w || []).map((w) => w.parentNode.offsetTop));
export function measure(f, k) { if (!calm && !known.has(f)) known.set(f, { t: target(f, k), l: lines(f) }); }
export function forget() { known = new WeakMap(); }
function target(f, k) {
  const m = known.get(f); if (m) return m.t;
  const sc = $('.scene', f), o = sc.getBoundingClientRect(), z = o.width / (sc.offsetWidth || 1) || 1;
  let e = null, over = true;
  if (k === 'plans') e = $('.deck .bx', f);
  else if (k === 'earn') e = $('.foot .btn', f);
  else if (k === 'end') e = $('.end__btns .btn', f);
  else { e = $('.hx em, .hh em', f); over = false; }
  if (!e) return null;
  const mask = e.querySelector('.w'), fs = parseFloat(getComputedStyle(e).fontSize), pad = mask ? 0.14 * fs : 0;   // the mask is a little wider than its words
  let r, y;
  if (mask || over) r = (mask || e).getBoundingClientRect();
  else { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect(); }   // the words, not the block they stand in
  if (over) y = r.top - 6;
  else {
    const p = document.createElement('i'); p.style.cssText = 'display:inline-block;width:0;height:0';
    ($('.wi', e) || e).appendChild(p); y = p.getBoundingClientRect().bottom + fs * 0.22; p.remove();
    y -= new DOMMatrix(getComputedStyle($('.wi', e) || e.parentNode).transform).f;   // where it will rest, also while it still rises
  }
  return { x: (r.left - o.left + pad) / z, y: (y - o.top) / z, w: (r.width - 2 * pad) / z };
}
function place(t) { pos.x = t.x; pos.y = t.y; mx.style.transform = `translateX(${t.x}px)`; dot.style.transform = `translateY(${t.y}px)`; line.style.transform = `translate(${t.x}px,${t.y}px)`; line.style.width = `${t.w}px`; }
function mark(f, k, o, dur) {
  const t = target(f, k);
  if (!t) return;
  let from = { x: pos.x, y: pos.y };
  if (from.x === null && o.nav) { const r = o.nav.getBoundingClientRect(); from = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  if (mkRun) mkRun.forEach((a) => a.cancel());
  place(t); mk.classList.add('is-up');
  if (calm) { mkRun = [mk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 })]; return; }
  mkRun = [
    mx.animate([{ transform: `translateX(${from.x}px)` }, { transform: `translateX(${t.x}px)` }], { duration: dur, easing: 'cubic-bezier(.55,0,.2,1)', fill: 'backwards' }),
    dot.animate([{ transform: `translateY(${from.y}px)` }, { transform: `translateY(${t.y}px)` }], { duration: dur, easing: 'cubic-bezier(.2,.1,.1,1)', fill: 'backwards' }),
    line.animate([{ transform: `translate(${t.x}px,${t.y}px) scaleX(0)` }, { transform: `translate(${t.x}px,${t.y}px) scaleX(1)` }], { duration: 380, delay: dur - 60, easing: OUT, fill: 'backwards' }),
  ];
}

// ---------- a scene arrives ----------
const ROWS = '.tri > *, .tl__c > *, .rws > *, .stp > *, .swp > *, .scene--end .doors > li, .how > li';
// The first frame of a change only moves the scenes. Figures and pictures join in the next two frames, while the new
// scene is still outside the screen, so no single frame has to carry everything.
let turnNo = 0;
export function arrive(f, k, o) {
  const no = ++turnNo, t0 = performance.now();
  const soon = (n, fn) => { if (!o.delay) return fn(0); requestAnimationFrame(() => { if (no !== turnNo) return; if (n > 1) soon(n - 1, fn); else fn(performance.now() - t0); }); };
  calm = o.calm; small = o.small;
  const L = calm ? null : known.has(f) ? known.get(f).l : lines(f);
  mark(f, k, o, 640);
  if (calm) return;
  // headlines: line by line, the italic last
  $$(HEADS, f).forEach((h, hi) => {
    if (!h._w) return;
    let ln = -1, top = null;
    h._w.map((w, i) => [w, L[hi][i]]).forEach(([w, y]) => {
      const em = w.parentNode.classList.contains('w--em');
      if (top === null || Math.abs(y - top) > 8) { ln++; top = y; }
      w.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 560, delay: 70 + (ln + hi) * 70 + (em ? 110 : 0), easing: OUT, fill: 'backwards' });
    });
  });
  const up = (e, d) => e.animate([{ transform: 'translateY(34px)' }, { transform: 'none' }], { duration: 620, delay: d, easing: OUT, fill: 'backwards' });
  if (small) $$('.deck', f).forEach((d) => d.animate([{ transform: 'translateX(56px)' }, { transform: 'none' }], { duration: 680, delay: 60, easing: OUT, fill: 'backwards' }));
  else $$(ROWS, f).forEach((e, i) => up(e, 40 + i * 45));
  const deck = small && $('.deck', f);
  const c = deck && deck._card && deck._card();
  soon(1, (late) => {
    if (c) figures(c, Math.max(0, 60 - late));
    if (small) $$('.js-roll', f).forEach((e) => { if (!e.closest('.deck')) spin(e, 1000, Math.max(0, 160 - late)); });
    else $$('.js-roll, .pb__n b', f).forEach((e, i) => spin(e, 900, Math.max(0, 160 + i * 30 - late)));
  });
  soon(2, (late) => {
    if (c) play($('.art', c), Math.max(0, o.delay * 0.8 - late));
    else if (!small) $$('.art', f).forEach((a, i) => play(a, Math.max(0, o.delay * 0.8 + i * 130 - late)));
  });
  if (k === 'software' && !small) {   // the line of the journey draws itself from step to step
    const l = $('.stp', f); l.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1100, delay: o.delay * 0.8, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards', pseudoElement: '::before' });
  }
  if (k === 'trade' && small) { const im = $('.tw__s img.is-on', f); if (im) pan(im, 1500); }
  if (k === 'end') {   // the button answers, once
    const b = $('.end__btns .btn', f), g = $('.pulse', b) || div('pulse', b);
    g.animate([{ opacity: 0, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.02)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.07)' }], { duration: 1500, delay: 680, easing: 'ease-out' });
  }
}
const figures = (c, d) => $$('.js-roll, .pb__n b', c).forEach((e) => spin(e, 800, d));
// a card comes to the front of a deck (phones)
export function card(c, delay = 60) {
  if (calm || !c) return;
  figures(c, 60);
  play($('.art', c), delay);
}
export function rest(f) { if (!calm) $$('.art', f).forEach(reset); }   // left: next time the picture plays again
export function first(f, o) { calm = o.calm; small = o.small; mark(f, 'hero', o, 700); }
export function settle(f, k, o) { calm = o.calm; small = o.small; const t = target(f, k); if (t) { if (mkRun) mkRun.forEach((a) => a.cancel()); place(t); mk.classList.add('is-up'); } }
export function still(f) { $$('.art', f).forEach((a) => { const P = a._pic && a._pic._p; if (P) { P.played = true; a._pic.classList.remove('pre'); } }); }
export function clear(f) { $$('.art', f).forEach((a) => { if (a._pic) { a._pic.remove(); a._pic = null; a.classList.remove('is-parts'); } }); }

// ---------- the trade samples ----------
export function swap(was, im, dir, done) {
  if (panRun) { panRun.cancel(); panRun = null; }
  if (calm) { im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }).finished.then(done, done); return; }
  const o = { duration: 480, easing: 'cubic-bezier(.5,.02,.16,1)', fill: 'backwards' };
  was.animate([{ transform: 'none' }, { transform: `translateX(${-100 * dir}%)` }], { ...o, fill: 'both' }).finished.then((a) => { done(); a.cancel(); }, done);
  im.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: 'none' }], o);
}
export function name(el, text) {   // the name of the trade lands last
  el.textContent = text;
  if (!calm) el.animate([{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 420, easing: OUT, fill: 'backwards' });
}
// phones: the sample is a whole phone page, taller than its window; it is shown once from top to foot and back
let panRun = null;
export function pan(im, delay = 1100) {
  if (panRun) panRun.cancel();
  panRun = null;
  if (calm) return;
  const d = im.offsetHeight - im.parentNode.clientHeight;
  if (d < 12) return;
  panRun = im.animate([{ transform: 'none', easing: 'cubic-bezier(.45,0,.3,1)' }, { transform: `translateY(${-d}px)`, offset: 0.42 }, { transform: `translateY(${-d}px)`, offset: 0.66, easing: 'cubic-bezier(.45,0,.3,1)' }, { transform: 'none' }], { duration: 6800, delay });
}
