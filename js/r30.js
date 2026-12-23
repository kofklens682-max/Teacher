'use strict';
/* r30 (30 Nov 2026 evening round, DRAFT). Loaded last.
   His words: "I choose fixed price 900 000 and it still shows they owe 600 000. That's the problem of logic."
   Cause: one month's price can be changed in 7 places (the price, an own price for one month, a discount on that month,
   a group discount, % discount rules, free lessons, the price history). The card showed only the price; the debt used all 7.
   1. billOf(): ONE place that explains a month: price, then every thing that changes it, = what is owed. It always adds up to
      chargeOf() (anything it cannot name is shown as "Other change", never hidden).
   2. Student page: the bill of the month on screen and of every owed month that is changed by something, each change with
      its own Remove button (Undo 8 s). Replaces the 10.9.1 "discount" lines.
   3. Edit -> new price for a month: an old "own price" typed for those months is cleared (the newest choice wins). */

/* ---------- 1. the bill of one month ---------- */
function billOf(g, st, ym) {
  const P = S.pay, k = st.id + '|' + ym, single = g.solo ? isSingle(g, ym) : isSingle(g);
  const price = typeof f19PriceAt === 'function' ? f19PriceAt(g, st, ym) : (P.stuFee[st.id] ?? (planOf(g) || {})[single ? 'rate' : 'fee'] ?? 0);
  const charge = chargeOf(g, st, ym), lines = [];
  let run;
  if (single) {
    const came = lessonsCame(g, st, ym), fr = P.sfree && P.sfree[k], free = fr === 'all' ? came : Math.min(came, +fr || 0);
    run = came * price;
    lines.push({ t: `${came} lesson${came === 1 ? '' : 's'} × ${fmtSum(price)}`, v: run, base: 1 });
    if (free) { lines.push({ t: `${free} free lesson${free === 1 ? '' : 's'}`, v: -free * price, rm: 'free' }); run -= free * price; }
    const ds = typeof dscFor === 'function' ? dscFor(g, st, ym) : [];
    if (ds.length) { const per = dscApply(price, ds), cut = (came - free) * (price - per); if (cut) { lines.push({ t: `Discount ${ds.map((d) => dscText(d, true)).join(', ')}`, v: -cut }); run -= cut; } }
    const sd = (P.sdisc && P.sdisc[k]) || 0; if (sd) { lines.push({ t: 'Discount', v: -Math.min(sd, run), rm: 'disc' }); run = Math.max(0, run - sd); }
  } else {
    const own = P.sfee && P.sfee[k];
    if (own != null) {
      lines.push({ t: 'Price', v: price, base: 1 });
      lines.push({ t: `Own price for ${MONTHS[+ym.slice(5) - 1]} only`, v: own - price, rm: 'own', set: own });
      run = own;
    } else {
      run = price; lines.push({ t: 'Price', v: price, base: 1 });
      const skip = P.dex && (P.dex[g.id + '|' + ym] || []).includes(st.id), gd = skip ? 0 : (P.disc || {})[g.id + '|' + ym] || 0;
      if (gd) { lines.push({ t: 'Whole-group discount', v: -Math.min(gd, run) }); run = Math.max(0, run - gd); }
      const sd = (P.sdisc || {})[k] || 0; if (sd) { lines.push({ t: 'Discount', v: -Math.min(sd, run), rm: 'disc' }); run = Math.max(0, run - sd); }
      const ds = typeof dscFor === 'function' ? dscFor(g, st, ym) : [];
      if (ds.length) { const after = dscApply(run, ds); if (after !== run) { lines.push({ t: `Discount ${ds.map((d) => dscText(d, false)).join(', ')}`, v: after - run }); run = after; } }
    }
  }
  if (run !== charge) lines.push({ t: 'Other change', v: charge - run }); // never hide a difference
  const paid = paidIn(st.id, ym), mv = single || typeof crMoves !== 'function' ? { in: [], out: [] } : crMoves(g, st, ym); // 23 Dec: overpaid money moved between months
  mv.in.forEach((x) => lines.push({ t: `Paid too much in ${MONTHS[+x.m.slice(5) - 1]}`, v: -x.amt }));
  const come = mv.in.reduce((a, x) => a + x.amt, 0);
  return { ym, single, price, charge: charge - come, lines, changed: lines.length > 1 || mv.out.length > 0, paid, out: mv.out };
}

/* ---------- 2. student page ---------- */
{
  const mName = (m) => MONTHS[+m.slice(5) - 1];
  const row = (l, b, sid, gid) => `<div class="r30-l${l.v < 0 ? ' neg' : ''}"><span>${esc(l.t)}${l.rm ? ` <button class="r30-rm" data-r30rm="${l.rm}|${sid}|${gid}|${b.ym}">Remove</button>` : ''}</span><b>${l.base ? '' : l.v < 0 ? '− ' : '+ '}${fmtSum(Math.abs(l.v))}</b></div>`;
  const billHtml = (b, sid, gid) => `<div class="r30-bill"><div class="r30-h">${mName(b.ym)} ${b.ym.slice(0, 4)}</div>${b.lines.map((l) => row(l, b, sid, gid)).join('')}
    <div class="r30-l tot"><span>To pay</span><b>${fmtSum(b.charge)} so'm</b></div>${b.paid ? `<div class="r30-l pd"><span>Paid</span><b>${fmtSum(b.paid)}</b></div>` : ''}${(b.out || []).map((x) => `<div class="r30-l cr-out"><span>${x.m ? `Moved to ${mName(x.m)}` : 'Extra, for the next months'}</span><b>${fmtSum(x.amt)}</b></div>`).join('')}</div>`;
  const sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st) return h;
      const cur = ymOf(TODAY), onScreen = f.ym || cur;
      classesOf(st).all.forEach(({ g: x, st: s }) => {
        if (!hasFee(x)) return;
        const L = ledger(x, s, cur), owed = L.rows.filter((r) => r.charge - r.covered > 0).map((r) => r.m);
        const mons = [...new Set([onScreen, ...owed, ymAdd(cur, 1)])].sort();
        const bills = mons.map((m) => billOf(x, s, m)).filter((b) => b.changed);
        if (bills.length) h = h.replace(`<button class="nx-btn" data-nxpay="${x.id}|${s.id}">`, (m0) => bills.map((b) => billHtml(b, s.id, x.id)).join('') + m0);
      });
    } catch (e) { console.warn('r30 bill', e); }
    return h;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-r30rm]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [kind, sid, gid, m] = b.dataset.r30rm.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return;
    const box = { own: 'sfee', disc: 'sdisc', free: 'sfree' }[kind], k = sid + '|' + m, store = S.pay[box] || {}, was = store[k]; if (was == null) return;
    delete store[k]; save(); draw();
    const what = { own: 'own price', disc: 'discount', free: 'free lessons' }[kind];
    payToast(`${st.name} · ${mName(m)}: ${what} removed · ${fmtSum(chargeOf(g, st, m))} so'm`, () => { (S.pay[box] = S.pay[box] || {})[k] = was; save(); draw(); });
  }, true);
}

/* ---------- 3. a new price in Edit clears an old own price on those months ---------- */
{
  const set0 = f19SetPayAt;
  f19SetPayAt = function (g, st, mode, price, from, only) { // eslint-disable-line no-global-assign
    const undo = set0.apply(this, arguments); if (!undo) return undo;
    const P = S.pay, gone = {};
    Object.keys(P.sfee || {}).forEach((k) => { const [sid, m] = k.split('|'); if (sid === st.id && (only ? m === from : m >= from)) { gone[k] = P.sfee[k]; delete P.sfee[k]; } });
    return () => { undo(); P.sfee = P.sfee || {}; Object.assign(P.sfee, gone); };
  };
}

/* ---------- 4. Payments, month view (his words: "so badly organized, I cannot make sure they paid"; v2 after his answers) ----------
   Top: the pie is back, nicer: one slice per class (size = students), the paid part of each slice solid, the rest pale; the middle
   says how many paid; next to it every class with its count and a thin bar; under it the money still to collect / paid.
   A switch with two sides only: To collect (not paid + part paid) | Paid. Classes with more students come first.
   Each class shows 3 students: 2 clear, the 3rd fading out, then "Show all" opens the rest (smooth, no page redraw).
   Not paid: the blue Pay button (the Pay pop-up). Paid: a green tick; tap it twice = not paid (Undo), as before. */
