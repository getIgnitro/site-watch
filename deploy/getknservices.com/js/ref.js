/* ref.js - carries a partner's code (26 Dec 2026). A visit to any page with ?partner=CODE keeps CODE for 90 days (localStorage
   and the cookie kn_ref). The first code stays until it expires. It is then added to the question and order forms, and to
   the reference on a Stripe payment link. With no code stored, nothing on the page changes. */
(function () {
  'use strict';
  var d = document, DAYS = 90, OK = /^[A-Za-z0-9_-]{2,32}$/;
  function read() {
    var raw = null, o, m;
    try { raw = localStorage.getItem('kn_ref'); } catch (e) {}
    if (raw) {
      try { o = JSON.parse(raw); } catch (e) {}
      return o && OK.test(o.code) && o.exp > Date.now() ? o.code : '';
    }
    m = d.cookie.match(/(?:^|;\s*)kn_ref=([^;]*)/);
    return m && OK.test(m[1]) ? m[1] : '';
  }
  var code = read(), got = '';
  if (!code) {
    try { got = new URLSearchParams(location.search).get('partner') || ''; } catch (e) {}
    if (OK.test(got)) {
      code = got;
      try { localStorage.setItem('kn_ref', JSON.stringify({ code: code, exp: Date.now() + DAYS * 864e5 })); } catch (e) {}
      d.cookie = 'kn_ref=' + code + '; max-age=' + DAYS * 86400 + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    }
  }
  if (!code) return;

  function ours(f) { return /(^|\/)contact\.php$/.test((f.getAttribute('action') || '').split('?')[0]); }
  /* the field goes in before the page's own submit handler reads the form */
  d.addEventListener('submit', function (e) {
    var f = e.target, i;
    if (!ours(f) || f.querySelector('input[name="ref"]')) return;
    i = d.createElement('input'); i.type = 'hidden'; i.name = 'ref'; i.value = code; f.appendChild(i);
  }, true);
  /* the line goes into what is sent, not into the box the visitor typed in; room is kept for it under the 4,800 limit */
  d.addEventListener('formdata', function (e) {
    var line = '\n\nPartner code: ' + code;
    if (ours(e.target) && e.formData.has('message')) e.formData.set('message', String(e.formData.get('message') || '').trim().slice(0, 4800 - line.length) + line);
  });
  /* start.html writes the payment link again on every choice, so the code is added as the link is about to be used */
  function pay(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="https://buy.stripe.com/"]') : null, h, t = '_ref-' + code;
    if (!a) return;
    h = a.getAttribute('href');
    if (h.indexOf('_ref-') < 0 && /[?&]client_reference_id=[^&#]+/.test(h)) a.setAttribute('href', h.replace(/([?&]client_reference_id=[^&#]+)/, function (m) { return m + t; }));
  }
  ['pointerdown', 'focusin', 'click'].forEach(function (t) { d.addEventListener(t, pay, true); });
})();
