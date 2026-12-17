/* guide.js - the two calculators and the build-in on the landing pages and guides (17 Dec 2026).
   Everything the calculators show is also written in the page as text, so nothing is lost without this script. */
(function () {
  'use strict';
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var each = function (l, f) { Array.prototype.forEach.call(l, f); };
  function fill(r) { r.style.setProperty('--f', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
  function press(tabs, b) { each(tabs, function (t) { t.setAttribute('aria-pressed', t === b ? 'true' : 'false'); }); }

  /* what you have paid, month by month (pay-monthly-websites.html) */
  var a = document.querySelector('[data-calc="monthly"]');
  if (a) {
    var plans = { Launch: [99, 499], Business: [179, 899], Pro: [329, 1650], Store: [499, 2490] };
    var tabs = a.querySelectorAll('[data-plan]'), m = a.querySelector('#cx-m'), name = 'Launch';
    var q = function (k) { return a.querySelector('[data-o="' + k + '"]'); };
    var draw = function () {
      var n = +m.value, p = plans[name], paid = n * p[0], d = paid - p[1];
      fill(m);
      q('m').textContent = n + (n === 1 ? ' month' : ' months');
      q('k').textContent = name + ', after ' + n + (n === 1 ? ' paid month' : ' paid months');
      q('n').textContent = usd(paid);
      q('d').textContent = 'Paying once would have been ' + usd(p[1]) + '. So far, monthly has cost you ' + usd(Math.abs(d)) + (d < 0 ? ' less.' : ' more.');
      q('s').textContent = n < 12 ? 'Cancel here and there is nothing more to pay. The site comes down.' : 'The site and the domain are yours.';
    };
    each(tabs, function (b) { b.addEventListener('click', function () { name = b.getAttribute('data-plan'); press(tabs, b); draw(); }); });
    m.addEventListener('input', draw); draw();
  }

  /* your own time, priced (blog/wix-or-hire-a-web-designer.html) */
  var w = document.querySelector('[data-calc="diy"]');
  if (w) {
    var wt = w.querySelectorAll('[data-fee]'), fee = 29, label = 'Core';
    var h = w.querySelector('#cx-h'), u = w.querySelector('#cx-u'), v = w.querySelector('#cx-v');
    var o = function (k) { return w.querySelector('[data-o="' + k + '"]'); };
    var go = function () {
      each([h, u, v], fill);
      var sub = fee * 36 + 7 * 36, hrs = +h.value + u.value * 36, t = sub + hrs * v.value;
      o('h').textContent = h.value + ' hours';
      o('u').textContent = (+u.value === 1 ? '1 hour' : u.value + ' hours');
      o('v').textContent = usd(v.value) + ' an hour';
      o('n').textContent = usd(t);
      o('d').textContent = usd(sub) + ' in fees (Wix ' + label + ' and one mailbox) and ' + usd(hrs * v.value) + ' of your time, ' + hrs.toLocaleString('en-US') + ' hours in all.';
      var diff = t - 1435;
      o('s').textContent = 'Our Launch plan, paid once and run by us for the same three years, is $1,435: ' + usd(Math.abs(diff)) + (diff < 0 ? ' more than doing it yourself.' : ' less than doing it yourself.');
    };
    each(wt, function (b) { b.addEventListener('click', function () { fee = +b.getAttribute('data-fee'); label = b.textContent; press(wt, b); go(); }); });
    each([h, u, v], function (r) { r.addEventListener('input', go); }); go();
  }

  /* build-in: only blocks still below the screen wait for their turn */
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* the observer watches an unclipped neighbour: a clipped element reports itself as never on screen */
  var wait = [], io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target);
      wait.forEach(function (w) { if (w.by === e.target || w.after === e.target) { w.el.classList.remove('g-wait'); w.el.classList.add('g-in'); } });
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  each(document.querySelectorAll('.pc, .gw, .cx'), function (box) {
    var one = box.classList.contains('cx'), by = one ? box.previousElementSibling : box;
    if (!by || by.getBoundingClientRect().top < innerHeight) return;
    each(one ? [box] : box.children, function (el, i) { el.style.setProperty('--i', i); el.classList.add('g-wait'); wait.push({ el: el, by: by, after: one ? box.nextElementSibling : null }); });
    io.observe(by); if (one && box.nextElementSibling) io.observe(box.nextElementSibling);   /* reached from above or from below */
  });
})();