NX.pf = NX.pf === 'paid' ? 'paid' : 'due';
NX.open2 = NX.open2 || {};
function r30Pie(per, SZ) {
  const C0 = SZ / 2, W = Math.round(SZ * .12), R = C0 - W / 2 - 2, tot = per.reduce((a, x) => a + x.n, 0) || 1, GAP = per.length > 1 ? 0.035 : 0; let a0 = -Math.PI / 2, s = '';
  const arc = (a1, a2) => { const x1 = C0 + R * Math.cos(a1), y1 = C0 + R * Math.sin(a1), x2 = C0 + R * Math.cos(a2), y2 = C0 + R * Math.sin(a2); return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 ${a2 - a1 > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`; };
  per.forEach((x) => {
    const span = (2 * Math.PI * x.n) / tot, from = a0 + GAP / 2, to = a0 + span - GAP / 2, mid = from + (to - from) * (x.n ? x.ok / x.n : 0);
    if (to > from) {
      s += `<path d="${arc(from, to)}" fill="none" stroke="${x.col}" stroke-opacity=".22" stroke-width="${W}"/>`;
      if (mid > from + 0.001) s += `<path d="${arc(from, Math.min(mid, to - 0.0001))}" fill="none" stroke="${x.col}" stroke-width="${W}"/>`;
    }
    a0 += span;
  });
  return `<svg width="${SZ}" height="${SZ}" viewBox="0 0 ${SZ} ${SZ}" aria-hidden="true">${s}</svg>`;
}
payMonth = function (ym) { // eslint-disable-line no-global-assign
  const nav = `<div class="nx-mon" data-noswipe><button data-nxmon="-1" aria-label="Previous month">${ic('ChevronLeft')}</button><b>${ymName(ym)}</b><button data-nxmon="1" aria-label="Next month">${ic('ChevronRight')}</button></div>`;
  const mon = (m) => MONTHS[+m.slice(5) - 1].slice(0, 3);
  let nPaid = 0, nDue = 0, toGet = 0, got = 0;
  const secs = payGroups().map((G) => {
    const rows = G.items.map(({ g, st }) => {
      const s = nxSt(g, st, ym); if (s.k === 'free') return null;
      const L = s.L || ledger(g, st, ym), c = L.cur, owedMs = L.rows.filter((r) => r.charge - r.covered > 0);
      const last = S.pay.pays.filter((p) => p.sid === st.id && p.m === ym).sort((a, b) => (a.date || '').localeCompare(b.date || '')).pop();
      let sub;
      if (s.k === 'paid') { nPaid++; sub = last ? `Paid ${+last.date.slice(8, 10)} ${mon(last.date.slice(0, 7))}${last.by ? ' · ' + (last.by === 'card' ? 'Card' : 'Cash') : ''}${crOutText(g, st, ym)}` : L.credit > 0 ? `Paid ahead · ${fmtSum(L.credit)} extra` : 'Paid'; }
      else { nDue++; toGet += Math.max(0, c.charge - c.covered); /* 3 Dec 2026 (user): only this month, not older debts carried in */ sub = owedMs.length >= 2 ? `Owes ${fmtSum(L.debt)} · ${owedMs.map((r) => mon(r.m)).join(', ')}` : owedMs.length === 1 && owedMs[0].m !== ym ? `Owes ${fmtSum(L.debt)} · ${mon(owedMs[0].m)}` : c.carry > 0 ? `Owes ${fmtSum(L.debt)} · ${fmtSum(c.carry)} moved from ${c.from.map((x) => mon(x.m)).join(', ')}` : c.covered > 0 ? `Owes ${fmtSum(L.debt)} · paid ${fmtSum(c.covered)}` : `Owes ${fmtSum(L.debt)} · ${mon(ym)}`; }
      got += paidIn(st.id, ym);
      return { g, st, k: s.k === 'paid' ? 'paid' : s.k, sub, left: st.until && st.until < ym ? ' <span class="r30-left">left</span>' : '' };
    }).filter(Boolean);
    return { G, rows, paid: rows.filter((r) => r.k === 'paid').length };
  }).filter((x) => x.rows.length).sort((a, b) => b.rows.length - a.rows.length || a.G.name.localeCompare(b.G.name));
  const n = nPaid + nDue, f = NX.pf;
  const per = secs.map((x) => ({ col: x.G.col, n: x.rows.length, ok: x.paid, name: x.G.name }));
  const pie = `<div class="r30-pie">
    <div class="r30-pc"><div class="r30-donut">${r30Pie(per, 112)}<div class="c"><b>${nPaid}</b><span>of ${n} paid</span></div></div>
      <div class="r30-gl">${per.map((x) => `<div><span class="nm"><i style="background:${x.col}"></i>${esc(x.name)}</span><b>${x.ok}/${x.n}</b><span class="br"><i style="width:${x.n ? ((x.ok / x.n) * 100).toFixed(1) : 0}%;background:${x.col}"></i></span></div>`).join('')}</div></div>
    <div class="r30-stats"><div><span>Still to collect</span><b class="${toGet ? 'red' : ''}">${fmtSum(toGet)}</b></div><div><span>Paid for ${mon(ym)}</span><b class="grn">${fmtSum(got)}</b></div></div></div>`;
  const filt = `<div class="nx-seg big r30-pf" data-noswipe>${[['due', 'To collect', nDue], ['paid', 'Paid', nPaid]].map(([v, t, c]) => `<button class="${f === v ? 'on' : ''}" data-r30pf="${v}">${t} <em>${c}</em></button>`).join('')}</div>`;
  const row = (r) => `<div class="r30-row"><button class="r30-who" data-nxpush="sprof" data-g="${r.g.id}" data-sid="${r.st.id}">${nxAv(r.st)}<span class="r30-tx"><b>${esc(r.st.name)}${r.left}</b><small class="${r.k}">${esc(r.sub)}</small></span></button>
    ${r.k === 'paid' ? `<button class="nx-tick done f20-un r30-ok" data-f20untick="${r.g.id}|${r.st.id}" aria-label="Paid. Tap to mark not paid">${ic('Check')}<span>Not paid?</span></button>` : `<button class="r30-pay" data-nxpay="${r.g.id}|${r.st.id}">Pay</button>`}</div>`;
  const body = secs.map((x) => {
    const rs = x.rows.filter((r) => (f === 'paid' ? r.k === 'paid' : r.k !== 'paid')); if (!rs.length) return '';
    const key = x.G.id + '|' + f, open = !!NX.open2[key], many = rs.length > 3;
    return `<div class="r30-sh"><span><i style="background:${x.G.col}"></i>${esc(x.G.name)}</span><em>${x.paid}/${x.rows.length} paid</em></div>
      <div class="r30-list r30-fold${many ? ' many' : ''}${open ? ' open' : ''}">${rs.slice(0, 3).map(row).join('')}${many ? `<div class="r30-more"><div>${rs.slice(3).map(row).join('')}</div></div>
      <button class="r30-all" data-r30all="${esc(key)}" data-n="${rs.length}">${open ? 'Show less' : `Show all ${rs.length}`}${ic('ChevronDown')}</button>` : ''}</div>`;
  }).join('');
  const empty = f === 'due' ? `<div class="r30-empty">${ic('Check')}<b>Everyone has paid</b><span>for ${ymName(ym)}</span></div>` : `<div class="r30-empty"><b>Nobody has paid yet</b><span>for ${ymName(ym)}</span></div>`;
  return nav + pie + filt + (body || empty);
};
document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('[data-r30pf],[data-r30all]'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  if (t.dataset.r30pf) { NX.pf = t.dataset.r30pf; draw(); return; }
  const key = t.dataset.r30all, on = !NX.open2[key], card = t.closest('.r30-fold'); NX.open2[key] = on;
  if (!card) { draw(); return; }
  card.classList.toggle('open', on); // the rest slides open / closed; no page redraw
  t.firstChild.textContent = on ? 'Show less' : `Show all ${t.dataset.n}`;
}, true);

/* ---------- 5. Student page in a logical order (he: "pages aren't logically organized") ----------
   1 name + Call / Telegram / Pay   2 MONEY first: owes or paid, with the Pay button and the month bill
   3 lessons (calendar, months)      4 how they pay   5 payments   6 details + facts   7 archive */
{
  const sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    const h = sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st) return h;
      const t = document.createElement('template'); t.innerHTML = h;
      const inner = t.content.querySelector('.tp-inner'), head = inner && inner.querySelector('.nx-phead'); if (!head) return h;
      const cur = ymOf(TODAY), mon = (m) => MONTHS[+m.slice(5) - 1].slice(0, 3);
      // 2. money cards
      const money = classesOf(st).all.filter(({ g: x }) => hasFee(x)).map(({ g: x, st: s }) => {
        const L = ledger(x, s, cur), owed = L.rows.filter((r) => r.charge - r.covered > 0), single = x.solo ? isSingle(x, cur) : isSingle(x);
        const price = typeof f19PriceAt === 'function' ? f19PriceAt(x, s, cur) : 0, last = L.mine && L.mine.length ? L.mine[L.mine.length - 1] : null;
        const name = x.solo ? 'Individual · ' + LVNAME(x.lvl) : x.name, col = x.solo ? ((S.wcol && S.wcol.solo) || '#A2845E') : gColor(x);
        const big = L.debt > 0 ? `<em class="d1-cap">Owes</em>${fmtSum(L.debt)}<u> so'm</u>` : L.credit > 0 ? !single && L.credit < price ? `<em class="d1-cap">Paid · extra money</em>${fmtSum(L.credit)}<u> so'm</u>` : `<em class="d1-cap">Paid ahead</em>${fmtSum(L.credit)}<u> so'm</u>` : 'All paid';
        const small = L.debt > 0 ? `${owed.map((r) => mon(r.m)).join(', ')} · ${fmtSum(price)} a ${single ? 'lesson' : 'month'}` : `${single && L.credit > 0 && price > 0 && L.credit + 1 >= price ? Math.floor((L.credit + 1) / price) + (Math.floor((L.credit + 1) / price) > 1 ? ' lessons' : ' lesson') + ' ahead · ' : ''}${fmtSum(price)} a ${single ? 'lesson' : 'month'}${last && last.date ? ' · last paid ' + +last.date.slice(8, 10) + ' ' + mon(last.date.slice(0, 7)) : ''}`;
        // the class card gives its bills to the money card and loses its own owe line + Pay button
        const card = [...inner.querySelectorAll('.nx-card')].find((c) => c.querySelector(`[data-nxpay="${x.id}|${s.id}"]`));
        let bills = '';
        if (card) { card.querySelectorAll('.r30-bill').forEach((b) => { bills += b.outerHTML; b.remove(); }); card.querySelectorAll('.nx-owe,.nx-ok').forEach((p) => p.remove()); const pb = card.querySelector(`button.nx-btn[data-nxpay="${x.id}|${s.id}"]`); if (pb) pb.remove(); }
        return `<div class="r30-money ${L.debt > 0 ? 'no' : 'ok'}"><div class="r30-mt"><span class="r30-cls"><i style="background:${col}"></i>${esc(name)}</span></div>
          <div class="r30-mm"><div class="d1-amt"><b>${L.debt > 0 ? '' : ic('Check')}${big}</b><small>${esc(small)}</small></div><button class="r30-pay big" data-nxpay="${x.id}|${s.id}">Pay</button></div>${bills}</div>`;
      }).join('');
      if (money) head.insertAdjacentHTML('afterend', money);
      // 6. details + facts go below the payments
      const secs = [...inner.querySelectorAll(':scope > .nx-sec')], secOf = (txt) => secs.find((x) => x.textContent.trim() === txt);
      const det = secOf('Details'), pay = secOf('Payments'), tiles = inner.querySelector(':scope > .nx-tiles.four'), arch = [...inner.querySelectorAll(':scope > .nx-list')].pop();
      if (det && arch) { const list = det.nextElementSibling; inner.insertBefore(det, arch); if (list) inner.insertBefore(list, arch); }
      if (tiles && arch) inner.insertBefore(tiles, arch);
      if (pay && det && pay.compareDocumentPosition(det) & Node.DOCUMENT_POSITION_PRECEDING) { /* payments already above */ }
      const cls = secOf('Classes'); if (cls && classesOf(st).all.every(({ g: x }) => x.solo)) cls.textContent = 'Lessons';
      return t.innerHTML;
    } catch (e) { console.warn('r30 order', e); return h; }
  };
}

