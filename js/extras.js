'use strict';
/* 21 Dec 2026 (user: "I cannot add an extra charge for books... it doesn't show"): the charges were saved, but since the new Home
   no page listed them, so nobody could see who owes for the book or mark it paid. Now:
   - Payments tab: an "Extra charges" card (each charge: paid x/y, tap = who paid; + Add a charge).
   - The student's page: "Extra charges" with Paid / Not paid; tap = mark it paid.
   - Saving a charge says where to find it. */
(function () {
  if (typeof PAGES === 'undefined' || typeof xStu !== 'function') return;
  const xrow = (x) => { const n = xStu(x).length, p = xPaidN(x), g = gById(x.gid);
    return `<button class="nx-row" data-sheet="extradet" data-key="${x.id}"><span class="nx-tile" style="--c:${p === n && n ? '#34C759' : '#FF9500'}">${ic('Package')}</span><span class="nx-tx"><b>${esc(x.name)}</b><small>${g ? esc(g.name) + ' · ' : ''}${dMoney(x.amount)} each · ${dDate(x.date)}</small></span><em class="${p === n && n ? 'pos' : ''}">${p}/${n} paid</em>${chev()}</button>`; };
  const card = () => `<div class="nx-sec">Extra charges</div><div class="nx-list xc-list">${S.pay.extras.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(xrow).join('')}
    <button class="nx-row" data-sheet="extra"><span class="nx-tile" style="--c:#007AFF">${ic('Plus')}</span><span class="nx-tx"><b class="blue">Add a charge</b><small>A book, a trip, an exam fee</small></span></button></div>`;
  const _p4 = PAGES[4];
  PAGES[4] = function () { const h = _p4.apply(this, arguments); return typeof h === 'string' ? h + card() : h; };
  const _sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = _sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st) return h;
      const ids = classesOf(st).all.map((c) => c.st.id), mine = S.pay.extras.filter((x) => xStu(x).some((s) => ids.includes(s.id)));
      if (!mine.length) return h;
      const rows = mine.map((x) => { const sid = xStu(x).find((s) => ids.includes(s.id)).id, pd = S.pay.xpaid[x.id + '|' + sid];
        return `<button class="nx-row" data-sheet="xpay" data-key="${x.id}" data-sid="${sid}"><span class="nx-tile" style="--c:${pd ? '#34C759' : '#FF9500'}">${ic('Package')}</span><span class="nx-tx"><b>${esc(x.name)}</b><small>${pd ? 'Paid ' + dDate(pd.date) : 'Not paid yet · tap when paid'}</small></span><em class="${pd ? 'pos' : ''}">${dMoney(x.amount)}</em>${chev()}</button>`; }).join('');
      const sec = `<div class="nx-sec">Extra charges</div><div class="nx-list">${rows}</div>`;
      const i = h.indexOf('<div class="nx-sec">Payments</div>');
      h = i >= 0 ? h.slice(0, i) + sec + h.slice(i) : h.replace(/<\/div>\s*$/, sec + '</div>');
    } catch (e) { /* page stays as it was */ }
    return h;
  };
  // 21 Dec (user: "who cares who paid? it just paid"): no "Who paid?" choice; only the date
  SHEETS.xpay = function (sh) { const t = document.createElement('template'); t.innerHTML = sheetXPay(sh);
    t.content.querySelectorAll('.tp-f').forEach((f) => { const sp = f.querySelector(':scope>span'); if (sp && /Who paid/i.test(sp.textContent)) f.remove(); }); return t.innerHTML; };
  // 21 Dec (user: "I said someone paid, but it wasn't in Budget"): a paid extra charge now goes to Budget's "From Teacher" list too,
  // marked as an extra (what), so Budget books it as plain income, not as a month's fee
  // 23 Dec: every way a paid charge can change is compared before / after the tap (paid, not paid, charge removed, price or
  // students changed), so Budget always hears about it. Each payment has its own number (v): paid again = a new entry.
  const paidNow = () => { const m = new Map(); S.pay.extras.forEach((x) => (x.sids || []).forEach((sid) => { const p = S.pay.xpaid[x.id + '|' + sid]; if (!p) return; const g = gById(x.gid), st = g && stuOf(g, sid);
    m.set('x-' + x.id + '-' + sid + (p.v ? '-' + p.v : ''), { p, what: x.name, person: st ? st.name : '', group: g ? g.name : '', gid: g ? g.id : '', sid, m: (p.date || iso(TODAY)).slice(0, 7), amount: +x.amount, date: p.date || iso(TODAY) }); })); return m; };
  const toBudget = (op, id, e) => { let l = tbRead(); const { p, ...o } = e;
    if (op === 'del' && l.some((y) => y.op === 'add' && y.id === id)) l = l.filter((y) => y.id !== id); // Budget never saw it: just drop it
    else l.push({ op, id, ...o, at: Date.now() });
    try { if (l.length) localStorage.setItem(TB_KEY, JSON.stringify(l)); else localStorage.removeItem(TB_KEY); } catch (er) { toast('Could not tell Budget. Add it there by hand.'); } };
  const _hc = home2Click;
  home2Click = function (b, d) {
    const isSave = d.xsave !== undefined, before = S.pay.extras.length, was = paidNow();
    const r = _hc.apply(this, arguments);
    if (r && (isSave || d.xpgo !== undefined || d.xpundo !== undefined || d.xdel)) {
      let ch = false;
      S.pay.extras.forEach((x) => Object.keys(S.pay.xpaid).forEach((k) => { if (k.startsWith(x.id + '|') && !(x.sids || []).includes(k.slice(x.id.length + 1))) { delete S.pay.xpaid[k]; ch = true; } }));
      paidNow().forEach((e, id) => { const o = was.get(id); if (!o || o.amount !== e.amount) { e.p.v = uid(); ch = true; } }); // new, or its price changed
      const now = paidNow();
      was.forEach((e, id) => { if (!now.has(id)) toBudget('del', id, e); });
      now.forEach((e, id) => { if (!was.has(id)) toBudget('add', id, e); });
      if (ch) save();
    }
    if (isSave && S.pay.extras.length > before) setTimeout(() => toast('Saved · see it in Payments and on the student’s page'), 60);
    return r;
  };
})();
