'use strict';
/* 23 Dec 2026 (user): "they paid 200 000 ahead, then I gave a discount and the month costs 150 000. The 50 000 they overpaid goes to
   the next month, so next month they pay 150 000." The counting is in ledger() (bridge.js); here every screen says it in words:
   - crMoves(): money that came into a month from another month / left it.
   - Discount sheet: before Save you see who has already paid and where their extra goes.
   - Payment pop-up, the student's page and the Payments rows name the months. */
const CR_AHEAD = 6; // months ahead that moved money is followed
const crMon = (m) => MONTHS[+m.slice(5) - 1];
function crMoves(g, st, ym) {
  const cur = ymOf(TODAY), L = ledger(g, st, ymAdd(ym > cur ? ym : cur, CR_AHEAD)), me = L.rows.find((r) => r.m === ym);
  const out = []; L.rows.forEach((r) => r.from.forEach((x) => { if (x.m === ym) out.push({ m: r.m, amt: x.amt }); }));
  const left = (L.extra || []).filter((x) => x.m === ym).reduce((a, x) => a + x.amt, 0); if (left > 0) out.push({ m: null, amt: left });
  return { in: me ? me.from.map((x) => ({ ...x })) : [], out };
}
// " · 50 000 moved to Jan" for a paid month
function crOutText(g, st, ym) {
  try { if (byLesson(g, st, ym)) return ''; const o = crMoves(g, st, ym).out; if (!o.length) return '';
    return ' · ' + o.map((x) => `${fmtSum(x.amt)} ${x.m ? 'moved to ' + SHORT(x.m) : 'extra'}`).join(', '); } catch (e) { return ''; }
}
{
  // who has already paid too much if this discount is saved (counted for real, then taken back)
  const preview = (g, F) => {
    if (!F || !(F.v > 0) || !F.months.length || isSingle(g)) return [];
    const list = (g.students || []).filter((s) => !F.sid || s.id === F.sid), all = S.pay.dsc || (S.pay.dsc = []), out = [];
    const snap = () => { if (window.T13) T13.clear(); return list.map((s) => F.months.map((m) => crMoves(g, s, m).out)); };
    const a = snap(); all.push({ id: '_try', gid: g.id, sid: F.sid || null, months: F.months.slice(), kind: F.kind, v: F.v });
    let b; const due = {};
    try { b = snap(); list.forEach((s, i) => b[i].forEach((o) => o.forEach((x) => { if (!x.m) return; const r = ledger(g, s, x.m).cur; due[s.id + '|' + x.m] = Math.max(0, r.charge - r.covered); }))); }
    finally { all.pop(); if (window.T13) T13.clear(); }
    const key = (o) => JSON.stringify(o);
    list.forEach((s, i) => { if (key(a[i]) === key(b[i])) return; b[i].flat().forEach((x) => out.push({ name: s.name, amt: x.amt, m: x.m, due: x.m ? due[s.id + '|' + x.m] : 0 })); });
    return out;
  };
  const box = (g, F) => {
    let P = []; try { P = preview(g, F); } catch (e) { console.warn('carry', e); }
    if (!P.length) return '';
    return `<div class="cr-box"><b>Already paid the full price</b>${P.map((x) => `<div><span>${esc(x.name)}</span><span>${fmtSum(x.amt)} → ${x.m ? `${crMon(x.m)}${x.due > 0 ? `, then pays <b>${fmtSum(x.due)}</b>` : ', nothing to pay'}` : 'the next months'}</span></div>`).join('')}</div>`;
  };
  const _d = SHEETS.disc;
  SHEETS.disc = function (s) { const h = _d.apply(this, arguments), g = gById(s.g); return g && s.f ? h.replace('<p class="tp-small">Budget expects', () => `<div id="cr-prev">${box(g, s.f)}</div><p class="tp-small">Budget expects`) : h; };
  SHEETS.gdisc = SHEETS.disc;
  document.addEventListener('input', (e) => { if (!(e.target && e.target.dataset && e.target.dataset.dsinput !== undefined && T.sheet && T.sheet.f)) return;
    const el = document.getElementById('cr-prev'), g = gById(T.sheet.g); if (el && g) el.innerHTML = box(g, T.sheet.f); });
  // after Save: say in one line whose extra money moved on
  document.addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('[data-dssave]'); if (!el || !T.sheet || !T.sheet.f) return;
    const g = gById(el.dataset.dssave), F = { ...T.sheet.f, months: T.sheet.f.months.slice() }; let P = []; try { P = g ? preview(g, F) : []; } catch (er) { /* the save itself is not touched */ }
    const n0 = dscAll().length; if (P.length) setTimeout(() => { if (dscAll().length > n0) { const n = [...new Set(P.map((x) => x.name))]; toast(`Saved · ${n.length > 2 ? n.length + ' students' : n.join(' and ')} paid too much, the extra moves on`); } }, 80);
  }, true);
  // the Payment pop-up: why a month costs less
  const _p = SHEETS.nxpay;
  SHEETS.nxpay = function (s) {
    const h = _p.apply(this, arguments);
    try { const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st) return h;
      const L = ledger(g, st, ymAdd(ymOf(TODAY), 1)), rs = L.rows.filter((r) => r.carry > 0 && r.charge > r.covered && (s.months || []).includes(r.m) && !byLesson(g, st, r.m)); if (!rs.length) return h;
      const t = rs.map((r) => `${crMon(r.m)}: ${fmtSum(r.charge)} − ${fmtSum(r.carry)} paid too much in ${r.from.map((x) => crMon(x.m)).join(', ')} = <b>${fmtSum(r.charge - r.covered)}</b>`).join('<br>');
      return h.replace('<div class="nx-seg" data-noswipe><button class="', () => `<p class="nx-note cr-why">${t}</p><div class="nx-seg" data-noswipe><button class="`);
    } catch (e) { return h; }
  };
}
(function () { const st = document.createElement('style');
  st.textContent = `.cr-box{background:#EAF7EE;border-radius:14px;padding:12px 14px;margin:10px 0;font-size:14px;color:#1c1c1e}.cr-box>b{display:block;margin-bottom:4px}.cr-box>div{display:flex;justify-content:space-between;gap:10px;padding:4px 0}.cr-box>div span:last-child{text-align:right}.r30-l.cr-out span,.r30-l.cr-out b{color:#248A3D}`;
  document.head.appendChild(st); })();
