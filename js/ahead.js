/* ---------- Pay ahead for a student who pays by the lesson (user, 4 Dec 2026) ----------
   He: "an individual student paid for the next lesson as well; I have no option to cover the next day".
   Cause: the Pay pop-up only listed lessons already done; with nothing owed it said "Nothing to pay" and Approve was off.
   Now: a "Pay ahead" row shows the next lesson days from the schedule. Lessons already covered by money paid before show
   "Paid ahead"; tap a later day = the amount grows by one lesson price for each day up to it (tap the last one again = one less).
   The money is saved as a normal payment; the ledger already keeps the extra as credit and uses it when the next lessons are marked. */
{
  const AHEAD_MAX = 8;
  const single = (g, st) => { try { return f19Mode(g, st) === 'single'; } catch (e) { return isSingle(g); } };
  const price = (g, st) => { try { return +f19Price(g, st) || 0; } catch (e) { return +(planOf(g) || {}).rate || 0; } };
  const lab = (k) => `${+k.slice(8)} ${SHORT(k.slice(0, 7))}`;
  // the next lesson days that are not marked yet (today's lesson counts while it is not saved)
  function nextDays(g) {
    const done = new Set(savedDates(g)), out = [], d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
    for (let i = 0; i < 120 && out.length < AHEAD_MAX; i++, d.setDate(d.getDate() + 1)) { const k = iso(d); if (!done.has(k) && hasLesson(g, d)) out.push(k); }
    return out;
  }
  const creditOf = (g, st) => { try { return Math.max(0, ledger(g, st, ymOf(TODAY)).credit || 0); } catch (e) { return 0; } };
  window.aheadLessons = (g, st) => { const p = price(g, st); return p > 0 ? Math.floor((creditOf(g, st) + 1) / p) : 0; };

  const _pay = SHEETS.nxpay;
  SHEETS.nxpay = function (s) {
    let h = _pay.apply(this, arguments);
    try {
      const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st || !single(g, st)) return h;
      const p = price(g, st); if (!(p > 0)) return h;
      const days = nextDays(g); if (!days.length) return h;
      const have = Math.min(days.length, aheadLessons(g, st)), k = Math.max(0, Math.min(s.ahead || 0, days.length - have));
      const m = h.match(/id="nx-amt"[^>]*value="([^"]*)"/), base = +((m && m[1]) || '').replace(/\D/g, '') || 0;
      if (k && s.amt == null) { // the amount = what is owed + one price for each lesson ahead
        const amt = base + k * p; h = h.replace(/(id="nx-amt"[^>]*value=")[^"]*"/, (a, x) => `${x}${fmtSum(amt)}"`);
      }
      const chips = days.map((d, i) => {
        if (i < have) return `<span class="paid"><b>${lab(d)}</b><small>Paid ahead</small></span>`;
        const n = i - have + 1, on = n <= k;
        return `<button class="${on ? 'will' : ''}" data-ahead="${n}"><b>${lab(d)}</b><small>${on ? '+' + fmtSum(n * p) : 'Next'}</small></button>`;
      }).join('');
      const note = have ? `${have} lesson${have > 1 ? 's' : ''} already paid ahead. ` : '';
      const block = `<div class="nx-lab">Pay ahead</div><div class="f19-days pay ah-days" data-noswipe>${chips}</div><p class="nx-note ah-note">${note}Tap a lesson day to pay up to it.</p>`;
      h = h.replace('<p class="nx-note">Nothing to pay right now.</p>', '<p class="nx-note">Nothing owed now.</p>');
      h = h.replace('<div class="nx-seg" data-noswipe><button class="', () => block + '<div class="nx-seg" data-noswipe><button class="');
      if (k) h = h.replace(/<button class="nx-btn big" data-nxapprove disabled>/, '<button class="nx-btn big" data-nxapprove>');
      if (k) h = h.replace(/(<p class="nx-note c">)[^<]*(<\/p>)/, (a, x, y) => `${x}Includes ${k} lesson${k > 1 ? 's' : ''} ahead (${fmtSum(k * p)} so'm). Tap the amount to change it.${y}`);
    } catch (e) { /* the pop-up stays as it was */ }
    return h;
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ahead]'); if (!b || !T.sheet || T.sheet.s !== 'nxpay') return;
    e.preventDefault(); e.stopPropagation();
    const n = +b.dataset.ahead, s = T.sheet; s.ahead = (s.ahead || 0) === n ? n - 1 : n; s.amt = null; draw();
  }, true);

  // Approve with nothing owed: the money goes on this month and becomes credit for the next lessons
  const _approve = approvePay;
  approvePay = function () { // eslint-disable-line no-global-assign
    const s = T.sheet, g = s && gById(s.g), st = g && stuOf(g, s.sid);
    if (!st || !single(g, st) || payMonthsOf(g, st).some((x) => (s.months || []).includes(x.m))) return _approve.apply(this, arguments);
    const amt = numOf('nx-amt'); if (amt <= 0) return toast('Type the amount first');
    const m = ymOf(TODAY), p = addPay(st.id, m, amt); p.by = s.by === 'cash' ? 'cash' : 'card';
    try { const l = tbRead(); l.forEach((x) => { if (x.id === p.id) x.by = p.by; }); localStorage.setItem(TB_KEY, JSON.stringify(l)); } catch (er) { /* Budget asks anyway */ }
    save(); closeSheetNow();
    const n = aheadLessons(g, st);
    payToast(`${st.name} · paid ahead · ${fmtSum(amt)} so'm${n ? ' · ' + n + ' lesson' + (n > 1 ? 's' : '') : ''}`, () => { S.pay.pays = S.pay.pays.filter((x) => x !== p); tbSend('del', p); });
  };
}

