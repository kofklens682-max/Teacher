'use strict';
/* 1 Dec 2026 round (his phone screenshots of 10.13). Loaded LAST.
   1. Speed: a tab page is built again only when something it shows has changed.
   2. Pay pop-up: "Didn't study in <month>" = nothing to pay for that month (his September problem).
   3. The + button opens a small glass menu above it (like the month picker), not a full pop-up. */

/* ---------- 1. speed: no rebuilding of pages that did not change ----------
   Measured (desktop, sample data): opening one student page rebuilt Home, Units, Students, Payments and Library again
   (the catch-up draw 0.5 s after the slide + one page per idle turn) and Home replayed its 10 card animations under the
   student page. Going back did it all again. On the phone with 25-student classes this is the stutter the Speed meter shows.
   Now every page remembers the "state" it was built from: the saved data (any write to storage, here or in Budget), the
   screen choices (T without the open screens / pop-up, NX), the day and the minute. Same state = the page is left as it is. */
{
  let ver = 0;
  const bump = () => { ver++; };
  try {
    const P = Storage.prototype, si = P.setItem, ri = P.removeItem;
    P.setItem = function () { bump(); return si.apply(this, arguments); };
    P.removeItem = function () { bump(); return ri.apply(this, arguments); };
  } catch (e) { /* storage blocked: every draw rebuilds, as before */ }
  window.addEventListener('storage', bump); // Budget wrote a payment
  document.addEventListener('visibilitychange', bump);
  window.d1Bump = bump;
  let minFor = -2; // which page the minute counts for (set by renderPage)
  const keyNow = () => {
    let t = '', n = '';
    try { t = JSON.stringify(T, (k, v) => (k === 'push' || k === 'sheet' || k === 'tab' ? undefined : v)); } catch (e) { t = String(Math.random()); }
    try { n = typeof NX === 'object' ? JSON.stringify(NX) : ''; } catch (e) { n = String(Math.random()); }
    return ver + '|' + (minFor === -2 || minFor === T.tab ? Math.floor(Date.now() / 60000) : '') + '|' + (typeof TODAY !== 'undefined' ? +TODAY : '') + '|' + t + '|' + n;
  };
  const built = {}; // page index -> key it was built with
  const _rp = renderPage;
  renderPage = function (i) { // eslint-disable-line no-global-assign
    minFor = i; const k = keyNow(); minFor = -2;
    if (built[i] === k && R && R.pages && R.pages[i] && R.pages[i].childElementCount) { if (R.stale) R.stale.delete(i); return; }
    built[i] = k;
    return _rp.apply(this, arguments);
  };
  // The screen on top (student page, lesson...) was built a second time 0.5 s after it slid in = right at the end of the slide.
  // Same state = keep the first build (the screen's own choices are part of the state).
  const scKey = (sc) => { try { return JSON.stringify(sc, (k, v) => (k && k[0] === '_' ? undefined : v)); } catch (e) { return String(Math.random()); } };
  Object.keys(PUSH).forEach((name) => {
    const f = PUSH[name]; if (typeof f !== 'function') return;
    PUSH[name] = function (sc) {
      if (!sc || typeof sc !== 'object') return f.apply(this, arguments);
      const k = keyNow() + '#' + scKey(sc);
      if (sc._d1k === k && typeof sc._d1h === 'string') return sc._d1h;
      const h = f.apply(this, arguments); sc._d1k = k; sc._d1h = h; return h;
    };
  });
}

