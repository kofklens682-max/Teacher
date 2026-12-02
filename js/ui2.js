'use strict';
/* Teacher 10.22 (2 Dec 2026): ideas from "Teacher Next Ideas" he asked to try in the real app (he keeps or removes each one).
   B2  a tiny buzz on the important taps: Pay, Approve (the pop-up's main button), Paid ticks.
   Q2  Payments: swipe a student's row to the RIGHT -> the Pay pop-up opens for that student. (A swipe that starts on a row no
       longer changes the tab; swiping on the headings or empty space still does.)
   Q3  Home: pull the page down from the top -> Search (students, classes, lessons of your classes).
   B3  is only CSS (ui2.css): pop-ups are solid, no glass blur behind them.
   Each part is its own block: delete a block to drop that idea. */
(function () {
  if (typeof R === 'undefined' || typeof openSheet !== 'function') return;
  const buzz = () => { try { navigator.vibrate && navigator.vibrate(10); } catch (e) { /* no buzz on this phone */ } };

  /* ---------- B2: buzz ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-nxpay],.tp-sheet .nx-btn.big,.nx-tick.arm');
    if (t) buzz();
  }, true);

  /* ---------- Q2: swipe right on a Payments row = Pay ---------- */
  {
    let q = null;
    const reset = (row) => { row.classList.remove('q2-drag', 'q2-go'); row.style.removeProperty('--q2'); setTimeout(() => row.removeAttribute('data-noswipe'), 0); };
    document.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || T.tab !== 4 || T.push.length || T.sheet) return;
      const row = e.target.closest && e.target.closest('.r30-row,.nx-prow'); if (!row || !R.pages[4].contains(row)) return;
      if (e.target.closest('.nx-tick,[data-nxtick],[data-f20untick],button.nx-mini,.r30-pay')) return;
      const who = row.querySelector('[data-nxpush="sprof"][data-g][data-sid]'); if (!who) return;
      row.setAttribute('data-noswipe', ''); // this finger belongs to the row, not to the tab swipe
      q = { row, g: who.dataset.g, sid: who.dataset.sid, x: e.clientX, y: e.clientY, dx: 0, on: false };
    }, true);
    document.addEventListener('pointermove', (e) => {
      if (!q) return;
      const dx = e.clientX - q.x, dy = e.clientY - q.y;
      if (!q.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { reset(q.row); q = null; return; } // a scroll
        if (dx < -10) { reset(q.row); q = null; return; }
        if (dx < 10) return;
        q.on = true; q.row.classList.add('q2-drag');
      }
      q.dx = Math.max(0, Math.min(130, dx));
      q.row.style.setProperty('--q2', q.dx + 'px');
      const go = q.dx > 72; if (go !== q.row.classList.contains('q2-go')) { q.row.classList.toggle('q2-go', go); if (go) buzz(); }
    }, true);
    const end = () => {
      if (!q) return; const s = q; q = null;
      if (!s.on) { setTimeout(() => s.row.removeAttribute('data-noswipe'), 0); return; }
      const go = s.dx > 72; reset(s.row);
      const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); }; // the lifting finger is not a tap on the name
      document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 60);
      if (go) setTimeout(() => openSheet({ s: 'nxpay', g: s.g, sid: s.sid, by: 'card' }), 120);
    };
    document.addEventListener('pointerup', end, true);
    document.addEventListener('pointercancel', () => { if (q) { reset(q.row); q = null; } }, true);
  }

  /* ---------- Q3: pull Home down = Search ---------- */
  {
    let p = null, pill = null;
    const page = () => R.pages && R.pages[0];
    const showPill = (k) => {
      if (!pill) { pill = document.createElement('div'); pill.className = 'q3-pill'; pill.innerHTML = `${ic('Search')}<span>Pull to search</span>`; document.body.appendChild(pill); }
      pill.style.setProperty('--k', Math.min(1, k).toFixed(3)); pill.classList.toggle('ready', k >= 1);
      pill.querySelector('span').textContent = k >= 1 ? 'Release to search' : 'Pull to search';
    };
    const hidePill = () => { if (pill) { pill.remove(); pill = null; } };
    document.addEventListener('touchstart', (e) => {
      const pg = page(); if (T.tab !== 0 || T.push.length || T.sheet || !pg || pg.scrollTop > 2 || e.touches.length !== 1) return;
      if (!pg.contains(e.target) || e.target.closest('[data-noswipe],input,textarea')) return;
      p = { y: e.touches[0].clientY, x: e.touches[0].clientX, k: 0 };
    }, { passive: true, capture: true });
    document.addEventListener('touchmove', (e) => {
      if (!p) return; const t = e.touches[0], dy = t.clientY - p.y, dx = t.clientX - p.x;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12) { p = null; hidePill(); return; }
      if (dy < 0 || page().scrollTop > 2) { p.k = 0; hidePill(); return; }
      p.k = dy / 110; if (dy > 24) showPill(p.k);
    }, { passive: true, capture: true });
    const end = () => { if (!p) return; const go = p.k >= 1; p = null; hidePill(); if (go) { buzz(); openSheet({ s: 'q3' }); } };
    document.addEventListener('touchend', end, { capture: true });
    document.addEventListener('touchcancel', () => { p = null; hidePill(); }, { capture: true });

    // the Search pop-up: drawn once; typing only changes the list under the field
    if (typeof SHEETS !== 'undefined') SHEETS.q3 = () => `<div class="tp-sh-h"><span></span><b>Search</b><button class="tp-back strong" data-closesheet>Done</button></div>
      <label class="q3-f">${ic('Search')}<input id="q3-q" type="search" placeholder="Students, classes, lessons" autocomplete="off" enterkeyhint="search"></label>
      <div id="q3-res"><p class="q3-tip">Type a name, a class, or a lesson topic.</p></div>`;
    const norm = (x) => String(x || '').toLowerCase();
    function find(q) {
      const out = { st: [], gr: [], ls: [] };
      S.groups.forEach((g) => {
        if (norm(g.name).includes(q) && !g.solo) out.gr.push(g);
        (typeof stuAll === 'function' ? stuAll(g) : g.students).forEach((st) => { if (norm(st.name).includes(q)) out.st.push({ g, st }); });
      });
      const seen = new Set();
      S.groups.filter((g) => g.students.length && planned(g.lvl)).forEach((g) => {
        if (seen.has(g.lvl)) return; seen.add(g.lvl);
        const L0 = lv(g.lvl); ((L0 && L0.units) || []).forEach((u, wi) => (u.lessons || []).forEach((l, li) => {
          const t = `${l.subtopic || ''} ${l.topic || ''} ${u.title || u.name || ''}`;
          if (out.ls.length < 30 && norm(t).includes(q)) out.ls.push({ g, w: wi + 1, l: li + 1, t: String(l.subtopic || l.topic || u.title || '').replace(/^(Day|Lesson) \d+ · /, '') });
        }));
      });
      return out;
    }
    document.addEventListener('input', (e) => {
      if (!e.target || e.target.id !== 'q3-q') return;
      const q = norm(e.target.value.trim()), box = document.getElementById('q3-res'); if (!box) return;
      if (!q) { box.innerHTML = '<p class="q3-tip">Type a name, a class, or a lesson topic.</p>'; return; }
      const r = find(q), sec = (n, rows) => (rows.length ? `<div class="nx-sec">${n}</div><div class="nx-list">${rows.join('')}</div>` : '');
      const html = sec('Students', r.st.slice(0, 20).map(({ g, st }) => `<button class="nx-row" data-q3="sprof|${g.id}|${st.id}">${nxAv(st)}<span class="nx-tx"><b>${esc(st.name)}</b><small>${esc(g.solo ? 'Individual' : g.name)}</small></span></button>`))
        + sec('Classes', r.gr.map((g) => `<button class="nx-row" data-q3="sgrp|${g.id}"><span class="nx-tile" style="--c:${gColor(g)}">${ic('Users')}</span><span class="nx-tx"><b>${esc(g.name)}</b><small>${esc(LVNAME(g.lvl))}</small></span></button>`))
        + sec('Lessons', r.ls.map((x) => `<button class="nx-row" data-q3="lesson|${x.g.id}|${x.w}|${x.l}"><span class="nx-tile" style="--c:#AF52DE">${ic('BookOpen')}</span><span class="nx-tx"><b>${esc(x.t)}</b><small>${esc(LVNAME(x.g.lvl))} · Week ${x.w} · ${esc(dayWord(x.g.lvl))} ${x.l}</small></span></button>`));
      box.innerHTML = html || '<p class="q3-tip">Nothing found</p>';
    }, true);
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-q3]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      const [k, gid, a, c] = b.dataset.q3.split('|'), g = gById(gid);
      const sc = k === 'sprof' ? { s: 'sprof', g: gid, sid: a } : k === 'sgrp' ? { s: 'sgrp', g: gid } : { s: 'lesson', lvl: g.lvl, w: +a, l: +c, g: gid };
      T.sheet = null; T.push.push(sc); draw(true); // the pop-up's history step now belongs to the screen
    }, true);
    // the field gets the keyboard as soon as the pop-up is up
    if (typeof syncSheet === 'function') { const _s = syncSheet; syncSheet = function () { const r = _s.apply(this, arguments); if (T.sheet && T.sheet.s === 'q3') setTimeout(() => { const i = document.getElementById('q3-q'); if (i && document.activeElement !== i) i.focus(); }, 350); return r; }; } // eslint-disable-line no-global-assign
  }
})();
