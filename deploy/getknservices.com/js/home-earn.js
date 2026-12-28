// home-earn.js - the earn scene of the home page (28 Dec 2026): twelve payout notices land one after another while the big
// figure climbs month by month, and the dial (clients, introduce or close) works both out again.
// The sums follow the calculator on partners.html (js/partners.js, total): price x 12 x rate x clients, whole dollars, rounded
// down. A notice shows one month: price x rate x clients, to the cent, as in that page's monthly table.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const WORD = { 1: 'One client. ', 3: 'Three clients. ', 5: 'Five clients. ' };
const usd = (c) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function start(f, calm) {
  $('.ph__l', f).innerHTML = Array.from({ length: 12 }, (_, i) => `<li><i>KN</i><span>Month ${i + 1}</span><b></b></li>`).join('');   // a picture of a phone, hidden from readers: the amounts come from set()
  const price = +$('.er', f).dataset.price, sum = $('#er-sum'), fig = $('#er-fig'), rows = $$('.ph__l li', f), left = $('#er-p');
  let n = 1, r = 20, timers = [], anims = [];
  const words = $('#er-n').querySelector('.wi') ? null : $('#er-n');   // the headline may already stand in masks (home-fx.js)
  const total = (m = 12) => Math.floor(price * m * r * n / 100);
  const at = (m) => { sum.textContent = total(m).toLocaleString('en-US'); left.textContent = `${m} of 12`; };
  const stop = () => { timers.forEach(clearTimeout); anims.forEach((a) => a.cancel()); timers = []; anims = []; };
  // m0: the month the count starts from; gap: time between two notices
  function land(delay, gap, far) {
    stop();
    if (calm) { at(12); return; }
    at(far ? 0 : 1);
    rows.forEach((e, i) => {
      const d = delay + i * gap;
      anims.push(e.animate(far ? [{ opacity: 0, transform: 'translate(34%,-120%) rotate(7deg) scale(1.25)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 0.25, transform: 'translateX(9%)' }, { opacity: 1, transform: 'none' }], { duration: far ? 460 : 240, delay: d, easing: 'cubic-bezier(.16,.84,.28,1)', fill: 'backwards' }));
      timers.push(setTimeout(at, d + (far ? 230 : 60), i + 1));
    });
  }
  function set() {
    $$('.dial button', f).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n ? +b.dataset.n === n : +b.dataset.r === r)));
    const month = usd(price * r * n), name = $('#er-n'), sell = r === 20, one = n === 1;
    rows.forEach((e) => { e.lastChild.textContent = `$${month}`; });
    if (words) words.textContent = WORD[n];
    else { const w = name.querySelectorAll('.wi'), t = WORD[n].trim().split(' '); w[0].textContent = t[0]; w[1].textContent = t[1]; }
    $('#er-q').textContent = `${one ? 'A' : WORD[n].split(' ')[0]} Full social media client${one ? '' : 's'} you ${sell ? 'sell' : 'introduce'}, if they ${one ? '' : 'all '}stay the year.`;
    $('#er-s1').textContent = sell ? (one ? 'You close the sale.' : 'You close the sales.') : 'You introduce them.';
    fig.setAttribute('aria-label', `$${total().toLocaleString('en-US')}`);
    fig.classList.toggle('is-long', total() > 9999);
    land(0, 42, false);
    $('#er-live').textContent = `$${total().toLocaleString('en-US')} in your first year.`;
  }
  $$('.dial button', f).forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.n ? +b.dataset.n : 0, q = b.dataset.r ? +b.dataset.r : 0;
    if ((k && k === n) || (q && q === r)) return;
    if (k) n = k; else r = q;
    set();
  }));
  rows.forEach((e) => { e.lastChild.textContent = `$${usd(price * r * n)}`; });
  left.textContent = '12 of 12';
  return { play: (delay) => land(delay, 125, true), stop() { stop(); at(12); } };
}
