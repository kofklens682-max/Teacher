'use strict';
/* PAYMENTS (user, 29 Oct 2026, second version). The user found "Budget owns the payments" confusing, so:
     Teacher owns groups, students, fees AND who paid. You mark payments here, month by month: tap a month = paid in full,
     tap a paid month = part payment or not paid. Nothing is guessed: every payment says which month it is for (p.m).
     Budget only gets the money: each payment you mark waits in localStorage "teacher-to-budget"; when you open Budget it
     pops up "Nikolay paid 200 000 for October" with Add to my balance / Already counted. Removing a payment here asks
     Budget to take it out again (or simply drops it if Budget has not added it yet).
   Teacher still publishes "teacher-roster" (groups, students, monthly charges) so Budget knows the names.
   The one fresh start of payments (30 Oct 2026) is done; its code was removed on 10 Nov so a restore can never repeat it.
   Loaded after home2.js: it replaces ledger() and the payment sheets. */

const RS_KEY = 'teacher-roster', TB_KEY = 'teacher-to-budget';
const FUTURE = 24; // months ahead you can look at

/* ---------- the first month a student owes ----------
   Everybody owes from the month the app started counting fees (September 2026). Only a student added after 1 Nov 2026
   starts in the month they joined. You can change it on the student's page ("Starts paying from"). */
const NEW_RULE = Date.parse('2026-11-01');
function firstMonth(g, s) {
  const f = S.pay.from && S.pay.from[s.id]; if (/^\d{4}-\d\d$/.test(f || '')) return f;
  const joined = s.added && s.added >= NEW_RULE ? ymOf(new Date(s.added)) : '';
  return [S.pay.start, joined].sort().pop();
}

/* ---------- the payments of one student ---------- */
const YM = /^\d{4}-\d\d$/;
// 10 Nov (audit T1): the payments are sorted into one list per student once, and again only when S.pay.pays changes
// (every change makes a new list or changes its length), instead of searching all payments on every call.
let payIdx = null, payRef = null, payLen = -1;
function payRows(sid) {
  if (S.pay.pays !== payRef || S.pay.pays.length !== payLen) {
    payRef = S.pay.pays; payLen = payRef.length; payIdx = new Map();
    payRef.forEach((p) => { const r = { ...p, alloc: YM.test(p.m || '') ? [{ m: p.m, amount: +p.amount }] : null }, a = payIdx.get(p.sid); if (a) a.push(r); else payIdx.set(p.sid, [r]); });
    payIdx.forEach((a) => a.sort((x, y) => x.date.localeCompare(y.date) || String(x.id).localeCompare(String(y.id))));
  }
  return (payIdx.get(sid) || []).slice();
}
const paidIn = (sid, m) => S.pay.pays.filter((p) => p.sid === sid && p.m === m).reduce((a, p) => a + +p.amount, 0);

/* ---------- the rule: what covers what ----------
   A payment pays the month it was marked for. More than that month's fee is credit (it is used for the oldest unpaid month).
   23 Dec 2026 (user: paid 200 000 ahead, then a discount made the month 150 000 -> the 50 000 goes to the next month, which then costs
   150 000): each month's row also says where moved money came from (r.from = [{ m, amt }], r.carry = the sum), and money paid for a
   LATER month above its price is free money at once. Screens: js/carry.js. */
const byLesson = (g, s, m) => { try { return f19Mode(g, s, m) === 'single'; } catch (e) { return isSingle(g); } };
function ledger(g, s, ym) {
  const all = payRows(s.id), end = ymAdd(ym, 1) + '-01', first = firstMonth(g, s);
  const cov = {}, src = [], fut = {}; let future = 0;
  const free = (m, amt) => { if (amt > 0) src.push({ m, amt }); };
  all.forEach((p) => {
    if (p.alloc) p.alloc.forEach((a) => { if (a.m > ym) fut[a.m] = (fut[a.m] || 0) + a.amount; else if (a.m < first) free(null, a.amount); else cov[a.m] = (cov[a.m] || 0) + a.amount; });
    else free(null, p.amount);
  });
  const rows = [];
  for (let m = first; m <= ym; m = ymAdd(m, 1)) {
    const charge = chargeOf(g, s, m), have = cov[m] || 0;
    const covered = Math.min(have, charge); free(m, have - covered);
    rows.push({ m, charge, covered, carry: 0, from: [] });
  }
  Object.keys(fut).sort().forEach((m) => { // paid ahead: only what is above that month's price is free (by the lesson: the price is not known yet)
    const c = byLesson(g, s, m) ? 0 : chargeOf(g, s, m), over = c > 0 ? Math.max(0, fut[m] - c) : 0; future += fut[m] - over; free(m, over); });
  rows.forEach((r) => { while (src.length && r.charge - r.covered > 0) { // credit pays the oldest month first
    const x = src[0], use = Math.min(x.amt, r.charge - r.covered); x.amt -= use; r.covered += use; if (x.m) { r.carry += use; r.from.push({ m: x.m, amt: use }); } if (x.amt <= 0) src.shift(); } });
  const money = src.reduce((a, x) => a + x.amt, 0);
  const c = rows.length ? rows[rows.length - 1] : { m: ym, charge: 0, covered: 0 };
  const debt = rows.reduce((a, r) => a + r.charge - r.covered, 0), older = debt - (c.charge - c.covered);
  const credit = money + future, nextFee = isSingle(g) ? c.charge : chargeOf(g, s, ymAdd(ym, 1));
  let st;
  if (debt > 0) st = c.covered - (byLesson(g, s, ym) ? 0 : c.carry) > 0 ? 'part' : 'unpaid'; // money moved from another month is not a part payment
  else if (credit >= nextFee && credit > 0) st = 'prepaid';
  else if (credit > 0) st = 'credit';
  else st = c.charge === 0 ? 'free' : 'paid';
  const mine = all.filter((p) => p.date < end || (p.alloc && p.alloc.some((a) => a.m <= ym)));
  const last = mine.filter((p) => p.date.slice(0, 7) === ym).pop();
  return { rows, cur: c, debt, older, credit, st, last, mine, extra: src.filter((x) => x.m).map((x) => ({ ...x })) };
}