/* ---------- 6. a month ring with nothing paid shows no red dot (his screenshot: Nov ring had a dot = looked like a little payment) ---------- */
{
  const mr = miniRing;
  miniRing = function (p, col, size = 30, w = 4.5) { // eslint-disable-line no-global-assign
    if (p > 0) return mr(p, col, size, w);
    const r = (size - w) / 2;
    return `<svg class="nx-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-opacity=".18" stroke-width="${w}"/></svg>`;
  };
}

/* ---------- 8. Units: "where is my class?" first (he: hard to find lessons) ----------
   Units = YOUR CLASSES (each group: its week + next lesson, an Open button straight into that lesson)
         + COURSES (an iOS list of levels; tap one = its weeks on their own page with Back). */
{
  const lvPage = PAGES[1]; window.r30LvPage = lvPage; // the old page (level chips + one level) still builds the weeks of a level
  const kidsNow = () => T.aud === 'kids' && KIDLV.length;
  const levelsNow = () => (kidsNow() ? KIDLV : UNIT_LV());
  const lvName = (l) => (kidsNow() ? l.name : LVNAME(l.id));
  const kidShort = (n) => { const w = String(n).split(/[\s-]+/), caps = w.filter((x) => /^[A-Z]/.test(x)).map((x) => x[0]).slice(0, 2).join(''), d = (String(n).match(/\d+/) || [''])[0]; return (caps + d) || 'Kid'; };
  const tile = (id, inner) => { const [c1, c2] = GRAD[id] || GRAD.own; return `<span class="r30-lt" style="background:linear-gradient(160deg,${c1},${c2})">${inner}</span>`; };
  PAGES[1] = function () {
    const kids = kidsNow(), levels = levelsNow(), ids = new Set(levels.map((l) => l.id));
    const aud = KIDLV.length ? `<div class="tp-seg2 slide" data-noswipe style="--n:2"><span class="seg-thumb" style="--i:${kids ? 1 : 0}"></span><button class="${kids ? '' : 'on'}" data-aud="teens">${ic('GraduationCap')} Teens</button><button class="${kids ? 'on' : ''}" data-aud="kids">${ic('Star')} Kids</button></div>` : '';
    const mine = S.groups.filter((g) => ids.has(g.lvl) && (g.students.length || !g.solo)).sort((a, b) => (a.solo - b.solo) || a.name.localeCompare(b.name));
    const cls = mine.map((g) => {
      const ok = planned(g.lvl), c = ok ? curLes(g) : null, u = c ? weekOf(g.lvl, c.w) : null, les = u ? (u.lessons[c.l - 1] || u.lessons[0]) : null;
      const name = g.solo ? (g.students[0] ? g.students[0].name : g.name) : g.name;
      const icon = u && typeof ffWeekIcon === 'function' ? `<span class="r30-wi">${ffWeekIcon(g.lvl, c.w)}</span>` : tile(g.lvl, ic('Users'));
      return `<div class="r30-row"><button class="r30-who" ${u ? `data-push="week" data-lvl="${g.lvl}" data-w="${c.w}" data-g="${g.id}"` : openLessonAttr(g)}>${icon}<span class="r30-tx"><b>${esc(name)}${g.solo ? ' <span class="r30-left">1:1</span>' : ''}</b><small>${u ? `Week ${c.w} · ${esc(dayWord(g.lvl))} ${c.l} · ${esc(les.subtopic)}` : esc(LVNAME(g.lvl))}</small></span></button>
        <button class="r30-pay" ${openLessonAttr(g)}>Open</button></div>`;
    }).join('');
    const crs = levels.map((l) => {
      const here = S.groups.filter((g) => g.lvl === l.id && (g.students.length || !g.solo)), ok = planned(l.id), wk = ok && l.units ? l.units.filter((u) => !u.final).length : 0;
      return `<button class="r30-lrow" data-nxpush="r30lvl" data-g="${esc(l.id)}">${tile(l.id, `<b>${esc(kids ? kidShort(l.name) : (l.cefr || l.id || '').slice(0, 3))}</b>`)}<span class="r30-tx"><b>${esc(lvName(l))}</b><small>${ok ? `${wk} weeks` : 'Planned next'}${here.length ? ' · ' + esc(here.map((g) => (g.solo && g.students[0] ? g.students[0].name : g.name)).join(', ')) : ''}</small></span>${chev()}</button>`;
    }).join('');
    return `<div class="tp-hdr"><div><div class="tp-eyebrow">${kids ? 'Kids course' : 'Teen course'}</div><div class="tp-lt">Units</div></div><div class="hdr-btns">${lightsHtml('tabs')}</div></div>
      ${aud}
      ${cls ? `<div class="r30-sh"><span>Your classes</span><em>${mine.length}</em></div><div class="r30-list">${cls}</div>` : ''}
      <div class="r30-sh"><span>Courses</span><em>${levels.length}</em></div><div class="r30-list">${crs}</div>`;
  };
  PUSH.r30lvl = function (f) {
    const kids = KIDLV.some((l) => l.id === f.g);
    const a0 = T.aud, k0 = T.kidLvl, u0 = T.unitLvl;
    T.aud = kids ? 'kids' : 'teens'; if (kids) T.kidLvl = f.g; else T.unitLvl = f.g;
    let h = '';
    try { h = lvPage(); } finally { T.aud = a0; T.kidLvl = k0; T.unitLvl = u0; }
    const i = h.indexOf('<div class="lv-pane"'), pane = i >= 0 ? h.slice(i).replace(' data-lvpane', '') : '';
    return `${backBar('Units')}<div class="tp-inner">${pane}</div>`;
  };
}

