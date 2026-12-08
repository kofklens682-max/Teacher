'use strict';
/* 8 Dec 2026 (user): two things. Loaded last (after ahead.js).
   1. FORGIVE A PAYMENT. "A student missed a payment, nobody can prove it was paid or not. I want to tap a day and forgive it."
      - Individual student, by the lesson: the calendar day pop-up has "Forgive this lesson". The day is not owed any more.
      - By the month (individual or group student): "Forgive <Month>" (day pop-up, the student's page, the payment pop-up).
      - Forgiven = not owed, NO money goes to Budget (nothing was received). A small "Forgiven" mark shows on the day / month.
      - Undo any time. S.pay.forgive = { 'sid|YYYY-MM-DD': ms, 'sid|YYYY-MM': ms } (kept by store.js).
   2. LEVEL AND DAYS FOR INDIVIDUAL STUDENTS. The Edit student pop-up of an individual has a "Lessons" part:
      Program, They are on (week / day), Days, Time, Lesson length. Saved together with the rest (same Save button). */

Object.assign(ICONS, {
  Heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
});

/* ================= 1. Forgive ================= */
const fgAll = () => S.pay.forgive || {};
const fgHas = (sid, key) => !!fgAll()[sid + '|' + key];
function fgSet(sid, key, on) {
  const P = S.pay; P.forgive = P.forgive || {};
  if (on) P.forgive[sid + '|' + key] = Date.now(); else delete P.forgive[sid + '|' + key];
  if (!Object.keys(P.forgive).length) delete P.forgive;
}
const fgSingle = (g, st, ym) => { try { return f19Mode(g, st, ym) === 'single'; } catch (e) { return isSingle(g, ym); } };
const fgPrice = (g, st, ym) => { try { return +f19PriceAt(g, st, ym) || 0; } catch (e) { return +((planOf(g) || {}).rate) || 0; } };
const fgCame = (g, st, k) => savedDates(g).includes(k) && rec(g, fromIso(k)).get(st.id) !== 'absent'; // a lesson that is paid for
const fgMonName = (ym) => MONTHS[+ym.slice(5) - 1];
// the forgiven days of one month (only days that count as a lesson)
function fgDaysIn(g, st, ym) { const pre = st.id + '|' + ym + '-'; return Object.keys(fgAll()).filter((k) => k.startsWith(pre)).map((k) => k.slice(st.id.length + 1)).filter((k) => fgCame(g, st, k)); }

