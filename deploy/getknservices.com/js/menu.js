/* menu.js - opens and closes the menu that is written in every page's header (26 Dec 2026). The links are plain HTML;
   without this script the noscript rules in each page's head open the lists on hover, tap or focus. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, nav = d.querySelector('.mn');
  if (!nav) return;
  var bar = nav.closest('.bar'), btn = nav.querySelector('.mn__btn'), word = btn.querySelector('.mn__w');
  var subs = Array.prototype.slice.call(nav.querySelectorAll('.mn__d > button')), small = matchMedia('(max-width: 1099px)'), timer = 0;
  function isOpen(b) { return b.getAttribute('aria-expanded') === 'true'; }
  function set(b, v) { b.setAttribute('aria-expanded', String(v)); }
  function sub(b, v) { clearTimeout(timer); subs.forEach(function (s) { set(s, s === b && v); }); }
  function main(v) { set(btn, v); word.textContent = v ? 'Close' : 'Menu'; root.classList.toggle('mn-open', v); if (!v) sub(null); }
  function busy() { return isOpen(btn) || subs.some(isOpen); }

  btn.addEventListener('click', function () { main(!isOpen(btn)); });
  subs.forEach(function (b) {
    var li = b.parentNode, hover = false;
    /* a mouse opens the list by resting on it; its click then keeps the list open */
    li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !small.matches) { hover = true; sub(b, true); } });
    li.addEventListener('pointerleave', function () { if (hover) { hover = false; timer = setTimeout(function () { set(b, false); }, 180); } });
    b.addEventListener('click', function (e) { sub(b, hover && e.detail ? true : !isOpen(b)); });
  });

  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !busy()) return;
    var back = small.matches ? btn : subs.filter(isOpen)[0], inside = nav.contains(d.activeElement);
    main(false);
    if (back && inside) back.focus();
  });
  d.addEventListener('pointerdown', function (e) { if (busy() && !bar.contains(e.target)) main(false); });
  bar.addEventListener('focusout', function (e) { if (e.relatedTarget && !bar.contains(e.relatedTarget)) main(false); });
  bar.addEventListener('click', function (e) { if (e.target.closest('a')) main(false); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) main(false); });
  small.addEventListener('change', function () { main(false); });

  /* home and samples step one screen per wheel turn, swipe or key: while the list is open those belong to the list */
  ['wheel', 'touchstart', 'touchmove', 'touchend'].forEach(function (t) {
    bar.addEventListener(t, function (e) { if (isOpen(btn)) e.stopPropagation(); }, { passive: true });
  });
  bar.addEventListener('keydown', function (e) { if (busy() && e.key !== 'Escape') e.stopPropagation(); });
  window.addEventListener('wheel', function () { if (!small.matches && busy()) main(false); }, { passive: true });
})();
