// script.js: the interactive parts of the Tolliver Remodeling template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const IMG = (id) => `https://images.unsplash.com/${id}?w=2400&q=80&auto=format`;
const PROJECTS = {
  kitchen: {
    src: IMG('photo-1682888813913-e13f18692019'),
    alt: 'A finished white kitchen with a long quartz island, shaker cabinets and a window over the sink',
    note: 'Millbrook. New cabinets, quartz counters and an island. 5 weeks.',
  },
  bath: {
    src: IMG('photo-1584622650111-993a426fbf0a'),
    alt: 'A finished bathroom with a glass walk-in shower, white wall tile and a double vanity',
    note: 'Eastfield. Walk-in shower and new tile. 2 weeks.',
  },
  addition: {
    src: IMG('photo-1773847469674-189153e5e32d'),
    alt: 'A finished family room addition with windows on three sides and a wood floor in daylight',
    note: 'Oak Hill. A 320 sq ft family room. 11 weeks.',
  },
};

function initContractor(fin, { rm } = {}) {
  const sc = $('.scene--contractor', fin);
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

  // the sample's links go nowhere (and must not jump the scroll site to the top); the phone's quote button scrolls to the board
  sc.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    if (a.getAttribute('href') === '#ct-quote' && innerWidth <= 900) $('#ct-quote', sc).scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' });
  });

  // ---------- projects ----------
  const img = $('#ct-img', sc), note = $('#ct-note', sc);
  const tabs = $$('.ct-tab', sc);
  // warm the other two photographs so a tab swap shows at once
  Object.values(PROJECTS).forEach((p) => { const i = new Image(); i.src = p.src; });
  const show = (t, focus) => {
    const k = t.id.replace('ct-tab-', '');
    tabs.forEach((x) => {
      const on = x === t;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
    });
    const p = PROJECTS[k];
    img.src = p.src; img.alt = p.alt; img.dataset.k = k;
    note.setAttribute('aria-labelledby', t.id);
    wipe(note, p.note);
    if (focus) t.focus();
  };
  $('.ct-tabs', sc).addEventListener('click', (e) => { const t = e.target.closest('.ct-tab'); if (t) show(t, false); });
  $('.ct-tabs', sc).addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    show(tabs[(n + tabs.length) % tabs.length], true);
  });

  // ---------- request a quote ----------
  const q = $('.ct-quote', sc), st = $('.ct-st', q), stT = $('.ct-st__t', st), add = $('.ct-add', q);
  const sel = () => ({ job: $('.ct-jobs .is-on', q).dataset.v, town: $('.ct-towns .is-on', q).dataset.v, when: $('.ct-when .is-on', q).dataset.v });
  const pending = () => { const s = sel(); st.dataset.state = 'pending'; stT.textContent = `${s.job} in ${s.town}, ${s.when}.`; };
  radios($('.ct-jobs', q), pending);
  radios($('.ct-towns', q), pending);
  radios($('.ct-when', q), pending);
  add.addEventListener('click', () => {
    const on = add.getAttribute('aria-pressed') !== 'true';
    add.setAttribute('aria-pressed', on ? 'true' : 'false');
    $('.ct-add__t', add).textContent = on ? '2 photos added' : 'Add photos';
  });
  $('.ct-go', q).addEventListener('click', () => {
    const s = sel();
    st.dataset.state = 'done';
    wipe(stT, `Sent. ${s.job} in ${s.town}. We call you within one business day.`);
  });

  // test hook
}
