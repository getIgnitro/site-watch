// home-desk.js - the home page from 701 px up, loaded after the first screen stands (28 Dec 2026): the film wall behind the
// scenes (js/stage.js, shared with samples.html, unchanged), the reel wall, the cursor, the logo build, and depth: the active
// picture tilts to the pointer and its lifted piece moves a little further than the object under it.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const LOGO = 'assets/logo/kn-build-mark.json';

export function start(o) {
  const tick = new Set();
  let raf = 0, last = 0;
  const loop = (t) => { const dt = Math.min(50, t - last); last = t; tick.forEach((f) => f(dt)); raf = tick.size ? requestAnimationFrame(loop) : 0; };
  const run = (f) => { tick.add(f); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const stop = (f) => tick.delete(f);

  if (o.fine) cursor(run, stop, o.rm);
  if (o.fine && !o.calm) { depth(run, stop, o); lean(); }
  if (!o.calm) logo();
  const wall = o.calm ? null : film(o);
  const reels = feed(o, run, stop);

  return {
    near(k) { if (k === 'social') reels.load(); },
    leave(k) { if (k === 'social') reels.set(false); if (wall) wall.leave(k); },
    arrive() {},
    landed(k) { reels.set(k === 'social'); if (wall) wall.landed(k); },
    measure() { reels.measure(); },
  };
}

// ---------- the film behind the dark scenes. A scene's own still covers it during a change and until the film runs ----------
function film(o) {
  let stage = null, gate = null, want = 'hero';
  const defs = o.defs().filter((d) => !d.phone), pos = (k) => Math.max(0, defs.findIndex((d) => d.k === k));
  const show = (k) => { if (!stage) return; stage.setScenePosition(pos(k)); requestAnimationFrame(() => requestAnimationFrame(() => { if (want === k) o.frame(k).classList.add('is-film'); })); };
  (async () => {
    try {
      const m = await import('./stage.js?v=1007');
      const scenes = defs.map((d) => (d.film ? { id: d.k, video: `assets/scenes/${d.film}-home.mp4`, poster: `assets/scenes/${d.film}-ground.webp`, color: '#0B0B0C', dim: d.dim } : { id: d.k, color: d.color, dim: 0 }));
      const st = await m.createStage($('#stage'), { scenes, logo: LOGO, ink: '#0B0B0C', peri: '#9CBEFE', signal: '#EB7E3B', reducedMotion: false, dprCap: window.innerWidth < 1100 ? 1.5 : 2, idleSkip: !o.fine });
      if (!st) return;
      const r = $('.logo--paper').getBoundingClientRect();
      await st.playIntro({ logoTargetRect: new DOMRect(r.left, r.top, r.width || 64, r.height || 30), skip: true });
      stage = st; $('#stage').classList.add('is-live'); stage.setLensEnabled(false); show(want);
      if (o.fine) {
        const { createLensGate } = await import('./ui/lens.js?v=2');
        const g = createLensGate(stage, $('#layer'), { hero: ['.fx', '.doors'] });
        gate = setInterval(() => g(want === 'hero' && o.at() === 'hero' ? 'hero' : null), 60);
      }
    } catch (e) { console.warn('the film wall did not start; the stills stay', e); }
  })();
  return {
    leave() { if (stage) stage.setLensEnabled(false); },
    landed(k) { $$('.fr.is-film').forEach((f) => { if (f.dataset.k !== k) f.classList.remove('is-film'); }); want = k; show(k); },
  };
}

// ---------- the reel wall (social media) ----------
function feed(o, run, stop) {
  const box = $('.feed'), tracks = [], vids = [];
  let built = false, on = false, timer = 0;
  function load() {
    if (built || !box || box.offsetParent === null) return;
    built = true;
    box.dataset.cols.split('|').forEach((list, ci) => {
      const col = document.createElement('div'), tr = document.createElement('div'); col.className = 'feed__col'; tr.className = 'feed__track';
      const l = list.split(',');
      [...l, ...l].forEach((n) => {
        const r = document.createElement('div'), v = document.createElement('video'); r.className = 'reel';
        v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.tabIndex = -1; v.poster = `assets/reels/reel-${n}.jpg`; v.dataset.src = `assets/reels/h/reel-${n}.mp4`;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('disablepictureinpicture', '');
        r.appendChild(v); tr.appendChild(r); vids.push(v);
      });
      col.appendChild(tr); box.appendChild(col);
      tracks.push({ el: tr, dir: ci % 2 ? 1 : -1, pos: ci % 2 ? -1e5 : 0, loop: 0 });
    });
    measure();
  }
  function measure() { tracks.forEach((t) => { const k = t.el.children; t.loop = k.length ? k[k.length / 2].offsetTop - k[0].offsetTop : 0; }); }
  const drift = (dt) => tracks.forEach((t) => { if (!t.loop) return; t.pos += t.dir * 0.03 * dt; t.el.style.transform = `translate3d(0,${(((t.pos % t.loop) - t.loop) % t.loop).toFixed(2)}px,0)`; });
  // films start one at a time, only those on screen, and not before the scene stands
  function sync() {
    if (!on) return;
    const H = innerHeight, seen = vids.map((v) => { const r = v.getBoundingClientRect(); return r.bottom > 0 && r.top < H; });
    vids.forEach((v, i) => { if (!seen[i] && !v.paused) v.pause(); });
    const next = vids.find((v, i) => seen[i] && v.paused);
    if (next) { if (!next.src) next.src = next.dataset.src; const p = next.play(); if (p) p.catch(() => {}); }
    timer = setTimeout(sync, next ? 220 : 700);
  }
  return {
    load, measure,
    set(b) {
      if (b) load();
      if (b === on || !built) return;
      on = b; clearTimeout(timer);
      if (b && !o.calm) { run(drift); timer = setTimeout(sync, 1500); } else { stop(drift); vids.forEach((v) => { if (!v.paused) v.pause(); }); }
    },
  };
}

// ---------- the cursor: a small orange square, a labelled block over buttons ----------
function cursor(run, stop, rm) {
  const c = $('.cursor'), label = $('.cursor__label'), p = { x: 0, y: 0 }, q = { x: 0, y: 0 };
  let seen = false;
  const move = () => { const k = rm ? 1 : 0.28; q.x += (p.x - q.x) * k; q.y += (p.y - q.y) * k; c.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`; if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 0.2) stop(move); };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    p.x = e.clientX; p.y = e.clientY;
    if (!seen) { seen = true; q.x = p.x; q.y = p.y; document.documentElement.classList.add('has-cursor'); c.style.opacity = 1; }
    run(move);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { seen = false; c.style.opacity = 0; });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('[data-cursor]');
    if (!t || t.classList.contains('wa')) return;
    label.textContent = t.dataset.cursor; c.classList.add('is-big');
  });
  document.addEventListener('pointerout', (e) => {
    const t = e.target.closest && e.target.closest('[data-cursor]');
    if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) c.classList.remove('is-big');
  });
}

// ---------- depth: 6 degrees at most ----------
function depth(run, stop, o) {
  let card = null, r = null;
  const to = { x: 0, y: 0, k: 0 }, at = { x: 0, y: 0, k: 0 };
  let P = null;
  const step = () => {
    ['x', 'y', 'k'].forEach((n) => { at[n] += (to[n] - at[n]) * 0.12; });
    if (P) {
      P.cam.style.transform = `perspective(900px) rotateX(${(-at.y * 6).toFixed(2)}deg) rotateY(${(at.x * 6).toFixed(2)}deg) scale(${(1 + at.k * 0.07).toFixed(4)})`;
      P.lf.style.transform = `translate3d(${(at.x * 7).toFixed(2)}px,${(at.y * 6 - at.k * 3).toFixed(2)}px,0)`;
    }
    if (!card && at.k < 0.004) { if (P) { P.cam.style.transform = P.lf.style.transform = ''; P = null; } stop(step); }
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest && e.target.closest('.pb, .tc');
    if (c !== card) {
      card = c; r = c && c.getBoundingClientRect();
      const pic = c && $('.pic', c);
      if (pic && P !== pic._p) { if (P) P.cam.style.transform = P.lf.style.transform = ''; P = pic._p; at.x = at.y = at.k = 0; }
      if (!pic) card = null;
    }
    if (card) { to.x = (e.clientX - r.left) / r.width * 2 - 1; to.y = (e.clientY - r.top) / r.height * 2 - 1; to.k = 1; } else to.x = to.y = to.k = 0;
    if (P) run(step);
  }, { passive: true });
}
// buttons lean a few pixels toward the pointer
function lean() {
  let b = null;
  document.addEventListener('pointermove', (e) => {
    const t = e.pointerType === 'mouse' && e.target.closest ? e.target.closest('.btn') : null;
    if (b && b !== t) { b.style.translate = ''; b = null; }
    if (!t) return;
    b = t; const r = t.getBoundingClientRect();
    t.style.translate = `${((e.clientX - r.left - r.width / 2) / r.width * 8).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) / r.height * 6).toFixed(1)}px`;
  }, { passive: true });
}

// ---------- the logo builds itself in its own place, about 0.9 s, on the first visit only; it covers nothing ----------
async function logo() {
  try { if (localStorage.getItem('knIntro')) return; localStorage.setItem('knIntro', '1'); } catch (e) { return; }
  const img = $('.logo--paper'), J = await fetch(LOGO).then((r) => r.json()).catch(() => null), NS = 'http://www.w3.org/2000/svg';
  if (!J || document.documentElement.dataset.at !== 'hero') return;
  const mk = (n, a, p) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (p) p.appendChild(e); return e; };
  const s = mk('svg', { viewBox: J.viewBox.join(' '), 'aria-hidden': 'true', class: 'lgb' }), all = [];
  const g = mk('linearGradient', { id: 'lgb', gradientUnits: 'userSpaceOnUse', x1: J.k.fill.x1, x2: J.k.fill.x2, y1: 0, y2: 0 }, mk('defs', {}, s));
  J.k.fill.stops.forEach(([f, c]) => mk('stop', { offset: f, 'stop-color': c }, g));
  J.k.polygons.forEach((p, i) => all.push(mk('polygon', { points: p.map((q) => q.join(',')).join(' '), fill: 'url(#lgb)' }, s).animate([{ opacity: 0, transform: `translate(${[-500, 0, 0][i]}px,${[0, -420, 420][i]}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 60, easing: 'cubic-bezier(.16,.84,.28,1)', fill: 'both' }).finished));
  const bl = J.n.blocks.slice().sort((a, b) => a.order - b.order);
  bl.forEach((b, i) => {
    const e = mk('rect', { x: b.x, y: b.y, width: b.s, height: b.s, rx: b.r, fill: b.fill }, s), a = i * 2.4;
    all.push(e.animate([{ opacity: 0, transform: `translate(${(700 + 500 * Math.sin(a)).toFixed(0)}px,${(260 * Math.cos(a * 1.7)).toFixed(0)}px)` }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 60 + i / bl.length * 380, easing: 'cubic-bezier(.16,.84,.28,1)', fill: 'both' }).finished);
  });
  img.after(s); img.style.visibility = 'hidden';
  const end = () => { img.style.visibility = ''; s.remove(); };
  Promise.all(all).then(end, end);
}
