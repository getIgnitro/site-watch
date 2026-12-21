// script.js: the interactive parts of the Brookstead Family Medicine template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function initMedical(fin, { rm } = {}) {
  const sc = $('.scene--medical', fin);
  if (!sc) return;

  // the sample's links go nowhere (and must not jump the page to the top)
  sc.addEventListener('click', (e) => { const a = e.target.closest('a[href="#"]'); if (a) e.preventDefault(); });

  // ---------- the switch ----------
  const opts = $$('.md-sw__o', sc);
  const panes = $$('.md-pane', sc);
  const show = (who, focus) => {
    if (!opts.some((o) => o.dataset.who === who)) return;
    const was = sc.dataset.who;
    sc.dataset.who = who;
    opts.forEach((o) => {
      const on = o.dataset.who === who;
      o.setAttribute('aria-checked', on ? 'true' : 'false');
      o.tabIndex = on ? 0 : -1;
      if (on && focus) o.focus();
    });
    panes.forEach((p) => {
      const on = p.dataset.pane === who;
      p.hidden = !on;
      p.classList.toggle('is-in', on && was !== who && !rm);
    });
  };
  opts.forEach((o) => o.addEventListener('click', () => show(o.dataset.who, true)));
  $('.md-sw', sc).addEventListener('keydown', (e) => {
    const i = opts.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(opts[i].dataset.who, true); return; }
    if (n == null) return;
    e.preventDefault();
    show(opts[(n + opts.length) % opts.length].dataset.who, true);
  });
  show(sc.dataset.who || 'new', false);

  // ---------- ask us to call you (sends nothing: sample) ----------
  const form = $('#md-cb', sc), st = $('.md-cb__st', form);
  const say = (state, text) => { st.dataset.state = state; st.textContent = text; };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim(), phone = form.elements.phone.value.trim();
    if (!name || !phone) { say('err', 'Add your name and a phone number.'); (name ? form.elements.phone : form.elements.name).focus(); return; }
    say('done', 'Thank you. We will call you back.');
  });
  form.addEventListener('input', () => { if (st.dataset.state === 'err') say('idle', ''); });

  // test hook
}
