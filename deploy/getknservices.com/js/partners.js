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