/* ---------- 9. A class page (his words: "I open someone, and I see the week, the 3 lessons, which lesson I am exactly on, and the materials") ----------
   Units > Your classes > a class: the week (arrows to go back / forward), its lessons as tiles (done = tick, now = blue),
   and the files of the chosen lesson right there (Open / Share / Share all), plus "Full lesson" for the plan. */
{
  const MATS = '[data-pk],[data-packshareall],.pk-row,.pk-gr,[data-pvopen],[data-sharelink]';
  const top = () => T.push[T.push.length - 1];
  PUSH.r30cls = function (f) {
    const g = gById(f.g); if (!g) return scGone();
    if (!planned(g.lvl)) return `${backBar('Units')}<div class="tp-inner"><div class="nx-title">${esc(g.name)}</div><p class="nx-sub">${esc(LVNAME(g.lvl))} · no lesson plan for this level yet</p></div>`;
    const L = lv(g.lvl), c = curLes(g), wkN = L.units.length, w = Math.max(1, Math.min(wkN, f.w || c.w)), u = weekOf(g.lvl, w), DW = dayWord(g.lvl);
    const l = Math.max(1, Math.min(u.lessons.length, f.l || (w === c.w ? c.l : 1))), les = u.lessons[l - 1];
    const name = g.solo && g.students[0] ? g.students[0].name : g.name;
    const st = (n) => (w < c.w || (w === c.w && n < c.l) ? 'done' : w === c.w && n === c.l ? 'now' : '');
    const tiles = u.lessons.map((x) => { const s = st(x.n);
      return `<button class="r30-les ${s}${x.n === l ? ' sel' : ''}" data-r30cl="${w}|${x.n}"><span class="k">${esc(DW)} ${x.n}${s === 'now' ? ' · Now' : ''}</span><b>${esc(x.subtopic)}</b>${s === 'done' ? `<i class="ok">${ic('Check')}</i>` : ''}</button>`; }).join('');
    let mats = '';
    try {
      const t = document.createElement('template'); t.innerHTML = PUSH.lesson({ s: 'lesson', lvl: g.lvl, w, l, g: g.id });
      mats = [...t.content.querySelectorAll('.tp-card2')].filter((x) => x.querySelector(MATS)).map((x) => x.outerHTML).join('');
    } catch (e) { console.warn('r30 cls', e); }
    const icon = typeof ffWeekIcon === 'function' ? ffWeekIcon(g.lvl, w, true) : '';
    return `${backBar('Units')}<div class="tp-inner" style="${gv(L.id)}">
      <div class="r30-ch">${icon ? `<span class="r30-ci">${icon}</span>` : ''}<div><div class="tp-eyebrow">${esc(name)} · ${esc(LVNAME(g.lvl))}</div><div class="r30-ct">${esc(/^Week \d+$/i.test(String(u.title).trim()) ? (les.subtopic.split(' · ').slice(1).join(' · ') || les.subtopic) : u.title)}</div></div></div>
      <div class="r30-wk" data-noswipe><button data-r30cl="${w - 1}|0" ${w <= 1 ? 'disabled' : ''} aria-label="Week before">${ic('ChevronLeft')}</button><b>Week ${w}${w === c.w ? ' <em>this week</em>' : w < c.w ? ' <em class="d">done</em>' : ''}</b><button data-r30cl="${w + 1}|0" ${w >= wkN ? 'disabled' : ''} aria-label="Next week">${ic('ChevronRight')}</button></div>
      <div class="r30-lesrow" data-noswipe>${tiles}</div>
      <div class="r30-sh"><span>${esc(DW)} ${l} · materials</span></div>
      ${mats || '<div class="r30-list"><p class="nx-empty">No files for this lesson yet</p></div>'}
      <button class="nx-btn soft" data-push="lesson" data-lvl="${g.lvl}" data-w="${w}" data-l="${l}" data-g="${g.id}">${ic('BookOpen')} Full lesson: plan and steps</button>
      ${w !== c.w ? `<button class="nx-btn soft" data-r30cl="${c.w}|${c.l}">Back to this week</button>` : ''}</div>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-r30cl]'); if (!b || b.disabled) return;
    e.preventDefault(); e.stopPropagation();
    const sc = top(); if (!sc || sc.s !== 'r30cls') return;
    const [w, l] = b.dataset.r30cl.split('|').map(Number); sc.w = w; sc.l = l || 0; draw();
  }, true);
  // Units > Your classes: the row opens the class page (the blue Open button still goes straight into the lesson)
  const p1 = PAGES[1];
  PAGES[1] = function () { return p1.apply(this, arguments).replace(/<button class="r30-who" data-push="week" data-lvl="[^"]*" data-w="\d+" data-g="([^"]+)">/g, '<button class="r30-who" data-nxpush="r30cls" data-g="$1">'); };
}

/* ---------- 10. Library: every book series is a STACK (his words: "one book standing and another behind it, 10% visible") ----------
   Closed: the first book in front, the next ones behind it to the right, a little smaller and darker.
   Tap the stack: the books slide out into one row (scroll sideways) and tap a book to open it. "Done" slides them back.
   No page redraw for opening / closing, so the books really move (transform only). */
NX.lbOpen = NX.lbOpen || {};
{
  const p3 = PAGES[3];
  PAGES[3] = function () {
    const h = p3.apply(this, arguments);
    try {
      const t = document.createElement('template'); t.innerHTML = h;
      t.content.querySelectorAll('.lb-yours').forEach((x) => x.remove()); // he: 'delete Your groups use, just the books'
      t.content.querySelectorAll('.lb-shelf').forEach((sh) => {
        const name = (sh.querySelector('.lb-sh b') || {}).textContent || '', books = sh.querySelectorAll('.lb-row .lb-book'); if (books.length < 2) return;
        sh.classList.add('r30-stk'); if (NX.lbOpen[name]) sh.classList.add('open'); sh.dataset.r30stk = name;
        books.forEach((b, i) => b.style.setProperty('--i', i));
        sh.querySelector('.lb-sh').insertAdjacentHTML('beforeend', `<button class="r30-stkx" data-r30stkx aria-label="Put back">${ic('X')}</button>`);
      });
      return t.innerHTML;
    } catch (e) { console.warn('r30 lib', e); return h; }
  };
  const toggle = (sh, on) => {
    const row = sh.querySelector('.lb-row'); NX.lbOpen[sh.dataset.r30stk] = on;
    if (!on && row) row.scrollTo({ left: 0, behavior: 'smooth' });
    sh.classList.toggle('open', on);
  };
  document.addEventListener('click', (e) => {
    const x = e.target.closest && e.target.closest('[data-r30stkx]');
    if (x) { e.preventDefault(); e.stopPropagation(); toggle(x.closest('.r30-stk'), false); return; }
    const b = e.target.closest && e.target.closest('.r30-stk:not(.open) .lb-book, .r30-stk:not(.open) .lb-sh');
    if (b) { e.preventDefault(); e.stopPropagation(); toggle(b.closest('.r30-stk'), true); }
  }, true);
}

/* ---------- 11. Home: the class card is an iPhone Smart Stack (his pick, 30 Nov) ----------
   Three cards only: the class before, the class now / next, and the one after it, whatever day they are on.
   The next card peeks out under the front one; swipe up = the front card slides away up and the next rises from behind;
   swipe down = the one before comes back down on top. (The swipe itself is the old code in next.js; only the look changed.) */
const r30hl0 = heroList;
heroList = function () { // eslint-disable-line no-global-assign
  if (typeof r30New === 'function' && !r30New()) return r30hl0.apply(this, arguments);
  const gs = S.groups.filter((g) => g.students.length), up = [], past = [];
  for (let i = 0; i < 22 && up.length < 2; i++) {
    const d = addDays(TODAY, i);
    gs.filter((g) => hasLesson(g, d) && !canceledOn(g, iso(d))).sort((a, b) => startMin(a, d) - startMin(b, d)).forEach((g) => {
      if (up.length >= 2) return;
      if (i === 0 && (doneOn(g, d) || nowMin() >= endMin(g, d))) return; // already over today: it is a "before" card
      up.push({ g, d, i });
    });
  }
  for (let i = 0; i < 22 && !past.length; i++) {
    const d = addDays(TODAY, -i);
    const over = gs.filter((g) => hasLesson(g, d) && (i > 0 || doneOn(g, d) || nowMin() >= endMin(g, d))).sort((a, b) => startMin(b, d) - startMin(a, d));
    if (over.length) past.push({ g: over[0], d, i: -i, past: true });
  }
  return past.concat(up);
};

/* ---------- 12. Home card: NEW swipe (diagonal, cards go behind / come on top) or the OLD one (up / down), chosen in Settings ----------
   His words: "top right to bottom left = the previous one, vice versa = the next"; "the card should appear on top of another
   or hide behind it"; "a chance to choose the default or the new one in the settings". localStorage "r30-swipe" = new | old. */
const r30New = () => { try { return localStorage.getItem('r30-swipe') !== 'old'; } catch (e) { return true; } };
const r30SwipeMark = () => document.documentElement.classList.toggle('r30sw', r30New());
r30SwipeMark();
{
  let st = null, busy = 0;
  const hero = (t) => t && t.closest && t.closest('.nx-hero:not(.empty)');
  const go = (h, dir) => {
    const cards = [...h.querySelectorAll('.nx-hcard')], at = Math.max(0, cards.findIndex((c) => c.classList.contains('cur'))), k = at + dir, old = cards[at];
    const from = { x: old.style.getPropertyValue('--dx') || '0px', y: old.style.getPropertyValue('--dy') || '0px', r: old.style.getPropertyValue('--dr') || '0deg' };
    ['--dx', '--dy', '--dr'].forEach((v) => old.style.removeProperty(v));
    if (!dir || k < 0 || k >= cards.length) return; // nothing there: it springs back
    const nw = cards[k], aOld = dir > 0 ? 'r30-tuck' : 'r30-sink', aNew = dir > 0 ? 'r30-rise' : 'r30-over';
    old.style.setProperty('--sx', from.x); old.style.setProperty('--sy', from.y); old.style.setProperty('--sr', from.r);
    old.classList.add(aOld); nw.classList.add(aNew);
    cards.forEach((c) => { c.classList.toggle('cur', c === nw); c.style.setProperty('--off', +c.dataset.hk - k); });
    busy = Date.now();
    setTimeout(() => { old.classList.remove(aOld); nw.classList.remove(aNew); }, 650);
    NX.hero = k; try { R.pages[0]._html = null; } catch (e) { /* redrawn later */ }
  };
  const stop = (e) => e.stopPropagation();
  window.addEventListener('pointerdown', (e) => { if (!r30New()) return; const h = hero(e.target); if (!h || Date.now() - busy < 600) return; st = { x0: e.clientX, y0: e.clientY, id: e.pointerId, h, on: false }; stop(e); }, true);
  window.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return; stop(e);
    const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if (!st.on) { if (Math.hypot(dx, dy) < 10) return; st.on = true; st.h.classList.add('r30drag'); }
    const c = st.h.querySelector('.nx-hcard.cur'); if (!c) return;
    c.style.setProperty('--dx', dx * 0.6 + 'px'); c.style.setProperty('--dy', dy * 0.6 + 'px'); c.style.setProperty('--dr', (dx / 30).toFixed(2) + 'deg');
  }, true);
  const end = (e) => {
    if (!st || e.pointerId !== st.id) return; stop(e);
    const s = st; st = null; s.h.classList.remove('r30drag'); if (!s.on) return;
    NX.sup = Date.now(); // the click after a swipe does not open the lesson (next.js reads this)
    const d = (e.clientX - s.x0 - (e.clientY - s.y0)) / Math.SQRT2; // along the diagonal: + = toward the top right
    go(s.h, d > 45 ? 1 : d < -45 ? -1 : 0);
  };
  window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
  // Settings > Look: "Home card swipe"  New | Old
  if (typeof PUSH !== 'undefined' && PUSH.set2) {
    const s2 = PUSH.set2;
    PUSH.set2 = function () {
      const nw = r30New();
      return s2.apply(this, arguments).replace('<div class="nx-sec">Look</div><div class="nx-list">', (m0) => `${m0}<div class="nx-row still r30-swrow"><span class="nx-tile" style="--c:#007AFF">${ic('Layers') || ic('Copy') || ''}</span><span class="nx-tx"><b>Home card swipe</b><small>${nw ? 'New: diagonal, cards go behind / come on top' : 'Old: up and down'}</small></span><div class="nx-seg sm" data-noswipe><button class="${nw ? 'on' : ''}" data-r30sw="new">New</button><button class="${nw ? '' : 'on'}" data-r30sw="old">Old</button></div></div>`);
    };
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-r30sw]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    try { localStorage.setItem('r30-swipe', b.dataset.r30sw); } catch (er) { /* this time only */ }
    r30SwipeMark(); NX.hero = null; try { R.pages[0]._html = null; } catch (er) { /* fine */ } draw();
  }, true);
}

/* ---------- 13. Class page v2 (his words: "first show me the 3 days of the week, then click on the day: I need the files, not the lesson plan") ----------
   Class page = the week (arrows) + its days as big rows (done / now). A day opens its own page: the files of that day first,
   the lesson plan only as a small row at the bottom. The blue Open button in Your classes opens today's day the same way.
   Courses get a real book cover as their icon. */
{
  const MATS = '[data-pk],[data-packshareall],.pk-row,.pk-gr,[data-pvopen],[data-sharelink]';
  const matsOf = (g, w, l) => { try { const t = document.createElement('template'); t.innerHTML = PUSH.lesson({ s: 'lesson', lvl: g.lvl, w, l, g: g.id }); return [...t.content.querySelectorAll('.tp-card2')].filter((x) => x.querySelector(MATS)); } catch (e) { return []; } };
  const nameOf = (g) => (g.solo && g.students[0] ? g.students[0].name : g.name);
  const title = (u, les) => (/^Week \d+$/i.test(String(u.title).trim()) ? (les.subtopic.split(' · ').slice(1).join(' · ') || les.subtopic) : u.title);
  PUSH.r30cls = function (f) {
    const g = gById(f.g); if (!g) return scGone();
    if (!planned(g.lvl)) return `${backBar('Units')}<div class="tp-inner"><div class="nx-title">${esc(nameOf(g))}</div><p class="nx-sub">${esc(LVNAME(g.lvl))} · no lesson plan for this level yet</p></div>`;
    const L = lv(g.lvl), c = curLes(g), wkN = L.units.length, w = Math.max(1, Math.min(wkN, f.w || c.w)), u = weekOf(g.lvl, w), DW = dayWord(g.lvl);
    const st = (n) => (w < c.w || (w === c.w && n < c.l) ? 'done' : w === c.w && n === c.l ? 'now' : '');
    const days = u.lessons.map((x) => { const s = st(x.n), n = matsOf(g, w, x.n).reduce((a, el) => a + el.querySelectorAll('.pk-row,.pk-gr').length, 0), when = typeof whenOf === 'function' ? whenOf(g, w, x.n) : '';
      return `<button class="r30-day ${s}" data-r30day="${g.id}|${w}|${x.n}"><span class="r30-dn">${s === 'done' ? ic('Check') : x.n}</span><span class="r30-tx"><b>${esc(DW)} ${x.n}${s === 'now' ? ' <em>Now</em>' : ''}</b><span class="r30-dt">${esc(x.subtopic)}</span><small>${n ? `${n} file${n === 1 ? '' : 's'}` : 'No files yet'}${when ? ' · ' + esc(when) : ''}</small></span>${chev()}</button>`; }).join('');
    const icon = typeof ffWeekIcon === 'function' ? ffWeekIcon(g.lvl, w, true) : '';
    return `${backBar('Units')}<div class="tp-inner" style="${gv(L.id)}">
      <div class="r30-ch">${icon ? `<span class="r30-ci">${icon}</span>` : ''}<div><div class="tp-eyebrow">${esc(nameOf(g))} · ${esc(LVNAME(g.lvl))}</div><div class="r30-ct">${esc(title(u, u.lessons[0]))}</div></div></div>
      <div class="r30-wk" data-noswipe><button data-r30cl="${w - 1}|0" ${w <= 1 ? 'disabled' : ''} aria-label="Week before">${ic('ChevronLeft')}</button><b>Week ${w}${w === c.w ? ' <em>this week</em>' : w < c.w ? ' <em class="d">done</em>' : ''}</b><button data-r30cl="${w + 1}|0" ${w >= wkN ? 'disabled' : ''} aria-label="Next week">${ic('ChevronRight')}</button></div>
      <div class="r30-sh"><span>${u.lessons.length} ${esc(DW.toLowerCase())}s this week</span></div>
      <div class="r30-list">${days}</div>
      ${w !== c.w ? `<button class="nx-btn soft" data-r30cl="${c.w}|${c.l}">Back to this week</button>` : ''}</div>`;
  };
  PUSH.r30day = function (f) {
    const g = gById(f.g); if (!g || !planned(g.lvl)) return scGone();
    const u = weekOf(g.lvl, f.w), les = u && u.lessons[f.l - 1]; if (!les) return scGone();
    const c = curLes(g), DW = dayWord(g.lvl), now = f.w === c.w && f.l === c.l, mats = matsOf(g, f.w, f.l).map((x) => x.outerHTML).join('');
    const nav = (dl) => { const l = f.l + dl; return l >= 1 && l <= u.lessons.length ? `data-r30day="${g.id}|${f.w}|${l}" data-r30swap="1"` : 'disabled'; };
    return `${backBar(nameOf(g))}<div class="tp-inner" style="${gv(g.lvl)}">
      <div class="tp-eyebrow">${esc(nameOf(g))} · Week ${f.w}${now ? ' · now' : ''}</div><div class="r30-ct" style="margin-bottom:4px">${esc(DW)} ${f.l} · ${esc(title(u, les))}</div><p class="nx-sub" style="margin:0 0 14px">${esc(les.subtopic)}</p>
      <div class="r30-wk" data-noswipe><button ${nav(-1)} aria-label="Day before">${ic('ChevronLeft')}</button><b>${esc(DW)} ${f.l} of ${u.lessons.length}</b><button ${nav(1)} aria-label="Next day">${ic('ChevronRight')}</button></div>
      ${mats || '<div class="r30-list"><p class="nx-empty">No files for this day yet</p></div>'}
      <div class="r30-list"><button class="r30-lrow" data-push="lesson" data-lvl="${g.lvl}" data-w="${f.w}" data-l="${f.l}" data-g="${g.id}"><span class="r30-lt" style="background:#8E8E93">${ic('ClipboardList')}</span><span class="r30-tx"><b>Lesson plan</b><small>Steps and timing for this ${esc(DW.toLowerCase())}</small></span>${chev()}</button></div></div>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-r30day]'); if (!b || b.disabled) return;
    e.preventDefault(); e.stopPropagation();
    const [g, w, l] = b.dataset.r30day.split('|'), sc = { s: 'r30day', g, w: +w, l: +l }, top = T.push[T.push.length - 1];
    if (b.dataset.r30swap && top && top.s === 'r30day') { Object.assign(top, sc); draw(); return; } // day arrows: same page, other day
    if (T.sheet) { T.sheet = null; }
    T.push.push(sc); stepIn(); draw(true);
  }, true);
  // Your classes: Open = today's day page; Courses: a book cover as the icon
  const kidsNow = () => T.aud === 'kids' && KIDLV.length;
  const coverOf = (id) => { try { const kids = KIDLV.some((l) => l.id === id), sh = lbShelves(kids), used = new Set(); for (const s of sh) { const f = s.books.find((x) => !used.has(x)) || s.books[0]; if (s.id === id) return f || null; if (f) used.add(f); } } catch (e) { /* letters */ } return null; };
  const p1 = PAGES[1];
  PAGES[1] = function () {
    let h = p1.apply(this, arguments);
    h = h.replace(/<button class="r30-pay" data-push="lesson" data-lvl="[^"]*" data-w="(\d+)" data-l="(\d+)" data-g="([^"]+)">/g, '<button class="r30-pay" data-r30day="$3|$1|$2">');
    h = h.replace(/(<button class="r30-lrow" data-nxpush="r30lvl" data-g="([^"]+)">)<span class="r30-lt"[^>]*>[\s\S]*?<\/span>/g, (all, open, id) => { const f = coverOf(id.replace(/&amp;/g, '&')); return f ? `${open}<span class="r30-cov">${bookCover(f)}</span>` : all; });
    void kidsNow; return h;
  };
}

