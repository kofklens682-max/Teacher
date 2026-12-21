'use strict';
/* Teacher 10.20 (1 Dec 2026 night): the new Home he chose ("your mix", option D), built into the real app.
   - Class card: when + time, a small "in 14 h" pill, the class name, and a white lesson row that says what the lesson is
     (an icon for the kind of lesson, the topic, week · day · book) with a round arrow. Same deck: swipe up / down as before.
   - Paid: the rings, "19 paid" and "12 not paid" side by side, then the groups.
   - Owe 2+ months: only the number (no name). Birthday: a small calendar page, the name, "in 17 days".
     The two right cards are exactly as tall as Paid.
   - Course progress ("C, shooting star", his pick): the big percent counting up, a hairline line with a dot per week,
     a star with a long soft golden tail at "now", sparks drifting back while Home is open (paused elsewhere).
   Styles: home3.css. Loaded last: it wraps PAGES[0], heroCard and home2Click. */
(function () {
  if (typeof PAGES === 'undefined' || typeof heroCard !== 'function') return;
  const SHORTM = (m) => MONTHS[m].slice(0, 3), WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const day0 = () => { const t = new Date(TODAY); t.setHours(0, 0, 0, 0); return t; };
  const clean = (s) => String(s || '').replace(/^(Day|Lesson) \d+ · /, '').replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) · /, '');
  // the kind of lesson, from its topic: one icon
  function kindIcon(t) {
    const s = String(t || '').toLowerCase();
    if (/test|exam|final|quiz|check/.test(s)) return 'Trophy';
    if (/listen/.test(s)) return 'Headphones';
    if (/speak|talk|retell|discuss/.test(s)) return 'MessagesSquare';
    if (/read|story|text/.test(s)) return 'BookOpenText';
    if (/writ|handout|essay|letter|copybook/.test(s)) return 'PenLine';
    if (/grammar|tense|past|present|future|reported|passive|conditional/.test(s)) return 'Brain';
    if (/word|vocab|letter|phonics/.test(s)) return 'BookA';
    return 'Sparkles';
  }

  /* ---------- 1) the class card ---------- */
  const _card = heroCard;
  heroCard = function (x, k, cur) { // eslint-disable-line no-global-assign
    try {
      const { g, d, i } = x, s = startMin(g, d), e = endMin(g, d), today = i === 0;
      const past = !!x.past, done = past || (today && (doneOn(g, d) || nowMin() >= e)), now = today && !done && nowMin() >= s;
      const t = ((done || past) ? taughtOn(g, d) : null) || (!past && planned(g.lvl) ? curLes(g) : null);
      const W = t && planned(g.lvl) && weekOf(g.lvl, t.w), les = W && (W.lessons[t.l - 1] || W.lessons[0]);
      const when = past ? (iso(d) === iso(TODAY) ? 'Earlier today' : iso(d) === iso(addDays(TODAY, -1)) ? 'Yesterday' : `${WD3[d.getDay()]} ${d.getDate()} ${SHORTM(d.getMonth())}`)
        : today ? (done ? 'Today' : now ? 'Now' : 'Today') : i === 1 ? 'Tomorrow' : `${DAYS_LONG[wd(d)]} ${d.getDate()} ${SHORTM(d.getMonth())}`;
      let pill = '';
      if (done) pill = `<span class="h3-pill ok"><i>${ic('Check')}</i>Taught</span>`;
      else if (now) { const m = e - nowMin(); pill = `<span class="h3-pill live"><i></i>ends in ${m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'}</span>`; }
      else { const m = (today ? 0 : Math.round((d - day0()) / 6e4)) + s - nowMin(); if (m > 0) pill = `<span class="h3-pill">in ${m < 60 ? m + ' min' : m < 48 * 60 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' days'}</span>`; }
      const topic = les ? clean(t && lv(g.lvl) && lv(g.lvl).lad && typeof ladSub === 'function' ? ladSub(lv(g.lvl), weekOf(g.lvl, t.w), les, g) : les.subtopic) : '', book = LVNAME(g.lvl) || '';
      const line2 = t ? `Week ${t.w} · ${dayWord(g.lvl)} ${t.l}${book ? ' · ' + esc(book) : ''}` : esc(book);
      const ladU = t && lv(g.lvl) && lv(g.lvl).lad ? weekOf(g.lvl, t.w) : null, ladL = ladU ? (ladU.lessons || [])[t.l - 1] : null; const line2b = ladL && typeof ladPages === 'function' ? line2 + ' · ' + esc(ladPages(lv(g.lvl), ladU, ladL, g)) : line2; // 21 Dec: this group's own pages
      const open = past && t && planned(g.lvl) ? `data-push="lesson" data-lvl="${g.lvl}" data-w="${t.w}" data-l="${t.l}" data-g="${g.id}"` : openLessonAttr(g);
      const name = g.solo ? g.students[0].name + ' · Individual' : g.name;
      return `<button class="nx-hcard h3${done ? ' done' : ''}${past ? ' past' : ''}${k === cur ? ' cur' : ''}" data-hk="${k}" style="--c:${gColor(g)};--off:${k - cur}" ${open}>
        <span class="h3-top"><span class="h3-when">${ic('Clock')}${when} · ${hhmm(s)}–${hhmm(e)}</span>${pill}</span>
        <b class="h3-name">${esc(name)}</b>
        <span class="h3-les"><span class="h3-ico">${ic(done ? 'Check' : kindIcon(topic || book))}</span><span class="h3-tx"><b>${esc(topic || (t ? 'Week ' + t.w + ' · ' + dayWord(g.lvl) + ' ' + t.l : 'Open the register'))}</b><small>${topic ? line2b : esc(book)}</small></span><span class="h3-go">${ic('ChevronRight')}</span></span>
      </button>`;
    } catch (err) { return _card.apply(this, arguments); }
  };

  // two month pages: the back one tilted, the front one with a red top, ring holes, lines, and a clock badge (late)
  const OWE_ART = '<svg viewBox="0 0 44 44" aria-hidden="true">'
    + '<g transform="rotate(-12 18 24)"><rect x="6" y="9" width="24" height="26" rx="5" fill="#FFD6D3"/><rect x="6" y="9" width="24" height="8" rx="4" fill="#FF8A80"/></g>'
    + '<rect x="12" y="8" width="25" height="28" rx="5.5" fill="#fff" stroke="rgba(0,0,0,.08)"/>'
    + '<path d="M12 13.5a5.5 5.5 0 0 1 5.5-5.5h14A5.5 5.5 0 0 1 37 13.5V17H12z" fill="#FF3B30"/>'
    + '<rect x="17" y="5.5" width="2.6" height="6" rx="1.3" fill="#B3261E"/><rect x="29.4" y="5.5" width="2.6" height="6" rx="1.3" fill="#B3261E"/>'
    + '<rect x="16" y="21" width="13" height="2.4" rx="1.2" fill="#E5E5EA"/><rect x="16" y="26" width="9" height="2.4" rx="1.2" fill="#E5E5EA"/>'
    + '<circle cx="33" cy="32" r="7.5" fill="#FF9500" stroke="#fff" stroke-width="2"/><path d="M33 28.4V32l2.4 1.6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
    + '</svg>';
  const OK_ART = '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="9" y="8" width="26" height="28" rx="6" fill="#fff" stroke="rgba(0,0,0,.08)"/><path d="M9 14a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v3H9z" fill="#34C759"/><circle cx="31" cy="31" r="7.5" fill="#34C759" stroke="#fff" stroke-width="2"/><path d="M27.6 31.2l2.3 2.3 4-4.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';


  /* ---------- 2) Paid, Owe 2+, Birthday ---------- */
  function birthdayCard() {
    const L = typeof f20Birthdays === 'function' ? f20Birthdays() : [], x = L[0];
    const lab = `<span class="h3-lab pink">${ic('PartyPopper')}Birthday</span>${ic('ChevronRight', 'h3-chev')}`;
    if (!x) return `<button class="nx-card h3-mini" data-nxpush="bdays">${lab}<span class="h3-body"><span class="h3-none">Add birthdays in each student’s page</span></span></button>`;
    const n = x.days, left = n === 0 ? 'Today 🎉' : n === 1 ? 'Tomorrow' : n > 60 ? `in ${Math.round(n / 30.4)} months` : `in ${n} days`;
    const first = String(x.st.name).split(/\s+/)[0];
    return `<button class="nx-card h3-mini${n === 0 ? ' today' : ''}" data-nxpush="bdays">${lab}<span class="h3-body"><span class="h3-bd"><span class="h3-cal"><i>${SHORTM(x.date.getMonth()).toUpperCase()}</i><b>${x.date.getDate()}</b></span><span class="h3-bt"><b>${esc(first)}</b><small>${left}</small></span></span></span></button>`;
  }
  function widgets(oldW) {
    const rows = typeof f19PaidRows === 'function' ? f19PaidRows() : [];
    const ok = rows.reduce((a, r) => a + r.ok, 0), n = rows.reduce((a, r) => a + r.n, 0);
    const ym = payState().ym, no = Math.max(0, n - ok), ring = oldW.querySelector('.ffrg');
    const oweB = oldW.querySelector('.nx-wowe .big'), owe = oweB ? (oweB.textContent.match(/\d+/) || ['0'])[0] : String(ffOverdue().n);
    // the rings (one per group), then "paid | not paid" side by side, then every group
    return `<div class="nx-w2 h3-w">
      <button class="nx-card nx-wpay h3-pay" data-tab="4"><span class="h3-lab">${ic('Wallet')}Paid · ${SHORT(ym)}</span>
        <span class="h3-pr">${ring ? ring.outerHTML : ''}<span class="h3-two"><span class="h3-ok"><b>${ok}</b><small>paid</small></span><span class="h3-no"><b>${no}</b><small>not paid</small></span></span></span>
        <span class="h3-gl">${rows.map((r) => `<span><span class="nm"><i style="background:${r.col}"></i>${esc(r.name)}</span><b>${r.ok}/${r.n}</b></span>`).join('')}</span></button>
      <div class="h3-col">
        <button class="nx-card h3-mini" data-nxpush="owe2"><span class="h3-lab">${ic('CalendarX2')}Owe 2+ mo</span>${ic('ChevronRight', 'h3-chev')}<span class="h3-body"><span class="h3-owe${+owe ? '' : ' z'}"><span class="h3-otile">${+owe ? OWE_ART : OK_ART}</span><span class="h3-ot"><b>${owe}</b><small>${+owe === 1 ? 'student' : 'students'}</small></span></span></span></button>
        ${birthdayCard()}
      </div></div>`;
  }

  /* ---------- 3) Course progress ---------- */
  function finishDate(g, left) { // the day of the last lesson, counting the class's own lesson days from tomorrow
    if (left <= 0) return null; let n = 0;
    for (let i = 1; i < 500; i++) { const dt = addDays(TODAY, i); if (hasLesson(g, dt) && ++n >= left) return dt; }
    return null;
  }
  let shownG = null; // the class the course card shows now
  function autoGroup(gs) { // the same order as the big class card: today's classes by time (on now / next), else the next lesson day
    try {
      const L = typeof heroList === 'function' ? heroList() : [];
      const open = L.filter((x) => x.i > 0 || !(doneOn(x.g, x.d) || nowMin() >= endMin(x.g, x.d)));
      const hit = [...open, ...L].find((x) => gs.includes(x.g)); if (hit) return hit.g;
      for (let i = 1; i < 15; i++) { const d = addDays(TODAY, i), n = gs.filter((x) => hasLesson(x, d)).sort((a, b) => startMin(a, d) - startMin(b, d)); if (n.length) return n[0]; }
    } catch (e) { /* the old rule */ }
    return null;
  }
  function courseCard() {
    const gs = S.groups.filter((g) => g.students.length && planned(g.lvl)); if (!gs.length) return '';
    // 2 Dec (user): the card follows the day - the class on now, then the next one; after today's last class, the next upcoming one.
    // A chip he taps holds only until the class of the moment changes.
    const auto = autoGroup(gs), man = gById(T.ffg) && gs.includes(gById(T.ffg)) && (T.ffgAt || '') === (auto ? auto.id : '') ? gById(T.ffg) : null;
    const g = man || auto || gs.find((x) => ((coursePct(x) || { p: 1 }).p < 1)) || gs[0], col = gColor(g);
    shownG = g.id;
    const L0 = lv(g.lvl), U = (L0 && L0.units) || [], cl = curLes(g), cp = coursePct(g) || { p: 0, done: 0, total: 0, weeks: U.length, w: cl.w };
    const pct = Math.round(cp.p * 100), left = cp.total - cp.done, fin = finishDate(g, left);
    const chips = gs.length > 1 ? `<div class="h3-chips" data-noswipe>${gs.map((x) => `<button class="${x === g ? 'on' : ''}" style="--gc:${gColor(x)}" data-h3g="${x.id}"><i></i>${esc(x.solo ? x.students[0].name : x.name)}</button>`).join('')}</div>` : '';
    // C "Shooting star" (his pick, 2 Dec): the big percent on the left, a hairline line with a dot for every week,
    // the progress is a star with a long soft golden tail, a glow around it and sparks drifting back (while Home is open)
    const p = Math.max(0, Math.min(1, cp.p)), P = (p * 100).toFixed(2), going = left > 0 && p > 0.02;
    const dots = U.map((u, k) => { const x = U.length > 1 ? (k / (U.length - 1)) * 100 : 0, w = k + 1; return `<i class="${left <= 0 || w < cl.w ? 'd' : ''}" style="left:${x.toFixed(2)}%"></i>`; }).join('');
    const finTx = left > 0 ? (fin ? `${WD3[fin.getDay()]} ${fin.getDate()} ${SHORTM(fin.getMonth())}` : `${left} left`) : 'Done';
    const sparks = going ? [[-6, 0], [5, .25], [-3, .5], [7, .75], [-8, 1], [3, 1.2]].map(([dy, dl]) => `<i class="h3s-k" style="--dy:${dy}px;animation-delay:${dl}s"></i>`).join('') : '';
    return `<div class="nx-card h3-course h3s" data-noswipe style="--c:${col};--h3p:${P}%;--h3pp:${p.toFixed(4)}">
      <span class="h3-lab">${ic('BookOpen')}Course progress</span>${chips}
      <div class="h3-cb">
        <div class="h3s-row"><span class="h3s-pct"><span class="h3-pc" data-v="${pct}">${pct}</span><small>%</small></span><span class="h3s-tx"><b>${esc(LVNAME(g.lvl))}</b><small>${left > 0 ? `Week ${Math.min(cl.w, U.length)} of ${U.length} · ${cp.done} of ${cp.total} lessons` : `All ${U.length} weeks · ${cp.total} lessons`}</small></span></div>
        <div class="h3s-line"><span class="h3s-rail"></span>${dots}<span class="h3s-tail"></span>
          <div class="h3s-go">${going ? '<span class="h3s-glow"></span><span class="h3s-sp">' + sparks + '</span>' : ''}<span class="h3s-star${left > 0 ? '' : ' end'}"></span></div></div>
        <div class="h3-ml"><span>Start</span><span class="f">${left > 0 ? 'Finish · ' : ''}<b>${finTx}</b></span></div>
      </div></div>`;
  }

  /* ---------- put them into Home ---------- */
  const _home = PAGES[0];
  PAGES[0] = function () {
    const h = _home.apply(this, arguments);
    if (!h.includes('nx-w2') && !h.includes('nx-course')) return h;
    try {
      const t = document.createElement('template'); t.innerHTML = h;
      const w = t.content.querySelector('.nx-w2'); if (w) { const d = document.createElement('div'); d.innerHTML = widgets(w); w.replaceWith(d.firstElementChild); }
      const was = shownG;
      const c = t.content.querySelector('.nx-course'); if (c) { const d = document.createElement('div'); d.innerHTML = courseCard(); if (d.firstElementChild) c.replaceWith(d.firstElementChild); else c.remove(); }
      // 2 Dec (user): the percent counted up again by itself. Home is rebuilt in place every minute (the clock) and after any
      // save; that replayed every opening animation. Now they play when Home is opened (or the class changes); a rebuild
      // in place shows everything finished.
      const play = !built || switching || was !== shownG; built = true;
      void play; // 14 Dec (engine): Home shows final numbers at once; no count-up, no animation pass after each rebuild
      return t.innerHTML;
    } catch (e) { return h; }
  };

  let built = false, switching = false;
  const APPEAR = new Set(['nxRise', 'nxRing', 'ffseg', 'h-in', 'ffbar', 'h-bar', 'nxGrowX', 'nxGrowY', 'h3In', 'h3Trail', 'h3Fly', 'h3Dot']);
  function quiet() { // the opening animations of Home end at once (the gentle live ones - glow, sparks - keep running)
    const p = R && R.pages[0]; if (!p) return;
    try { p.getAnimations({ subtree: true }).forEach((a) => { try { if (APPEAR.has(a.animationName)) a.finish(); } catch (x) { /* one that cannot end */ } }); } catch (e) { /* plays as before */ }
  }
  // the percent counts up with the ring (only when Home is the tab you look at)
  function countUp() {
    const p = R && R.pages[0]; if (!p || T.tab !== 0) return;
    p.querySelectorAll('.h3-pc').forEach((el) => {
      const v = +el.dataset.v || 0, t0 = performance.now(), D = 1000;
      const step = (now) => { const x = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - x, 3); el.textContent = Math.round(v * e); if (x < 1 && el.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  // play the course card again when Home is opened (the rings and bars already replay; our animations too)
  const replay = () => { const p = R && R.pages[0]; if (!p) return;
    try { p.getAnimations({ subtree: true }).forEach((a) => { if (a.animationName && /^h3/.test(a.animationName)) { a.currentTime = 0; a.play(); } }); } catch (e) { /* fine */ }
    countUp(); };
  const _go = goTab;
  goTab = function (i) { const was = T.tab; switching = i === 0 && was !== 0; let r; try { r = _go.apply(this, arguments); } finally { switching = false; } live(); return r; }; // 14 Dec (engine): no replay when Home opens // eslint-disable-line no-global-assign
  // the fuel only flows while Home is on screen: another tab, or a screen opened on top, pauses it (no work in the background)
  function live() { const on = T.tab === 0 && !(T.push && T.push.length) && !T.sheet && !document.hidden; /* 2 Dec: also paused under a pop-up */ document.documentElement.classList.toggle('h3-live', on); }
  document.addEventListener('visibilitychange', live);
  if (typeof syncScreen === 'function') { const _ss = syncScreen; syncScreen = function () { const r = _ss.apply(this, arguments); live(); return r; }; } // eslint-disable-line no-global-assign
  if (typeof syncSheet === 'function') { const _sh = syncSheet; syncSheet = function () { const r = _sh.apply(this, arguments); live(); return r; }; } // eslint-disable-line no-global-assign
  setTimeout(live, 0);

  // a group chip: only the course card changes, in place, and plays again
  const _click = home2Click;
  home2Click = function (b, d) { // eslint-disable-line no-global-assign
    if (d && d.h3g) {
      T.ffg = d.h3g; const a0 = autoGroup(S.groups.filter((g) => g.students.length && planned(g.lvl))); T.ffgAt = a0 ? a0.id : '';
      const old = R && R.pages[0] && R.pages[0].querySelector('.h3-course');
      if (old) { const x = document.createElement('div'); x.innerHTML = courseCard(); const n = x.firstElementChild; if (n) { const sc = old.querySelector('.h3-chips'), left = sc ? sc.scrollLeft : 0; old.replaceWith(n); const ns = n.querySelector('.h3-chips'); if (ns) ns.scrollLeft = left; countUp(); } }
      else draw();
      return true;
    }
    return _click.apply(this, arguments);
  };
})();