/* ---------- Teacher -> Budget ---------- */
// 10 Nov (audit T1): a save no longer rebuilds this list at once. It waits until the phone has been idle for about a second
// (many taps = one rebuild), and each student's month answers are kept and worked out again only when something they depend
// on changed: the months' charges, the first month or the student's payments.
let rosterT = 0;
const rosterMemo = new Map(); // student id -> { sig, t, c }
function rosterSoon() { clearTimeout(rosterT); rosterT = setTimeout(() => idle(() => publishRoster()), 1000); }
// 17 Nov (user: "a student who stopped coming but did not pay for October is not in Budget"): the list for Budget also has the
// students who left in the last months or who still owe; "mem" says who counts in each month, exactly as the Payments tab lists them.
const f18Roster = (g) => g.students.concat((g.left || []).filter((s) => { try { return (s.until && s.until >= ymAdd(ymOf(TODAY), -3)) || (hasFee(g) && ledger(g, s, ymOf(TODAY)).debt > 0); } catch (e) { return false; } }));
function publishRoster() {
  clearTimeout(rosterT); rosterT = 0;
  try {
    const cur = ymOf(TODAY), to = ymAdd(cur, FUTURE), near = ymAdd(cur, 3), groups = [], charges = {}, cov = {}, paid = {}, st = {}, mem = {}, pm = {}, mv = {}, seen = new Set();
    S.groups.forEach((g) => {
      const p = planOf(g) || {};
      groups.push({ id: g.id, name: typeof f19Label === 'function' ? f19Label(g) : g.name, color: grpColor(g), kind: p.kind === 'single' ? 'single' : 'group', fee: p.kind === 'single' ? 0 : p.fee || 0, rate: p.kind === 'single' ? p.rate || 0 : 0, students: f18Roster(g).map((s) => ({ id: s.id, name: s.name, ...(s.until ? { left: 1 } : {}) })),
        // 30 Oct (user): the lessons too; Budget paints them into its schedule and they can be changed only here
        slots: lsSlots(g) });
      if (!hasFee(g)) return;
      { const mm = mem[g.id] = {}; for (let m = [S.pay.start, ymAdd(cur, -12)].sort().pop(); m <= near; m = ymAdd(m, 1)) mm[m] = feeStu(g, m, true).map((s) => s.id); }
      f18Roster(g).forEach((s) => {
        const o = charges[s.id] = {}, pd = paid[s.id] = {}, first = firstMonth(g, s), rows = payRows(s.id);
        for (let m = first; m <= to; m = ymAdd(m, 1)) o[m] = chargeOf(g, s, m);
        try { if (typeof f19Mode === 'function') for (let m = first; m <= near; m = ymAdd(m, 1)) if (f19Mode(g, s, m) === 'single') (pm[s.id] = pm[s.id] || {})[m] = 1; } catch (e) { /* by the plan */ } // 30 Nov: by the lesson in these months
        rows.forEach((x) => { if (YM.test(x.m || '')) pd[x.m] = (pd[x.m] || 0) + +x.amount; });
        // everything ledger() reads for this student: today's month, the first month, the kind of fee, the charges, the payments
        const sig = JSON.stringify([cur, first, isSingle(g), (S.pay.smode || {})[s.id] || '', o, rows.map((x) => [x.id, x.m || '', +x.amount, x.date])]);
        let k = rosterMemo.get(s.id);
        if (!k || k.sig !== sig) {
          const t = {}, c = {}, n = {};
          for (let m = first; m <= near; m = ymAdd(m, 1)) t[m] = ledger(g, s, m).st;
          ledger(g, s, to).rows.forEach((r) => { if (r.covered) c[r.m] = r.covered; if (!byLesson(g, s, r.m)) r.from.forEach((x) => { n[r.m] = (n[r.m] || 0) - x.amt; n[x.m] = (n[x.m] || 0) + x.amt; }); }); // 23 Dec: money moved between months (− came in, + went out)
          k = { sig, t, c, n }; rosterMemo.set(s.id, k);
        }
        st[s.id] = k.t; cov[s.id] = k.c; if (Object.keys(k.n).length) mv[s.id] = k.n; seen.add(s.id);
      });
    });
    rosterMemo.forEach((_, id) => { if (!seen.has(id)) rosterMemo.delete(id); });
    // st = Teacher's own answer for each month (paid / part / unpaid / free, as on Home: a month counts as paid only when
    // nothing is owed up to it); cov = how much of each month is covered; paid = the money marked for each month.
    // Budget shows these, so both apps always say the same thing.
    const json = JSON.stringify({ v: 2, at: Date.now(), start: S.pay.start, groups, charges, cov, paid, st, mem, pm, mv });
    if (json !== localStorage.getItem(RS_KEY)) localStorage.setItem(RS_KEY, json);
  } catch (e) { /* the app still works; Budget keeps the last list */ }
}
// The list Budget pops up: { op: 'add' | 'del', id, person, group, gid, sid, m, amount, date }
const tbRead = () => { try { const l = JSON.parse(localStorage.getItem(TB_KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.op) : []; } catch (e) { return []; } };
function tbSend(op, p) {
  const g = S.groups.find((x) => stuAll(x).some((t) => t.id === p.sid)), st = g && stuOf(g, p.sid);
  let l = tbRead();
  if (op === 'del' && l.some((x) => x.op === 'add' && x.id === p.id)) l = l.filter((x) => x.id !== p.id); // Budget never saw it: just drop it
  else l.push({ op, id: p.id, person: st ? st.name : '', group: g ? g.name : '', gid: g ? g.id : '', sid: p.sid, m: p.m, amount: +p.amount, date: p.date, at: Date.now() });
  try { if (l.length) localStorage.setItem(TB_KEY, JSON.stringify(l)); else localStorage.removeItem(TB_KEY); } catch (e) { toast('Could not tell Budget. Add it there by hand.'); }
}
function addPay(sid, m, amount) { const p = { id: uid(), sid, m, amount: Math.round(amount), date: iso(TODAY) }; S.pay.pays.push(p); tbSend('add', p); return p; }
function delPays(sid, m) { const gone = S.pay.pays.filter((p) => p.sid === sid && p.m === m); S.pay.pays = S.pay.pays.filter((p) => !gone.includes(p)); gone.forEach((p) => tbSend('del', p)); return gone; }

/* ---------- one lesson record for both apps (31 Oct 2026, user) ----------
   localStorage "lesson-sync" = { g: { <group id>: { name, slots: [{d, from, len}], at, by, gone? } } }: every work group's name,
   days, time of each day and length. Teacher and Budget both read and write it; the newer change wins. S.lsm[id] = { at, sig }
   remembers what both sides last agreed on, so only real changes are sent. A group made in Budget appears here with no students. */
const LS_KEY = 'lesson-sync';
const lsRead = () => { try { const o = JSON.parse(localStorage.getItem(LS_KEY) || ''); return o && o.g && typeof o.g === 'object' ? o : { v: 1, g: {} }; } catch (e) { return { v: 1, g: {} }; } };
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const slotsOf = (g) => [...g.days].sort((a, b) => a - b).map((d) => ({ d, from: toMin((g.times && g.times[d]) || g.time), len: (g.lens && g.lens[d]) || g.len || 80 }));
// 30 Nov 2026 (user): students moved to the archive still showed in Budget's schedule. A group that had students and has nobody
// coming now sends no lessons (an empty new group, e.g. one made in Budget, keeps its lessons until students are added).
const lsLive = (g) => { const cur = ymOf(TODAY); return g.students.some((s) => !s.until || s.until >= cur) || (!g.students.length && !(g.left || []).length); };
const lsSlots = (g) => (lsLive(g) ? slotsOf(g) : []);
const lsSig = (g) => JSON.stringify([g.name, lsSlots(g)]);
function lsApply(g, e) { // a change made in Budget
  const sl = (e.slots || []).filter((x) => x.d >= 0 && x.d <= 6 && x.len > 0 && x.from >= 0 && x.from < 1440).sort((a, b) => a.d - b.d);
  if (e.name) g.name = String(e.name).slice(0, 60);
  g.days = sl.map((x) => x.d); g.times = Object.fromEntries(sl.map((x) => [x.d, hhmm(x.from)]));
  if (sl.length) { g.time = g.times[sl[0].d]; g.len = Math.min(240, Math.max(20, sl[0].len)); }
  if (sl.some((x) => x.len !== g.len)) g.lens = Object.fromEntries(sl.map((x) => [x.d, x.len])); else delete g.lens;
}
function lessonPush() { // Teacher -> Budget: what changed here
  const L = lsRead(); let wrote = false; S.lsm = S.lsm || {};
  S.groups.forEach((g) => {
    const cs = lsSig(g), m = S.lsm[g.id]; if (m && m.sig === cs) return;
    const now = Date.now(); L.g[g.id] = { name: g.name, slots: lsSlots(g), at: now, by: 'T' }; S.lsm[g.id] = { at: now, sig: cs }; wrote = true;
  });
  Object.keys(S.lsm).forEach((id) => { // a group removed here
    if (S.groups.some((g) => g.id === id) || (L.g[id] && L.g[id].gone)) return;
    const now = Date.now(); L.g[id] = { name: (L.g[id] && L.g[id].name) || '', slots: [], gone: true, at: now, by: 'T' }; S.lsm[id] = { at: now, sig: '' }; wrote = true;
  });
  try { if (wrote) localStorage.setItem(LS_KEY, JSON.stringify(L)); } catch (e) { /* the groups themselves are kept */ }
}
function lessonPull(quiet) { // Budget -> Teacher: what changed there (quiet = the caller draws)
  const L = lsRead(); let ch = false; S.lsm = S.lsm || {};
  Object.entries(L.g).forEach(([id, e]) => {
    const m = S.lsm[id]; if (!e || !(e.at > (m ? m.at : 0))) return;
    let g = S.groups.find((x) => x.id === id);
    if (e.gone) {
      if (g && !g.students.length) S.groups = S.groups.filter((x) => x !== g); else if (g) lsApply(g, { slots: [] });
      S.lsm[id] = { at: e.at, sig: g && S.groups.includes(g) ? lsSig(g) : '' }; ch = true; return;
    }
    if (!g) { if (m) { S.lsm[id] = { at: e.at, sig: '' }; return; } // removed here earlier
      g = { id, name: String(e.name || 'Group').slice(0, 60), lvl: 'own', book: 'Own book', days: [], time: '15:00', len: 80, week: 1, les: 1, students: [], color: '', gone: [], created: Date.now(), ci: newCi() };
      if (e.solo) { g.solo = true; g.students = [{ id: uid(), name: g.name }]; } // 25 Dec: an individual made in Budget's schedule
      S.groups.push(g); ch = true; }
    if ((JSON.stringify([e.name || g.name, e.slots]) !== lsSig(g) || !m) && (lsLive(g) || (e.slots || []).length)) { lsApply(g, e); ch = true; }
    S.lsm[id] = { at: e.at, sig: lsSig(g) };
  });
  if (oncePull()) ch = true;
  if (colorPull()) ch = true;
  if (ch) { save(); if (!quiet && typeof draw === 'function') draw(); }
  return ch;
}
// 25 Dec 2026: changes for one date only, made in Budget ("lesson-once"). Budget owns the dates from o.from on; older ones stay here as
// they were, so past lessons never change. Nothing goes back: a lesson added here on a random day stays in Teacher.
// 25 Dec 2026: a color picked for a lesson in Budget: the nearest color of Teacher's own list (js/ucolors.js keeps every class different)
const BCOL = { Blue: '#007AFF', Sky: '#32ADE6', Ocean: '#0071A4', Indigo: '#5856D6', Turquoise: '#30B0C7', Mint: '#00C7BE', Green: '#34C759', Lime: '#30DB5B', Olive: '#248A3D', Yellow: '#FFCC00', Gold: '#B25000', Orange: '#FF9500', Peach: '#FFB340', Coral: '#FF6961', Red: '#FF3B30', Pink: '#FF2D55', Purple: '#AF52DE', Sand: '#B59469', Brown: '#A2845E', Gray: '#7F6545' };
function colorPull() {
  let o; try { o = JSON.parse(localStorage.getItem('lesson-color') || ''); } catch (e) { return false; }
  if (!o || typeof o !== 'object') return false; let ch = false; S.lcol = S.lcol || {};
  Object.entries(o).forEach(([id, x]) => {
    const g = S.groups.find((y) => y.id === id); if (!g || !x || !(x.at > (S.lcol[id] || 0))) return;
    S.lcol[id] = x.at; ch = true; const s = IOS.indexOf(BCOL[x.c], 200); if (s < 0) return;
    if (!S.wcol || typeof S.wcol !== 'object') S.wcol = {}; const w = S.wcol.orig = S.wcol.orig || {}; if (!(id in w)) w[id] = g.ci; // the old one is kept for "Original color"
    if (window.ucSwap) window.ucSwap(g, BCOL[x.c]); g.ci = s;
  });
  return ch;
}
function oncePull() {
  let o; try { o = JSON.parse(localStorage.getItem('lesson-once') || ''); } catch (e) { return false; }
  if (!o || !o.g || typeof o.from !== 'string') return false;
  const was = S.once || {}, out = {}, DK = /^\d{4}-\d\d-\d\d$/;
  new Set([...Object.keys(was), ...Object.keys(o.g)]).forEach((id) => {
    const a = was[id] || { off: [], add: {} }, b = o.g[id] || {}, add = {};
    const off = [...a.off.filter((k) => k < o.from), ...(b.off || []).filter((k) => DK.test(k) && k >= o.from)].sort();
    Object.entries(a.add).forEach(([k, v]) => { if (k < o.from) add[k] = v; });
    Object.entries(b.add || {}).sort().forEach(([k, v]) => { if (DK.test(k) && k >= o.from && Array.isArray(v) && v[0] >= 0 && v[0] < 1440 && v[1] > 0) add[k] = [Math.round(v[0]), Math.round(v[1])]; });
    if (off.length || Object.keys(add).length) out[id] = { off, add };
  });
  if (JSON.stringify(out) === JSON.stringify(was)) return false;
  S.once = out; return true;
}
window.addEventListener('storage', (e) => { if (e.key === LS_KEY || e.key === 'lesson-once' || e.key === 'lesson-color') lessonPull(); });
// coming back to the app (lessonPull) and leaving it (publishRoster at once): app.js has the one visibilitychange handler (10 Nov, audit T50)

{ const _save = save; save = function () { lessonPush(); _save(); rosterSoon(); }; } // Budget's list waits for an idle second (T1)
{ let tries = 0; const t = setInterval(() => { if (S.groups.length || ++tries > 20) { clearInterval(t); lessonPull(); publishRoster(); } }, 500); } // once, when the app has opened
// 10 Nov (audit T5): the one fresh start of payments (30 Oct 2026) is finished and its code is gone, so restoring an old backup
// or copy can never clear the payment marks again. S.pay.fresh1 stays in the data, but nothing acts on it.

/* ---------- a small "Undo" next to the message ---------- */
// 10 Nov (audit T32): every action keeps its own Undo for 8 seconds. Undo takes back the newest one; if an older one is still
// in its 8 seconds, its message and Undo come back, so a second payment no longer wipes out the Undo of the first.
let undoList = [];
function payToast(msg, fn) { undoList = undoList.filter((u) => u.until > Date.now()); undoList.push({ msg, fn, until: Date.now() + 8000 }); showUndo(); }
function showUndo(pre = '') {
  const now = Date.now(); undoList = undoList.filter((u) => u.until > now); const u = undoList[undoList.length - 1]; if (!u) return false;
  toast(pre + u.msg);
  const el = root && root.querySelector('.tp-toast'); if (!el) return true;
  el.innerHTML = `<span>${esc(pre + u.msg)}</span><button class="tp-undo" data-payundo>Undo</button>`;
  clearTimeout(toastT); toastT = setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 300); }, u.until - now); // 8 seconds to notice a wrong tap (a plain message goes in 2.6)
  return true;
}