{ // the money: a forgiven month costs nothing; a forgiven lesson costs nothing
  const _c = chargeOf;
  chargeOf = function (g, s, ym) { // eslint-disable-line no-global-assign
    const F = S.pay.forgive; if (!F) return _c(g, s, ym);
    if (F[s.id + '|' + ym]) return 0;
    const v = _c(g, s, ym); if (!(v > 0) || !fgSingle(g, s, ym)) return v;
    const n = fgDaysIn(g, s, ym).length; return n ? Math.max(0, v - n * fgPrice(g, s, ym)) : v;
  };
}
{ // which lesson days the money covers: a forgiven day takes no money and says "Forgiven"
  const _fd = f19Days;
  f19Days = function (g, st) { // eslint-disable-line no-global-assign
    const F = S.pay.forgive; if (!F || !Object.keys(F).some((k) => k.startsWith(st.id + '|'))) return _fd(g, st);
    const cur = f19Cur(), items = [], P = typeof f30Pick === 'function' ? f30Pick(st.id) : null, mine = P && P.on ? P.d || {} : null;
    let money = S.pay.pays.filter((p) => p.sid === st.id).reduce((a, p) => a + p.amount, 0);
    const all = savedDates(g).slice().sort();
    for (let m = firstMonth(g, st); m <= cur; m = ymAdd(m, 1)) {
      const charge = chargeOf(g, st, m), days = all.filter((k) => k.startsWith(m) && rec(g, fromIso(k)).get(st.id) !== 'absent');
      const fm = !!F[st.id + '|' + m], pay = days.filter((k) => !fm && !F[st.id + '|' + k]);
      days.filter((k) => fm || F[st.id + '|' + k]).forEach((k) => items.push({ k, m, need: 0, fg: true }));
      if (!pay.length) { if (charge > 0) items.push({ blank: true, need: charge }); continue; }
      const per = charge / pay.length; pay.forEach((k) => items.push({ k, m, need: per }));
    }
    items.sort((a, b) => (a.blank || b.blank ? 0 : a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
    const give = (x) => { const got = Math.min(money, x.need); money -= got; x.got = got; };
    if (mine) { items.filter((x) => !x.blank && mine[x.k]).forEach(give); items.filter((x) => x.got == null).forEach(give); } else items.forEach(give);
    return items.filter((x) => !x.blank).map((x) => ({ k: x.k, m: x.m, need: x.need, rem: x.need - x.got, st: x.fg ? 'forgiven' : x.need <= 0 ? 'free' : x.got >= x.need - 0.5 ? 'paid' : x.got > 0 ? 'part' : 'no', picked: !!(mine && mine[x.k]) }));
  };
}
{ // the calendar of an individual student: a forgiven lesson says "Forgiven"
  const cal = soloCal;
  soloCal = function (g) { // eslint-disable-line no-global-assign
    let h = cal.apply(this, arguments);
    try {
      const st = g.students[0] || (g.left || [])[0]; if (!st || !S.pay.forgive) return h;
      h = h.replace(/(class="ic-d [^"]*)(" data-solod="[^|"]+\|(\d{4}-\d\d-\d\d)"[^>]*><b>\d+<\/b>)(<small>Paid<\/small>)?/g, (all, a, b, k) => {
        if (!(fgHas(st.id, k) || fgHas(st.id, k.slice(0, 7))) || !fgCame(g, st, k)) return all;
        return `${a.replace(/ f19-pd| ah-pd/g, '')} fg-pd${b}<small>Forgiven</small>`;
      });
    } catch (e) { /* plain calendar */ }
    return h;
  };
}

// the Forgive part of a pop-up: one lesson (by the lesson) or the whole month
function fgBlock(g, st, k) {
  const ym = k.slice(0, 7), M = fgMonName(ym), first = esc(st.name.split(' ')[0]);
  const monOn = fgHas(st.id, ym), dayOn = fgHas(st.id, k), single = fgSingle(g, st, ym);
  if (monOn) return `<div class="fg-card on">${ic('Heart')}<span><b>${M} is forgiven</b><small>${first} owes nothing for ${M}. Nothing went to Budget.</small></span></div>
    <button class="tp-cta ghost" data-fgv="${g.id}|${st.id}|${ym}|0">${ic('RotateCcw')}Undo: ${M} is owed again</button>`;
  if (single && dayOn) return `<div class="fg-card on">${ic('Heart')}<span><b>This lesson is forgiven</b><small>Not owed. Nothing went to Budget.</small></span></div>
    <button class="tp-cta ghost" data-fgv="${g.id}|${st.id}|${k}|0">${ic('RotateCcw')}Undo: this lesson is owed again</button>`;
  return single
    ? `<button class="fg-card" data-fgv="${g.id}|${st.id}|${k}|1">${ic('Heart')}<span><b>Forgive this lesson</b><small>Not sure it was paid? ${first} won't owe for it. Nothing goes to Budget.</small></span></button>`
    : `<button class="fg-card" data-fgv="${g.id}|${st.id}|${ym}|1">${ic('Heart')}<span><b>Forgive ${M}</b><small>Not sure it was paid? ${first} won't owe for ${M}. Nothing goes to Budget.</small></span></button>`;
}
{ // the day pop-up of an individual student
  const _d = sheetSoloDay;
  sheetSoloDay = function (s) { // eslint-disable-line no-global-assign
    const h = _d.apply(this, arguments);
    try {
      const g = gById(s.g), st = g && (g.students[0] || (g.left || [])[0]), k = s.key;
      if (!st || !hasFee(g) || !fgCame(g, st, k)) return h;
      return h + `<div class="fg-lab">Payment</div>${fgBlock(g, st, k)}`;
    } catch (e) { return h; }
  };
}

// months that can be forgiven: owed now, or forgiven before (newest first, the last 12)
function fgMonths(g, st) {
  const cur = ymOf(TODAY), out = []; let L;
  try { L = ledger(g, st, cur); } catch (e) { return out; }
  L.rows.forEach((r) => { const fm = fgHas(st.id, r.m), fd = fgDaysIn(g, st, r.m).length, owe = r.charge - r.covered; if (fm || fd || owe > 0) out.push({ m: r.m, fm, fd, owe }); });
  return out.reverse().slice(0, 12);
}
SHEETS.fgmon = function (s) {
  const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st) return '';
  const rows = fgMonths(g, st), first = esc(st.name.split(' ')[0]);
  const row = (x) => {
    const M = fgMonName(x.m) + (x.m.slice(0, 4) !== String(TODAY.getFullYear()) ? ' ' + x.m.slice(0, 4) : '');
    const sub = x.fm ? 'Forgiven · not owed' : [x.owe > 0 ? `Owes ${fmtSum(x.owe)} so'm` : 'Nothing owed', x.fd ? `${x.fd} lesson${x.fd > 1 ? 's' : ''} forgiven` : ''].filter(Boolean).join(' · ');
    return `<div class="nx-row still fg-row${x.fm ? ' on' : ''}"><span class="nx-tile" style="--c:${x.fm ? '#AF52DE' : x.owe > 0 ? '#FF3B30' : '#34C759'}">${ic(x.fm ? 'Heart' : 'CalendarDays')}</span><span class="nx-tx"><b>${M}</b><small>${sub}</small></span>
      ${x.fm ? `<button class="tp-pill" data-fgv="${g.id}|${st.id}|${x.m}|0">Undo</button>` : x.owe > 0 ? `<button class="tp-pill fg-go" data-fgv="${g.id}|${st.id}|${x.m}|1">Forgive</button>` : ''}</div>`;
  };
  return `<div class="tp-sh-h"><span></span><b>Forgive a payment</b><button class="tp-back strong" data-closesheet>Done</button></div>
    <p class="tp-small" style="text-align:left;margin:0 4px 10px">Not sure ${first} paid? Forgive the month: it is not owed any more and nothing goes to Budget. You can undo it.${fgSingle(g, st) ? ' One lesson at a time: tap the day in the calendar.' : ''}</p>
    <div class="nx-list">${rows.map(row).join('') || `<p class="nx-empty">${first} owes nothing. Nothing to forgive.</p>`}</div>`;
};
const fgRowBtn = (g, st) => { const r = fgMonths(g, st), n = r.filter((x) => x.fm).length + r.reduce((a, x) => a + (x.fm ? 0 : x.fd), 0), owe = r.filter((x) => !x.fm && x.owe > 0).length;
  if (!n && !owe) return '';
  return `<button class="nx-row" data-sheet="fgmon" data-g="${g.id}" data-sid="${st.id}"><span class="nx-tile" style="--c:#AF52DE">${ic('Heart')}</span><span class="nx-tx"><b>Forgive a payment</b><small>${[owe ? `${owe} month${owe > 1 ? 's' : ''} owed` : '', n ? `${n} forgiven` : ''].filter(Boolean).join(' · ')}</small></span>${chev()}</button>`; };
{ // the student's page: a "Forgive a payment" row above "Move to archive"
  const sp = PUSH.sprof;
  PUSH.sprof = function (f) {
    let h = sp.apply(this, arguments);
    try {
      const g = gById(f.g), st = g && stuOf(g, f.sid); if (!st || !hasFee(g)) return h;
      const btn = fgRowBtn(g, st); if (!btn) return h;
      const at = h.indexOf('<button class="nx-row" data-sheet="leave"');
      h = at >= 0 ? h.slice(0, at) + btn + h.slice(at) : h.replace(/(<\/div>\s*)$/, `<div class="nx-list">${btn}</div>$1`);
    } catch (e) { /* the page stays as it was */ }
    return h;
  };
}
{ // the payment pop-up of a student (Payments)
  const _p = sheetPayRec;
  sheetPayRec = function (s) { // eslint-disable-line no-global-assign
    const h = _p.apply(this, arguments);
    try { const g = gById(s.g), st = g && stuOf(g, s.sid); if (!st || !hasFee(g)) return h; const b = fgRowBtn(g, st); return b ? h + `<div class="nx-list" style="margin-top:10px">${b}</div>` : h; } catch (e) { return h; }
  };
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-fgv]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const [gid, sid, key, on] = b.dataset.fgv.split('|'), g = gById(gid), st = g && stuOf(g, sid); if (!st) return;
  const yes = on === '1', what = key.length === 7 ? fgMonName(key) : `${+key.slice(8)} ${fgMonName(key.slice(0, 7)).slice(0, 3)} lesson`;
  fgSet(sid, key, yes); save(); draw();
  payToast(yes ? `${st.name}: ${what} forgiven` : `${st.name}: ${what} is owed again`, () => { fgSet(sid, key, !yes); save(); draw(); });
}, true);

