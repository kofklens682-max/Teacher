'use strict';
/* Teacher 10.22-10.25 (2-3 Dec 2026): the small ideas he kept.
   B2  a tiny buzz on the important taps: Pay, Approve (the pop-up's main button), Paid ticks.
   B3  is only CSS (ui2.css): pop-ups are solid, no glass blur behind them.
   Removed at his request: swipe-to-pay, pull-down search, the new student page, the extra hold-menu items,
   and the new button style (3 Dec: he compared both and kept the OLD buttons). */
try { document.documentElement.classList.remove('b2old'); localStorage.removeItem('teacher-buttons'); } catch (e) { /* not needed */ }
(function () {
  if (typeof R === 'undefined' || typeof openSheet !== 'function') return;
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(10); } catch (e) { /* no buzz on this phone */ } };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-nxpay],.tp-sheet .nx-btn.big,.nx-tick.arm');
    if (t) buzz();
  }, true);
})();