/* ---------- 14. Library: leaving the Library tab puts every series back into its stack (he: "when I close the library, everything is packed") ---------- */
{
  const d0 = draw;
  draw = function () { // eslint-disable-line no-global-assign
    const r = d0.apply(this, arguments);
    if (T.tab !== 3 && Object.keys(NX.lbOpen || {}).some((k) => NX.lbOpen[k])) { NX.lbOpen = {}; document.querySelectorAll('.r30-stk.open').forEach((s) => { s.classList.remove('open'); const row = s.querySelector('.lb-row'); if (row) row.scrollLeft = 0; }); }
    return r;
  };
}

/* ---------- 15. Students tab, more iPhone (he: "could do it more like an iPhone style" + glass) ----------
   Rows on one line (days · time · course, cut with … like iOS), "New group" and "Archived" are rows of the lists
   (no big button at the bottom), the search stays on top as frosted glass while the list scrolls under it. */
{
  const ps = pgStudents;
  pgStudents = function () { // eslint-disable-line no-global-assign
    const h = ps.apply(this, arguments);
    try {
      const t = document.createElement('template'); t.innerHTML = h;
      const lists = t.content.querySelectorAll('#nx-lists > .nx-list'), foot = t.content.querySelector('.f18-foot');
      t.content.querySelectorAll('#nx-lists .nx-row[data-nxpush="sgrp"]').forEach((r) => { const g = gById(r.dataset.g), sm = r.querySelector('small'); if (g && sm) sm.classList.add('r30-1l'); if (g && sm) sm.textContent = `${g.days.map((d) => DAYS[d]).join(' ')} · ${g.time}${t13Course(g) ? ' · ' + t13Course(g) : ''}`; }); // 13 Dec (audit D5): short course name, not repeated
      if (foot && lists[0]) {
        lists[0].insertAdjacentHTML('beforeend', `<button class="nx-row r30-add" data-sheet="group"><span class="nx-tile" style="--c:#007AFF">${ic('Plus')}</span><span class="nx-tx"><b>New group</b></span></button>`);
        const left = S.groups.reduce((a, g) => a + (g.left || []).length, 0);
        foot.outerHTML = `<div class="nx-list r30-arch"><button class="nx-row" data-nxpush="sarch"><span class="nx-tile" style="--c:#8E8E93">${ic('History')}</span><span class="nx-tx"><b>Archived</b><small class="r30-1l">Students who left · history kept</small></span><em>${left || ''}</em>${chev()}</button></div>`;
      }
      return t.innerHTML;
    } catch (e) { console.warn('r30 students', e); return h; }
  };
}