/* ---------- the student's page: the months, tap to mark ---------- */
function monthsOf(g, st) { // from the first month to two months ahead, and further if something was paid ahead
  const cur = ymOf(TODAY); let top = ymAdd(cur, 2);
  S.pay.pays.forEach((p) => { if (p.sid === st.id && YM.test(p.m || '') && p.m > top) top = p.m; });
  const out = []; for (let m = firstMonth(g, st); m <= top; m = ymAdd(m, 1)) out.push(m);
  return out;
}
const ymLabel = (m) => SHORT(m) + (m.slice(0, 4) !== ymOf(TODAY).slice(0, 4) ? ' ' + m.slice(2, 4) : '');
// A month's discount, shown on the month (30 Oct 2026: a hidden discount made October "No charge", and its payment went to November)
const discOf = (g, st, m) => ({ grp: S.pay.disc[g.id + '|' + m] || 0, own: (S.pay.sdisc[st.id + '|' + m] || 0) + (typeof dscExtra === 'function' ? dscExtra(g, st, m) : 0) }); // + the discounts for chosen months (js/discount.js)
const baseFee = (g, st) => S.pay.stuFee[st.id] ?? (planOf(g) || {}).fee ?? 0;
function monthGrid(g, st, open) {
  const L = ledger(g, st, monthsOf(g, st).slice(-1)[0]), cur = ymOf(TODAY);
  return `<div class="pm-grid">${L.rows.map((r) => {
    const left = r.charge - r.covered, fut = r.m > cur;
    const cls = r.charge === 0 && !r.covered ? 'free' : left <= 0 ? 'ok' : r.covered > 0 ? 'part' : fut ? 'fut' : 'owe';
    const D = discOf(g, st, r.m), dsc = D.grp + D.own, fr = isSingle(g) ? (S.pay.sfree || {})[st.id + '|' + r.m] : 0;
    const sub = r.charge === 0 && !r.covered ? (dsc ? 'Free: discount' : 'No charge') : left <= 0 ? (r.covered > 0 ? `Paid ${dMoney(r.covered)}` : 'Paid') : r.covered > 0 ? `${dMoney(left)} left` : fut ? dMoney(r.charge) : 'Not paid';
    return `<button class="pm ${cls}${open === r.m ? ' sel' : ''}" data-paym="${st.id}|${g.id}|${r.m}"><b>${ymLabel(r.m)}</b><span>${sub}</span>${dsc ? `<small>−${dMoney(dsc)} discount</small>` : ''}${fr ? `<small>${fr === 'all' ? 'free month' : fr + ' free'}</small>` : ''}${left <= 0 && r.charge ? `<i>${ic('Check')}</i>` : ''}</button>`;
  }).join('')}</div>`;
}
function lessonShare(g, st, m) { // a new student who came for part of the month: the fee for the lessons they had
  const [y, mo] = m.split('-').map(Number); let total = 0;
  for (let d = 1; d <= 31; d++) { const dt = new Date(y, mo - 1, d); if (dt.getMonth() !== mo - 1) break; if (hasLesson(g, dt)) total++; }
  const came = lessonsCame(g, st, m), fee = baseFee(g, st);
  return { total, came, amount: total ? Math.round((fee * Math.min(came, total)) / total / 1000) * 1000 : fee };
}
function editPanel(g, st, m) { // one month: what it costs, its discount, what was paid
  const charge = chargeOf(g, st, m), paid = paidIn(st.id, m), ps = S.pay.pays.filter((p) => p.sid === st.id && p.m === m), single = isSingle(g);
  const D = discOf(g, st, m), fee = single ? charge : baseFee(g, st);
  const ownM = !single && S.pay.sfee && S.pay.sfee[st.id + '|' + m] != null;
  const cost = single ? `${dMoney(charge)} so'm for the lessons` : ownM ? `Own price for ${ymName(m)}: <b>${dMoney(charge)} so'm</b> (the normal fee is ${dMoney(fee)})` : `Fee ${dMoney(fee)}${D.grp ? ` − ${dMoney(D.grp)} group discount` : ''}${D.own ? ` − ${dMoney(D.own)} discount` : ''} = <b>${dMoney(charge)} so'm</b>`;
  const first = esc(st.name.split(' ')[0]), sh = lessonShare(g, st, m);
  if (!single) { // 9 Nov (user: "just one field"): how much this student pays in THIS month. "Paid" saves it and counts it as paid; "Save price" only saves it.
    const k = st.id + '|' + m, note = ownM || D.grp || D.own ? `Normal fee ${dMoney(fee)}${D.grp ? ` · whole group −${dMoney(D.grp)}` : ''}` : '';
    return `<div class="pm-edit"><b>${ymName(m)}</b><p>${paid ? `Paid ${dMoney(paid)} so'm${ps.length ? ' · ' + ps.map((p) => dDate(p.date)).join(', ') : ''}` : 'Not paid yet'}${note ? ' · ' + note : ''}</p>
      <label class="tp-f"><span>${first} pays in ${ymName(m)} (so'm)</span><input id="f-pmfee" inputmode="numeric" value="${dMoney(charge)}" autocomplete="off"></label>
      <div class="pm-fee2b" data-noswipe><button class="tp-pill" data-pmfeeset="${fee}">Full fee · ${dMoney(fee)}</button>${sh.total ? `<button class="tp-pill" data-pmfeeset="${sh.amount}">${ic('Percent')} By lessons ${sh.came} of ${sh.total} · ${dMoney(sh.amount)}</button>` : ''}</div>
      <div class="pm-btns"><button class="tp-cta" data-pmmark="${st.id}|${g.id}|${m}">${ic('Check')}Paid</button><button class="tp-cta ghost blue" data-pmprice="${st.id}|${g.id}|${m}">Save price</button></div>
      ${paid ? `<button class="tp-cta ghost" data-pmnone="${st.id}|${g.id}|${m}">Not paid</button>` : ''}</div>`;
  }
  return `<div class="pm-edit"><b>${ymName(m)}</b><p>${cost}</p><p>${paid ? `Paid: ${dMoney(paid)} so'm${ps.length ? ' · ' + ps.map((p) => dDate(p.date)).join(', ') : ''}` : 'Not paid yet'}</p>
    <label class="tp-f"><span>How much was paid for ${ymName(m)} (so'm)</span><input id="f-pmamt" inputmode="numeric" value="${paid || charge || ''}" placeholder="0" autocomplete="off"></label>
    <div class="pm-btns"><button class="tp-cta" data-pmsave="${st.id}|${g.id}|${m}">Save</button>${paid ? `<button class="tp-cta ghost" data-pmnone="${st.id}|${g.id}|${m}">Not paid</button>` : ''}</div></div>`;
}
// One student's price for one month ("only this month") or for every month from now on.
function applyFee(g, st, m, v, all) {
  const sid = st.id, gf = (planOf(g) || {}).fee || 0, k = sid + '|' + m;
  if (all) { if (!v || v === gf) delete S.pay.stuFee[sid]; else S.pay.stuFee[sid] = v; delete S.pay.sfee[k]; }
  else { delete S.pay.sfee[k]; if (chargeOf(g, st, m) !== v) S.pay.sfee[k] = v; } // the same as the normal price: no own price needs keeping
}
function sheetPayRec(s) {
  const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st) return '<p class="tp-small">This student is not in the group any more.</p>';
  const ym = payState().ym, L = ledger(g, st, ym), single = isSingle(g), own = S.pay.stuFee[st.id], fee = baseFee(g, st); // T15: "Owes" counts up to the same month as Home's month picker and "Who still owes"
  const cur = ymOf(TODAY), Lc = ym === cur ? L : ledger(g, st, cur), owe = L.rows.filter((r) => r.charge - r.covered > 0);
  const firsts = []; for (let m = S.pay.start; m <= ymAdd(cur, 3); m = ymAdd(m, 1)) firsts.push(m);
  return `<div class="tp-sh-h"><button class="tp-back" data-sheet="stu" data-g="${g.id}" data-sid="${st.id}">Edit</button><b>${esc(st.name)}</b><button class="tp-back strong" data-closesheet>Done</button></div>
    <div class="pm-top ${L.debt > 0 ? 'owe' : 'ok'}"><span>${L.debt > 0 ? 'Owes' : L.credit > 0 ? 'Paid ahead' : 'All paid'}</span><b>${L.debt > 0 || L.credit > 0 ? dMoney(L.debt > 0 ? L.debt : L.credit) + " so'm" : 'Nothing owed'}</b><em>${L.debt > 0 ? owe.map((r) => ymLabel(r.m)).join(', ') : single ? lessonsCame(g, st, ym) + (ym === cur ? ' lessons this month' : ' lessons in ' + ymName(ym)) : dMoney(fee) + " so'm a month"}</em></div>
    <p class="tp-small pm-how">Tap a month = paid in full. Tap a paid month to change it: part payment, a discount, or not paid. Budget asks you to add the money.</p>
    ${monthGrid(g, st, s.open)}
    ${single ? '' : `<div class="pm-chg"><span>Month</span>${Lc.rows.slice(-4).map((r) => `<button class="${s.open === r.m ? 'on' : ''}" data-pmedit="${st.id}|${g.id}|${r.m}">${ymLabel(r.m)}</button>`).join('')}</div>`}
    ${s.open ? editPanel(g, st, s.open) : ''}
    <label class="tp-f pm-from"><span>Starts paying from</span><select data-payfromsel="${st.id}">${firsts.map((m) => `<option value="${m}" ${m === firstMonth(g, st) ? 'selected' : ''}>${ymName(m)}</option>`).join('')}</select></label>`;
}

// A row of someone who owes: the name opens every month. A month or the tick only brings out a green "Yes, …"; that button pays (that month, or all of it), so a wrong tap pays nothing.
// n = the student's own number: their place in the group A–Z, so it never changes when someone pays.
const oweLine = (g, st, L, n) => { const ms = L.rows.filter((r) => r.charge - r.covered > 0);
  return `<div class="pl-row"><span class="pl-n">${n}</span><div class="pl-main"><button class="pl-name" data-sheet="payrec" data-g="${g.id}" data-sid="${st.id}">${esc(st.name)}</button><span class="pl-mo">${ms.map((r) => `<button class="${r.covered ? 'pt' : ''}" data-payarm="${st.id}|${g.id}|${r.m}" aria-label="${esc(st.name)} paid ${ymName(r.m)}">${ymLabel(r.m)}</button>`).join('')}</span></div><div class="pl-act"><div class="pl-face"><span class="pl-amt">${dMoney(L.debt)}</span><button class="pl-tick" data-payarm aria-label="${esc(st.name)} paid everything: ${dMoney(L.debt)}">${ic('Check')}</button></div><button class="pl-ok" data-payall="${st.id}|${g.id}|${L.cur.m}" tabindex="-1">${ic('Check')}Yes, paid</button></div></div>`; };
// A paid row: "Not paid" undoes the latest paid month. One tap shows "Yes, not paid", the next tap does it.
const latestPaid = (sid) => S.pay.pays.reduce((m, p) => (p.sid === sid && p.m > m ? p.m : m), '');
const unpayBtn = (g, st) => { const m = latestPaid(st.id); return m ? `<button class="pl-unpay" data-unarm="${st.id}|${g.id}|${m}" aria-label="${esc(st.name)}: not paid for ${ymName(m)}">Not paid</button>` : ''; };
const HOW = '<p class="tp-small pm-how">Tap a month, then the green <b>Yes</b> = that month is paid. The tick, then <b>Yes, paid</b> = everything on the row is paid. Tap a name to see every month.</p>';
const abcColl = new Intl.Collator(undefined, { sensitivity: 'base' }); // 1 Dec: built once (same order, much faster)
const abc = (sts) => [...sts].sort((a, b) => abcColl.compare(a.name, b.name));

/* ---------- the group's page: numbered lists, who has not paid and who paid ---------- */
function sheetOweGrp(s) {
  const g = gById(s.g), ym = payState().ym, mn = MONTHS[+ym.slice(5) - 1]; if (!g) return '';
  const all = abc(feeStu(g, ym, true)).map((st) => ({ st, L: ledger(g, st, ym) })).filter((x) => x.L.st !== 'free').map((x, i) => ({ ...x, n: i + 1 })); // A–Z, each keeps its number
  const owe = all.filter((x) => x.L.debt > 0), paid = all.filter((x) => !(x.L.debt > 0));
  const oweRow = ({ st, L, n }) => oweLine(g, st, L, n);
  const paidRow = ({ st, L, n }) => `<div class="pl-row ok"><span class="pl-n">${n}</span><button class="pl-main" data-sheet="payrec" data-g="${g.id}" data-sid="${st.id}"><b>${esc(st.name)}</b><span>${L.credit > 0 ? 'Paid ahead' : 'Paid'}${L.last ? ' · ' + dDate(L.last.date) : ''}</span></button>${unpayBtn(g, st)}<span class="pl-done">${ic('Check')}</span></div>`;
  return `<div class="tp-sh-h"><span></span><b>${esc(g.name)} · ${mn}</b><button class="tp-back strong" data-closesheet>Done</button></div>
    ${HOW}
    <button class="tp-dashed" data-sheet="gdisc" data-g="${g.id}">${ic('Percent')} Change the fee for the whole group in ${mn}</button>
    <div class="pl-h"><span class="d no"></span>Not paid<em>${owe.length}</em></div>${owe.length ? `<div class="pl-list">${owe.map(oweRow).join('')}</div>` : `<p class="tp-small" style="text-align:left">Everybody has paid for ${mn}.</p>`}
    <div class="pl-h"><span class="d ok"></span>Paid<em>${paid.length}</em></div>${paid.length ? `<div class="pl-list">${paid.map(paidRow).join('')}</div>` : `<p class="tp-small" style="text-align:left">Nobody yet.</p>`}`;
}

/* ---------- "Mark who paid" on Home (12 Nov 2026, user): a button for every class, the biggest class first ----------
   Under the buttons: first the people who did NOT pay, below them the people who paid. "All" shows every class the same way. */
function sheetPayPick(s) {
  const ym = payState().ym, mn = MONTHS[+ym.slice(5) - 1];
  const gs = feeGroups().map((g) => { const all = abc(feeStu(g, ym, true)).map((st) => ({ g, st, L: ledger(g, st, ym) })).filter((x) => x.L.st !== 'free').map((x, i) => ({ ...x, n: i + 1 })); // A–Z, each keeps its number
    return { g, all, owe: all.filter((x) => x.L.debt > 0), paid: all.filter((x) => !(x.L.debt > 0)) }; }).sort((a, b) => b.all.length - a.all.length);
  const pick = s.pg === '' ? null : gs.find((x) => x.g.id === s.pg) || gs[0], show = pick ? [pick] : gs, many = show.length > 1; // opens on the biggest class (half the rows of "All": the pop-up opens faster)
  const chip = (id, name, n, col) => `<button class="${(pick ? pick.g.id : '') === id ? 'on' : ''}" data-ppg="${id}">${col ? `<i style="background:${col}"></i>` : ''}${esc(name)}<em>${n}</em></button>`;
  const chips = gs.length > 1 ? `<div class="pp-chips" data-noswipe>${gs.map((x) => chip(x.g.id, x.g.name, x.owe.length, grpColor(x.g))).join('')}${chip('', 'All', gs.reduce((a, x) => a + x.owe.length, 0))}</div>` : '';
  const gh = (x) => (many ? `<div class="pp-g"><span class="d" style="background:${grpColor(x.g)}"></span>${esc(x.g.name)}</div>` : '');
  const paidRow = ({ g, st, L, n }) => `<div class="pl-row ok"><span class="pl-n">${n}</span><button class="pl-main" data-sheet="payrec" data-g="${g.id}" data-sid="${st.id}"><b>${esc(st.name)}</b><span>${L.credit > 0 ? 'Paid ahead' : 'Paid'}${L.last ? ' · ' + dDate(L.last.date) : ''}</span></button>${unpayBtn(g, st)}<span class="pl-done">${ic('Check')}</span></div>`;
  const part = (key) => show.filter((x) => x[key].length).map((x) => `${gh(x)}<div class="pl-list">${x[key].map(key === 'owe' ? ({ g, st, L, n }) => oweLine(g, st, L, n) : paidRow).join('')}</div>`).join('');
  const nOwe = show.reduce((a, x) => a + x.owe.length, 0), nPaid = show.reduce((a, x) => a + x.paid.length, 0);
  return `<div class="tp-sh-h"><span></span><b>Who paid · ${mn}</b><button class="tp-back strong" data-closesheet>Done</button></div>
    ${chips}
    <div class="pp-body"><div class="pl-h"><span class="d no"></span>Did not pay<em>${nOwe}</em></div>${nOwe ? part('owe') : `<p class="tp-small" style="text-align:left">Everybody has paid for ${mn}.</p>`}
    <div class="pl-h"><span class="d ok"></span>Paid<em>${nPaid}</em></div>${nPaid ? part('paid') : `<p class="tp-small" style="text-align:left">Nobody yet.</p>`}
    ${HOW}</div>`;
}

/* ---------- taps ---------- */
{
  const _h = home2Click, _f = feesClick;
  const mine = (b, d) => {
    if (d.ppg !== undefined) { if (!T.sheet || T.sheet.s !== 'paypick' || b.classList.contains('on')) return true; T.sheet.pg = d.ppg; draw(); const pn = R.sheet && R.sheet._panel, bd = pn && pn.querySelector('.pp-body'); if (pn) pn.scrollTop = 0; if (bd && bd.animate) bd.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); return true; } // 12 Nov: a class button of the Who paid list
    if (d.payundo !== undefined) { const u = undoList.pop(); if (u && u.until > Date.now()) { u.fn(); save(); draw(); if (!showUndo('Undone. Before that: ')) toast('Undone'); } return true; }
    if (d.paym) {
      const [sid, gid, m] = d.paym.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return true;
      const charge = chargeOf(g, st, m), paid = paidIn(sid, m), left = charge ? charge - Math.min(charge, (ledger(g, st, m).rows.find((r) => r.m === m) || { covered: 0 }).covered) : 0;
      // 10 Nov (audit T9): a month credit already covers opens like a paid one: no 0 so'm payment, no Budget pop-up
      if (paid || !charge || left <= 0) { if (T.sheet && T.sheet.s === 'payrec' && T.sheet.sid === sid) { T.sheet.open = T.sheet.open === m ? null : m; draw(); } else { T.sheet = { s: 'payrec', g: gid, sid, open: m }; draw(); } return true; }
      const p = addPay(sid, m, left); save(); draw();
      payToast(`${st.name} · ${ymName(m)} · ${dMoney(p.amount)} so'm paid`, () => { S.pay.pays = S.pay.pays.filter((x) => x !== p); tbSend('del', p); });
      return true;
    }
    if (d.unarm !== undefined) { // "Not paid" on a paid row: first tap asks, second tap does it
      const [sid, gid, m] = d.unarm.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return true;
      if (b.classList.contains('on')) { const gone = delPays(sid, m); save(); draw(); payToast(`${st.name} · ${ymName(m)} · not paid`, () => { gone.forEach((q) => { const c = { ...q, id: uid() }; S.pay.pays.push(c); tbSend('add', c); }); }); return true; }
      b.classList.add('on'); b.textContent = 'Yes, not paid'; b._t = Date.now(); return true;
    }
    if (d.payarm !== undefined) { // the tick or a month chip: get "Yes" ready, pay nothing yet
      const row = b.closest('.pl-row'), ok = row && row.querySelector('.pl-ok'); if (!ok) return true;
      if (!ok.dataset.all) ok.dataset.all = ok.dataset.payall;
      const m = d.payarm && d.payarm.split('|')[2];
      if (m) { delete ok.dataset.payall; ok.dataset.paym = d.payarm; ok.innerHTML = `${ic('Check')}Yes, ${ymLabel(m)} paid`; }
      else { delete ok.dataset.paym; ok.dataset.payall = ok.dataset.all; ok.innerHTML = `${ic('Check')}Yes, paid`; }
      row.querySelectorAll('.pl-mo button').forEach((x) => x.classList.toggle('on', x === b));
      disarmRows(row); row.classList.add('pl-armed'); row._y = row.getBoundingClientRect().top; row._t = Date.now(); ok.tabIndex = 0;
      return true;
    }
    if (d.payall) { // "Yes, paid" after the tick: everything owed until this month is paid, each month with its own amount
      const [sid, gid, upTo] = d.payall.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return true;
      const rows = ledger(g, st, upTo).rows.filter((r) => r.charge - r.covered > 0);
      const made = rows.map((r) => addPay(sid, r.m, r.charge - r.covered)); save(); draw();
      payToast(`${st.name} · ${rows.map((r) => ymLabel(r.m)).join(' + ')} · ${dMoney(made.reduce((q, p) => q + p.amount, 0))} so'm paid`, () => { S.pay.pays = S.pay.pays.filter((x) => !made.includes(x)); made.forEach((p) => tbSend('del', p)); });
      return true;
    }
    if (d.pmsave) {
      const [sid, gid, m] = d.pmsave.split('|'), g = gById(gid), st = g && stuOf(g, sid), v = numVal('f-pmamt'); if (!st) return true;
      if (document.getElementById('f-pmfee')) { // step 1: the price of the month (only when it changed, or "every month" was chosen)
        const nv = numVal('f-pmfee'), all = !!document.querySelector('.pm-scope [data-pmscope="all"].on');
        if (all || nv !== chargeOf(g, st, m)) applyFee(g, st, m, nv, all);
      }
      if (document.getElementById('f-pmdisc')) { const k = sid + '|' + m, dv = numVal('f-pmdisc'); if (dv) S.pay.sdisc[k] = dv; else delete S.pay.sdisc[k]; } // the discount first: it changes what the month costs
      if (v !== paidIn(sid, m)) { delPays(sid, m); if (v > 0) addPay(sid, m, v); } // unchanged amount: Budget is not asked again
      if (T.sheet) T.sheet.open = null; save(); draw();
      toast(v > 0 ? `${st.name} · ${ymName(m)} · ${dMoney(v)} so'm${v < chargeOf(g, st, m) ? ' (part)' : ''}` : `${st.name} · ${ymName(m)} · not paid`);
      return true;
    }
    if (d.pmedit) { const [sid, gid, m] = d.pmedit.split('|'); if (T.sheet && T.sheet.s === 'payrec' && T.sheet.sid === sid) { T.sheet.open = T.sheet.open === m ? null : m; draw(); } return true; }
    if (d.pmscope) { b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); return true; }
    if (d.pmprice || d.pmmark) { // the one-field panel: price of this month (and paid)
      const [sid, gid, m] = (d.pmprice || d.pmmark).split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return true;
      const nv = numVal('f-pmfee'); if (nv !== chargeOf(g, st, m)) applyFee(g, st, m, nv, false);
      const nm = st.name.split(' ')[0];
      if (d.pmmark) { const v = chargeOf(g, st, m); if (v !== paidIn(sid, m)) { delPays(sid, m); if (v > 0) addPay(sid, m, v); } if (T.sheet) T.sheet.open = null; save(); draw(); toast(v > 0 ? `${nm} · ${ymName(m)} · ${dMoney(v)} so'm paid` : `${nm} · ${ymName(m)} · nothing to pay`); }
      else { if (T.sheet) T.sheet.open = null; save(); draw(); toast(`${nm}: ${dMoney(nv)} so'm for ${ymName(m)}`); }
      return true;
    }
    if (d.pmfeeset !== undefined) { const el = document.getElementById('f-pmfee'); if (el) { el.value = dMoney(+d.pmfeeset || 0); el.dispatchEvent(new Event('input', { bubbles: true })); } return true; }
    if (d.pmfull) { const f = document.getElementById('f-pmfee'), a = document.getElementById('f-pmamt'); if (a) { a.value = dMoney(f ? numVal('f-pmfee') : 0); a.dispatchEvent(new Event('input', { bubbles: true })); } return true; }
    if (d.pmlessons) { const [sid, gid, m] = d.pmlessons.split('|'), g = gById(gid), st = g && stuOf(g, sid), el = document.getElementById('f-pmfee'); if (st && el) el.value = dMoney(lessonShare(g, st, m).amount); return true; }
    if (d.pmfeesave) {
      const [sid, gid, m] = d.pmfeesave.split('|'), g = gById(gid), st = g && stuOf(g, sid), v = numVal('f-pmfee'), all = !!document.querySelector('.pm-scope [data-pmscope="all"].on'), gf = (planOf(g) || {}).fee || 0; if (!st) return true;
      if (all) { if (!v || v === gf) delete S.pay.stuFee[sid]; else S.pay.stuFee[sid] = v; delete S.pay.sfee[sid + '|' + m]; }
      else S.pay.sfee[sid + '|' + m] = v;
      save(); draw(); toast(all ? `${st.name.split(' ')[0]}: ${dMoney(v)} so'm every month from now` : `${st.name.split(' ')[0]}: ${dMoney(v)} so'm for ${ymName(m)} only`); return true;
    }
    if (d.pmnone) {
      const [sid, gid, m] = d.pmnone.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return true;
      const gone = delPays(sid, m); if (T.sheet) T.sheet.open = null; save(); draw();
      payToast(`${st.name} · ${ymName(m)} · not paid`, () => { gone.forEach((p) => { const q = { ...p, id: uid() }; S.pay.pays.push(q); tbSend('add', q); }); });
      return true;
    }
    if (d.ownfee) { // a student who pays less (or more) than the group
      const [sid, gid] = d.ownfee.split('|'), g = gById(gid), v = numVal('f-ownfee'), gf = (planOf(g) || {}).fee || 0;
      if (!v || v === gf) delete S.pay.stuFee[sid]; else S.pay.stuFee[sid] = v;
      save(); draw(); toast(!v || v === gf ? 'Back to the group fee' : `Own fee saved: ${dMoney(v)} so'm a month`); return true;
    }
    if (d.paygo) return true; // the old "Save" of Mark paid is gone
    return false;
  };
  // A tap anywhere else, or scrolling the list, hides the green "Yes, paid" again
  const disarmRows = (keep) => { if (root) root.querySelectorAll('.pl-row.pl-armed').forEach((r) => { if (r !== keep) { r.classList.remove('pl-armed'); r.querySelectorAll('.pl-mo button.on').forEach((x) => x.classList.remove('on')); const ok = r.querySelector('.pl-ok'); if (ok) ok.tabIndex = -1; } }); };
  const resetUnpay = () => document.querySelectorAll('.pl-unpay.on').forEach((x) => { x.classList.remove('on'); x.textContent = 'Not paid'; });
  // While a green "Yes" is out, any other tap (the name, a month, the tick, anywhere) only puts the row back and does nothing else.
  // A "Yes" tapped within 0.4 s of appearing is a double tap, not a decision, so it is ignored too.
  document.addEventListener('click', (e) => {
    const t = e.target, armed = root && root.querySelector('.pl-row.pl-armed'), un = root && root.querySelector('.pl-unpay.on'); if (!t.closest || (!armed && !un)) return;
    const yes = (armed && t.closest('.pl-row.pl-armed .pl-ok')) || (un && t.closest('.pl-unpay.on'));
    if (yes && Date.now() - ((armed && armed._t) || (un && un._t) || 0) > 400) return;
    if (yes) { e.stopPropagation(); e.preventDefault(); return; }
    disarmRows(); resetUnpay(); e.stopPropagation(); e.preventDefault();
  }, true);
  document.addEventListener('scroll', () => { const r = root && root.querySelector('.pl-row.pl-armed'); if (r && Math.abs(r.getBoundingClientRect().top - r._y) > 12) disarmRows(); }, true); // a real scroll, not a tiny shake
  home2Click = function (b, d) { return mine(b, d) || _h(b, d); };
  feesClick = function (b, d) { return mine(b, d) || _f(b, d); };
  // "Starts paying from" is a list, chosen in place
  document.addEventListener('change', (e) => { const el = e.target.closest && e.target.closest('[data-payfromsel]'); if (!el) return; S.pay.from[el.dataset.payfromsel] = el.value; save(); draw(); toast('Starts paying from ' + ymName(el.value)); });
}
