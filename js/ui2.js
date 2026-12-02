'use strict';
/* Teacher 10.22-10.24 (2-3 Dec 2026): small ideas he kept.
   B2  a tiny buzz on the important taps: Pay, Approve (the pop-up's main button), Paid ticks.
   B3  is only CSS (ui2.css): pop-ups are solid, no glass blur behind them.
   B1  btn2.css = one iPhone button system. 3 Dec (user): "how can I compare the new buttons and the old ones" ->
       Settings > Buttons: New | Old. Old puts class b2old on <html>, and every btn2.css rule is written for html:not(.b2old).
   (Swipe-to-pay, pull-down search, the new student page and the extra hold-menu items were removed at his request.) */
const b2Get = () => { try { return localStorage.getItem('teacher-buttons') === 'old' ? 'old' : 'new'; } catch (e) { return 'new'; } };
const b2Apply = () => document.documentElement.classList.toggle('b2old', b2Get() === 'old');
b2Apply();
// the Settings row (drawn by app.js / next.js next to Look)
function b2Row(wrap) {
  const o = b2Get() === 'old';
  const seg = `<div class="tp-seg2 slide" id="b2-seg" style="--n:2${wrap ? ';width:180px' : ''}"><span class="seg-thumb" style="--i:${o ? 1 : 0}"></span><button class="${o ? '' : 'on'}" data-b2="new">New</button><button class="${o ? 'on' : ''}" data-b2="old">Old</button></div>`;
  return wrap ? `<div class="nx-row still"><span class="nx-tx"><b>Buttons</b></span>${seg}</div>` : `<div class="tp-f"><span>Buttons</span>${seg}</div>`;
}
(function () {
  if (typeof R === 'undefined' || typeof openSheet !== 'function') return;
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(10); } catch (e) { /* no buzz on this phone */ } };

  /* ---------- B2: buzz ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-nxpay],.tp-sheet .nx-btn.big,.nx-tick.arm');
    if (t) buzz();
  }, true);

  /* ---------- B1: Buttons New | Old ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-b2]'); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    try { localStorage.setItem('teacher-buttons', b.dataset.b2 === 'old' ? 'old' : 'new'); } catch (err) { /* not needed */ }
    b2Apply();
    const sg = b.closest('.tp-seg2');
    if (sg) { sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); sg.querySelector('.seg-thumb').style.setProperty('--i', b.dataset.b2 === 'old' ? 1 : 0); }
  }, true);
})();
