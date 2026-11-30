'use strict';
/* fix30 (30 Nov 2026, his bug list). Loaded last.
   1. Payment sheet: Approve works when a discount makes the month free (0 so'm). Before, it said "Type the amount first" under the
      sheet (the message was drawn BEHIND the sheet, so the button looked dead). A discount over several months is shared out
      month by month (before, all of it went on the first month and the part above its price was lost).
   2. An individual lesson: Came / Canceled / Moved show at once (the page was not drawn again until you went back).
   3. Share all: the files are fetched first, then the share sheet opens at once (Android only allows it for a few seconds
      after a tap; fetching 5 files took longer, so nothing opened).
   4. Student page: how an individual pays, month by month, when it changes between months. */

/* ---------- 1. Approve ---------- */
approvePay = function () { // eslint-disable-line no-global-assign
  const s = T.sheet, g = s && gById(s.g), st = g && stuOf(g, s.sid); if (!st) return;
  const amt = numOf('nx-amt'), sel = payMonthsOf(g, st).filter((x) => (s.months || []).includes(x.m));
  if (!sel.length) return toast('Choose a month first');
  // 30 Nov (his phone): 0 so'm is allowed only when the discount covers everything still owed for the chosen months.
  // Before, a 300 000 discount on a 900 000 month with the amount cleared to 0 saved the discount, paid nothing and said "free".
  const owed = sel.reduce((a, x) => a + x.left, 0), disc = s.mode === 'disc' ? Math.max(0, s.disc || 0) : 0, free = amt <= 0 && disc > 0 && disc >= owed - 1;
  if (amt <= 0 && disc > 0 && !free) return toast(`Type the amount (${fmtSum(Math.max(0, owed - disc))} so'm), or take off all ${fmtSum(owed)}`);
  if (amt <= 0 && !free) return toast('Type the amount first');
  const undo = [], made = [], gave = [];
  if (s.join) { const m = sel[0].m, was = S.pay.sfee[st.id + '|' + m]; applyFee(g, st, m, s.join, false); undo.push(() => { if (was == null) delete S.pay.sfee[st.id + '|' + m]; else S.pay.sfee[st.id + '|' + m] = was; }); }
  if (disc > 0) { // oldest month first, each up to what it still needs; anything left goes on the last month
    let left = disc;
    sel.forEach((x, i) => { if (left <= 0) return; const put = i === sel.length - 1 ? left : Math.min(left, x.left); if (put <= 0) return;
      const k = st.id + '|' + x.m, was = S.pay.sdisc[k]; S.pay.sdisc[k] = (was || 0) + put; left -= put; gave.push(x.m);
      undo.push(() => { if (was == null) delete S.pay.sdisc[k]; else S.pay.sdisc[k] = was; }); });
  }
  let rest = amt; // each chosen month gets what it still needs; anything left goes on the last one
  if (rest > 0) sel.forEach((x, i) => { const need = Math.max(0, chargeOf(g, st, x.m) - paidIn(st.id, x.m)), put = i === sel.length - 1 ? rest : Math.min(rest, need); if (put > 0) { const p = addPay(st.id, x.m, put); p.by = s.by === 'cash' ? 'cash' : 'card'; made.push(p); rest -= put; } });
  try { const l = tbRead(); l.forEach((e) => { const p = made.find((q) => q.id === e.id); if (p) e.by = p.by; }); localStorage.setItem(TB_KEY, JSON.stringify(l)); } catch (e) { /* Budget asks anyway */ }
  save(); closeSheetNow();
  const what = free ? `${sel.map((x) => SHORT(x.m)).join(' + ')} · free (discount ${fmtSum(disc)} so'm)` : `${sel.map((x) => SHORT(x.m)).join(' + ')} · ${fmtSum(amt)} so'm${disc ? ` · ${fmtSum(disc)} off` : ''}`;
  setTimeout(() => { draw(); payToast(`${st.name} · ${what}`, () => { S.pay.pays = S.pay.pays.filter((x) => !made.includes(x)); made.forEach((p) => tbSend('del', p)); undo.forEach((f) => f()); }); }, 60);
};