/* ---------- 2. "Didn't study" on the Pay pop-up ----------
   He: a student did not come in September, the app still counts September, and clearing the amount does not help.
   Cause: the Pay pop-up only records money (0 is refused: "Type the amount first"); nothing could say "no lessons that month".
   Now: under the months, a grey button "Didn't study in Sep" sets that month's own price to 0 (the same S.pay.sfee the
   month editor uses), so Home, Payments, Owe 2+, the student page and Budget all stop counting it. Undo 8 s. */
{
  const _pay = SHEETS.nxpay;
  SHEETS.nxpay = function (s) {
    const h = _pay.apply(this, arguments);
    const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st || isSingle(g)) return h; // by the lesson: no lessons = nothing to pay already
    const cur = ymOf(TODAY), ms = (s.months || []).filter((m) => m <= cur).sort(); if (!ms.length) return h;
    const btn = `<button class="d1-skip" data-d1skip>${ic('CalendarX2')}<span>Didn't study in ${ms.map((m) => SHORT(m)).join(' + ')}<small>Nothing to pay for ${ms.length > 1 ? 'these months' : 'this month'}</small></span></button>`;
    return h.replace('<button class="nx-btn big" data-nxapprove', btn + '<button class="nx-btn big" data-nxapprove');
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-d1skip]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const s = T.sheet, g = s && gById(s.g), st = g && stuOf(g, s.sid); if (!st) return;
    const cur = ymOf(TODAY), ms = (s.months || []).filter((m) => m <= cur);
    const was = {}; S.pay.sfee = S.pay.sfee || {};
    ms.forEach((m) => { const k = st.id + '|' + m; was[k] = S.pay.sfee[k]; S.pay.sfee[k] = 0; });
    save(); closeSheetNow(); draw();
    payToast(`${st.name} · ${ms.map((m) => SHORT(m)).join(' + ')} · didn't study, nothing to pay`, () => {
      Object.keys(was).forEach((k) => { if (was[k] == null) delete S.pay.sfee[k]; else S.pay.sfee[k] = was[k]; }); save(); draw();
    });
  }, true);
}

/* ---------- 3. + = a small glass menu above the button ----------
   He: "when I click on it I won't see a full page, just something like the December 2026 [month picker], a shortcut".
   The same rows as the old Quick actions pop-up; each row opens the same thing it opened before. */
{
  const ITEMS = [
    ['data-sheet="nxwho"', 'Wallet', '#34C759', 'Pay'],
    ['data-sheet="nxadd"', 'UserPlus', '#007AFF', 'Add a student'],
    ['data-sheet="group"', 'Users', '#5856D6', 'New group'],
    null,
    ['data-sheet="nxless" data-kind="cancel"', 'CalendarX2', '#FF3B30', 'Cancel a lesson'],
    ['data-sheet="nxless" data-kind="move"', 'Clock', '#FF9500', 'Move a lesson'],
    ['data-sheet="nxless" data-kind="extra"', 'Plus', '#AF52DE', 'Extra lesson'],
    ['data-sheet="breaks"', 'Sun', '#FFCC00', 'Break or holiday'],
  ];
  let menu = null, shade = null;
  const build = () => {
    const tp = document.getElementById('tp'); if (!tp) return null;
    shade = document.createElement('div'); shade.className = 'd1-shade';
    menu = document.createElement('div'); menu.className = 'd1-plus'; menu.setAttribute('role', 'menu');
    menu.innerHTML = ITEMS.map((x) => (x ? `<button ${x[0]} role="menuitem"><span>${x[3]}</span><i style="--c:${x[2]}">${ic(x[1])}</i></button>` : '<hr>')).join('');
    tp.appendChild(shade); tp.appendChild(menu);
    shade.addEventListener('click', close);
    menu.addEventListener('click', (e) => { if (e.target.closest('button')) setTimeout(close, 0); }); // the app opens the sheet, the menu folds away
    return menu;
  };
  const isOpen = () => !!(menu && menu.classList.contains('open'));
  function open() {
    if (!menu || !menu.isConnected) build(); if (!menu) return;
    document.documentElement.classList.add('d1-pl');
    menu.classList.add('open'); shade.classList.add('on'); fab(true);
  }
  function close() {
    if (!isOpen()) return;
    menu.classList.remove('open'); shade.classList.remove('on'); fab(false);
    setTimeout(() => { if (!isOpen()) document.documentElement.classList.remove('d1-pl'); }, 360);
  }
  const fab = (on) => { const f = document.querySelector('.tp-fab'); if (f) f.classList.toggle('d1-x', on); };
  document.addEventListener('click', (e) => {
    const f = e.target.closest && e.target.closest('.tp-fab'); if (!f) return;
    e.preventDefault(); e.stopPropagation();
    if (isOpen()) close(); else open();
  }, true);
  window.addEventListener('popstate', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  // a tab change or a pop-up from elsewhere closes it
  document.addEventListener('click', (e) => { if (isOpen() && e.target.closest && e.target.closest('.tp-tabs')) close(); }, true);
}
