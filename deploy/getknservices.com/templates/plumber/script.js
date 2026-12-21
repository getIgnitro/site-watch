// script.js: the interactive parts of the Kimble & Rowe Plumbing template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const JOBS = {
  hot:    { k: 'No hot water',   n: 'Water heater repair', p: '$165', d: 'Thermostat, element or gas valve, tested hot at the tap. A new heater, installed, from $1,450.' },
  drain:  { k: 'Blocked drain',  n: 'Drain cleaning',      p: '$149', d: 'We clear one drain with a cable machine, then run water to show it flows.' },
  leak:   { k: 'Leak',           n: 'Leak repair',         p: '$195', d: 'We find the leak, repair the pipe or fitting, and check the joints around it.' },
  toilet: { k: 'Running toilet', n: 'Toilet repair',       p: '$125', d: 'New flapper, fill valve or handle, and we stay until it stops running.' },
};
const DAY = { today: 'today', tomorrow: 'tomorrow', 'this week': 'this week' };

function initPlumber(fin, { rm } = {}) {
  const sc = $('.scene--plumber', fin);
  if (!sc) return;
  const gsap = window.gsap;
  const fade = (el) => { if (gsap && !rm) gsap.fromTo(el, { opacity: 0.25 }, { opacity: 1, duration: 0.28, ease: 'power2.out', overwrite: true }); };

  // roving radio group: click, arrows, Home and End; the checked one is the only tab stop
  const radios = (group, onPick) => {
    const items = $$('[role="radio"]', group);
    const pick = (b, focus) => {
      items.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      if (focus) b.focus();
      onPick(b, items.indexOf(b));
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
    return { pick, items };
  };

  // the sample's # links go nowhere (and must not jump the scroll site); tel: links dial as normal
  sc.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const id = a.getAttribute('href').slice(1);
    if (id && innerWidth <= 700) { const t = $('#' + id, sc); if (t) t.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' }); }
  });

  // ---------- what's wrong ----------
  const res = $('.pl-res', sc), k = $('#pl-res-k', sc), n = $('#pl-res-n', sc), p = $('#pl-res-p', sc), d = $('#pl-res-d', sc);
  const sel = $('#pl-problem', sc);
  const show = (key) => {
    const j = JOBS[key];
    if (!j) return;
    k.textContent = j.k; n.textContent = j.n; p.textContent = j.p; d.textContent = j.d;
    res.dataset.k = key;
    fade(res.querySelector('.pl-res__a')); fade(p);
  };
  const picker = radios($('.pl-opts', sc), (b) => { show(b.dataset.k); sel.value = b.dataset.k; pending(); });
  sel.addEventListener('change', () => {
    const b = picker.items.find((x) => x.dataset.k === sel.value);
    if (b) picker.pick(b, false); else pending();
  });

  // ---------- request service ----------
  const form = $('.pl-req', sc), st = $('.pl-st', form), stT = $('.pl-st__t', st);
  const days = radios($('.pl-days', form), () => pending());
  $('#pl-town', form).addEventListener('change', () => pending());
  const pending = () => { st.dataset.state = 'pending'; stT.textContent = 'The office calls you back to set a time.'; };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const what = sel.options[sel.selectedIndex].text;
    const day = DAY[$('.pl-day.is-on', form).dataset.v];
    const town = $('#pl-town', form).value;
    st.dataset.state = 'done';
    stT.textContent = `Sent. ${what} in ${town}, ${day}. The office calls you to set a time.`;
    fade(st);
  });

  // test hook
  void days;
}