/* ---------- 2. Came / Canceled / Moved show at once ---------- */
{
  const _ss = soloSet;
  soloSet = function () { // eslint-disable-line no-global-assign
    const had = !!T.sheet, r = _ss.apply(this, arguments);
    if (!had) draw(); // on the lesson page (no sheet was open): draw it again now
    return r;
  };
}

/* ---------- 3. Share all ---------- */
{
  const ready = new Set(), noHtml = new Set();
  const _pg = packGet;
  packGet = function (name) { // eslint-disable-line no-global-assign
    const p = _pg(name); p.then(() => ready.add(name), () => ready.delete(name)); return p;
  };
  const isReady = (name) => ready.has(name) && !!packBlobs[name];
  const kindsOf = (key) => { const P = PACKS[key] || {}; return PK_KINDS.filter(([k]) => P[k]); };
  const btnOf = (key) => document.querySelector(`[data-packshareall="${CSS.escape(key)}"]`);
  const label = (b, html) => { if (!b) return; if (b._f30 == null) b._f30 = b.innerHTML; b.innerHTML = html; };
  const reset = (b) => { if (!b) return; b.classList.remove('f30-wait', 'f30-ready'); if (b._f30 != null) { b.innerHTML = b._f30; b._f30 = null; } };
  packShareAll = async function (key, title) { // eslint-disable-line no-global-assign
    const P = PACKS[key]; if (!P) return;
    const kinds = kindsOf(key), b = btnOf(key), names = kinds.map(([k]) => P[k][0]);
    if (!names.every(isReady)) { // step 1: get the files (the share sheet would not be allowed to open after this wait)
      b && b.classList.add('f30-wait'); label(b, `${ic('Download')} Getting ${names.length} files…`);
      try { await Promise.all(names.map((n) => packGet(n))); } catch (e) { reset(b); return toast('Connect to the internet once to get these files'); }
      if (!document.body.contains(b)) return toast('Files ready. Tap Share all again');
      b.classList.remove('f30-wait'); b.classList.add('f30-ready'); label(b, `${ic('Share2')} Tap to send ${names.length} files`);
      return;
    }
    let files; try { files = await Promise.all(kinds.map(([k, name]) => packFile(key, k, `${title} - ${name}`))); } catch (e) { reset(b); return toast('Connect to the internet once to get these files'); }
    let send = noHtml.has(key) ? files.filter((f) => f.type !== 'text/html') : files;
    if (navigator.canShare && !navigator.canShare({ files: send }) && send.some((f) => f.type === 'text/html')) send = send.filter((f) => f.type !== 'text/html');
    if (navigator.canShare && send.length && navigator.canShare({ files: send })) {
      try { await navigator.share({ files: send, title }); reset(b); if (send.length < files.length) toast('Sent the PDFs. Send the TV slides on their own'); }
      catch (e) {
        if (e && e.name === 'AbortError') { reset(b); return; } // you closed the share sheet
        noHtml.add(key); b && b.classList.add('f30-ready'); label(b, `${ic('Share2')} Tap again to send`); toast('Tap again to send');
      }
      return;
    }
    reset(b);
    files.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }, i * 400));
    toast('Saved. Find them in your downloads');
  };
}

/* ---------- 5. Paying by the lesson: which days the money covers (user, 30 Nov) ----------
   "Oldest first" (as before) or "I choose": the days you tick get the money first (oldest first among them), the rest of the
   money goes to the other days, oldest first. The money itself never changes, only which days it covers.
   S.pay.pick[student] = { on: true, d: { 'YYYY-MM-DD': 1 } } */