/* ---------- 16. Class page v3 (his words: "3 cards standing just above; what I click, I see its content below: the whole lesson plan.
   Switching days shows the different things. No week, no separate files.") ----------
   Top: the lessons of this week as cards (done = tick, now = blue). Below: the whole lesson of the chosen card, exactly the
   lesson page (its files, homework, words, steps, "This class"), without its own title (the card says it). */
{
  const nameOf = (g) => (g.solo && g.students[0] ? g.students[0].name : g.name);
  PUSH.r30cls = function (f) {
    const g = gById(f.g); if (!g) return scGone();
    if (!planned(g.lvl)) return `${backBar('Units')}<div class="tp-inner"><div class="nx-title">${esc(nameOf(g))}</div><p class="nx-sub">${esc(LVNAME(g.lvl))} · no lesson plan for this level yet</p></div>`;
    const c = curLes(g), w = c.w, u = weekOf(g.lvl, w), DW = dayWord(g.lvl), l = Math.max(1, Math.min(u.lessons.length, f.l || c.l));
    const st = (n) => (n < c.l ? 'done' : n === c.l ? 'now' : '');
    const cards = u.lessons.map((x) => { const s = st(x.n);
      return `<button class="r30-les ${s}${x.n === l ? ' sel' : ''}" data-r30cl="${w}|${x.n}"><span class="k">${esc(DW)} ${x.n}${s === 'now' ? ' · Now' : ''}</span><b>${esc(x.subtopic)}</b>${s === 'done' ? `<i class="ok">${ic('Check')}</i>` : ''}</button>`; }).join('');
    let body = '';
    try {
      const t = document.createElement('template'); t.innerHTML = PUSH.lesson({ s: 'lesson', lvl: g.lvl, w, l, g: g.id });
      const inner = t.content.querySelector('.tp-inner');
      if (inner) { const hd = inner.querySelector(':scope > .tp-whead'); if (hd) hd.remove(); body = inner.innerHTML; }
    } catch (e) { console.warn('r30 cls v3', e); }
    return `${backBar('Units')}<div class="tp-inner lp" style="${gv(g.lvl)}">
      <div class="tp-eyebrow">${esc(LVNAME(g.lvl))}</div><div class="r30-ct" style="margin-bottom:12px">${esc(nameOf(g))}</div>
      <div class="r30-lesrow" data-noswipe>${cards}</div>
      <div class="r30-lbody" data-k="${w}-${l}">${body || '<p class="nx-empty">No lesson plan for this day yet</p>'}</div></div>`;
  };
  // Your classes: the Open button opens the same class page (on today's lesson)
  const p1 = PAGES[1];
  PAGES[1] = function () { return p1.apply(this, arguments).replace(/<button class="r30-pay" data-r30day="([^|"]+)\|\d+\|\d+">/g, '<button class="r30-pay" data-nxpush="r30cls" data-g="$1">'); };
}

