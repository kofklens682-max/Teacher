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
  const _hc = home2Click;
  home2Click = function (b, d) {
    const isSave = d.xsave !== undefined, before = S.pay.extras.length, r = _hc.apply(this, arguments);
    if (isSave && S.pay.extras.length > before) setTimeout(() => toast('Saved · see it in Payments and on the student’s page'), 60);
    return r;
  };
})();