const f30Pick = (sid) => ((S.pay.pick || {})[sid]) || null;
f19Days = function (g, st) { // eslint-disable-line no-global-assign
  const cur = f19Cur(), items = [], P = f30Pick(st.id), mine = P && P.on ? P.d || {} : null;
  let money = S.pay.pays.filter((p) => p.sid === st.id).reduce((a, p) => a + p.amount, 0);
  const all = savedDates(g).slice().sort();
  for (let m = firstMonth(g, st); m <= cur; m = ymAdd(m, 1)) {
    const charge = chargeOf(g, st, m), days = all.filter((k) => k.startsWith(m) && rec(g, fromIso(k)).get(st.id) !== 'absent');
    if (!days.length) { items.push({ blank: true, need: charge }); continue; }
    const per = charge / days.length; days.forEach((k) => items.push({ k, m, need: per }));
  }
  const give = (x) => { const got = Math.min(money, x.need); money -= got; x.got = got; };
  if (mine) { items.filter((x) => !x.blank && mine[x.k]).forEach(give); items.filter((x) => x.got == null).forEach(give); } else items.forEach(give);
  return items.filter((x) => !x.blank).map((x) => ({ k: x.k, m: x.m, need: x.need, rem: x.need - x.got, st: x.need <= 0 ? 'free' : x.got >= x.need - 0.5 ? 'paid' : x.got > 0 ? 'part' : 'no', picked: !!(mine && mine[x.k]) }));
};
SHEETS.f30days = function (s) {
  const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st) return '';
  const P = f30Pick(st.id), on = !!(P && P.on), days = f19Days(g, st), paid = days.filter((d) => d.st === 'paid').length;
  const byM = []; days.slice().reverse().forEach((d) => { let b = byM.find((x) => x.m === d.m); if (!b) byM.push(b = { m: d.m, l: [] }); b.l.push(d); });
  const lab = { paid: 'Paid', part: 'Part paid', no: 'Not paid', free: 'Free' };
  const row = (d) => `<button class="nx-row f30-day f30-${d.st}" ${on ? `data-f30pk="${g.id}|${st.id}|${d.k}"` : 'disabled'}><span class="f30-tick${d.picked ? ' on' : ''}">${d.picked ? ic('Check') : ''}</span><span class="nx-tx"><b>${shortDay(d.k)}</b><small class="${d.st === 'paid' ? 'f30ok' : d.st === 'free' ? '' : 'f30no'}">${lab[d.st]}</small></span></button>`;
  return `<div class="tp-sh-h"><span></span><b>Paid days</b><button class="tp-back strong" data-closesheet>Done</button></div>
    <p class="nx-note c">${esc(st.name)} · ${paid} of ${days.length} lesson days paid</p>
    <div class="nx-seg" data-noswipe><button class="${on ? '' : 'on'}" data-f30pick="${g.id}|${st.id}|0">Oldest first</button><button class="${on ? 'on' : ''}" data-f30pick="${g.id}|${st.id}|1">I choose</button></div>
    <p class="nx-note">${on ? 'Tick the days that were paid. The money goes to the ticked days first, then to the oldest other days.' : 'The money pays for the oldest lessons first. Choose “I choose” to tick the days yourself.'}</p>
    ${byM.map((b) => `<div class="nx-sec">${ymName(b.m)}</div><div class="nx-list">${b.l.map(row).join('')}</div>`).join('') || '<p class="nx-empty">No lessons marked yet.</p>'}`;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-f30pick],[data-f30pk]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  S.pay.pick = S.pay.pick || {};
  if (b.dataset.f30pick) { const [, sid, v] = b.dataset.f30pick.split('|'), P = S.pay.pick[sid] || (S.pay.pick[sid] = { on: false, d: {} });
    P.on = v === '1';
    if (P.on && !Object.keys(P.d).length) { const g = gById(T.sheet.g), st = g && stuOf(g, sid); if (st) f19Days(g, st).forEach((d) => { if (d.st === 'paid') P.d[d.k] = 1; }); } // start from what is paid now
  } else { const [, sid, k] = b.dataset.f30pk.split('|'), P = S.pay.pick[sid] || (S.pay.pick[sid] = { on: true, d: {} }); if (P.d[k]) delete P.d[k]; else P.d[k] = 1; }
  save(); draw();
}, true);