/* 4 Dec 2026 (user: "she paid for 7 Dec too, but I can't see Paid written on 7 Dec"): the calendar marked only lessons already done.
   Now the next lesson days that the money paid ahead covers say "Paid" too (same look). The "Paid days" row counts them as well. */
{
  const upcoming = (g) => { const done = new Set(savedDates(g)), out = [], d = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
    for (let i = 0; i < 400 && out.length < 60; i++, d.setDate(d.getDate() + 1)) { const k = iso(d); if (!done.has(k) && hasLesson(g, d)) out.push(k); } return out; };
  window.aheadDays = (g, st) => { try { const n = aheadLessons(g, st); return n > 0 ? upcoming(g).slice(0, n) : []; } catch (e) { return []; } };
  const cal = soloCal;
  soloCal = function (g) { // eslint-disable-line no-global-assign
    let h = cal.apply(this, arguments);
    try {
      const st = g.students[0]; if (!st || !hasFee(g) || f19Mode(g, st) !== 'single') return h;
      const A = new Set(aheadDays(g, st)); if (!A.size) return h;
      h = h.replace(/(class="ic-d [^"]*)(" data-solod="[^|"]+\|(\d{4}-\d\d-\d\d)"[^>]*><b>\d+<\/b>)/g, (all, a, b, k) => (A.has(k) && !/f19-pd/.test(a) ? `${a} f19-pd ah-pd${b}<small>Paid</small>` : all));
    } catch (e) { /* plain calendar */ }
    return h;
  };
  const sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st) return h;
      classesOf(st).all.forEach(({ g: x, st: s }) => {
        if (!hasFee(x) || f19Mode(x, s) !== 'single') return; const n = aheadDays(x, s).length; if (!n) return;
        h = h.replace(new RegExp(`(data-sheet="f30days" data-g="${x.id}" data-sid="${s.id}"[\\s\\S]*?<small>\\d+ of \\d+ paid)`), (all) => `${all} · ${n} ahead`);
      });
    } catch (e) { /* the page stays as it was */ }
    return h;
  };
}