/* ---------- 17. Course icons for the teen levels (he: "the icons of Beginner ... IELTS Turbo are so bad") ----------
   iPhone app-icon style: a bright gradient square with one white picture that says what the level is about. */
{
  const P = { // [top colour, bottom colour, picture]
    A1: ['#4CD964', '#28A745', '<path d="M12 21v-8"/><path d="M12 13c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Z"/><path d="M12 15c0-3.2-2.4-5.2-5.8-5.2 0 3.2 2.4 5.2 5.8 5.2Z"/>'], // sprout: starting
    A2: ['#3DDBD9', '#00A9A5', '<path d="M4 19h4v-4h4v-4h4V7h4"/><circle cx="18" cy="4.5" r="1.4" fill="#fff" stroke="none"/>'], // steps up
    B1: ['#6DD0FF', '#1EA1F1', '<path d="M12 6.5c-2-1.4-4.6-1.8-8-1.5v13c3.4-.3 6 .1 8 1.5 2-1.4 4.6-1.8 8-1.5V5c-3.4-.3-6 .1-8 1.5Z"/><path d="M12 6.5V20"/>'], // open book
    'B1+': ['#3B9BFF', '#0062E0', '<path d="M4 6.5h10a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H8.5L5.5 17v-2.5H4A1.5 1.5 0 0 1 2.5 13V8A1.5 1.5 0 0 1 4 6.5Z"/><path d="M18 10h2a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 20 18h-1v2.5L16 18h-4"/>'], // two speech bubbles
    B2: ['#7B79F0', '#4B48C9', '<path d="M2.5 19.5 9 9l3.5 5.5L15 11l6.5 8.5Z"/><path d="M15 11V4.5l3.5 1.6L15 7.6"/>'], // mountain + flag
    I1: ['#FFC93C', '#FF9500', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.3" fill="#fff" stroke="none"/>'], // target
    I2: ['#FF6B5E', '#E0251B', '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6H5v1.5A2.5 2.5 0 0 0 7.8 10M16 6h3v1.5A2.5 2.5 0 0 1 16.2 10"/><path d="M12 13v3.5M8.5 20h7M9.5 20l.8-3.5h3.4l.8 3.5"/>'], // trophy
    IT: ['#FFDA3A', '#FFB300', '<path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6Z" fill="#fff"/>'], // lightning: turbo
  };
  const icon = (id) => { const p = P[id]; if (!p) return '';
    return `<span class="r30-li" style="background:linear-gradient(160deg,${p[0]},${p[1]})"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[2]}</svg></span>`; };
  const p1 = PAGES[1];
  PAGES[1] = function () {
    const h = p1.apply(this, arguments);
    if (!h.includes('r30-lrow')) return h;
    try {
      const t = document.createElement('template'); t.innerHTML = h;
      t.content.querySelectorAll('.r30-lrow[data-nxpush="r30lvl"]').forEach((r) => { const ic0 = icon(r.dataset.g), first = r.firstElementChild; if (ic0 && first) first.outerHTML = ic0; });
      return t.innerHTML;
    } catch (e) { return h; }
  };
}

/* ---------- 18. Class page v4 (his words: "optimize it, it doesn't look good"; "one button: it opens like the November 2026 on Home,
   and I choose the date myself") ----------
   Top: the class name and ONE week button ("Week 6 · Sun 6 Dec ⌄"). Tapping it opens a list of all weeks under it (like the
   month button on Home); pick one. Then the lesson cards of that week (they scroll sideways when there are 4+), each with
   its date. Below: the whole lesson of the chosen card (without the repeated title block). */
NX.wkOpen = false;
{
  const nameOf = (g) => (g.solo && g.students[0] ? g.students[0].name : g.name);
  const when = (g, w, l) => { try { return (typeof whenOf === 'function' && whenOf(g, w, l)) || ''; } catch (e) { return ''; } };
  PUSH.r30cls = function (f) {
    const g = gById(f.g); if (!g) return scGone();
    if (!planned(g.lvl)) return `${backBar('Units')}<div class="tp-inner"><div class="nx-title">${esc(nameOf(g))}</div><p class="nx-sub">${esc(LVNAME(g.lvl))} · no lesson plan for this level yet</p></div>`;
    const L = lv(g.lvl), c = curLes(g), wkN = L.units.length, w = Math.max(1, Math.min(wkN, f.w || c.w)), u = weekOf(g.lvl, w), DW = dayWord(g.lvl);
    const l = Math.max(1, Math.min(u.lessons.length, f.l || (w === c.w ? c.l : 1)));
    const st = (wk, n) => (wk < c.w || (wk === c.w && n < c.l) ? 'done' : wk === c.w && n === c.l ? 'now' : '');
    const wTitle = (x) => (/^Week \d+$/i.test(String(x.title).trim()) ? (x.lessons[0].subtopic.split(' · ').slice(1).join(' · ') || x.lessons[0].subtopic) : x.title);
    const wTag = (n) => (n === c.w ? '<em class="now">This week</em>' : n < c.w ? '<em class="d">Done</em>' : (when(g, n, 1) ? `<em>${esc(when(g, n, 1))}</em>` : ''));
    const weeks = L.units.map((x) => `<button class="r30-wrow${x.n === w ? ' on' : ''}" data-r30wpick="${x.n}"><b>Week ${x.n}</b><span>${esc(wTitle(x))}</span>${wTag(x.n)}${x.n === w ? ic('Check') : ''}</button>`).join('');
    const lTag = (n) => { const s = st(w, n); return s === 'now' ? '<em class="now">Now</em>' : s === 'done' ? '<em class="d">Done</em>' : (when(g, w, n) ? `<em>${esc(when(g, w, n))}</em>` : ''); };
    const lessons = u.lessons.map((x) => `<button class="r30-wrow r30-lr${x.n === l ? ' on' : ''}" data-r30lpick="${x.n}"><b>${esc(DW)} ${x.n}</b><span>${esc(x.subtopic)}</span>${lTag(x.n)}${x.n === l ? ic('Check') : ''}</button>`).join('');
    const pk = NX.pk === 'w' || NX.pk === 'l' ? ' open-' + NX.pk : '', sel = u.lessons[l - 1], sNow = st(w, l);
    let body = '';
    try {
      const t = document.createElement('template'); t.innerHTML = PUSH.lesson({ s: 'lesson', lvl: g.lvl, w, l, g: g.id });
      const inner = t.content.querySelector('.tp-inner');
      if (inner) {
        const first = inner.firstElementChild; // the lesson's own title block (the card above says it)
        if (first && (first.classList.contains('tp-whead') || (!first.className && first.querySelector('.tp-eyebrow, .tp-lt, h1, h2')))) first.remove();
        inner.querySelectorAll(':scope > .tp-whead').forEach((x) => x.remove());
        body = inner.innerHTML;
      }
    } catch (e) { console.warn('r30 cls v4', e); }
    return `${backBar('Units')}<div class="tp-inner lp r30-cp" style="${gv(g.lvl)}">
      <div class="tp-eyebrow">${esc(LVNAME(g.lvl))}</div><div class="r30-ct">${esc(nameOf(g))}</div>
      <div class="r30-pk${pk}" data-noswipe><div class="r30-pkbtns">
        <button class="ffmp-btn r30-wbtn" data-r30pk="w" aria-haspopup="true">${ic('CalendarDays')}<b>Week ${w}</b>${ic('ChevronDown')}</button>
        <button class="ffmp-btn r30-wbtn" data-r30pk="l" aria-haspopup="true">${ic('BookOpen')}<b>${esc(DW)} ${l}</b>${sNow === 'now' ? '<i class="r30-nowdot"></i>' : ''}${ic('ChevronDown')}</button></div>
        <div class="r30-wlist" data-for="w"><div><div class="r30-wcard">${weeks}</div></div></div>
        <div class="r30-wlist" data-for="l"><div><div class="r30-wcard">${lessons}</div></div></div>
        <p class="r30-pksub">${esc(wTitle(u))} · ${esc(sel ? sel.subtopic : '')}</p></div>
      <div class="r30-lbody" data-k="${w}-${l}">${body || '<p class="nx-empty">No lesson plan for this day yet</p>'}</div></div>`;
  };
  document.addEventListener('click', (e) => {
    const o = e.target.closest && e.target.closest('[data-r30pk]');
    if (o) { e.preventDefault(); e.stopPropagation(); const k = o.dataset.r30pk, p = o.closest('.r30-pk'); NX.pk = NX.pk === k ? null : k;
      p.classList.remove('open-w', 'open-l'); if (NX.pk) { p.classList.add('open-' + NX.pk); const on = p.querySelector(`.r30-wlist[data-for="${NX.pk}"] .r30-wrow.on`); if (on) setTimeout(() => on.scrollIntoView({ block: 'nearest' }), 60); } return; }
    const b = e.target.closest && e.target.closest('[data-r30wpick],[data-r30lpick]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const sc = T.push[T.push.length - 1]; if (!sc || sc.s !== 'r30cls') return;
    const g = gById(sc.g), c = g ? curLes(g) : { w: 0, l: 1 };
    if (b.dataset.r30wpick) { sc.w = +b.dataset.r30wpick; sc.l = sc.w === c.w ? c.l : 1; } else { sc.w = sc.w || c.w; sc.l = +b.dataset.r30lpick; }
    NX.pk = null; draw();
  }, true);
}

/* ---------- 21. Speed meter (30 Nov, his "make it faster, every animation smooth") ----------
   Settings > Look > Speed meter. When on: a small badge at the top shows frames per second and how many frames were slow.
   It remembers each screen (Home, Units, a student page, a pop-up...). Tap the badge: the list of screens, the slowest first,
   with a short code line to send. Off = nothing runs. */
{
  const KEY = 'r30-meter', on = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const TABN = { 0: 'Home', 1: 'Units', 2: 'Students', 3: 'Library', 4: 'Payments' };
  const where = () => { const top = T.push && T.push[T.push.length - 1]; const s = T.sheet && T.sheet.s ? 'pop-up ' + T.sheet.s : top ? ({ sprof: 'student page', sgrp: 'group page', r30cls: 'class', r30lvl: 'course', set2: 'settings', lesson: 'lesson', week: 'week' }[top.s] || top.s) : TABN[T.tab] || 'tab ' + T.tab; return s; };
  let run = false, last = 0, stat = {}, badge = null, win = [], panel = null;
  /* 1 Dec 2026 (he: "can it be 90 or 120?"): a web app draws as often as the phone's screen does; it cannot choose 120 itself.
     So the meter now finds the screen's own speed (60 / 90 / 120 Hz) from the shortest frames, and a frame counts as "slow"
     when at least one picture was missed at THAT speed (at 120 Hz a 17 ms frame is already a miss). */
  /* 1 Dec evening (his phone test: still "60 Hz" after he switched the phone to 120): Xiaomi drops the screen to 60 whenever nothing
     moves, so "the usual frame" said 60 even if scrolling ran at 120. Now: the FASTEST speed seen counts (20 frames under 9.5 ms =
     120 Hz). And "slow" = a frame over 25 ms (a picture really missed at any speed); the first version used 1.7 frames, which at
     60 Hz was stricter than before (28 ms instead of 34) and made the same phone look worse. Frames right after the app comes back
     or after this panel opens are not counted (they are the phone waking up, not the app). */
  let hz = 60, n120 = 0, n90 = 0;
  const iv = () => 1000 / hz, slowAt = () => 25;
  const findHz = () => { hz = n120 >= 20 ? 120 : n120 + n90 >= 20 ? 90 : 60; };
  document.addEventListener('visibilitychange', () => { last = 0; });
  const flags = () => { const g = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    return `bend:${g('glass-live') === '1' ? 'on' : 'off'} glass:${g('glass-bend') || 100}${document.documentElement.classList.contains('g2-live') ? ' live' : ''}`; };
  const tick = (t) => {
    if (!run) return;
    if (last) { const d = t - last, k = where(), s = stat[k] || (stat[k] = { n: 0, slow: 0, bad: 0, worst: 0 });
      if (d < 1000) { s.n++; if (d > slowAt()) s.slow++; if (d > 70) s.bad++; if (d > s.worst) s.worst = d; win.push(d); if (d < 9.5) n120++; else if (d < 12.5) n90++; } }
    last = t; requestAnimationFrame(tick);
  };
  const paint = () => { if (!badge || !run) return; findHz(); const w = win.splice(0), avg = w.length ? w.reduce((a, b) => a + b, 0) / w.length : iv(), slow = w.filter((d) => d > slowAt()).length;
    badge.textContent = `${Math.min(hz, Math.round(1000 / avg))} fps · ${hz} Hz · ${slow} slow`; badge.classList.toggle('bad', slow > 2); setTimeout(paint, 700); };
  const start = () => { if (run) return; run = true; last = 0; if (!badge) { badge = document.createElement('button'); badge.className = 'r30-meter'; badge.setAttribute('data-r30meter', ''); document.body.appendChild(badge); } badge.hidden = false; requestAnimationFrame(tick); paint(); };
  const stop = () => { run = false; if (badge) badge.hidden = true; if (panel) { panel.remove(); panel = null; } };
  const code = () => Object.entries(stat).filter(([, s]) => s.n > 20).sort((a, b) => b[1].slow / b[1].n - a[1].slow / a[1].n).map(([k, s]) => `${k}:${Math.round((s.slow / s.n) * 100)}%/${Math.round(s.worst)}`).join(' ');
  const show = () => {
    if (panel) { panel.remove(); panel = null; return; }
    last = 0; findHz();
    const rows = Object.entries(stat).filter(([, s]) => s.n > 20).sort((a, b) => b[1].slow / b[1].n - a[1].slow / a[1].n)
      .map(([k, s]) => { const p = Math.round((s.slow / s.n) * 100); return `<div class="r30-mrow ${p >= 10 ? 'bad' : p >= 3 ? 'mid' : 'ok'}"><b>${esc(k)}</b><span>${p}% slow · worst ${Math.round(s.worst)} ms</span></div>`; }).join('') || '<p>Use the app for a minute, then look again.</p>';
    panel = document.createElement('div'); panel.className = 'r30-mpanel';
    panel.innerHTML = `<div class="r30-mh"><b>Speed meter</b><button data-r30mreset>Reset</button><button data-r30mclose>Close</button></div><p class="r30-mtip">Green = smooth. Red = jerky there. Take a screenshot and send it to me.</p><p class="r30-mtip r30-hz ${hz >= 90 ? 'ok' : ''}">${hz >= 90 ? `Your screen runs at ${hz} Hz: the app moves at the phone's full speed.` : 'Chrome is drawing 60 pictures a second, even while you scroll. The app cannot change this: the phone decides. Xiaomi often keeps Chrome at 60 even with 120 Hz on. Try: Refresh rate › High (120 Hz), Battery saver off, close Chrome fully (swipe it away), open the app again; if still 60, restart the phone.'}</p>${rows}<p class="r30-mcode">${hz}Hz ${esc(flags())} ${esc(code())}</p>`;
    document.body.appendChild(panel);
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-r30meter],[data-r30mreset],[data-r30mclose],[data-r30msw]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.hasAttribute('data-r30meter')) return show();
    if (t.hasAttribute('data-r30mreset')) { stat = {}; n120 = 0; n90 = 0; if (panel) { panel.remove(); panel = null; } return show(); }
    if (t.hasAttribute('data-r30mclose')) { if (panel) { panel.remove(); panel = null; } return; }
    const v = !on(); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (er) { /* this time */ } if (v) start(); else stop();
    t.setAttribute('aria-checked', String(v)); t.querySelectorAll('.ts-sw').forEach((s) => s.classList.toggle('on', v));
  }, true);
  if (typeof PUSH !== 'undefined' && PUSH.set2) {
    const s2 = PUSH.set2;
    PUSH.set2 = function () {
      const v = on();
      return s2.apply(this, arguments).replace('<div class="nx-sec">Look</div><div class="nx-list">', (m0) => `${m0}<button class="nx-row" data-r30msw role="switch" aria-checked="${v}"><span class="nx-tile" style="--c:#34C759">${ic('Gauge') || ic('Activity') || ''}</span><span class="nx-tx"><b>Speed meter</b><small>Shows where the app is not smooth</small></span><i class="ts-sw${v ? ' on' : ''}"></i></button>`);
    };
  }
  if (on()) setTimeout(start, 500);
}


