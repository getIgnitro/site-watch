// script.js: the interactive parts of the Pemberly Heating & Air template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const SEASONS = {
  heat: {
    l1: 'Heat out?', tab: 'heat', problem: 'No heat',
    k: 'Winter offer', t: 'Furnace tune-up', d: 'Book by February 28.',
  },
  cool: {
    l1: 'AC out?', tab: 'cool', problem: 'No cooling',
    k: 'Spring offer', t: 'AC tune-up', d: 'Book by May 31.',
  },
};

function initHvac(fin, { rm } = {}) {
  const sc = $('.scene--hvac', fin);
  if (!sc) return;
  const gsap = window.gsap;
  const wipe = (el, text) => {
    if (el.textContent === text) return;
    el.textContent = text;
    if (gsap && !rm) gsap.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power2.out', overwrite: true });
  };

  // the sample's links go nowhere (and must not jump the scroll site to the top); Request service and Book a tune-up
  // move focus to the form, and on the phone scroll to it
  sc.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const h = a.getAttribute('href');
    if (h === '#hv-req') {
      const f = $('#hv-req', sc);
      if (innerWidth <= 900) f.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' });
      $('.hv-in', f).focus({ preventScroll: true });
    } else if (h === '#hv-svc' && innerWidth <= 900) $('#hv-svc', sc).scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' });
  });
  const foot = $('.hv-foot', fin);
  if (foot) foot.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) e.preventDefault(); });

  // ---------- services tabs ----------
  const tabs = $$('.hv-tab', sc);
  const tab = (t, focus) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls'), sc).hidden = !on;
    });
    if (focus) t.focus();
  };
  $('.hv-tabs', sc).addEventListener('click', (e) => { const t = e.target.closest('.hv-tab'); if (t) tab(t, false); });
  $('.hv-tabs', sc).addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    tab(tabs[(n + tabs.length) % tabs.length], true);
  });

  // ---------- season switch ----------
  const opts = $$('.hv-sw__o', sc);
  const imgs = { heat: $('.hv-img--heat', sc), cool: $('.hv-img--cool', sc) };
  const what = $('select[name="what"]', sc);
  const season = (k, focus) => {
    const s = SEASONS[k];
    opts.forEach((o) => { const on = o.dataset.s === k; o.classList.toggle('is-on', on); o.setAttribute('aria-checked', on ? 'true' : 'false'); o.tabIndex = on ? 0 : -1; if (on && focus) o.focus(); });
    sc.dataset.season = k;
    Object.entries(imgs).forEach(([n, im]) => { if (n === k) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); });
    wipe($('#hv-l1', sc), s.l1);
    $('#hv-offer-k', sc).textContent = s.k;
    $('#hv-offer-t', sc).textContent = s.t;
    $('#hv-offer-d', sc).textContent = s.d;
    tab($('#hv-tab-' + s.tab, sc), false);
    if (!form.dataset.touched) what.value = s.problem;
  };
  $('.hv-sw', sc).addEventListener('click', (e) => { const o = e.target.closest('.hv-sw__o'); if (o) season(o.dataset.s, false); });
  $('.hv-sw', sc).addEventListener('keydown', (e) => {
    const i = opts.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    season(opts[(n + opts.length) % opts.length].dataset.s, true);
  });

  // ---------- request service ----------
  const form = $('#hv-req', sc), st = $('.hv-st', form);
  what.addEventListener('change', () => { form.dataset.touched = '1'; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const phone = String(d.get('phone') || '').trim();
    if (!phone) {
      st.dataset.state = 'need';
      st.textContent = 'Add a phone number so we can call back.';
      $('input[name="phone"]', form).focus();
      return;
    }
    st.dataset.state = 'done';
    const day = String(d.get('day'));
    wipe(st, `Sent for ${/^(Today|Tomorrow)$/.test(day) ? day.toLowerCase() : day}. We call you back to set a time.`);
  });

  // test hook
}
