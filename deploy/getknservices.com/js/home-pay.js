/* Two ways to pay (home, website plans screen): one switch (Pay once | Pay monthly) drives the four plan
   rows' figures, per-lines, other-route lines, screen-reader labels and links, as on website-plans.html.
   Deferred and placed before the module js/home.js, so it runs first: a remembered
   choice (sessionStorage knPay, or ?pay=) is in place before the first roll. Social media plans stay monthly. */
(function () {
  var d = document;
  var P = {
    launch:   { once: 499,  mo: 99 },
    business: { once: 899,  mo: 179 },
    pro:      { once: 1650, mo: 329 },
    store:    { once: 2490, mo: 499 }
  };
  var btns = d.querySelectorAll('#plans .pay__b'), live = d.getElementById('pay-live');
  if (!btns.length) return;
  function qsa(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function val(k, pay) { return pay === 'once' ? P[k].once : P[k].mo; }
  function per(pay) { return pay === 'once' ? 'once' : 'a month'; }
  function alt(k, pay) { return pay === 'once' ? 'or $' + fmt(P[k].mo) + ' a month' : 'or $' + fmt(P[k].once) + ' once'; }

  /* The new figure. Once js/home.js runs it turns the digits over like a flap board; before that, and with reduced
     motion, the figure simply changes. */
  function roll(el, n) {
    var to = fmt(n), prev = el.getAttribute('data-to');
    el.setAttribute('data-to', to);
    if (window.__knFlip && prev !== to) window.__knFlip(el, prev, to); else el.textContent = to;
  }

  function apply(pay) {
    qsa('#plans .pay__b').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pay') === pay)); });
    qsa('#plans .rw__pr[data-pay-plan]').forEach(function (box) {
      var k = box.getAttribute('data-pay-plan'), n = val(k, pay);
      var pr = box.querySelector('.rw__p');
      pr.classList.toggle('is-long', n >= 1000);
      pr.setAttribute('aria-label', '$' + fmt(n) + ' ' + per(pay));
      roll(pr.querySelector('.js-roll'), n);
      box.querySelector('.plc__per').textContent = per(pay);
      box.querySelector('.plc__alt').textContent = alt(k, pay);
      var card = box.closest('.rw');
      var go = card && card.querySelector('.plc__btn'), see = card && card.querySelector('.plc__see');
      if (go) go.setAttribute('href', 'start.html?plan=' + k + '&pay=' + pay);
      if (see) see.setAttribute('href', 'website-plans.html?pay=' + pay + '#' + k);
    });
  }

  var pay = 'once', q = null;
  try { q = new URLSearchParams(location.search).get('pay'); } catch (e) {}
  if (q === 'once' || q === 'monthly') pay = q;
  else { try { var m = sessionStorage.getItem('knPay'); if (m === 'once' || m === 'monthly') pay = m; } catch (e) {} }
  if (pay !== 'once') apply(pay);

  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-pay');
      if (p === pay) return;
      pay = p; apply(pay);
      try { sessionStorage.setItem('knPay', pay); } catch (e) {}
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('pay')) { u.searchParams.set('pay', pay); history.replaceState(null, '', u.pathname + u.search + u.hash); }
      } catch (e) {}
      if (live) live.textContent = pay === 'once' ? 'Showing pay once prices.' : 'Showing pay monthly prices.';
    });
  });
})();