/* ================= 2. Lessons part for an individual student ================= */
{
  const progs = () => [...C.levels.map((l) => l.id), ...KIDLV.map((l) => l.id), ...(typeof TURBO_LV !== 'undefined' && TURBO_LV ? ['IT'] : []), 'own'];
  const lesOf = (L) => (L.lvl === 'IT' ? weekOf('IT', L.week).lessons.map((x) => x.n) : [1, 2, 3]);
  const tOf = (g, d) => (g.times || {})[d] || g.time || '15:00';
  function lsBox(L) {
    const row = (k, label, value) => `<button class="nx-gfrow${L.open === k ? ' on' : ''}" data-lsx="${k}"><span>${label}</span><b>${value}</b>${ic(L.open === k ? 'ChevronDown' : 'ChevronRight')}</button>`;
    const prog = `<div class="nx-gf">${row('prog', 'Program', esc(LVNAME(L.lvl)))}${L.open === 'prog' ? `<div class="nx-gfin"><div class="tp-chips2">${progs().map((id) => `<button class="${L.lvl === id ? 'on' : ''}" style="${gv(id)}" data-lsl="${id}">${esc(LVNAME(id))}</button>`).join('')}</div></div>` : ''}</div>`;
    let place = '';
    const Lv = L.lvl !== 'own' ? lv(L.lvl) : null;
    if (L.lvl === 'own') place = `<label class="tp-f"><span>Their book</span><input id="ls-book" value="${esc(L.book || '')}" placeholder="e.g. Family and Friends 2" autocomplete="off"></label>`;
    else if (planned(L.lvl) && Lv && Lv.units) {
      const u = Lv.units.find((x) => x.n === +L.week) || Lv.units[0];
      const list = L.open === 'week' ? `<div class="nx-gfin"><div class="nx-wlist">${Lv.units.map((x) => `<button class="${x.n === +L.week ? 'on' : ''}" data-lsw="${x.n}"><span>${x.final ? 'Level test' : 'Week ' + x.n}</span><small>${esc(x.title || '')}</small>${x.n === +L.week ? ic('Check') : ''}</button>`).join('')}</div>
        <div class="nx-seg" data-noswipe>${lesOf(L).map((n) => `<button class="${n === +L.les ? 'on' : ''}" data-lsd="${n}">${dayWord(L.lvl)} ${n}</button>`).join('')}</div></div>` : '';
      place = `<div class="nx-gf">${row('week', 'They are on', `${u.final ? 'Level test' : 'Week ' + u.n} · ${dayWord(L.lvl)} ${L.les}`)}${list}</div>`;
    } else place = '<p class="tp-small" style="text-align:left">This level is planned next.</p>';
    const days = `<div class="tp-f"><span>Days</span><div class="tp-chips2 days">${DAYS.map((d, i) => `<button class="${L.days.includes(i) ? 'on' : ''}" data-lsday="${i}">${d}</button>`).join('')}</div></div>`;
    const time = `<label class="tp-f"><span>Time</span><input id="ls-time" type="time" value="${esc(L.time)}"></label>${L.mixed ? '<p class="tp-small" style="text-align:left;margin-top:-4px">Some days have their own time. A new time here is used for every day.</p>' : ''}`;
    const len = `<label class="tp-f"><span>Lesson length (minutes)</span><input id="ls-len" type="number" inputmode="numeric" min="20" max="240" step="5" value="${L.len}"></label>`;
    return prog + place + days + time + len;
  }
  const readLs = (L) => { const v = (id) => { const x = document.getElementById(id); return x ? x.value : null; };
    const t = v('ls-time'), n = v('ls-len'), bk = v('ls-book'); if (t && /^\d\d:\d\d$/.test(t)) L.time = t; if (n != null) L.len = n; if (bk != null) L.book = bk; };
  const paint = () => { const s = T.sheet, box = document.getElementById('ls-box'); if (!s || !s.ls || !box) return; box.innerHTML = lsBox(s.ls);
    if (typeof dpMount === 'function') try { dpMount(box); } catch (e) { /* plain time box */ }
    const l = box.querySelector('.nx-wlist'), on = l && l.querySelector('.on'); if (on) l.scrollTop = on.offsetTop - l.clientHeight / 2 + on.offsetHeight / 2; };

  const ed = SHEETS.nxedit;
  SHEETS.nxedit = function (s) {
    let h = ed.apply(this, arguments);
    try {
      const g = gById(s.g); if (!g || !g.solo) return h;
      if (!s.ls || s.ls.g !== g.id) { const ts = g.days.map((d) => tOf(g, d)); s.ls = { g: g.id, lvl: g.lvl, book: g.book || '', week: g.week || 1, les: g.les || 1, days: [...g.days], time: ts[0] || g.time || '15:00', time0: ts[0] || g.time || '15:00', mixed: new Set(ts).size > 1, len: g.len || 80, len0: g.len || 80, open: '' }; }
      const block = `<div class="nx-sec" style="margin-top:14px">Lessons</div><div id="ls-box" class="ls-box">${lsBox(s.ls)}</div>`;
      const at = h.indexOf('<label class="tp-f"><span>Phone</span>');
      h = at >= 0 ? h.slice(0, at) + block + h.slice(at) : h + block;
    } catch (e) { /* the pop-up stays as it was */ }
    return h;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-lsx],[data-lsl],[data-lsw],[data-lsd],[data-lsday]'); if (!b || !T.sheet || !T.sheet.ls) return;
    e.preventDefault(); e.stopPropagation();
    const L = T.sheet.ls, d = b.dataset; readLs(L);
    if (d.lsx) L.open = L.open === d.lsx ? '' : d.lsx;
    if (d.lsl) { if (L.lvl !== d.lsl) { L.lvl = d.lsl; L.week = 1; L.les = 1; } L.open = ''; }
    if (d.lsw) { L.week = +d.lsw; if (!lesOf(L).includes(+L.les)) L.les = 1; }
    if (d.lsd) L.les = +d.lsd;
    if (d.lsday) { const i = +d.lsday; L.days = L.days.includes(i) ? L.days.filter((x) => x !== i) : [...L.days, i].sort((a, c) => a - c); }
    paint();
  }, true);
  // Save: runs before the Save of the pop-up (window comes before document), so the lessons are saved with everything else
  window.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-f19save],[data-f18save]'); if (!b) return;
    const s = T.sheet, L = s && s.ls, g = L && gById(L.g); if (!g || !g.solo || s.s !== 'nxedit') return;
    if (!((document.getElementById('f18-name') || {}).value || '').trim()) return; // the pop-up says "Type a name"
    readLs(L);
    if (!L.days.length) { e.preventDefault(); e.stopImmediatePropagation(); toast('Choose the lesson days'); return; }
    const len = Math.min(240, Math.max(20, Math.round(+L.len || 80)));
    if (`${g.lvl}|${g.week}|${g.les}` !== `${L.lvl}|${+L.week || 1}|${+L.les || 1}` && S.done) delete S.done[g.id]; // a new place in the course: the list of taught lessons starts again
    const tch = L.time !== L.time0;
    g.lvl = L.lvl; g.book = L.lvl === 'own' ? (L.book || '').trim() || 'Own book' : '';
    g.times = Object.fromEntries(L.days.map((d) => [d, tch ? L.time : tOf(g, d) && g.days.includes(d) ? tOf(g, d) : L.time]));
    g.days = [...L.days].sort((a, c) => a - c); g.time = g.times[g.days[0]] || L.time;
    if (len !== +L.len0) { g.len = len; delete g.lens; }
    if (g.lens) Object.keys(g.lens).forEach((d) => { if (!g.days.includes(+d)) delete g.lens[d]; });
    g.week = +L.week || 1; g.les = +L.les || 1;
    if (planned(g.lvl)) { try { const p = advance(g, 0); g.week = p.w; g.les = p.l; } catch (er) { /* keep */ } }
    // the pop-up's own Save (next) calls save() and closes it
  }, true);
}
