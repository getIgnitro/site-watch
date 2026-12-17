/* track.js - KN v5 site tracking (6 Oct 2026; Microsoft Clarity added 11 Oct 2026).
 *   Clarity    - anonymous behaviour analytics (session recordings + heatmaps) on every page.
 *   Google Analytics 4 - visits, sources, leads and WhatsApp taps (added 17 Dec 2026).
 *   Google Ads - loads the Google tag and reports three conversions:
 *     purchase  - thanks.html reached after a Stripe payment (plan from localStorage kn_plan, set on the Pay click in launch.js)
 *     brief     - the build brief delivered (brief.js fires the kn:brief-sent event on success)
 *     lead      - a question sent from the Ask-us-first form or contact.html (kn:lead-sent)
 *     whatsapp  - any tap on a wa.me link (page buttons and the chat square)
 * All ids live in track-config.js. Each feature is off when its id is empty, so this file is safe on the live site. */
(function () {
  var C = window.KN_TRACK || {};

  /* Did this visitor arrive by clicking one of our Google ads? Read from the click id in the address, or from the
   * cookie the Google tag sets after an ad click. Nothing new is stored. Both question forms add the answer to the
   * email (ask.js, launch.js), and a WhatsApp chat opens with a line that says it. */
  function fromAd() {
    return /[?&](gclid|gbraid|wbraid)=./.test(location.search) || /(^|;\s*)_gcl_(aw|gb)=./.test(document.cookie);
  }
  window.knCameFrom = function () { return fromAd() ? 'Google ad' : 'not a Google ad, or not known'; };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me/"]') : null;
    if (a && fromAd() && a.href.indexOf('?') < 0) a.href += '?text=' + encodeURIComponent('Hello, I saw your ad on Google and have a question about a website.');
  }, true);

  /* Microsoft Clarity: anonymous behaviour analytics. Empty clarity id = off (loads nothing). */
  if (C.clarity) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', C.clarity);
  }

  /* Google Ads: needs the Ads id. Everything below is unchanged from the 6 Oct build. */
  if (!C.id) return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.id);
  document.head.appendChild(s);
  gtag('js', new Date());
  /* measurement only: no remarketing / ad personalization (privacy.html says so; turning it on needs a privacy update first) */
  gtag('config', C.id, { allow_ad_personalization_signals: false });
  /* Google Analytics 4: visits and sources only. Google signals and ad personalization stay off (privacy.html says so). */
  if (C.ga) gtag('config', C.ga, { allow_google_signals: false, allow_ad_personalization_signals: false });
  function seen(name, how) { if (C.ga) gtag('event', name, { send_to: C.ga, method: how }); }

  var PRICE = { launch: 99, business: 179, pro: 329, store: 499, essential: 499, growth: 899, full: 1799 };
  var ONCE = { launch: 499, business: 899, pro: 1650, store: 2490 };   /* Pay once: thanks.html?plan=X&pay=once */
  function once(key) { try { if (sessionStorage.getItem(key)) return false; sessionStorage.setItem(key, '1'); } catch (e) {} return true; }
  function conv(label, extra) {
    if (!label) return;
    var p = { send_to: C.id + '/' + label };
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) p[k] = extra[k];
    gtag('event', 'conversion', p);
  }

  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  /* purchase: once per plan per browser session */
  if (page === 'thanks.html') {
    /* plan: ?plan= first (as thanks.html reads it), else kn_plan saved on the Pay click */
    var plan = '';
    try { plan = (new URLSearchParams(location.search).get('plan') || '').toLowerCase(); } catch (e) {}
    if (!PRICE[plan]) { try { plan = (localStorage.getItem('kn_plan') || '').toLowerCase(); } catch (e) {} }
    try { if (new URLSearchParams(location.search).get('pay') === 'once' && ONCE[plan]) PRICE[plan] = ONCE[plan]; } catch (e) {}
    /* unknown plan: send no value, so Google applies the action's default (99 USD) instead of 0 */
    if (once('kn_conv_purchase_' + (plan || 'x'))) conv(C.purchase, PRICE[plan] ? { value: PRICE[plan], currency: 'USD' } : {});
  }

  /* brief sent */
  document.addEventListener('kn:brief-sent', function () { if (once('kn_conv_brief')) { conv(C.brief); seen('generate_lead', 'build brief'); } });

  /* question sent (Ask-us-first form on the plan pages, contact.html form): a lead.
   * Uses its own label when one is set in track-config.js (lead), else the Submit-lead-form action (brief). */
  document.addEventListener('kn:lead-sent', function () { if (once('kn_conv_lead')) { conv(C.lead || C.brief); seen('generate_lead', 'question form'); } });

  /* WhatsApp tap: counted on every tap, Google de-duplicates by its own rules */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
    if (a) { conv(C.whatsapp); seen('whatsapp_tap', 'link'); }
  }, true);
})();