/* ---------- 6. Student page: a discount saved on a month is shown, and can be taken off (30 Nov, his phone) ----------
   "Why is it 900 000 a month and he owes 600 000?" - a 300 000 discount was saved on November by the Payment sheet. Now the card says so. */
{
  const sp0 = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = sp0.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st) return h;
      const cur = ymOf(TODAY);
      classesOf(st).all.forEach(({ g: x, st: s }) => {
        if (!hasFee(x)) return;
        const lines = [-5, -4, -3, -2, -1, 0, 1].map((k) => ymAdd(cur, k)).map((m) => ({ m, d: (S.pay.sdisc || {})[s.id + '|' + m] || 0 })).filter((r) => r.d > 0).map((r) => {
          const c = chargeOf(x, s, r.m);
          return `<div class="f30-disc"><span><b>${MONTHS[+r.m.slice(5) - 1]}</b> · <i>${fmtSum(c + r.d)}</i> − <i>${fmtSum(r.d)}</i> discount = <i class="t">${fmtSum(c)} so'm</i></span><button class="tp-pill" data-f30undisc="${s.id}|${r.m}|${x.id}">Remove discount</button></div>`;
        }).join('');
        if (lines) h = h.replace(`<button class="nx-btn" data-nxpay="${x.id}|${s.id}">`, (m0) => lines + m0);
      });
    } catch (e) { /* the page stays as it was */ }
    return h;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-f30undisc]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [sid, m, gid] = b.dataset.f30undisc.split('|'), k = sid + '|' + m, was = (S.pay.sdisc || {})[k], g = gById(gid), st = g && stuOf(g, sid); if (was == null) return;
    delete S.pay.sdisc[k]; save(); draw();
    payToast(`${st ? st.name + ' · ' : ''}${MONTHS[+m.slice(5) - 1]}: discount removed · ${fmtSum(g && st ? chargeOf(g, st, m) : 0)} so'm`, () => { S.pay.sdisc[k] = was; save(); draw(); });
  }, true);
}

/* ---------- 4. Student page: how an individual pays, month by month ---------- */
{
  const sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st || !hasFee(g)) return h;
      // paying by the lesson: which days are paid, and a way to choose them
      classesOf(st).all.forEach(({ g: x, st: s }) => {
        if (!hasFee(x) || f19Mode(x, s) !== 'single') return;
        const days = f19Days(x, s), paid = days.filter((d) => d.st === 'paid').length, P = f30Pick(s.id);
        const card = `<button class="nx-row f30-prow" data-sheet="f30days" data-g="${x.id}" data-sid="${s.id}"><span class="nx-tile" style="--c:#34C759">${ic('Check')}</span><span class="nx-tx"><b>Paid days${x.solo ? '' : ' · ' + esc(x.name)}</b><small>${paid} of ${days.length} paid · ${P && P.on ? 'you chose the days' : 'oldest first'}</small></span>${chev()}</button>`;
        h = h.replace('<div class="nx-sec">Details</div>', () => `<div class="nx-list">${card}</div><div class="nx-sec">Details</div>`);
      });
      if (!(S.pay.shist || {})[st.id]) return h;
      const cur = ymOf(TODAY), mons = [-3, -2, -1, 0, 1].map((k) => ymAdd(cur, k)).filter((m) => m >= ([S.pay.start || m, firstMonth(g, st)].sort().pop()) || m >= cur);
      const rows = mons.map((m) => { const one = f19Mode(g, st, m) === 'single'; return `<span class="${m === cur ? 'paid' : ''}"><b>${f19Mon(m)}</b><small>${one ? 'By lesson' : 'By month'} · ${fmtSum(f19PriceAt(g, st, m))}</small></span>`; }).join('');
      const card = `<div class="nx-card"><div class="nx-ch"><b>${ic('Wallet')} How ${esc(st.name.split(' ')[0])} pays</b><button class="tp-pill" data-sheet="nxedit" data-g="${g.id}" data-sid="${st.id}">Change</button></div><div class="f19-days">${rows}</div></div>`;
      h = h.replace('<div class="nx-sec">Details</div>', () => `${card}<div class="nx-sec">Details</div>`);
    } catch (e) { /* the page stays as it was */ }
    return h;
  };
}