/* ---------- 19. Settings like iPhone Settings (his words: "badly organized, easy to get lost; something responsible for some pages") ----------
   The first page = your name card + a short list of places: Account and safety · Home · Lessons · Students · Payments ·
   Look · Backup and update, and About at the bottom. Each place opens its own page with only its settings.
   Nothing is removed: the same rows are moved; anything not placed stays under "Other" on the first page. */
{
  const CATS = [
    { id: 'acct', name: 'Account and safety', icon: 'ShieldCheck', col: '#30B0C7', secs: ['Account and safety'] },
    { id: 'home', name: 'Home', icon: 'House', col: '#007AFF', rows: ['Home card swipe', 'Widget colors'] },
    { id: 'les', name: 'Lessons', icon: 'BookOpen', col: '#FF9500', secs: ['Three dots'], rows: ['Breaks and holidays'] },
    { id: 'stu', name: 'Students and groups', icon: 'Users', col: '#34C759', rows: ['Groups and students', 'New group'] },
    { id: 'pay', name: 'Payments', icon: 'Wallet', col: '#FF3B30', secs: ['Payments'] },
    { id: 'look', name: 'Look', icon: 'Palette', col: '#5856D6', secs: ['Look'] },
    { id: 'data', name: 'Backup and update', icon: 'HardDrive', col: '#8E8E93', secs: ['Backup', 'Update'] },
  ];
  const s0 = PUSH.set2;
  const split = (h) => { // -> { head (outside .tp-inner), top (before the first section), secs: [{ t, els }] }
    const t = document.createElement('template'); t.innerHTML = h;
    const inner = t.content.querySelector('.tp-inner'); if (!inner) return null;
    const top = [], secs = []; let cur = null;
    [...inner.children].forEach((e) => { if (e.classList.contains('nx-sec')) { cur = { t: e.textContent.trim(), els: [] }; secs.push(cur); } else if (cur) cur.els.push(e); else top.push(e); });
    inner.remove();
    return { head: t.innerHTML, inner, top, secs };
  };
  const rowTitle = (r) => ((r.querySelector('.nx-tx b') || r.querySelector('b') || {}).textContent || '').trim();
  const build = (f) => {
    const P = split(s0.apply(this, [f])); if (!P) return null;
    const take = {}; CATS.forEach((c) => (take[c.id] = []));
    // single rows that belong to another place
    CATS.forEach((c) => (c.rows || []).forEach((name) => P.secs.forEach((s) => s.els.forEach((list) => list.querySelectorAll(':scope > .nx-row, :scope > button, :scope > div.nx-row').forEach((r) => { if (rowTitle(r) === name) { take[c.id].push(r.outerHTML); r.remove(); } })))));
    const html = (els) => els.filter((e) => !(e.classList.contains('nx-list') && !e.children.length)).map((e) => e.outerHTML).join('');
    const page = {}; CATS.forEach((c) => {
      const own = take[c.id].length ? `<div class="nx-list">${take[c.id].join('')}</div>` : '';
      const secHtml = (c.secs || []).map((n) => { const s = P.secs.find((x) => x.t === n); if (!s) return ''; s.used = 1; const b = html(s.els); return b ? ((c.secs.length > 1 || own) ? `<div class="nx-sec">${esc(n)}</div>` : '') + b : ''; }).join('');
      page[c.id] = own + secHtml;
    });
    const about = P.secs.find((x) => x.t === 'About'); if (about) about.used = 1;
    const other = P.secs.filter((s) => !s.used && html(s.els)).map((s) => `<div class="nx-sec">${esc(s.t)}</div>${html(s.els)}`).join('');
    return { P, page, about, other };
  };
  PUSH.set2 = function (f) {
    try {
      const B = build(f || {}); if (!B) return s0.apply(this, arguments);
      const cat = f && f.cat && CATS.find((c) => c.id === f.cat);
      if (cat) return `${backBar('Settings')}<div class="tp-inner"><div class="nx-title">${esc(cat.name)}</div>${B.page[cat.id] || '<p class="nx-empty">Nothing here yet</p>'}</div>`;
      const sub = (c) => { const t = document.createElement('template'); t.innerHTML = B.page[c.id]; return [...t.content.querySelectorAll('.nx-row')].map(rowTitle).filter(Boolean).slice(0, 3).join(' · '); };
      const rows = (ids) => `<div class="nx-list">${CATS.filter((c) => ids.includes(c.id) && B.page[c.id]).map((c) => `<button class="nx-row" data-r30cat="${c.id}"><span class="nx-tile" style="--c:${c.col}">${ic(c.icon) || ic('Settings')}</span><span class="nx-tx"><b>${esc(c.name)}</b><small class="r30-1l">${esc(sub(c))}</small></span>${chev()}</button>`).join('')}</div>`;
      return `${B.P.head}<div class="tp-inner">${B.P.top.map((e) => e.outerHTML).join('')}
        ${rows(['acct'])}
        <div class="nx-sec">Pages</div>${rows(['home', 'les', 'stu', 'pay'])}
        <div class="nx-sec">App</div>${rows(['look', 'data'])}
        ${B.other}
        ${B.about ? `<div class="nx-sec">About</div>${B.about.els.map((e) => e.outerHTML).join('')}` : ''}</div>`;
    } catch (e) { console.warn('r30 settings', e); return s0.apply(this, arguments); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-r30cat]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    T.push.push({ s: 'set2', cat: b.dataset.r30cat }); stepIn(); draw(true);
  }, true);
}

/* ---------- 20. Class = the course screen with this class's place; Course = the same screen, plain (his words, 30 Nov 22:47) ----------
   "When I open a class I'd love to see this screen (the blue card + the weeks), there I see which is next." "Courses stay like a
   default: nothing written there, no 'we are here', no next lesson - a backup for the core course plan."
   One builder: the old course screen, drawn while only the chosen class (or no class at all) is at that level. */
{
  const levelScreen = (lvl, onlyG) => {
    const kids = KIDLV.some((l) => l.id === lvl), a0 = T.aud, k0 = T.kidLvl, u0 = T.unitLvl, g0 = S.groups;
    T.aud = kids ? 'kids' : 'teens'; if (kids) T.kidLvl = lvl; else T.unitLvl = lvl;
    S.groups = g0.filter((x) => x.lvl !== lvl || x === onlyG); // the page shows the place of this one class, or of none
    let h = '';
    try { h = (window.r30LvPage || PAGES[1])(); } finally { S.groups = g0; T.aud = a0; T.kidLvl = k0; T.unitLvl = u0; }
    const i = h.indexOf('<div class="lv-pane"');
    return i >= 0 ? h.slice(i).replace(' data-lvpane', '') : '';
  };
  const nameOf = (g) => (g.solo && g.students[0] ? g.students[0].name : g.name);
  PUSH.r30cls = function (f) {
    const g = gById(f.g); if (!g) return scGone();
    if (!planned(g.lvl)) return `${backBar('Units')}<div class="tp-inner"><div class="nx-title">${esc(nameOf(g))}</div><p class="nx-sub">${esc(LVNAME(g.lvl))} · no lesson plan for this level yet</p></div>`;
    return `${backBar('Units')}<div class="tp-inner r30-lvp">${levelScreen(g.lvl, g)}</div>`;
  };
  PUSH.r30lvl = function (f) {
    const pane = levelScreen(f.g, null).replace(/ · no group at this level yet/g, '');
    return `${backBar('Units')}<div class="tp-inner r30-lvp">${pane}</div>`;
  };
  // Your classes: the row = the class screen; the blue Open = straight into the current lesson
  const p1 = PAGES[1];
  PAGES[1] = function () {
    return p1.apply(this, arguments).replace(/<button class="r30-pay" data-nxpush="r30cls" data-g="([^"]+)">/g, (m, id) => { const g = gById(id); return g ? `<button class="r30-pay" ${openLessonAttr(g)}>` : m; });
  };
}
