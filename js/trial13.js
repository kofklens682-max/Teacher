'use strict';
/* 13 Dec 2026 (audit T4): "who paid" is worked out once and every screen reads that one answer.
   A student's month (chargeOf) and his whole payment story (ledger) used to be counted from September again each time a screen asked
   (Home, the Paid card, the header line, Payments, each row, Budget's copy: 280 times in two tab switches). Now each answer is kept
   until something it depends on changes: a save (every change is saved before the screen is drawn again), another copy loaded, a new
   day, or the payments themselves (checked once per tap/tick, so even a change that was not saved yet is never missed). */
(function () {
  if (typeof chargeOf !== 'function' || typeof ledger !== 'function') return;
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
  let memoC = new Map(), memoL = new Map(), stamp = '', checked = false, lastS = null;
  const now = () => {
    if (S !== lastS) { lastS = S; checked = false; }
    if (checked) return;
    checked = true; Promise.resolve().then(() => { checked = false; }); // once per task
    let pay = ''; try { pay = JSON.stringify(S.pay); } catch (e) { pay = String(Math.random()); }
    const st = (S.rev || 0) + '|' + (typeof TODAY !== 'undefined' ? +TODAY : '') + '|' + hash(pay) + '|' + pay.length;
    if (st !== stamp) { stamp = st; memoC = new Map(); memoL = new Map(); }
  };
  const key = (g, s, ym) => (g && g.id) + '|' + (s && s.id) + '|' + ((s && s.until) || '') + '|' + ((s && s.added) || '') + '|' + ym;
  const c0 = chargeOf, l0 = ledger;
  chargeOf = function (g, s, ym) { // eslint-disable-line no-global-assign
    now(); const k = key(g, s, ym);
    if (memoC.has(k)) return memoC.get(k);
    const r = c0.apply(this, arguments); memoC.set(k, r); return r;
  };
  ledger = function (g, s, ym) { // eslint-disable-line no-global-assign
    now(); const k = key(g, s, ym);
    if (memoL.has(k)) return memoL.get(k);
    const r = l0.apply(this, arguments); memoL.set(k, r); return r;
  };
  if (typeof save === 'function') { const sv = save; save = function () { checked = false; return sv.apply(this, arguments); }; } // eslint-disable-line no-global-assign
  window.T13 = { clear: () => { stamp = ''; checked = false; } };
})();

/* 13 Dec (audit T2): the last moment a finger touched the screen; hidden tabs are built only after 1.2 s without a touch */
['pointerdown', 'pointermove', 'wheel', 'touchstart'].forEach((t) => document.addEventListener(t, () => { window.T13_touch = performance.now(); }, { capture: true, passive: true }));

/* 13 Dec (audit D9): a soft fade at the bottom, so words never show half-blurred in the gap next to the + */
/* 13 Dec (his pick): the tab bar is "Clear glass" */
(function () {
  const go = () => {
    const tp = document.getElementById('tp'); if (!tp) return;
    if (!tp.querySelector('.t13-fade')) { const f = document.createElement('div'); f.className = 't13-fade'; f.setAttribute('aria-hidden', 'true'); tp.appendChild(f); }
    const bar = tp.querySelector('.tp-tabs'); if (bar && window.T13Glass && !bar._t13 && T13_NEW()) { bar._t13 = 1; document.documentElement.classList.add('t13-glass'); T13Glass(bar, 'tabs'); const ind = bar.querySelector('.tp-ind'); if (ind && window.T13Volume) T13Volume(ind, '#007AFF'); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(go, 0)); else setTimeout(go, 0);
})();

/* 13 Dec (he: "the new glass must be optional"): Settings > Look > Tab bar: "New glass" (clear 3D glass + the water-drop pill)
   or "Classic" (exactly the glass of before). Kept on this phone. Changing it reopens the app once, so everything is drawn fresh. */
function T13_NEW() { return true; } // 14 Dec: the new glass is the only one (Classic removed)
(function () {
  if (typeof PUSH === 'undefined' || !PUSH.set2) return;
  const _s = PUSH.set2;
  PUSH.set2 = function () {
    const nw = T13_NEW();
    if (1) return _s.apply(this, arguments); // 14 Dec: the New / Classic row is removed
    return _s.apply(this, arguments).replace(/<div class="nx-(?:sec|title)">Look<\/div><div class="nx-list">/, (m0) => `${m0}<div class="nx-row still t13-lookrow"><span class="nx-tile" style="--c:#5AC8FA">${(typeof ic === 'function' && (ic('Layers') || ic('Star'))) || ''}</span><span class="nx-tx"><b>Tab bar</b><small>${nw ? 'New: clear glass, the circle moves like a drop' : 'Classic: the glass from before'}</small></span><span class="t13-seg"><button data-t13look="new" class="${nw ? 'on' : ''}">New</button><button data-t13look="classic" class="${nw ? '' : 'on'}">Classic</button></span></div>`);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-t13look]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const v = b.dataset.t13look; if ((v === 'new') === T13_NEW()) return;
    try { localStorage.setItem('teacher-glass-style', v); } catch (err) { /* stays */ }
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    setTimeout(() => location.reload(), 250);
  }, true);
})();
