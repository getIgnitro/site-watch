/* partners.js - the application form on partners.html (26 Dec 2026). Posts to the existing contact.php with the field
   names the other forms use; every extra answer is written into the message. It does not fire kn:lead-sent: track.js
   reports that event to Google Ads as a customer lead, and a partner application is not one. The data is built by hand,
   so a partner code kept by ref.js is not sent with an application. */
(function () {
  'use strict';
  var d = document, form = d.getElementById('partner-form');
  if (!form) return;
  var ok = d.getElementById('partner-ok'), msg = form.querySelector('.fm__msg'), btn = form.querySelector('button[type="submit"]');
  function val(n) { var e = form.elements[n]; return e ? String(e.value || '').trim() : ''; }
  function show(id, on) {
    var box = d.getElementById(id), f = box.querySelector('input, select');
    box.hidden = !on; f.required = on; f.disabled = !on;
  }
  function sync() {
    show('pf-state', val('country') === 'United States');
    show('pf-other', val('country') === 'other');
    show('pf-company', val('who') === 'Company or team');
  }
  form.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);
  sync();

  function message() {
    var us = val('country') === 'United States';
    var out = ['PARTNER APPLICATION',
      'Start as: ' + (val('interest') === 'partner-sell' ? 'Sell, 20%' : 'Introduce, 10%'),
      'Applying as: ' + val('who'),
      'Country: ' + (us ? 'United States, ' + val('state') : val('country_other')),
      'Work and any professional license: ' + val('work'),
      '', 'How they will find business owners, with links:', val('message'), '', 'Ticked:'];
    Array.prototype.forEach.call(form.querySelectorAll('.pf__ticks label'), function (l) {
      if (l.querySelector('input').checked) out.push('- ' + l.textContent.trim());
    });
    out.push('', 'Page: partners.html', 'Came from: ' + (window.knCameFrom ? window.knCameFrom() : 'not known'));
    return out.join('\n');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var data = new FormData(), label = btn.textContent;
    ['from', 'name', 'email', 'phone', 'interest', 'website'].forEach(function (n) { data.set(n, val(n)); });
    data.set('company', val('who') === 'Company or team' ? val('company') : '');
    data.set('message', message());
    btn.disabled = true; btn.textContent = 'Sending';
    msg.className = 'fm__msg'; msg.textContent = '';
    fetch(form.getAttribute('action'), { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.err) || 'send');
        form.hidden = true; ok.hidden = false; d.querySelector('#apply h2').hidden = true;
        ok.focus({ preventScroll: true }); ok.scrollIntoView({ block: 'center' });
      })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = label;
        msg.className = 'fm__msg is-err';
        msg.textContent = String(err && err.message) === 'rate'
          ? 'Too many messages from this connection. Please email hello@getknservices.com.'
          : 'That did not send. Please try again, or email hello@getknservices.com.';
      });
  });
})();

/* 27 Dec 2026: the first-year calculator, the terms block and the build-in */
(function () {
  'use strict';
  var d = document, each = function (l, f) { Array.prototype.forEach.call(l, f); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var usd = function (n) { return '$' + n.toLocaleString('en-US'); };

  var box = d.getElementById('calc');
  if (box) {
    var out = d.getElementById('ec-total'), say = d.getElementById('ec-say'), bars = box.querySelectorAll('.ec__b i'), now = 0, raf = 0;
    var pick = function (n) { return box.querySelector('input[name="' + n + '"]:checked'); };
    var total = function () { return Math.floor(+pick('ec-p').value * 12 * +pick('ec-d').value * +pick('ec-n').value / 100); };   /* whole dollars, rounded down */
    var run = function (from) {
      var to = total(), t0 = performance.now();
      cancelAnimationFrame(raf);
      if (still) { now = to; out.textContent = usd(to); return; }
      var step = function (t) {
        var k = Math.min(1, Math.max(0, (t - t0) / 650)), e = 1 - Math.pow(1 - k, 4);
        now = k < 1 ? Math.floor(from + (to - from) * e) : to;
        out.textContent = usd(now);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    var light = function () { var n = +pick('ec-n').value; each(bars, function (b, i) { b.classList.toggle('on', i < n); }); };
    var draw = function () {
      var n = +pick('ec-n').value;
      light(); run(now);
      say.textContent = n + (n === 1 ? ' client, ' : ' clients, ') + pick('ec-p').getAttribute('data-n') + ', you ' + (pick('ec-d').value === '20' ? 'sell' : 'introduce') + ': ' + usd(total()) + ' first-year total if each client stays the year.';
    };
    now = total();
    box.addEventListener('change', draw);
    window.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
    /* the first time it comes into view the total counts up from zero */
    if (!still && 'IntersectionObserver' in window && out.getBoundingClientRect().top > innerHeight) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect(); run(0);
      }, { threshold: .4 });
      io.observe(out);
    }
  }

  /* every "Terms apply" link opens the terms block and goes to it */
  var tm = d.getElementById('terms');
  if (tm) {
    var det = tm.querySelector('details');
    var open = function (e) {
      det.open = true;
      if (e) { e.preventDefault(); history.replaceState(null, '', '#terms'); tm.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }
      det.querySelector('summary').focus({ preventScroll: true });
    };
    each(d.querySelectorAll('a[href="#terms"]'), function (a) { a.addEventListener('click', open); });
    if (location.hash === '#terms') open();
  }

  if (still) return;
  /* the wall moves on wide screens only, once the page is ready, and rests when it is out of view */
  var bg = d.querySelector('.eh__bg'), save = navigator.connection && navigator.connection.saveData;
  if (bg && !save && innerWidth > 900) window.addEventListener('load', function () {
    var v = d.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = 'assets/scenes/m/opening.mp4'; v.tabIndex = -1;
    v.addEventListener('playing', function () { v.classList.add('on'); });
    bg.appendChild(v);
    if (!('IntersectionObserver' in window)) { v.play().catch(function () {}); return; }
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) v.play().catch(function () {}); else v.pause(); }).observe(bg);
  });

  /* build-in: only what is still below the screen waits; the parent is watched, a clipped element never reports itself */
  if (!('IntersectionObserver' in window)) return;
  var see = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      see.unobserve(e.target);
      each(e.target.querySelectorAll('.w-wait'), function (el) { el.classList.remove('w-wait'); el.classList.add('w-in'); });
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  each(d.querySelectorAll('.mc tbody tr, .fo h2'), function (r) {
    if (r.getBoundingClientRect().top < innerHeight) return;
    each(r.matches('tr') ? r.querySelectorAll('td') : r.children, function (el, i) { el.style.setProperty('--i', i * 2); el.classList.add('w-wait'); });
    see.observe(r);
  });
})();
