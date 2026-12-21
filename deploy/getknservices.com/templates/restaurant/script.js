// script.js: the interactive parts of the Fernhill Pizza & Grill template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
// opening hours per weekday (0 = Sunday), minutes after midnight
const HOURS = [[720, 1200], [660, 1260], [660, 1260], [660, 1260], [660, 1260], [660, 1320], [660, 1320]];
const clock = (m) => { const h = Math.floor(m / 60); return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; };

function initRestaurant(fin, { rm } = {}) {
  const sc = $('.scene--restaurant', fin);
  if (!sc) return;
  const gsap = window.gsap;
  const wipe = (el, text) => {
    el.textContent = text;
    if (gsap && !rm) gsap.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power2.out', overwrite: true });
  };
  // roving radio group: click, arrows, Home and End; the checked one is the only tab stop
  const radios = (group, onPick) => {
    const items = $$('[role="radio"]', group);
    const pick = (b, focus) => {
      items.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      if (focus) b.focus();
      onPick(b);
    };
    group.addEventListener('click', (e) => { const b = e.target.closest('[role="radio"]'); if (b) pick(b, false); });
    group.addEventListener('keydown', (e) => {
      const i = items.indexOf(document.activeElement);
      if (i < 0) return;
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
      if (n == null) return;
      e.preventDefault();
      pick(items[(n + items.length) % items.length], true);
    });
  };

  // the sample's links go nowhere (and must not jump the scroll site to the top)
  sc.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) e.preventDefault(); });

  // ---------- menu tabs ----------
  const tabs = $$('.rs-tab', sc);
  const show = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      $(`#${x.getAttribute('aria-controls')}`, sc).hidden = !on;
    });
    if (focus) t.focus();
  };
  $('.rs-tabs', sc).addEventListener('click', (e) => { const t = e.target.closest('.rs-tab'); if (t) show(t, false); });
  $('.rs-tabs', sc).addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    show(tabs[(n + tabs.length) % tabs.length], true);
  });

  // ---------- catering and parties ----------
  const cat = $('.rs-cat', sc), cst = $('.rs-cst', cat), cstT = $('.rs-cst__t', cst);
  const sel = () => ({ day: $('.rs-days .is-on', cat).dataset.v, size: $('.rs-sizes .is-on', cat).dataset.v });
  const pending = () => { const s = sel(); cst.dataset.state = 'pending'; cstT.textContent = `${s.day} for ${s.size} guests.`; };
  radios($('.rs-days', cat), pending);
  radios($('.rs-sizes', cat), pending);
  $('.rs-go', cat).addEventListener('click', () => {
    const s = sel();
    cst.dataset.state = 'done';
    wipe(cstT, `Requested. ${s.day} for ${s.size}. We call you back today.`);
  });

  // ---------- questions ----------
  const ask = $('.rs-ask', sc), ans = $('.rs-ans', ask);
  ask.addEventListener('click', (e) => {
    const q = e.target.closest('.rs-q');
    if (!q) return;
    const open = q.getAttribute('aria-expanded') !== 'true';
    $$('.rs-q', ask).forEach((x) => x.setAttribute('aria-expanded', x === q && open ? 'true' : 'false'));
    ans.textContent = open ? q.dataset.a : '';
  });

  // ---------- open now, visitor's clock ----------
  const st = $('.rs-status', sc), hrs = $('.rs-hrs', sc);
  function tick(day, now) {
    const d = new Date();
    if (day == null) day = d.getDay();
    if (now == null) now = d.getHours() * 60 + d.getMinutes();
    const h = HOURS[day];
    const on = now >= h[0] && now < h[1];
    st.dataset.open = on ? '1' : '0';
    $('.rs-status__t', st).textContent = on ? 'Open now' : 'Closed now';
    hrs.textContent = `Today ${clock(h[0])} to ${clock(h[1])}`;
  }
  tick();
  let pin = null;   // set by the test hook at(): the pinned clock survives the 20 s re-tick
  setInterval(() => (pin ? tick(pin[0], pin[1]) : tick()), 20000);

  // test hook: render the clock-driven parts for a weekday (0 = Sunday) and a time (minutes after midnight)
}
