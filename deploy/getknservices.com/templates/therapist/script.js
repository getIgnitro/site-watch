// script.js: the interactive parts of the Penhallow Counseling template. Plain JavaScript, no libraries, no tracking.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function initTherapist(fin, { rm } = {}) {
  const sc = $('.scene--therapist', fin);
  if (!sc) return;

  // the sample's links go nowhere (and must not jump the page to the top)
  sc.addEventListener('click', (e) => { const a = e.target.closest('a[href="#"]'); if (a) e.preventDefault(); });

  // ---------- where we meet ----------
  const opts = $$('.tp-sw__o', sc);
  const panes = $$('.tp-pane', sc);
  const show = (where, focus) => {
    if (!opts.some((o) => o.dataset.where === where)) return;
    const was = sc.dataset.where;
    sc.dataset.where = where;
    opts.forEach((o) => {
      const on = o.dataset.where === where;
      o.setAttribute('aria-checked', on ? 'true' : 'false');
      o.tabIndex = on ? 0 : -1;
      if (on && focus) o.focus();
    });
    panes.forEach((p) => {
      const on = p.dataset.pane === where;
      p.hidden = !on;
      p.classList.toggle('is-in', on && was !== where && !rm);
    });
  };
  opts.forEach((o) => o.addEventListener('click', () => show(o.dataset.where, true)));
  $('.tp-sw', sc).addEventListener('keydown', (e) => {
    const i = opts.indexOf(document.activeElement);
    if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(opts[i].dataset.where, true); return; }
    if (n == null) return;
    e.preventDefault();
    show(opts[(n + opts.length) % opts.length].dataset.where, true);
  });
  show(sc.dataset.where || 'office', false);

  // ---------- prefer to write (sends nothing: sample) ----------
  const form = $('#tp-cf', sc), st = $('.tp-cf__st', form);
  const say = (state, text) => { st.dataset.state = state; st.textContent = text; };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim(), reach = form.elements.reach.value.trim();
    if (!name || !reach) { say('err', 'Add a name and a way to reach you.'); (name ? form.elements.reach : form.elements.name).focus(); return; }
    say('done', 'Thank you. I will be in touch soon.');
  });
  form.addEventListener('input', () => { if (st.dataset.state === 'err') say('idle', ''); });

  // test hook
}
