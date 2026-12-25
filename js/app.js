'use strict';
/* The teacher app: Home (group tiles) · Units (the course) · Attendance ("everyone is here, tap who isn't") · Books.
   Built from the model the user approved in the Teen Course Plan page. C = the course (data/course.js), S = your data (store.js). */

const VERSION_LABEL = 'Teacher 10.55';
const GRAD = { A1: ['#34C759', '#248A3D'], A2: ['#32ADE6', '#007AFF'], B1: ['#5856D6', '#5856D6'], 'B1+': ['#5856D6', '#5856D6'], B2: ['#AF52DE', '#8944AB'], I1: ['#FF2D55', '#FF2D55'], I2: ['#FF9500', '#FF3B30'], IT: ['#FF3B30', '#D30F45'], K2: ['#FF9500', '#FF2D55'], K3: ['#00C7BE', '#0C817B'], K4: ['#32ADE6', '#0071A4'], K5: ['#AF52DE', '#8944AB'], own: ['#FF9500', '#FF9500'] };
const TOPIC = ['#34C759', '#248A3D', '#FF9500', '#FF2D55', '#32ADE6', '#007AFF', '#5856D6', '#5856D6', '#FF9500', '#FF3B30', '#5856D6', '#5856D6', '#00C7BE', '#0C817B', '#32ADE6', '#0071A4', '#FF9500', '#FF9500'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const AVC = ['#FF2D55', '#32ADE6', '#5856D6', '#34C759', '#FF9500', '#5856D6', '#AF52DE', '#248A3D'];
const NEXT = { here: 'absent', absent: 'here', late: 'absent' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = { red: ['#FF3B30', '#FF3B30'], orange: ['#FF9500', '#FF9500'], yellow: ['#FFCC00', '#FF9500'], green: ['#34C759', '#248A3D'], teal: ['#00C7BE', '#0C817B'], sky: ['#32ADE6', '#007AFF'], blue: ['#5856D6', '#5856D6'], purple: ['#5856D6', '#5856D6'], pink: ['#FF2D55', '#FF2D55'], slate: ['#94A3B8', '#475569'] };
const gv = (id) => `--g1:${(GRAD[id] || GRAD.own)[0]};--g2:${(GRAD[id] || GRAD.own)[1]}`;
const KIDLV = [...(typeof KIDSRU !== 'undefined' ? KIDSRU : []), ...(typeof KIDS !== 'undefined' ? KIDS : []), ...(typeof KIDS3 !== 'undefined' ? KIDS3 : []), ...(typeof KIDS4 !== 'undefined' ? KIDS4 : []), ...(typeof KIDS5 !== 'undefined' ? KIDS5 : [])];
// Units shows the teen levels and then IELTS Turbo (js/turbo.js); Books keeps only the teen levels
const UNIT_LV = () => (typeof TURBO_LV !== 'undefined' ? [...C.levels, TURBO_LV] : C.levels);
const lvList = (tab) => (tab === 1 ? UNIT_LV() : C.levels);
const lv = (id) => UNIT_LV().find((l) => l.id === id) || KIDLV.find((l) => l.id === id);
const dayWord = (id) => (lv(id) && (lv(id).kids || lv(id).days) ? 'Day' : 'Lesson'); // 4 Nov: the rebuilt Pre-Intermediate has 3 days a week too
const LVNAME = (id) => (id === 'own' ? 'Own program' : id === 'I1' ? 'IELTS 5.5-6.5' : id === 'I2' ? 'IELTS 7+' : lv(id) ? lv(id).name : id);
const planned = (id) => ['A1', 'A2', 'B1', 'B1+', 'B2', 'I1', 'I2', 'IT'].includes(id) || KIDLV.some((l) => l.id === id);
const avColor = (s) => AVC[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVC.length];
const gById = (id) => S.groups.find((g) => g.id === id);
// 11 Nov 2026 (crash on the phone: "Cannot read properties of undefined (reading 'units')"): a group with its own program, or a level whose
// books are not in the app, has no course plan. It then gets an empty 3-lesson week instead of an error.
const NO_WEEK = { n: 1, title: '', lessons: [{ n: 1, title: '' }, { n: 2, title: '' }, { n: 3, title: '' }] };
const weekOf = (lid, n) => { const L0 = lv(lid); if (!L0 || !L0.units || !L0.units.length) return NO_WEEK; const u = L0.units; return u[Math.min(Math.max(1, Math.floor(+n) || 1), u.length) - 1]; }; // never past the level test

// 6 Nov 2026 (user's screenshot: "Unit 5 · Unit 5 · Unit 5"): the same part written twice is shown once
function goalText(g) { return [...new Set(String(g || '').split(' · '))].join(' · '); }
// ---------- dates (the real today; refreshed when the app comes back) ----------
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
let TODAY = midnight(new Date());
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (k) => new Date(k + 'T00:00:00');
const wd = (d) => (d.getDay() + 6) % 7; // Monday = 0 … Sunday = 6
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayName = (d) => (iso(d) === iso(TODAY) ? 'Today' : iso(d) === iso(addDays(TODAY, -1)) ? 'Yesterday' : `${DAYS[wd(d)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`);

// ---------- groups ----------
// 25 Dec 2026 (user): Budget's schedule can change ONE date of a group or an individual ("Only once", "Delete only on 23 Dec").
// S.once[group] = { off: [dates without the usual lesson], add: { date: [start, minutes] } }, taken in from Budget by bridge.js.
const onceOf = (g) => (S.once && S.once[g.id]) || null;
const onceAt = (g, d) => { const o = onceOf(g); return (o && o.add && o.add[iso(d)]) || null; };
const onWeekday = (g, d) => { const o = onceOf(g); if (o) { const k = iso(d); if (o.add[k]) return true; if (o.off.includes(k)) return false; } return g.days.includes(wd(d)); };
// an individual student's calendar wins: a day taken away, or a lesson canceled / postponed, is not a lesson today; an added day is
// a break (holiday, trip...) takes the lessons away for its days; the plan simply waits
const pausedOn = (g, d) => { const k = iso(d); return (S.pauses || []).some((p) => k >= p.from && k <= p.to && (!p.gids.length || p.gids.includes(g.id))); };
const hasLesson = (g, d) => {
  if (pausedOn(g, d)) return false;
  if (g.solo) { const ended = soloEnd(g); if (ended && ymOf(d) > ended) return false; }
  // 11 Nov (user): groups too can cancel ONE lesson or add one on another day (the same S.cal record as individual students)
  const c = S.cal && S.cal[g.id], k = iso(d); if (!c) return onWeekday(g, d);
  const gone = (c.st && (c.st[k] === 'cancel' || c.st[k] === 'moved')) || (c.off && c.off[k]);
  return !gone && ((c.add && c.add[k]) || onWeekday(g, d));
};
const taughtOn = (g, d) => (S.taught[g.id] || {})[iso(d)];
// 3 Nov (user): a lesson is not "taught" while it is still going. A saved register counts only once the lesson has ended
// (until then it is "in progress"); "Stay on this lesson" (S.rep) counts as held but never moves the plan.
const lessonEnded = (g, d) => iso(d) < iso(TODAY) || (iso(d) === iso(TODAY) && nowMin() >= endMin(g, d));
const repOn = (g, d) => !!(S.rep[g.id] || {})[iso(d)];
const dblOn = (g, d) => (S.dbl && S.dbl[g.id] && S.dbl[g.id][iso(d)]) || 0; // 7 Nov (user): "we covered two lessons today": the plan moves on by 2 (S.dbl[group][date] = 1 extra)
const doneOn = (g, d) => { const k = iso(d); return !!(taughtOn(g, d) || repOn(g, d) || (S.ownDone[g.id] || {})[k] || ((S.saved[g.id] || {})[k] && lessonEnded(g, d)) || ((S.cal && S.cal[g.id] && S.cal[g.id].st) || {})[k] === 'done'); };
const inProgress = (g, d) => !doneOn(g, d) && iso(d) === iso(TODAY) && startMin(g, d) <= nowMin() && !lessonEnded(g, d);
function advance(g, n) {
  let w = g.week, l = g.les + n; const L = lv(g.lvl);
  if (!L || !L.units || !L.units.length) return { w: Math.max(1, w || 1), l: Math.min(3, Math.max(1, l || 1)) }; // no course plan (own program): nothing to move through
  const per = (k) => (L.turbo && k >= 1 && k <= L.units.length ? L.units[k - 1].lessons.length : 3); // IELTS Turbo weeks have more lessons
  while (l > per(w) && w <= L.units.length) { l -= per(w); w++; }
  while (l < 1) { w--; l += per(w); }
  if (w < 1) { w = 1; l = 1; }
  if (w > L.units.length) { w = L.units.length; l = L.units[w - 1].lessons.length; }
  if (l > weekOf(g.lvl, w).lessons.length) l = weekOf(g.lvl, w).lessons.length; // the level test is one lesson
  return { w, l };
}
/* ---------- 11 Nov 2026 (user): lessons that move ----------
   Every lesson has a length (IELTS Turbo: 60 or 120 minutes, turboMins in turbo.js; every other course: the group's own length, so it
   always fits). Every lesson day has a length (lenOn). Lessons wait in a line in course order; each coming lesson day takes the FIRST
   waiting lesson that fits (lesson <= day + 15 minutes). A skipped short lesson may ride along with the long lesson of a long day:
   one per day, never two short ones together; the teacher can say no (S.ride[group][date] = 0), then it waits for the next day that fits.
   Dates are calculated, never stored, so one cancel moves all of them. g.week / g.les stay "the first waiting lesson in course order";
   courses with different lesson lengths also keep what was taught in S.done[group] = { 'week-lesson': 'YYYY-MM-DD' }. */
const FIT = 15;
const varLen = (L) => !!(L && L.turbo);
const fitsIn = (x, len) => !x.mins || x.mins <= len + FIT;
const shortIn = (x, len) => !!x.mins && x.mins * 2 <= len + FIT; // two of them would fit: a short lesson on this day
// The pure core (no S, no dates). seq = the lessons in course order [{ k, mins }], wait = Set of the waiting keys,
// days = the coming lesson days in order [{ k, len, noRide }], shortHome = the group has days made for its short lessons.
function lineUp(seq, wait, days, shortHome) {
  const left = seq.filter((x) => wait.has(x.k)), when = {}, byDay = {};
  for (const d of days) {
    if (!left.length) break;
    const i = left.findIndex((x) => fitsIn(x, d.len)); if (i < 0) continue; // nothing waiting fits this day
    let main = left[i], ride = null;
    if (shortHome && shortIn(main, d.len)) { // a skipped short lesson on a long day: the long lesson comes, the short one rides along
      const j = left.findIndex((x, n) => n > i && fitsIn(x, d.len) && !shortIn(x, d.len));
      if (j >= 0) { ride = d.noRide ? null : main; main = left[j]; }
    }
    [main, ride].forEach((x) => { if (x) { left.splice(left.indexOf(x), 1); when[x.k] = d.k; } });
    byDay[d.k] = { main, ride };
  }
  return { when, byDay, left };
}
const SEQ = {};
const seqOf = (g) => { // every lesson of the group's course, in order (the same for every group of a level)
  if (SEQ[g.lvl]) return SEQ[g.lvl];
  const L = lv(g.lvl), out = [];
  if (L && L.units) L.units.forEach((u) => u.lessons.forEach((x) => out.push({ k: `${u.n}-${x.n}`, w: u.n, l: x.n, mins: varLen(L) ? x.mins || L.minutes || 120 : 0, t: x.subtopic || x.title || '' })));
  return (SEQ[g.lvl] = out);
};
function doneSet(g) { // what was taught; for older data every lesson before the group's current one counts as taught
  S.done = S.done || {}; const seq = seqOf(g), cur = `${g.week}-${g.les}`; let m = S.done[g.id];
  if (m) { const f = seq.find((x) => !(x.k in m)); if (f ? f.k !== cur : seq.length && seq[seq.length - 1].k !== cur) m = null; } // changed somewhere else (Edit group, Budget): start again from the current lesson
  if (!m) { m = {}; for (const x of seq) { if (x.k === cur) break; m[x.k] = ''; } S.done[g.id] = m; }
  return m;
}
function firstWaiting(g) { const m = (S.done || {})[g.id] || {}, seq = seqOf(g), f = seq.find((x) => !(x.k in m)) || seq[seq.length - 1]; if (f) { g.week = f.w; g.les = f.l; } }
function waitSet(g) {
  const seq = seqOf(g);
  if (varLen(lv(g.lvl))) { const m = doneSet(g); return new Set(seq.filter((x) => !(x.k in m)).map((x) => x.k)); }
  const i = seq.findIndex((x) => x.k === `${g.week}-${g.les}`); return new Set(seq.slice(Math.max(0, i)).map((x) => x.k));
}
const lenW = (g, x) => (g.lens && g.lens[x]) || g.len || 80;
function dayLenW(g, x) { // a weekday's length for the line; when even the longest day is shorter than the course's lessons, the longest days count as full lessons
  const len = lenW(g, x), L = lv(g.lvl); if (!varLen(L)) return len;
  const top = Math.max(len, ...g.days.map((y) => lenW(g, y))), full = L.minutes || 120;
  return top + FIT < full && len >= top ? full : len;
}
const dayLen = (g, d) => dayLenW(g, wd(d));
const shortHome = (g) => { const ms = seqOf(g).map((x) => x.mins).filter(Boolean); if (!ms.length) return false; const s = { mins: Math.min(...ms) }; return g.days.some((x) => fitsIn(s, dayLenW(g, x)) && !shortIn(s, dayLenW(g, x))); };
function comingDays(g, from, need) { // the lesson days from a date on (through breaks, at most 400 days)
  const out = [], rd = (S.ride || {})[g.id] || {};
  for (let i = 0; i < 400 && out.length < need; i++) { const d = addDays(from, i); if (hasLesson(g, d)) { const k = iso(d); out.push({ k, len: dayLen(g, d), noRide: rd[k] === 0 }); } }
  return out;
}
const PJ = { sig: '', m: {} };
function projWhen(g) { // { 'week-lesson': 'YYYY-MM-DD' }: the date each waiting lesson is now expected
  if (!g || !planned(g.lvl)) return {};
  const sig = `${S.rev}|${iso(TODAY)}`; if (PJ.sig !== sig) { PJ.sig = sig; PJ.m = {}; }
  const td = doneOn(g, TODAY), key = g.id + (td ? '+' : ''); if (PJ.m[key]) return PJ.m[key];
  const L = lv(g.lvl), wait = waitSet(g);
  return (PJ.m[key] = lineUp(seqOf(g), wait, comingDays(g, td ? addDays(TODAY, 1) : TODAY, varLen(L) ? Infinity : wait.size), shortHome(g)).when);
}
function pickOn(g, k, noRide) { // what a lesson day gives now: { main, ride }, or null when the course is over
  const seq = seqOf(g), wait = waitSet(g);
  const day = { k, len: dayLen(g, fromIso(k)), noRide: noRide !== undefined ? noRide : ((S.ride || {})[g.id] || {})[k] === 0 };
  const r = lineUp(seq, wait, [day], shortHome(g)).byDay[k]; if (r) return r;
  const f = seq.find((x) => wait.has(x.k)); return f ? { main: f, ride: null } : null; // nothing fits this day (an extra short day): the first waiting lesson
}
const oldKeys = (g, t) => { const seq = seqOf(g), i = seq.findIndex((x) => x.k === `${t.w}-${t.l}`); return i < 0 ? [] : seq.slice(i, i + (t.n || 1)).map((x) => x.k); }; // a day taught before 11 Nov
function markTaught(g, k) { // a lesson day was taught: the plan moves on (by 2 when "we covered two lessons")
  if (!planned(g.lvl) || (S.taught[g.id] || {})[k]) return;
  const n = 1 + dblOn(g, fromIso(k)), tg = (S.taught[g.id] = S.taught[g.id] || {});
  if (!varLen(lv(g.lvl))) { tg[k] = { w: g.week, l: g.les, n }; const p = advance(g, n); g.week = p.w; g.les = p.l; return; }
  const m = doneSet(g), p = pickOn(g, k); if (!p) { tg[k] = { w: g.week, l: g.les, n, keys: [] }; return; }
  const keys = [p.main.k, ...(p.ride ? [p.ride.k] : [])];
  for (let i = 1; i < n; i++) { const x = seqOf(g).find((y) => !(y.k in m) && !keys.includes(y.k)); if (x) keys.push(x.k); }
  keys.forEach((x) => { m[x] = k; });
  tg[k] = { w: p.main.w, l: p.main.l, n, keys, ...(p.ride ? { ride: p.ride.k } : {}) }; // undo takes back every lesson in keys
  firstWaiting(g);
}
function unmarkTaught(g, k) {
  const t = (S.taught[g.id] || {})[k]; if (!t) return;
  if (!varLen(lv(g.lvl))) { delete S.taught[g.id][k]; const p = advance(g, -(t.n || 1)); g.week = p.w; g.les = p.l; return; }
  const m = doneSet(g); delete S.taught[g.id][k]; (t.keys || oldKeys(g, t)).forEach((x) => { delete m[x]; }); firstWaiting(g);
}
function twoTaught(g, k, on) { // "two lessons covered" changed after the day was taught
  const t = (S.taught[g.id] || {})[k]; if (!t) return;
  if (!varLen(lv(g.lvl))) { const p = advance(g, on ? 1 : -1); g.week = p.w; g.les = p.l; t.n = on ? 2 : 1; return; }
  const m = doneSet(g); t.keys = t.keys || oldKeys(g, t);
  if (on) { const x = seqOf(g).find((y) => !(y.k in m)); if (x) { m[x.k] = k; t.keys.push(x.k); } }
  else { const x = t.keys.filter((y) => y !== `${t.w}-${t.l}` && y !== t.ride).pop(); if (x) { delete m[x]; t.keys = t.keys.filter((y) => y !== x); } }
  t.n = on ? 2 : 1; firstWaiting(g);
}
const rideCand = (g, t, k) => { const seq = seqOf(g), m = doneSet(g), i = seq.findIndex((x) => x.k === `${t.w}-${t.l}`), len = dayLen(g, fromIso(k)); return seq.find((y, j) => j < i && !(y.k in m) && shortIn(y, len)) || null; };
function rideSet(g, k, yes) { // the teacher said yes / no to the missed short lesson riding along
  S.ride = S.ride || {}; const r = (S.ride[g.id] = S.ride[g.id] || {}), t = (S.taught[g.id] || {})[k];
  if (yes) delete r[k]; else r[k] = 0;
  if (!t || !varLen(lv(g.lvl))) return;
  const m = doneSet(g); t.keys = t.keys || oldKeys(g, t);
  if (!yes && t.ride) { delete m[t.ride]; t.keys = t.keys.filter((x) => x !== t.ride); delete t.ride; }
  if (yes && !t.ride) { const x = rideCand(g, t, k); if (x) { m[x.k] = k; t.keys.push(x.k); t.ride = x.k; } }
  firstWaiting(g);
}
function rideBlock(g, k) { // "Also today: the missed lesson ..." (IELTS Turbo); the teacher can say no
  if (!g || !planned(g.lvl) || !varLen(lv(g.lvl)) || !k) return '';
  const t = (S.taught[g.id] || {})[k], no = ((S.ride || {})[g.id] || {})[k] === 0; let x = null, on = false;
  if (t) { if (t.ride) { x = seqOf(g).find((y) => y.k === t.ride); on = true; } else if (no) x = rideCand(g, t, k); }
  else if (hasLesson(g, fromIso(k)) && !repOn(g, fromIso(k))) { const p = pickOn(g, k); if (p && p.ride) { x = p.ride; on = true; } else if (no) { const q = pickOn(g, k, false); x = q && q.ride; } }
  if (!x) return '';
  return `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('Plus')}${on ? 'Also today' : 'Not today'}</div><p>${on ? 'The missed lesson' : 'The missed lesson waits for the next day that fits:'} <b>${esc(x.t)}</b></p><button class="tp-pill" data-ride="${g.id}|${k}|${on ? 0 : 1}">${on ? 'Not today' : 'Add it to today'}</button></div>`;
}
const shortDay = (k) => { const d = fromIso(k); return k === iso(TODAY) ? 'Today' : k === iso(addDays(TODAY, 1)) ? 'Tomorrow' : `${DAYS[wd(d)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
const whenOf = (g, w, l) => { const k = g && projWhen(g)[`${w}-${l}`]; return k ? shortDay(k) : ''; }; // '' = taught already, or no lesson day coming
// 10 Nov (audit T12): the next lesson is found through breaks too (up to 400 days), not only in the coming 7 days
function nextLesDate(g) { for (let i = 0; i < 400; i++) { const d = addDays(TODAY, i); if (hasLesson(g, d) && !(i === 0 && doneOn(g, d))) return d; } return null; }
function nextOffset(g) { const d = nextLesDate(g); return d ? Math.round((d - TODAY) / 864e5) : 999; } // days until the group's next lesson (0 = today, unless already taught)
function nextDayLabel(g) {
  const d = nextLesDate(g); if (!d) return g.days.length ? 'No lessons coming' : 'No days set';
  const i = Math.round((d - TODAY) / 864e5); return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : i < 7 ? DAYS_LONG[wd(d)] : `${DAYS[wd(d)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
const gvg = (g) => (COLORS[g.color] ? `--g1:${COLORS[g.color][0]};--g2:${COLORS[g.color][1]}` : gv(g.lvl)); // a group's own colour, else its level's
const groupLabel = (g) => `${esc(LVNAME(g.lvl))} · ${esc(g.name)}`;
const unitTile = (u, i, big) => `<span class="tp-tile${big ? ' big' : ''}" style="--t1:${TOPIC[(i * 2) % TOPIC.length]};--t2:${TOPIC[(i * 2 + 1) % TOPIC.length]}">${ic(u.icon || 'BookOpen')}</span>`;
const groupTile = (g) => (COLORS[g.color] ? `<span class="tp-tile" style="--t1:${COLORS[g.color][0]};--t2:${COLORS[g.color][1]}">${ic(g.lvl === 'own' ? 'Shapes' : planned(g.lvl) ? weekOf(g.lvl, g.week).icon || 'BookOpen' : 'GraduationCap')}</span>` : g.lvl === 'own' ? `<span class="tp-tile" style="${gv('own')};--t1:var(--g1);--t2:var(--g2)">${ic('Shapes')}</span>`
  : planned(g.lvl) ? unitTile(weekOf(g.lvl, g.week), g.week - 1) : `<span class="tp-tile" style="--t1:${GRAD[g.lvl][0]};--t2:${GRAD[g.lvl][1]}">${ic('GraduationCap')}</span>`);
// 7 Nov (user): while a lesson is still going, its group stays on it, even after the attendance was saved (a taught lesson has already moved the plan on)
// 11 Nov: for a course with 1-hour and 2-hour lessons, the lesson the next lesson day gives (it may not be the first waiting one)
const curLes = (g) => { const t = taughtOn(g, TODAY); if (t && !lessonEnded(g, TODAY) && hasLesson(g, TODAY)) return { w: t.w, l: t.l };
  if (planned(g.lvl) && varLen(lv(g.lvl))) { const d = nextLesDate(g), p = d && pickOn(g, iso(d)); if (p) return { w: p.main.w, l: p.main.l }; }
  return { w: g.week, l: g.les }; };
const openLessonAttr = (g) => (g.lvl === 'own' ? `data-push="own" data-g="${g.id}"` : planned(g.lvl) ? `data-push="lesson" data-lvl="${g.lvl}" data-w="${curLes(g).w}" data-l="${curLes(g).l}" data-g="${g.id}"` : `data-push="register" data-g="${g.id}"`);
function ring(p, size, w, c1, c2, label) {
  const r = (size - w) / 2, L = 2 * Math.PI * r, id = 'rg' + (c1 + c2).replace(/[^a-z0-9]/gi, ''); // the same for the same colours, so redrawing changes nothing
  return `<div class="tp-ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(14,19,37,.07)" stroke-width="${w}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L * (1 - p)).toFixed(1)}"/></svg><b>${label}</b></div>`;
}

// ---------- attendance records: S.rec[group][date][student] = here | absent | late; S.hw = homework done ----------
function rec(g, d, create) {
  const k = iso(d);
  let att = (S.rec[g.id] || {})[k], hw = (S.hw[g.id] || {})[k];
  if (create && !att) { att = (S.rec[g.id] = S.rec[g.id] || {})[k] = {}; hw = (S.hw[g.id] = S.hw[g.id] || {})[k] = {}; }
  att = att || {}; hw = hw || {};
  return { att, hw, get: (sid) => att[sid] || 'here', hwOf: (sid) => hw[sid] !== false, saved: !!(S.saved[g.id] || {})[k] };
}
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
// 30 Oct (user): each lesson day can have its own time (g.times = { 0: '14:00', 3: '18:00' }); g.time is the first day's time
const timeOn = (g, d) => { const o = onceAt(g, d); return o ? hhmm(o[0]) : (g.times && g.times[wd(d)]) || g.time; };
const toMin = (t) => { const [h, m] = String(t || '15:00').split(':').map(Number); return h * 60 + (m || 0); };
const startMin = (g, d) => toMin(d ? timeOn(g, d) : g.time);
const lenOn = (g, d) => (d && (onceAt(g, d) || [])[1]) || (d && g.lens && g.lens[wd(d)]) || g.len || 80; // a lesson day made in Budget can have its own length
const endMin = (g, d) => startMin(g, d) + lenOn(g, d);
function timesText(g) { // "Mon, Wed, Fri · 15:00", or "Tue 14:00 · Thu 18:00" when the times differ
  const ds = [...g.days].sort((a, b) => a - b), ts = ds.map((d) => (g.times && g.times[d]) || g.time);
  if (!ds.length) return 'No days set';
  return new Set(ts).size === 1 ? `${ds.map((d) => DAYS[d]).join(', ')} · ${ts[0]}` : ds.map((d, i) => `${DAYS[d]} ${ts[i]}`).join(' · ');
}
const lessonOpen = (g, d) => iso(d) < iso(TODAY) || (iso(d) === iso(TODAY) && nowMin() >= startMin(g, d)); // the register opens when the lesson starts
const whenLabel = (g, d) => (iso(d) === iso(TODAY) ? 'today' : `${DAYS_LONG[wd(d)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`) + ' at ' + timeOn(g, d);
const notOpenToast = (g, d) => toast(`This lesson starts ${whenLabel(g, d)}. The register opens then.`);
function savedDates(g) { return Object.keys(S.saved[g.id] || {}).filter((k) => S.saved[g.id][k]).sort(); }
function attPct(g) { // the share of students present over this month's taken registers (or the last ones early in a month)
  const all = savedDates(g), ym = iso(TODAY).slice(0, 7), month = all.filter((k) => k.startsWith(ym)), use = month.length ? month : all.slice(-12); // T11: early in a month, the last 12 registers, not every one ever taken
  let here = 0, total = 0;
  use.forEach((k) => { const r = rec(g, fromIso(k)); g.students.forEach((s) => { if (!wasIn(s, k, r)) return; total++; if (r.get(s.id) !== 'absent') here++; }); });
  return total ? Math.round((here / total) * 100) : null;
}
// 10 Nov (audit T10): a student counts on a register only if marked on it, or if it was saved while he was in the group
// (added before that day, and not after his last month)
const wasIn = (s, k, r) => s.id in r.att || (r.saved && (!s.added || iso(new Date(s.added)) <= k) && (!s.until || k.slice(0, 7) <= s.until));
// a record on a day with no lesson only counts once its register is saved: a stray tap must not turn a Sunday into a lesson day
const kept = (g, d) => !!(S.rec[g.id] || {})[iso(d)] && (hasLesson(g, d) || !!(S.saved[g.id] || {})[iso(d)]);
function lessonDay(g, from, dir) { // the group's lesson before (-1) / after (+1) a date, never after today; dates with a record count too
  let d = new Date(from); const born = midnight(new Date(g.created || 0));
  for (let i = 0; i < 400; i++) { // T12: also past a long break
    d = addDays(d, dir);
    if (kept(g, d)) return d;
    if (d < born) { if (dir < 0) return null; continue; } // no lessons before the group was added
    if (hasLesson(g, d)) return d;
  }
  return null;
}
function lastLesson(g) { return hasLesson(g, TODAY) || kept(g, TODAY) ?new Date(TODAY) : lessonDay(g, TODAY, -1) || lessonDay(g, TODAY, 1); } // else the first lesson coming

// ---------- UI state ----------
const T = { tab: 0, push: [], sheet: null, open: {}, unitLvl: 'A2', bookLvl: 0, bookSeg: 'books', aud: 'teens', kidLvl: KIDLV.length ? KIDLV[0].id : '', big: {} };
try { const u = JSON.parse(localStorage.getItem('teacher-ui') || '{}'); if (u.unitLvl && lv(u.unitLvl)) T.unitLvl = u.unitLvl; if (u.bookLvl >= 0 && u.bookLvl < C.levels.length) T.bookLvl = u.bookLvl; if (u.aud === 'kids' && KIDLV.length) T.aud = 'kids'; if (u.kidLvl && KIDLV.some((l) => l.id === u.kidLvl)) T.kidLvl = u.kidLvl; } catch (e) { /* defaults */ }
const keepUi = () => { try { localStorage.setItem('teacher-ui', JSON.stringify({ unitLvl: T.unitLvl, bookLvl: T.bookLvl, aud: T.aud, kidLvl: T.kidLvl })); } catch (e) { /* not needed */ } };


/* ===================== Profile (name and role on the Home screen; kept on this phone) ===================== */
const profileGet = () => { try { return JSON.parse(localStorage.getItem('teacher-profile') || '{}') || {}; } catch (e) { return {}; } };
const profileSet = (p) => { try { localStorage.setItem('teacher-profile', JSON.stringify(p)); } catch (e) { /* not needed */ } };
const lookGet = () => { try { return localStorage.getItem('teacher-look') === 'glass' ? 'glass' : 'normal'; } catch (e) { return 'normal'; } };
const lookApply = () => document.documentElement.classList.toggle('glass', lookGet() === 'glass');
lookApply();
const initials = (n) => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

/* ===================== Home: groups as tiles ===================== */
function pgHome() {
  const todayN = S.groups.filter((g) => hasLesson(g, TODAY)).length;
  const head = `<div class="tp-hdr"><div><div class="tp-eyebrow">${DAYS_LONG[wd(TODAY)]} ${TODAY.getDate()} ${MONTHS[TODAY.getMonth()]}${S.groups.length ? ` · ${todayN} lesson${todayN === 1 ? '' : 's'} today` : ''}</div><div class="tp-lt">My groups</div></div>
    <div class="hdr-btns"><button class="tp-avatar" data-sheet="settings" aria-label="Profile and settings">${initials(profileGet().name) || ic('UserRound')}</button><button class="tp-roundbtn" data-sheet="group" aria-label="New group">${ic('Plus')}</button></div></div>`;
  if (!S.groups.length) return head + `<div class="tp-empty2 welcome">${ic('Users')}<b>Add your first group</b><span>Choose its level, the days and time, and the students. The app then shows each group's next lesson and opens the register with everyone marked here.</span><button class="tp-cta" data-sheet="group">${ic('Plus')} New group</button></div>`;
  const tiles = [...S.groups].sort((a, b) => nextOffset(a) - nextOffset(b) || a.time.localeCompare(b.time)).map((g) => {
    const p = attPct(g), c = planned(g.lvl) && varLen(lv(g.lvl)) ? curLes(g) : { w: g.week, l: g.les }, u = planned(g.lvl) ? weekOf(g.lvl, c.w) : null, done = doneOn(g, TODAY);
    return `<div class="ht-tile" style="${gvg(g)}"><button class="ht-main" ${openLessonAttr(g)}>
      <div class="ht-top"><span class="ht-ico">${ic(u ? u.icon || 'BookOpen' : g.lvl === 'own' ? 'Shapes' : 'GraduationCap')}</span>${p === null ? '' : ring(p / 100, 40, 4, '#ffffff', '#ffffffcc', p + '%')}</div>
      <b>${esc(g.name)}</b><span class="lv">${esc(LVNAME(g.lvl))} · ${g.students.length} student${g.students.length === 1 ? '' : 's'}</span>
      <span class="nx">${done ? 'Taught today ✓' : `${nextDayLabel(g)} · ${esc(timeOn(g, addDays(TODAY, Math.min(nextOffset(g), 400))))}`}</span>
      <span class="ls">${u ? `Week ${c.w} · ${dayWord(g.lvl)} ${c.l}: ${esc((u.lessons[c.l - 1] || u.lessons[0]).subtopic)}` : g.lvl === 'own' ? esc(g.book || 'Own book') : 'Plan coming'}</span></button>
      <button class="ht-reg" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')} Register</button></div>`;
  }).join('');
  return head + `<div class="ht-grid">${tiles}<button class="ht-tile add" data-sheet="group">${ic('Plus')}<b>New group</b></button></div>`;
}

/* ===================== Units: level → weeks → lessons ===================== */
function pgUnits() {
  const kids = T.aud === 'kids' && KIDLV.length, L = lv(kids ? T.kidLvl : T.unitLvl), here = S.groups.filter((g) => g.lvl === L.id);
  const chips = kids ? KIDLV.map((l) => `<button class="${l.id === T.kidLvl ? 'on' : ''}" style="${gv(l.id)}" data-kidlvl="${l.id}">${esc(l.name)}</button>`).join('')
    : UNIT_LV().map((l) => `<button class="${l.id === T.unitLvl ? 'on' : ''}" style="${gv(l.id)}" data-unitlvl="${l.id}">${esc(LVNAME(l.id))}</button>`).join('');
  const aud = KIDLV.length ? `<div class="tp-seg2 slide" data-noswipe style="--n:2"><span class="seg-thumb" style="--i:${kids ? 1 : 0}"></span><button class="${kids ? '' : 'on'}" data-aud="teens">${ic('GraduationCap')} Teens</button><button class="${kids ? 'on' : ''}" data-aud="kids">${ic('Star')} Kids</button></div>` : '';
  // 31 Oct: the blue card shows where your group is (like Home), the weeks are an iPhone list: done = green tick, now = blue, later = grey
  const g0 = [...here].sort((a, b) => a.name.localeCompare(b.name))[0], cur = g0 && planned(L.id) ? weekOf(L.id, g0.week) : null;
  const wkN = planned(L.id) ? L.units.filter((u) => !u.final).length : 0, doneW = g0 ? Math.min(wkN, g0.week - 1) : 0, RAD = 24, RL = 2 * Math.PI * RAD;
  const hero = `<div class="hn-next un-hero" data-lvname="${esc(LVNAME(L.id))}"><div class="hn-top"><span class="hn-tag">${esc(L.cefr)} · ${esc(LVNAME(L.id))} · ${L.weeks} weeks</span>${here.length ? `<span class="hn-when">${esc(here.map((g) => g.name).join(', '))}</span>` : ''}</div>
    ${cur ? `<div class="un-row"><div><b class="hn-name">Week ${g0.week} · ${esc(cur.title)}</b><span class="hn-sub">${here.length > 1 ? esc(g0.name) + ' · ' : ''}Next: ${dayWord(L.id)} ${g0.les} · ${esc((cur.lessons[g0.les - 1] || cur.lessons[0]).subtopic)}</span></div>
      <div class="un-ring"><svg viewBox="0 0 54 54"><circle class="bg" cx="27" cy="27" r="${RAD}"/><circle class="fg" cx="27" cy="27" r="${RAD}" style="--L:${RL.toFixed(1)};stroke-dasharray:${RL.toFixed(1)};stroke-dashoffset:${(RL * (1 - (wkN ? doneW / wkN : 0))).toFixed(1)}"/></svg><b>${doneW}/${wkN}<small>weeks</small></b></div></div>
      <div class="hn-btns"><button ${openLessonAttr(g0)}>${ic('BookOpen')}Continue</button><button data-push="register" data-g="${g0.id}">${ic('ClipboardCheck')}Attendance</button></div>`
      : `<b class="hn-name">${esc(LVNAME(L.id))}</b><span class="hn-sub">${planned(L.id) ? esc(L.focus) : 'Planned next'}${planned(L.id) ? ' · no group at this level yet' : ''}</span>`}</div>`;
  const state = (u) => (!g0 || u.final ? '' : u.n < g0.week ? 'done' : u.n === g0.week ? 'now' : '');
  const body = !planned(L.id) ? `<div class="tp-empty2">${ic('Hammer')}<b>${esc(LVNAME(L.id))} comes next</b><span>The course is planned one level at a time; the IELTS levels are next.</span></div>`
    : `<div class="tp-sec"><h4>${wkN} weeks</h4></div><div class="un-list">${L.units.map((u, i) => { const grp = here.filter((g) => g.week === u.n).map((g) => g.name), st = state(u);
      const title = kids && !L.weekTitles ? u.lessons.map((l) => l.subtopic.split(' · ')[0]).join(' · ') : u.title, sub = kids ? u.lessons.map((l) => esc(l.subtopic.split(' · ')[1] || '')).filter(Boolean).join(' · ') : L.lad ? esc(u.sub || '') : u.lessons.map((l) => esc(l.subtopic)).join(' · ');
      return `<button class="un-row2 ${st}" data-push="week" data-lvl="${L.id}" data-w="${u.n}"${g0 ? ` data-g="${g0.id}"` : ''}><span class="un-ic ${st}">${u.final ? `<span class="tp-tile" style="--t1:#FF9500;--t2:#FF9500">${ic('Trophy')}</span>` : unitTile(u, i)}${st === 'done' ? `<i class="un-b ok">${ic('Check')}</i>` : st === 'now' ? `<i class="un-b now">${g0.les}</i>` : ''}</span>
        <span class="tx"><span class="k">${u.final ? 'One lesson' : 'Week ' + u.n}${st === 'done' ? ' · done' : st === 'now' ? ` · ${dayWord(L.id)} ${g0.les} next` : ''}</span><b>${esc(title)}${grp.length ? ` <em class="un-here">${esc(grp.join(', '))} ${grp.length > 1 ? 'are' : 'is'} here</em>` : ''}</b><span>${sub}</span>${st === 'now' ? `<span class="un-dots">${u.lessons.map((l) => `<i class="${l.n < g0.les ? 'd' : l.n === g0.les ? 'n' : ''}"></i>`).join('')}</span>` : ''}</span>${ic('ChevronRight')}</button>`; }).join('')}</div>`;
  return `<div class="tp-hdr"><div><div class="tp-eyebrow">${kids ? 'Kids course' : 'Teen course'}</div><div class="tp-lt">Units</div></div><div class="hdr-btns">${lightsHtml('tabs')}</div></div>
    ${aud}<div class="tp-segs" data-noswipe>${chips}</div>
    <div class="lv-pane"${kids ? '' : ' data-lvpane'}>${hero}
    ${body}</div>`;
}
function scWeek(f) {
  const L = lv(f.lvl), u = weekOf(f.lvl, f.w), i = f.w - 1, g = f.g && gById(f.g), gd = g ? ` data-g="${g.id}"` : '';
  if (L.lad) { const when = (l) => { const w = whenOf(g, u.n, l.n); return w ? `${w} · ` : ''; }; // 21 Dec (user): short — title, then Day 1 / 2 / 3 with their pages
    return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Units</button></div>
    <div class="tp-inner lad-wk" style="${gv(L.id)}">
      <div class="tp-whead">${unitTile(u, i, true)}<div><div class="tp-eyebrow">${g ? esc(g.name) + ' · ' : ''}${esc(LVNAME(L.id))} · Week ${u.n}</div><div class="tp-lt" style="font-size:26px">${esc(u.title)}</div></div></div>
      <div class="tp-list">${u.lessons.map((l) => `<button class="tp-lesrow2" data-push="lesson" data-lvl="${L.id}" data-w="${u.n}" data-l="${l.n}"${gd}><span class="num">${l.n}</span><span class="tx"><b>Day ${l.n} · ${esc(l.focus)}</b><span>${when(l)}${esc(l.pages)}</span></span><span class="tp-chev">${ic('ChevronRight')}</span></button>`).join('')}</div>
    </div>`; }
  const when = (l) => { const w = whenOf(g, u.n, l.n); return w ? `${w} · ` : ''; }; // 11 Nov (user): the date each waiting lesson is now expected
  return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Units</button></div>
    <div class="tp-inner" style="${gv(L.id)}">
      <div class="tp-whead">${u.final ? `<span class="tp-tile big" style="--t1:#FF9500;--t2:#FF9500">${ic('Trophy')}</span>` : unitTile(u, i, true)}<div><div class="tp-eyebrow">${g ? esc(g.name) + ' · ' : ''}${esc(LVNAME(L.id))} · ${u.final ? 'One lesson' : 'Week ' + u.n}</div><div class="tp-lt" style="font-size:28px">${esc(u.title)}</div></div></div>
      <div class="tp-goal2">${ic('Target')}<div><small>${u.final ? 'When' : L.kids ? 'This week' : 'By the end of the week they can say'}</small>${u.final || L.kids ? esc(goalText(u.goal)) : `“${esc(goalText(u.goal).replace(/^["“”]+|["“”]+$/g, ''))}”`}</div></div>
      <div class="tp-list">${u.lessons.map((l) => `<button class="tp-lesrow2" data-push="lesson" data-lvl="${L.id}" data-w="${u.n}" data-l="${l.n}"${gd}><span class="num">${l.n}</span><span class="tx"><b>${esc(l.subtopic)}</b><span>${when(l)}${esc(l.skill || l.grammarTopic || l.grammar || (l.kd && l.kd.goal) || '')}</span></span><span class="tp-chev">${ic('ChevronRight')}</span></button>`).join('')}</div>
      ${u.skill ? `<div class="tp-card2"><div class="h">${ic('MessageCircle')}Speaking</div><p>${esc(u.skill)}</p>${u.writing ? `<div class="h" style="margin-top:10px">${ic('PenLine')}Writing</div><p>${esc(u.writing)}</p>` : ''}${u.eew ? `<div class="h" style="margin-top:10px">${ic('BookA')}Word book</div><p>${esc(u.eew)}</p>` : ''}${u.reading ? `<div class="h" style="margin-top:10px">${ic('BookOpen')}Reader</div><p>${esc(u.reading)}</p>` : ''}${u.mock ? `<div class="h" style="margin-top:10px">${ic('ClipboardCheck')}Mock test</div><p>${esc(u.mock)}</p>` : ''}</div>` : ''}
    </div>`;
}
const chips = (arr, cls) => `<div class="tp-words${cls ? ' ' + cls : ''}">${arr.map((w) => `<span>${esc(w)}</span>`).join('')}</div>`;
function scLesson(f) {
  if (lv(f.lvl).kids) return scKids(f);
  const L = lv(f.lvl), u = weekOf(f.lvl, f.w), l = u.lessons[f.l - 1], key = `${L.id}-${u.n}-${l.n}`, ed = S.edits[key] || {};
  const g = f.g && gById(f.g), t = g && taughtOn(g, TODAY);
  const isTaught = t && t.w === f.w && t.l === f.l, isNext = g && g.week === f.w && g.les === f.l && !t;
  const hasPack = !!packHas(L, u, l);
  const books = l.vocabBook && !hasPack ? `<p class="sub" style="margin-top:8px">Practice: ${l.vocabBook.map((b) => esc(b.book + ', unit ' + b.unit + (b.title ? ' (' + b.title + ')' : ''))).join('; ')}</p>` : '';
  return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><button class="tp-pill" data-sheet="lesson" data-key="${key}">${ic('Pencil')} Edit</button></div>
    <div class="tp-inner" style="${gv(L.id)}">
      <div class="tp-whead">${u.final ? `<span class="tp-tile big" style="--t1:#FF9500;--t2:#FF9500">${ic('Trophy')}</span>` : unitTile(u, f.w - 1, true)}<div><div class="tp-eyebrow">${g ? esc(g.name) + ' · ' : ''}${L.lad ? esc(LVNAME(L.id)) + ' · Week ' + u.n + ' · Day ' + l.n : (u.final ? '' : 'Week ' + u.n + ' · ') + dayWord(L.id) + ' ' + l.n + ' · ' + esc(u.title)}${whenOf(g, f.w, f.l) ? ' · ' + whenOf(g, f.w, f.l) : ''}</div><div class="tp-lt" style="font-size:26px">${L.lad ? esc(l.focus) + ' day' : esc(l.subtopic)}</div></div></div>
      ${typeof ladBox === 'function' ? ladBox(L, u, l, g) : ''}
      ${ed.notes ? `<div class="tp-card2 note">${ic('StickyNote')}<p>${esc(ed.notes)}</p></div>` : ''}
      ${l.skill ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic(/^Reading/.test(l.skill) ? 'BookOpenCheck' : /^Listening/.test(l.skill) ? 'Headphones' : 'PenLine')}Skill</div><p class="big">${esc(l.skill)}</p><p class="ex">${esc(l.how)}</p><p class="sub">Source: ${esc(l.source)}</p></div>` : ''}
      ${packBlock(L, u, l)}
      ${l.routine ? (() => { const mins = l.routine.reduce((a, r) => a + r[0], 0); /* 7 Nov (user): no steps with minutes in the new Pre-Int days: a minute value of 0 = a plain list of what we do */
        return `<div class="tp-card2"><div class="h" style="color:#5856D6">${ic(mins ? 'Clock' : 'ListChecks')}${mins ? `Lesson plan · ${mins} min` : 'What we do today'}</div>${l.routine.map((r, i) => `<p class="rt-row"><b>${r[0] ? r[0] + '′' : i + 1}</b><span>${esc(r[1])}<small>${esc(r[2])}</small></span></p>`).join('')}${mins ? '<p class="sub">The minutes are a guide: every group moves at its own pace.</p>' : ''}</div>`; })() : ''}
      ${l.real ? `<div class="tp-card2"><div class="h" style="color:#248A3D">${ic('Globe')}Real English</div><p class="big">${esc(l.real)}</p><p class="sub">Main idea first, then 3 questions, then talk about it. The exam practice comes after.</p></div>` : ''}
      ${l.activity ? `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('PartyPopper')}Activity</div><p>${esc(l.activity)}</p></div>` : ''}
      ${l.exit ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic('ListChecks')}Exit check · 3 min</div><p>${esc(l.exit)}</p></div>` : ''}
      ${l.grammarTopic || l.grammar ? `<div class="tp-card2"><div class="h" style="color:#5856D6">${ic('Puzzle')}Grammar topic</div><p class="big">${esc(l.grammarTopic || l.grammar)}</p>${l.grammarTopic && l.grammar ? `<p class="ex">${esc(l.grammar)}</p>` : ''}${l.bgiu && l.bgiu.length && !hasPack ? `<p class="sub">${L.id === 'A1' ? "Teacher's reference" : 'Students practice in'}: ${esc(l.gbook || 'Basic Grammar in Use (American)')}, unit${l.bgiu.length > 1 ? 's' : ''} ${l.bgiu.join(', ')}</p>` : ''}${l.grammarExtra ? `<p class="sub">Also: ${esc(l.grammarExtra.book)}, unit${l.grammarExtra.units.length > 1 ? 's' : ''} ${l.grammarExtra.units.join(', ')}</p>` : ''}</div>` : ''}
      ${l.reading ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic('BookOpenCheck')}Reading</div><p>${esc(l.reading)}</p></div>` : ''}
      ${l.words.length || l.revise ? `<div class="tp-card2"><div class="h" style="color:#007AFF">${ic('BookA')}Vocabulary topic</div><p class="big">${l.pool ? esc(l.vocabTopic || '') + ' · word pool of ' + l.words.length + ' (pick 25-30)' : l.words.length ? esc(l.vocabTopic || '') + ' · ' + l.words.length + (l.revise ? ' new' : '') + ' words' : 'Words to revise'}</p>${chips(l.words)}
        ${l.revise ? `<div class="h" style="color:#5C6378;margin-top:8px">${ic('RotateCcw')}Revision words</div>${chips(l.revise)}` : ''}
        ${l.collocations ? `<div class="h" style="color:#248A3D;margin-top:8px">${ic('Link')}Collocations</div>${chips(l.collocations, 'col')}` : ''}
        ${l.reserve && l.reserve.length ? `<div class="h" style="color:#5C6378;margin-top:8px">${ic('Plus')}Reserve words (if they know the 20, or you prefer another word)</div>${chips(l.reserve)}` : ''}
        ${l.phrasal && l.phrasal.length ? `<div class="h" style="color:#FF9500;margin-top:8px">${ic('ArrowUpRight')}Phrasal verbs</div>${chips(l.phrasal, 'phv')}` : ''}${books}</div>` : ''}
      ${l.watch ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic('CirclePlay')}Watch & talk</div><p class="big">${esc(l.watch)}</p>${l.watchAlt ? `<p class="sub">${esc(l.watchAlt)}</p>` : ''}${l.retell ? '' : '<p class="sub">Watch once for the main idea, then again with 3 questions; translate 5 lines; retell in pairs.</p>'}</div>` : ''}
      ${l.review ? `<div class="tp-card2"><div class="h" style="color:#248A3D">${ic('RotateCcw')}Review · 15 min</div><p>${esc(l.review)}</p></div>` : ''}
      ${l.use ? `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('Sparkles')}Use it in real life</div><p>${esc(l.use)}</p></div>` : ''}
      ${l.speaking ? `<div class="tp-card2"><div class="h" style="color:#34C759">${ic('MessageCircle')}Speaking</div><p>${esc(l.speaking)}</p></div>` : ''}
      ${l.retell ? `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('MessageSquareQuote')}Retell</div><p>${esc(l.retell)}</p></div>` : ''}
      ${l.reader ? `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('BookOpen')}Graded reader</div><p>${esc(l.reader)}</p></div>` : ''}
      ${ed.link ? `<a class="tp-media" href="${esc(safeUrl(ed.link))}" target="_blank" rel="noopener"><span class="mi" style="background:#FF3B30">${ic('CirclePlay')}</span><span class="tx"><b>Your link for this lesson</b><span>${esc(ed.link)}</span></span></a>` : ''}
      ${matsBlock(key)}
      ${L.nc && !(l.homework || []).length && !ed.hw ? '' /* 17 Dec: the new teen course has the homework in its short steps */ : `<div class="tp-card2"><div class="h" style="color:#5C6378">${ic('ListChecks')}Homework</div>${[...(l.homework || []), ...(ed.hw ? [ed.hw] : [])].map((h) => `<p class="hw">${ic('Square')}${esc(h)}</p>`).join('') || '<p>None</p>'}</div>`}
      ${l.check ? `<div class="tp-card2 warn">${ic('ClipboardList')}<p><b>Check today:</b> ${esc(l.check)}</p></div>` : ''}
      ${g && (isTaught || isNext) ? `<button class="tp-cta ${isTaught ? 'done' : ''}" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')}${isTaught ? 'Taught ✓ · see attendance' : 'Take attendance'}</button>
        <p class="tp-small">${isTaught ? `${esc(g.name)} is now on the next lesson.` : `When the lesson ends, it counts as taught and ${esc(g.name)} moves to the next one.`}</p>${repeatBlock(g)}`
        : g ? `<p class="tp-small">${esc(g.name)} is on Week ${g.week} · Lesson ${g.les}.</p>${attAlt(g)}` : ''}
    </div>`;
}
// 7 Nov (user): "Take attendance" at the bottom of EVERY group's lesson page (IELTS Turbo had none). When the lesson shown is not the group's current one, a quieter button still opens the register.
const attAlt = (g) => `<button class="tp-cta ghost" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')}Attendance for ${esc(g.name)}</button>`;
function attMain(g, f, word) { // the main block: Take attendance / Taught ✓, the note under it and "stay on this lesson"; used by the IELTS Turbo lesson page
  const t = taughtOn(g, TODAY), c = curLes(g), isTaught = t && t.w === f.w && t.l === f.l, isNext = c.w === f.w && c.l === f.l && !t;
  const nd = !isTaught && isNext ? nextLesDate(g) : null; // 11 Nov: the missed short lesson that rides along (IELTS Turbo)
  return isTaught || isNext ? `${rideBlock(g, isTaught ? iso(TODAY) : nd && iso(nd))}<button class="tp-cta ${isTaught ? 'done' : ''}" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')}${isTaught ? 'Taught ✓ · see attendance' : 'Take attendance'}</button>
    <p class="tp-small">${isTaught ? `${esc(g.name)} is now on the next ${word}.` : `When the lesson ends, it counts as taught and ${esc(g.name)} moves to the next ${word}.`}</p>${repeatBlock(g)}`
    : `<p class="tp-small">${esc(g.name)} is on Week ${c.w} · ${word} ${c.l}.</p>${attAlt(g)}`;
}
/* ===================== Kids: one day of the kids course (Family and Friends) ===================== */
function scKids(f) {
  const L = lv(f.lvl), u = weekOf(f.lvl, f.w), l = u.lessons[f.l - 1], k = l.kd, key = `${L.id}-${u.n}-${l.n}`, ed = S.edits[key] || {};
  const g = f.g && gById(f.g), t = g && taughtOn(g, TODAY), show = T.open['tr-' + key];
  const isTaught = t && t.w === f.w && t.l === f.l, isNext = g && g.week === f.w && g.les === f.l && !t;
  return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><button class="tp-pill" data-sheet="lesson" data-key="${key}">${ic('Pencil')} Edit</button></div>
    <div class="tp-inner" style="${gv(L.id)}">
      <div class="tp-whead">${unitTile(u, f.w - 1, true)}<div><div class="tp-eyebrow">${g ? esc(g.name) + ' · ' : ''}Week ${u.n} · Day ${l.n}${whenOf(g, f.w, f.l) ? ' · ' + whenOf(g, f.w, f.l) : ''}</div><div class="tp-lt" style="font-size:26px">${esc(k.label)}</div></div></div>
      ${ed.notes ? `<div class="tp-card2 note">${ic('StickyNote')}<p>${esc(ed.notes)}</p></div>` : ''}
      <div class="tp-goal2">${ic('Target')}<div>${k.can ? `<small>By the end they can</small>${esc(k.can)}` : `<small>By the end they can say</small>“${esc(k.goal)}”`}</div></div>
      <div class="tp-card2">${k.cb.length ? `<div class="h" style="color:#007AFF">${ic('BookOpen')}Class Book today</div>${chips(k.cb.map(([p, x]) => `p. ${p} · ${x}`))}<div class="h" style="color:#5C6378;margin-top:10px">${ic('ListChecks')}Homework</div>` : `<div class="h" style="color:#5C6378">${ic('ListChecks')}Homework</div>`}<p class="hw">${ic('Square')}${esc(k.wb)}</p>${ed.hw ? `<p class="hw">${ic('Square')}${esc(ed.hw)}</p>` : ''}</div>
      ${k.murphy && k.murphy.length ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic('BookOpen')}Murphy red · Essential Grammar in Use</div>${k.murphy.map((m) => `<div class="mu-row"><b>${m.u ? 'Unit ' + m.u + ' · ' : ''}${esc(m.title)}</b><span>${esc(m.pages)}</span>${m.cls ? `<p><em>In class:</em> ${esc(m.cls)}</p>` : ''}${m.hw ? `<p><em>Homework:</em> ${esc(m.hw)}</p>` : ''}</div>`).join('')}${k.note ? `<p class="sub">${esc(k.note)}</p>` : ''}<p class="sub">American English: skip “have got” and “shall”; say vacation, movie theater, store, Mom.</p></div>` : ''}
      ${packBlock(L, u, l)}
      ${k.rule ? `<div class="tp-card2"><div class="h" style="color:#5856D6">${ic('Puzzle')}The rule · ${esc(k.rule.title)}</div>${k.rule.lines.map((x) => `<p>${esc(x)}</p>`).join('')}<p class="sub"><b>Signal words:</b> ${esc(k.rule.signal)}</p><p class="sub"><b>Russian and English:</b> ${esc(k.rule.ru)}</p><div class="h" style="color:#FF3B30;margin-top:8px">${ic('TriangleAlert')}We often say</div>${k.rule.oops.map((x) => `<p><s>${esc(x.split(' → ')[0])}</s> → <b>${esc(x.split(' → ')[1] || '')}</b></p>`).join('')}</div>` : ''}
      ${k.big && k.big.length ? `<button class="tp-cta" data-push="big" data-lvl="${L.id}" data-w="${u.n}" data-l="${l.n}">${ic('Play')} Big screen · ${k.big.length} slides</button>` : ''}
      ${k.rwords && k.rwords.length ? `<div class="tp-card2"><div class="h" style="color:#007AFF">${ic('BookA')}${L.id === 'RU' ? 'New words today' : 'Reading words'}</div>${chips(k.rwords)}${k.retell && k.retell.length ? `<div class="h" style="color:#248A3D;margin-top:10px">${ic('MessageCircle')}${L.id === 'RU' ? 'Say today' : 'Retell with'}</div>${chips(k.retell)}` : ''}</div>` : ''}
      ${(k.story || []).map((st) => `<div class="tp-card2 story"><div class="h" style="color:#AF52DE">${ic('BookOpen')}Story · ${esc(st.title)}</div><img class="st-pic" src="media/k/${st.pic}.jpg" alt="">${st.paras.map((p) => `<p class="st-p">${esc(p)}</p>`).join('')}<div class="h" style="color:#007AFF;margin-top:10px">${ic('BookA')}New words</div>${st.words.map((w) => `<p class="rt-row"><b>${esc(w[0])}</b><span>${esc(w[2])}<small>${esc(w[1] ? '[' + w[1] + '] ' : '')}${esc(w[3])}</small></span></p>`).join('')}${st.phrases.length ? `<div class="h" style="color:#248A3D;margin-top:10px">${ic('Link')}Useful phrases</div>${st.phrases.map((p) => `<p><b>${esc(p[0])}</b> — ${esc(p[1])}</p>`).join('')}` : ''}<div class="h" style="color:#FF9500;margin-top:10px">${ic('MessageCircle')}Retell with</div>${chips(st.retell)}</div>`).join('')}
      <div class="tp-card2"><div class="h" style="color:#5856D6">${ic('ListChecks')}What we do today</div>${k.steps.map((s, i) => `<p class="rt-row"><b>${i + 1}</b><span>${esc(s)}</span></p>`).join('')}</div>
      ${k.copy.length ? `<div class="tp-card2"><div class="h" style="color:#248A3D">${ic('PenLine')}Copybook words</div>${chips(k.copy)}</div>` : ''}
      ${k.us.length ? `<div class="tp-card2"><div class="h" style="color:#FF9500">${ic('Globe')}The book says → we say</div>${k.us.map(([a, b]) => `<p><s>${esc(a)}</s> → <b>${esc(b)}</b></p>`).join('')}</div>` : ''}
      ${k.tr.length ? `<div class="tp-card2"><div class="h" style="color:#FF3B30">${ic('MessageCircle')}Translation check</div>${[...k.tr, ...k.ch].map(([ru, en], i) => `<p class="rt-row"><b>${i + 1}</b><span>${i >= k.tr.length ? '★ ' : ''}${esc(ru)}${show ? `<small>${esc(en)}</small>` : ''}</span></p>`).join('')}<button class="tp-pill" data-kshow="${key}">${show ? 'Hide answers' : 'Show answers'}</button></div>` : ''}
      ${matsBlock(key)}
      ${g && (isTaught || isNext) ? `<button class="tp-cta ${isTaught ? 'done' : ''}" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')}${isTaught ? 'Taught ✓ · see attendance' : 'Take attendance'}</button>
        <p class="tp-small">${isTaught ? `${esc(g.name)} is now on the next day.` : `When the lesson ends, it counts as taught and ${esc(g.name)} moves to the next day.`}</p>${repeatBlock(g)}`
        : g ? `<p class="tp-small">${esc(g.name)} is on Week ${g.week} · Day ${g.les}.</p>${attAlt(g)}` : ''}
    </div>`;
}
/* ===================== Big screen: grammar games for the TV (one slide at a time) ===================== */
function bigKey(f) { return `${f.lvl}-${f.w}-${f.l}`; }
function scBig(f) {
  const L = lv(f.lvl), u = weekOf(f.lvl, f.w), l = u.lessons[f.l - 1], k = l.kd, S = k.big || [], key = bigKey(f);
  const st = T.big[key] || (T.big[key] = { i: 0, sel: -1, shown: false });
  const n = S.length; st.n = n; st.i = Math.max(0, Math.min(st.i, n - 1));
  if (!n) return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><span></span></div><div class="tp-inner"><div class="tp-empty2">${ic('Info')}<b>No slides for this lesson</b></div></div>`; // T22: no broken bar
  const s = S[st.i] || [], pick = st.sel >= 0;
  const show = (ans, big) => (st.shown ? `<div class="bg-a${big ? ' big' : ''}">${esc(ans)}</div>` : `<button class="bg-show" data-bgshow="${key}">Show the answer</button>`);
  let body = '';
  if (s[0] === 'c') body = `<div class="bg-q">${esc(s[1])}</div><div class="bg-opts">${s[2].map((o, j) => `<button class="bg-opt${pick && j === s[3] ? ' ok' : pick && st.sel === j ? ' no' : ''}" data-bgpick="${key}|${j}">${esc(o)}</button>`).join('')}</div>${pick ? `<div class="bg-a ${st.sel === s[3] ? '' : 'bad'}">${st.sel === s[3] ? 'Yes! ' : 'Not this one. '}${esc(s[4])}</div>` : ''}`;
  else if (s[0] === 'r') body = `<div class="bg-q">${esc(s[1])}</div>${show(s[2], true)}`;
  else if (s[0] === 'p') body = `<img class="bg-img" src="media/k/${s[1]}.jpg" alt=""><div class="bg-q">${esc(s[2])}</div>${show(s[3], true)}`;
  else if (s[0] === 'v') body = `<div class="bg-two"><img src="media/k/${s[1]}.jpg" alt=""><img src="media/k/${s[2]}.jpg" alt=""></div><div class="bg-q">Compare them: <b>${esc(s[3])}</b></div>${show(s[4], true)}`;
  return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><span class="bg-count">${st.i + 1} / ${n}</span></div>
    <div class="tp-inner bg-wrap" style="${gv(L.id)}"><div class="bg-bar"><span style="width:${Math.round(((st.i + 1) / n) * 100)}%"></span></div><div class="bg-card">${body}</div>
      <div class="bg-nav"><button data-bgnav="${key}|-1" ${st.i === 0 ? 'disabled' : ''}>${ic('ChevronLeft')} Back</button><button class="next" data-bgnav="${key}|1" ${st.i >= n - 1 ? 'disabled' : ''}>Next ${ic('ChevronRight')}</button></div></div>`;
}
function bigMove(key, dl) { const st = T.big[key]; if (!st) return; const i = Math.max(0, Math.min(st.n - 1, st.i + dl)); if (i === st.i) return; st.i = i; st.sel = -1; st.shown = false; draw(); }
function scOwn(f) {
  const g = gById(f.g); if (!g) return scGone();
  const key = 'own-' + g.id, ed = S.edits[key] || {}, done = (S.ownDone[g.id] || {})[iso(TODAY)], n = Object.keys(S.ownDone[g.id] || {}).length;
  return `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><button class="tp-pill" data-sheet="lesson" data-key="${key}">${ic('Pencil')} Edit</button></div>
    <div class="tp-inner" style="${gv('own')}">
      <div class="tp-whead">${groupTile(g)}<div><div class="tp-eyebrow">${esc(g.book || 'Own book')} · ${esc(timesText(g))}</div><div class="tp-lt" style="font-size:26px">${esc(g.name)}</div></div></div>
      <div class="tp-card2 note">${ic('StickyNote')}<p>${ed.notes ? esc(ed.notes) : 'Own program: this group has its own book. Tap Edit to write your plan.'}</p></div>
      ${ed.hw ? `<div class="tp-card2"><div class="h" style="color:#5C6378">${ic('ListChecks')}Homework</div><p class="hw">${ic('Square')}${esc(ed.hw)}</p></div>` : ''}
      ${matsBlock(key)}
      <p class="tp-small">${n} lesson${n === 1 ? '' : 's'} taught so far</p>
      <button class="tp-cta ${done ? 'done' : ''}" data-push="register" data-g="${g.id}">${ic('ClipboardCheck')}${done ? 'Taught ✓ · see attendance' : 'Take attendance'}</button>
      <p class="tp-small">When the lesson ends, the day counts as taught.</p>
    </div>`;
}
// Your own files for one lesson (worksheets, pictures, slides, recordings): kept on this phone, listed in S.mats[key]
const matIc = (t) => (/^image\//.test(t) ? ['Palette', '#5856D6'] : /pdf/.test(t) ? ['BookOpen', '#FF3B30'] : /^audio\//.test(t) ? ['Headphones', '#248A3D'] : /^video\//.test(t) ? ['CirclePlay', '#FF3B30'] : ['FileDown', '#007AFF']);
const matsBlock = (key) => {
  const xs = S.mats[key] || [];
  return `${xs.length ? `<div class="tp-card2 tp-mats"><div class="h" style="color:#007AFF">${ic('FileUp')}My files</div>${xs.map((a) => { const [i, c] = matIc(a.type || ''); return `<div class="tp-media"><button class="mi" style="background:${c}" data-openmat="${a.id}" aria-label="Open ${esc(a.name)}">${ic(i)}</button><button class="tx" data-openmat="${a.id}"><b>${esc(a.name)}</b><span>${fmtSize(a.size || 0)}</span></button><button class="tp-iconbtn" data-rmmat="${a.id}" data-key="${key}" aria-label="Remove ${esc(a.name)}">${ic('X')}</button></div>`; }).join('')}` : ''}
    <label class="tp-dashed filepick${xs.length ? ' in' : ''}">${ic('Plus')} ${xs.length ? 'Add another file' : 'Add my own file'}<input type="file" multiple data-pickmat="${key}" hidden></label>${xs.length ? '</div>' : ''}`;
};
const scGone = () => `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button></div><div class="tp-inner"><div class="tp-empty2">${ic('Info')}<b>This group was removed</b></div></div>`;
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^[a-z]+:/i, ''));

/* ===================== Attendance: ONE list (12 Nov 2026) =====================
   The group page had two lists of the same students (the switches, then the table). Now there is one table: the names have
   their own column that never moves, the lesson days scroll beside it. A tap on a square marks here / absent and saves at once.
   There is no Save button: the first tap on a day takes that day's register (everyone here, the tapped student absent),
   or "Everyone is here" takes it with nobody absent. */
const regCount = (g, d) => { const r = rec(g, d); return g.students.filter((s) => r.get(s.id) !== 'absent').length; };
const regStatus = (g, d) => (canceledOn(g, iso(d)) ? 'canceled' : rec(g, d).saved ? `saved ✓ · ${regCount(g, d)} of ${g.students.length} here` : lessonOpen(g, d) ? 'not taken yet' : 'coming up · ' + timeOn(g, d));
function takeRegister(g, k) { // what the Save button did: everyone not marked is here, the day counts as taken, the plan moves when the lesson has ended
  const dt = fromIso(k), r = rec(g, dt, true);
  g.students.forEach((s) => { if (!(s.id in r.att)) r.att[s.id] = 'here'; if (!(s.id in r.hw)) r.hw[s.id] = true; });
  (S.saved[g.id] = S.saved[g.id] || {})[k] = true; if (lessonEnded(g, dt)) autoTaught(g, k); else (S.pend[g.id] = S.pend[g.id] || {})[k] = true; save(); // still going: it counts as taught when it ends
  const late = planned(g.lvl) && !(S.taught[g.id] || {})[k] && !repOn(g, dt) && lessonEnded(g, dt) && Math.round((TODAY - dt) / 864e5) > 7; // T14
  draw(); return toast(`Saved: ${regCount(g, dt)} of ${g.students.length} here${late ? '. More than a week late, so the plan did not move: tap "Move the plan" to move it.' : lessonEnded(g, dt) ? '' : '. Counts as taught when the lesson ends.'}`);
}
function nextLessonText(g) { const n = lessonDay(g, TODAY, 1); return n ? ` · next ${DAYS[wd(n)]} ${n.getDate()} ${MONTHS[n.getMonth()].slice(0, 3)}` : ''; }
function pgAtt() {
  const head = `<div class="tp-hdr"><div><div class="tp-eyebrow">${DAYS_LONG[wd(TODAY)]} ${TODAY.getDate()} ${MONTHS[TODAY.getMonth()]}</div><div class="tp-lt">Attendance</div></div><div class="hdr-btns">${lightsHtml('tabs')}${S.groups.length ? `<button class="tp-roundbtn" data-sheet="group" aria-label="New group">${ic('Plus')}</button>` : ''}</div></div>`;
  if (!S.groups.length) return `${head}<div class="tp-empty2">${ic('ClipboardCheck')}<b>No groups yet</b><span>Add a group on Home; its register appears here on its lesson days.</span></div>`;
  // the week strip: this week, Monday to Sunday; the glass circle slides to the chosen day
  const mon = addDays(TODAY, -wd(TODAY)), days = [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(mon, i));
  T.attDay = iso(TODAY); // 1 Nov: Attendance is only about taking the register; today's lessons are on Home
  const D = fromIso(T.attDay), k = T.attDay, isToday = k === iso(TODAY);
  const strip = '';
  const list = S.groups.filter((g) => hasLesson(g, D) || kept(g, D)).sort((a, b) => startMin(a, D) - startMin(b, D)), others = S.groups.filter((g) => !list.includes(g));
  const stu = (n) => `${n} student${n === 1 ? '' : 's'}`;
  const next = list.find((g) => !rec(g, D).saved);
  const hero = next ? `<div class="hn-next at-hero"><div class="hn-top"><span class="hn-tag">${isToday ? 'Next to mark' : D < TODAY ? 'Not marked yet' : 'Coming up'}</span><span class="hn-when">${lessonOpen(next, D) ? 'open now' : 'opens ' + (isToday ? '' : DAYS[wd(D)] + ' ') + esc(timeOn(next, D))}</span></div>
      <b class="hn-name">${esc(next.name)}</b><span class="hn-sub">${esc(LVNAME(next.lvl))} · ${esc(timeOn(next, D))} · ${stu(next.students.length)}</span>
      <div class="hn-btns"><button data-push="register" data-g="${next.id}" data-date="${k}">${ic('ClipboardCheck')}Mark now</button><button ${openLessonAttr(next)}>${ic('BookOpen')}Open lesson</button></div></div>`
    : list.length ? doneCard(list, D) : '';
  const pill = (g) => { const r = rec(g, D), n = g.students.length; if (r.saved) return `<span class="at-pill ok">${g.students.filter((s) => r.get(s.id) !== 'absent').length} of ${n} came</span>`; return lessonOpen(g, D) ? '<span class="at-pill wait">Not marked</span>' : `<span class="at-pill gray">opens ${esc(timeOn(g, D))}</span>`; };
  // this month, every group: how many came, how many registers were taken
  const ym = iso(TODAY).slice(0, 7); let here = 0, total = 0, taken = 0;
  S.groups.forEach((g) => savedDates(g).filter((x) => x.startsWith(ym)).forEach((x) => { taken++; const r = rec(g, fromIso(x)); g.students.forEach((s) => { if (!wasIn(s, x, r)) return; total++; if (r.get(s.id) !== 'absent') here++; }); }));
  const pc = total ? Math.round((here / total) * 100) : null;
  const minis = `<div class="at-two"><div class="at-mini"><span class="h">${MONTHS[TODAY.getMonth()]}</span><b>${pc === null ? '–' : pc}<small>${pc === null ? '' : '%'}</small></b><span class="s">came to lessons</span><span class="ho-bar"><i style="--w:${pc || 0}%"></i></span></div>
    <div class="at-mini"><span class="h">Taken</span><b>${taken}<small> register${taken === 1 ? '' : 's'}</small></b><span class="s">this month, all groups</span></div></div>`;
  // 1 Nov: Attendance is only for taking the register: Today's groups, then the other groups.
  const row = (g, later) => `<button class="tp-lrow at-other" style="--c:${hc(g)}" data-push="register" data-g="${g.id}"${later ? '' : ` data-date="${iso(TODAY)}"`}><span class="at-dot"></span><span class="tx"><b>${esc(g.name)} · ${esc(LVNAME(g.lvl))}</b><span>${esc(timesText(g))}${later ? nextLessonText(g) : ''}</span></span><span class="tp-chev">${ic('ChevronRight')}</span></button>`;
  return `${head}${list.length ? `<div class="tp-sec"><h4>Today</h4><span>${list.length} group${list.length === 1 ? '' : 's'}</span></div><div class="at-list">${list.map((g) => row(g, false)).join('')}</div>` : ''}
    ${others.length ? `<div class="tp-sec"><h4>${list.length ? 'Other groups' : 'Groups'}</h4><span>${others.length}</span></div><div class="at-list">${others.map((g) => row(g, true)).join('')}</div>` : ''}`;
}
const GSYM = { here: '✓', late: 'L', absent: '✕' };
function tableDates(g, cur) { // the last lessons taken, then the lessons still to come (today included), and the day being looked at
  const past = savedDates(g).filter((k) => k < iso(TODAY)).slice(-3), now = [];
  for (let i = 0; i < 60 && now.length < 5; i++) { const d = addDays(TODAY, i); if (hasLesson(g, d) || (i === 0 && kept(g, d))) now.push(iso(d)); }
  return [...new Set([...past, ...now, ...(cur ? [cur] : [])])].sort();
}
const gridPct = (g, ds, sid) => { let n = 0, h = 0; ds.forEach((k) => { const r = rec(g, fromIso(k)); if (!(sid in r.att)) return; n++; if (r.get(sid) !== 'absent') h++; }); return n ? Math.round((h / n) * 100) : null; };
function histGrid(g, cur) { // names down (their own fixed block), lesson dates across (the only part that scrolls); tap a square to change it
  const ds = tableDates(g, cur);
  if (!ds.length) return '';
  if (!g.students.length) return `<div class="tp-empty2">${ic('UserPlus')}<b>No students yet</b><span>Add them below or in Edit group.</span></div>`;
  const fee = hasFee(g), ym = payState().ym; // 30 Oct (user): who paid is a column of this table, not a second long list
  const open = ds.map((k) => (lessonOpen(g, fromIso(k)) ? 1 : 0)).join('');
  const paidCell = (s) => { const L = ledger(g, s, ym), st = L.st, ok = st !== 'unpaid' && st !== 'part';
    return `<button class="rt-m ${ok ? 'ok' : st === 'part' ? 'part' : 'no'}" data-sheet="${ok ? 'stu' : 'payrec'}" data-g="${g.id}" data-sid="${s.id}" aria-label="${esc(s.name)}: ${PST[st][0]} for ${SHORT(ym)}">${ok ? '✓' : st === 'part' ? '½' : '✕'}</button>`; };
  const cell = (s, k) => { const r = rec(g, fromIso(k)), o = lessonOpen(g, fromIso(k)), c = k === cur ? ' cur' : '';
    if (!(s.id in r.att)) return `<button class="gc na${o ? '' : ' soon'}${c}" data-gcell="${s.id}" data-gdate="${k}" aria-label="${esc(s.name)} ${k}"></button>`;
    const a = r.get(s.id); return `<button class="gc ${a}${a !== 'absent' && !r.hwOf(s.id) ? ' nohw' : ''}${c}" data-gcell="${s.id}" data-gdate="${k}" aria-label="${esc(s.name)} ${k} ${a}">${GSYM[a]}</button>`; };
  const left = `<div class="rt-fix${fee ? ' fee' : ''}"><span class="rt-h"></span>${fee ? `<span class="rt-h"><small>Paid</small><small>${SHORT(ym)}</small></span>` : ''}
    ${g.students.map((s, si) => { const pc = gridPct(g, ds, s.id); return `<button class="rt-n" data-sheet="stu" data-g="${g.id}" data-sid="${s.id}" title="${esc(s.name)}"><i>${si + 1}</i><span><b>${esc(s.name)}</b><small data-gpct="${s.id}">${pc === null ? '' : pc + '%'}</small></span></button>${fee ? paidCell(s) : ''}`; }).join('')}</div>`;
  const right = `<div class="rt-scroll" data-gtwrap data-cur="${cur}"><div class="rt-days" style="--n:${ds.length}">
    ${ds.map((k) => { const d = fromIso(k); return `<button class="rt-h rt-d${k === iso(TODAY) ? ' today' : ''}${k === cur ? ' cur' : ''}" data-lessonday="${k}"><small>${DAYS[wd(d)]}</small><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0, 3)}</small></button>`; }).join('')}
    ${g.students.map((s) => ds.map((k) => cell(s, k)).join('')).join('')}</div></div>`;
  return `<div class="tp-card2 rt-card"><div class="h">${ic('Table2')}Attendance · ${g.students.length} student${g.students.length === 1 ? '' : 's'}</div>
    <div class="rt" data-g="${g.id}" data-lock="${g.id}" data-dates="${ds.join(',')}" data-open="${open}">${left}${right}</div>
    <p class="sub">Tap a square: ✓ here, ✕ absent. It saves by itself.${fee ? ` Paid: tap ✕ to mark a payment.` : ''} Tap a name to open the student, a date to open that lesson. A lesson that hasn't started yet stays closed.</p></div>`;
}
function scRegister(f) {
  const g = gById(f.g); if (!g) return scGone();
  // 10 Nov (audit T6): drawing never deletes or saves. Unsaved ticks on a day that is no longer a lesson day stay where they are
  // (kept() already hides them), so they come back if the day becomes a lesson day again.
  if (f.date && !hasLesson(g, fromIso(f.date)) && !(S.saved[g.id] || {})[f.date] && !canceledOn(g, f.date)) f.date = null; // never open on a day without a lesson (a canceled one stays, for its Undo)
  if (!f.date) { const d = lastLesson(g); f.date = d ? iso(d) : null; }
  const bar = `<div class="tp-pushbar"><button class="tp-back" data-pop>${ic('ChevronLeft')} Back</button><button class="tp-pill" data-sheet="group" data-g="${g.id}">${ic('Pencil')} Edit group</button></div>`;
  const head = `<div><div class="tp-eyebrow">${esc(timesText(g))}</div><div class="tp-lt" style="font-size:28px">${groupLabel(g)}</div></div>`;
  const add = `<div class="tp-addrow"><input id="tp-newstu" placeholder="Add a student" aria-label="New student's name" autocomplete="off"><button data-addstu="${g.id}" aria-label="Add student">${ic('UserPlus')}</button></div>`;
  if (!f.date) return `${bar}<div class="tp-inner" style="${gvg(g)}">${head}<div class="tp-empty2">${ic('CalendarDays')}<b>No lessons yet</b><span>First lesson: ${nextDayLabel(g)}.</span></div>${add}</div>`;
  const d = fromIso(f.date), prev = lessonDay(g, d, -1), nxt = lessonDay(g, d, 1), cx = canceledOn(g, f.date);
  return `${bar}<div class="tp-inner" style="${gvg(g)}">${head}
    <div class="rg-nav"><button class="tp-iconbtn" ${prev ? `data-lessonday="${iso(prev)}"` : 'disabled'} aria-label="Previous lesson">${ic('ChevronLeft')}</button>
      <div><b>${dayName(d)}</b><span data-regst>${esc(regStatus(g, d))}</span></div>
      <button class="tp-iconbtn" ${nxt ? `data-lessonday="${iso(nxt)}"` : 'disabled'} aria-label="Next lesson">${ic('ChevronRight')}</button></div>
    ${cx ? `<div class="tp-card2 warn">${ic('CalendarX2')}<p><b>No lesson on this day.</b> Nothing moves on: the same topic comes next lesson, and every date after it is one lesson day later.</p></div>`
      : `${hasLesson(g, d) ? '' : `<div class="tp-card2 warn">${ic('CalendarX2')}<p><b>${DAYS_LONG[wd(d)]} is not a lesson day for this group.</b> Lessons are on ${g.days.map((x) => DAYS[x]).join(', ') || 'no days'}.</p><button class="tp-pill" data-rmreg="${iso(d)}" data-g="${g.id}">${ic('Trash2')} Remove this register</button></div>`}${rideBlock(g, f.date)}${g.students.length && hasLesson(g, d) && lessonOpen(g, d) && !rec(g, d).saved ? `<button class="tp-cta rt-all" data-saveday="${g.id}" data-date="${f.date}">${ic('Check')}Everyone is here</button>` : ''}`}
    ${histGrid(g, f.date)}${cx ? '' : lateNote(g, f.date)}${calRows(g, f.date)}${f.date === iso(TODAY) && !cx ? repeatBlock(g) : ''}${add}</div>`;
}
// 11 Nov (user): a group can cancel ONE lesson or add one on another day (S.cal, the same record as individual students)
const canceledOn = (g, k) => !!k && (((S.cal || {})[g.id] || {}).st || {})[k] === 'cancel';
function calRows(g, k) {
  const held = (S.saved[g.id] || {})[k] || (S.taught[g.id] || {})[k] || repOn(g, fromIso(k)), cx = canceledOn(g, k);
  const row = (data, icon, b, sub) => `<button class="tp-lrow" ${data}>${ic(icon)}<span class="tx"><b>${b}</b><span>${sub}</span></span></button>`;
  return `<div class="tp-list">${cx ? row(`data-gcancel="${g.id}|${k}|undo"`, 'RotateCcw', 'Canceled · Undo', 'The lesson is back on this day')
    : !held && hasLesson(g, fromIso(k)) ? row(`data-gcancel="${g.id}|${k}"`, 'CalendarX2', 'No lesson on this day', 'The plan waits; the next dates move') : ''}
    ${row(`data-sheet="soloadd" data-g="${g.id}"`, 'CalendarDays', 'Add a lesson on another day', 'One extra lesson; the usual days stay')}</div>`;
}
// 10 Nov (audit T14): a register saved more than a week late does not move the plan; say so and offer to move it
const lateNote = (g, k) => (planned(g.lvl) && (S.saved[g.id] || {})[k] && !(S.taught[g.id] || {})[k] && !repOn(g, fromIso(k)) && !((S.pend[g.id] || {})[k]) && Math.round((TODAY - fromIso(k)) / 864e5) > 7 && !Object.keys(S.taught[g.id] || {}).some((x) => x > k) /* not when a later lesson was taught */
  ? `<div class="tp-card2 warn">${ic('Info')}<p><b>The plan did not move.</b> This register was saved more than a week after the lesson, so ${esc(g.name)} is still on Week ${g.week} · ${dayWord(g.lvl)} ${g.les}.</p><button class="tp-pill" data-moveplan="${g.id}|${k}">Move the plan</button></div>` : '');

/* ===================== Books: your PDFs, audio and links per level ===================== */
function bookMeta(f) {
  const n = f.replace(/\.pdf$/i, ''); let m;
  if (/Essential Grammar in Use/.test(n)) return { pub: 'CAMBRIDGE', t: 'Essential Grammar in Use', mk: 'G', sub: 'Murphy · red', c: ['#FF3B30', '#D70015'] };
  if (/English Grammar in Use/.test(n)) return { pub: 'CAMBRIDGE', t: 'English Grammar in Use', mk: 'G', sub: 'Murphy · blue', c: ['#007AFF', '#0040DD'] };
  if (/Advanced Grammar in Use/.test(n)) return { pub: 'CAMBRIDGE', t: 'Advanced Grammar in Use', mk: 'G+', sub: '3rd ed', c: ['#34C759', '#248A3D'] };
  if (/Advanced Grammar for Speaking/.test(n)) return { pub: 'IELTS', t: 'Grammar for Speaking', mk: '“ ”', sub: 'advanced', c: ['#FF9500', '#C93400'] };
  if (/Vocabulary in Use Elementary/.test(n)) return { pub: 'CAMBRIDGE', t: 'Vocabulary in Use', mk: 'Aa', sub: 'Elementary', c: ['#FF2D55', '#D30F45'] };
  if (/Pre-Int/.test(n)) return { pub: 'CAMBRIDGE', t: 'Vocabulary in Use', mk: 'Aa', sub: 'Pre-Int & Int', c: ['#00C7BE', '#0C817B'] };
  if (/Upper-Int/.test(n)) return { pub: 'CAMBRIDGE', t: 'Vocabulary in Use', mk: 'Aa', sub: 'Upper-Int', c: ['#32ADE6', '#0071A4'] };
  if (/Vocabulary in Use Advanced/.test(n)) return { pub: 'CAMBRIDGE', t: 'Vocabulary in Use', mk: 'Aa', sub: 'Advanced', c: ['#5856D6', '#5856D6'] };
  if ((m = n.match(/4000 Essential English Words (\d)/))) return { pub: 'COMPASS', t: '4000 Essential English Words', mk: m[1], sub: 'Paul Nation', c: [['#34C759', '#248A3D'], ['#FF9500', '#C93400'], ['#007AFF', '#0040DD'], ['#FF2D55', '#D30F45'], ['#00C7BE', '#0C817B']][+m[1] - 1] };
  if ((m = n.match(/Cambridge IELTS (\d+)/))) return { pub: 'CAMBRIDGE', t: 'IELTS Academic', mk: m[1], sub: '4 tests', c: ['#334155', '#0F172A'], acc: '#FF3B30' };
  if (/IELTS Trainer/.test(n)) return { pub: 'CAMBRIDGE', t: 'IELTS Trainer 2', mk: '6', sub: 'practice tests', c: ['#007AFF', '#3634A3'] };
  if (/Official Cambridge Guide/.test(n)) return { pub: 'CAMBRIDGE', t: 'Official Guide to IELTS', mk: '✓', sub: 'all skills', c: ['#5856D6', '#3634A3'] };
  if (/Basic IELTS Listening/.test(n)) return { pub: 'IELTS', t: 'Basic IELTS Listening', mk: '♪', sub: 'listening', c: ['#30B0C7', '#0071A4'] };
  if (/collocations/i.test(n)) return { pub: 'IELTS', t: '1000 Collocations', mk: '1000', sub: 'collocations', c: ['#FF9500', '#B25000'] };
  if (/Stories for Reproduction/.test(n)) return { pub: 'OXFORD', t: 'Stories for Reproduction', mk: '1', sub: 'elementary', c: ['#32ADE6', '#0071A4'] };
  return { pub: 'BOOK', t: n, mk: '', sub: '', c: ['#64748B', '#334155'] };
}
const bookCover = (f) => { const b = bookMeta(f); return `<div class="bk" style="--c1:${b.c[0]};--c2:${b.c[1]}${b.acc ? ';--acc:' + b.acc : ''}"><span class="pub">${esc(b.pub)}</span><span class="ttl">${esc(b.t)}</span><span class="mk">${esc(b.mk)}</span><span class="sub">${esc(b.sub)}</span></div>`; };
const LINKS = { A1: [], A2: [["VOA Let's Learn English", 'https://learningenglish.voanews.com', 'video course for learners'], ['Easy Stories in English', 'https://easystoriesinenglish.com', 'stories + scripts']],
  B1: [["VOA Let's Learn English", 'https://learningenglish.voanews.com', 'video course for learners'], ['Fable Cottage', 'https://www.thefablecottage.com', 'stories with audio'], ['LearnEnglish Teens', 'https://learnenglishteens.britishcouncil.org', 'videos with tasks']],
  'B1+': [['BBC Learning English', 'https://www.bbc.co.uk/learningenglish', 'videos and 6 Minute English'], ['LearnEnglish Teens', 'https://learnenglishteens.britishcouncil.org', 'videos with tasks'], ['Fable Cottage', 'https://www.thefablecottage.com', 'stories with audio'], ['Easy Stories in English', 'https://easystoriesinenglish.com', 'stories + scripts']],
  B2: [['TED-Ed', 'https://ed.ted.com', 'short animated lessons'], ['BBC 6 Minute English', 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english', 'short talks on one topic'], ['Breaking News English', 'https://breakingnewsenglish.com', 'news at 7 levels']],
  I1: [['TED Talks', 'https://www.ted.com/talks', 'talks with transcripts']], I2: [['TED Talks', 'https://www.ted.com/talks', 'talks with transcripts']] };
const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(b > 1e7 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
function pgBooks() {
  const L = C.levels[T.bookLvl], files = C.bookFiles[T.bookLvl] || [], links = [...(LINKS[L.id] || []).map((a) => ({ name: a[0], url: a[1], note: a[2] })), ...(S.links[L.id] || [])], audio = S.audio[L.id] || [];
  const levelChips = C.levels.map((l, i) => `<button class="${i === T.bookLvl ? 'on' : ''}" style="${gv(l.id)}" data-booklvl="${i}">${esc(LVNAME(l.id))}</button>`).join('');
  const seg = [['books', 'Books', files.length, 'Library'], ['audio', 'Audio', audio.length, 'Headphones'], ['video', 'Videos', links.length, 'CirclePlay']];
  let body;
  let last = ''; try { last = localStorage.getItem('teacher-lastbook') || ''; } catch (e) { /* none */ }
  const cont = T.bookSeg === 'books' && last && S.files[last] && files.some((f) => f[0] === last) ? `<div class="hn-next bk-hero"><div class="hn-top"><span class="hn-tag">Continue</span><span class="hn-when">${esc(LVNAME(L.id))}</span></div><b class="hn-name">${esc(bookMeta(last).t)}</b><span class="hn-sub">${esc(bookMeta(last).sub)} · the book you opened last</span><div class="hn-btns"><button data-openbook="${esc(last)}">${ic('BookOpen')}Open</button></div></div>` : '';
  if (T.bookSeg === 'books') body = cont + `<div class="tp-shelf">${files.map((f) => { const have = S.files[f[0]];
      return `<button class="tp-book" data-book="${esc(f[0])}">${bookCover(f[0])}<span>${esc(bookMeta(f[0]).t)}</span><small>${esc(bookMeta(f[0]).sub)}${have ? ' · on this phone' : ' · tap to add'}</small></button>`; }).join('')}</div>
    <p class="tp-small">Add each PDF from your phone once (from Telegram, Drive or Downloads); it then opens from here, even offline.</p>`;
  else if (T.bookSeg === 'audio') body = (L.id === 'A1' ? `<div class="tp-note2">Beginners don't use recordings.</div>` : '') + audio.map((a) => `<div class="tp-media"><button class="mi play" style="background:#248A3D" data-play="${a.id}" aria-label="Play ${esc(a.name)}">${ic(playing === a.id ? 'Pause' : 'Play')}</button><span class="tx"><b>${esc(a.name)}</b><span>${fmtSize(a.size || 0)}</span></span><button class="tp-iconbtn" data-rmaudio="${a.id}" aria-label="Remove ${esc(a.name)}">${ic('X')}</button></div>`).join('') + `<button class="tp-dashed" data-sheet="media" data-kind="audio">${ic('Plus')} Add audio</button>`;
  else body = (L.id === 'A1' ? `<div class="tp-note2">Beginners don't use recordings. Videos start at Elementary.</div>` : '') + links.map((a, i) => `<div class="tp-media"><a class="mi" style="background:#FF3B30" href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener">${ic('CirclePlay')}</a><a class="tx" href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener"><b>${esc(a.name)}</b><span>${esc(a.note || a.url)}</span></a>${a.id ? `<button class="tp-iconbtn" data-rmlink="${a.id}" aria-label="Remove ${esc(a.name)}">${ic('X')}</button>` : `<span class="tp-chev">${ic('ExternalLink')}</span>`}</div>`).join('') + `<button class="tp-dashed" data-sheet="media" data-kind="video">${ic('Plus')} Add a link</button>`;
  return `<div class="tp-hdr"><div><div class="tp-eyebrow">Your files and links</div><div class="tp-lt">Books</div></div><div class="hdr-btns">${lightsHtml('tabs')}</div></div>
    <div class="tp-segs" data-noswipe>${levelChips}</div>
    <div class="tp-seg2 slide" data-noswipe style="--n:${seg.length}"><span class="seg-thumb" style="--i:${seg.findIndex((k) => k[0] === T.bookSeg)}"></span>${seg.map((k) => `<button class="${T.bookSeg === k[0] ? 'on' : ''}" data-bookseg="${k[0]}">${ic(k[3])} ${k[1]} <em>${k[2]}</em></button>`).join('')}</div><div class="bk-body" data-lvpane>${body}</div>`; // one block below the switch, so the switch itself is kept
}

/* ===================== sheets ===================== */
function sheetGroup(s) {
  const g = s.g ? gById(s.g) : null;
  const pl = g && S.pay.plan[g.id];
  if (!s.form) s.form = g ? { name: g.name, lvl: g.lvl, book: g.book || '', days: [...g.days], time: g.time, times: { ...(g.times || {}) }, len: g.len || 80, len0: g.len || 80, color: g.color || '', week: g.week, les: g.les, students: g.students.map((x) => ({ ...x })), solo: !!g.solo, feeKind: pl ? pl.kind : 'group', fee: pl ? (pl.kind === 'single' ? pl.rate : pl.fee) : '', step: 1 }
    : { name: '', lvl: 'A2', book: '', days: [0, 2, 4], time: '15:00', times: {}, len: 80, color: '', week: 1, les: 1, students: [], feeKind: s.kind === 'solo' ? 'single' : 'group', fee: '', step: 1, ...(s.kind === 'solo' ? { solo: true } : {}) }; // 4 Dec: 'One-to-one student' opens as Individual
  const F = s.form, L = F.lvl !== 'own' ? lv(F.lvl) : null, step = F.step || 1, fresh = !g; // 1 Nov: a new group is two short pages (the group, then the people and money)
  const head = `<div class="tp-sh-h">${fresh && step === 2 ? '<button class="tp-back" data-f-step="1">Back</button>' : '<button class="tp-back" data-closesheet>Cancel</button>'}<b>${g ? 'Edit group' : 'New group'}</b>${fresh && step === 1 ? '<button class="tp-back strong" data-f-step="2">Next</button>' : '<button class="tp-back strong" data-savegroup>Save</button>'}</div>
    <div class="tp-chips2 f-steps"><button class="${step === 1 ? 'on' : ''}" data-f-step="1"><b>1</b>The group</button><button class="${step === 2 ? 'on' : ''}" data-f-step="2"><b>2</b>Students and fee</button></div>`;
  const one = `<div class="tp-f"><span>Type</span><div class="tp-chips2"><button class="${F.solo ? '' : 'on'}" data-f-solo="0">${ic('Users')} Group</button><button class="${F.solo ? 'on' : ''}" data-f-solo="1">${ic('UserRound')} Individual</button></div>${F.solo ? '<div class="tp-note2">One student. Attendance becomes a calendar: mark each day done, canceled or postponed, and add your own days.</div>' : ''}</div>
    <label class="tp-f"><span>${F.solo ? 'Name (the student or the lesson)' : 'Group name'}</span><input id="f-name" value="${esc(F.name)}" placeholder="${F.solo ? 'e.g. Javlon' : 'e.g. Group D'}" autocomplete="off"></label>
    <div class="tp-f"><span>Program</span><div class="tp-chips2">${[...C.levels.map((l) => l.id), ...KIDLV.map((l) => l.id), ...(typeof TURBO_LV !== 'undefined' && TURBO_LV ? ['IT'] : []), 'own'].map((id) => `<button class="${F.lvl === id ? 'on' : ''}" style="${gv(id)}" data-f-lvl="${id}">${esc(LVNAME(id))}</button>`).join('')}</div></div>
    <div class="f-prog">${F.lvl === 'own' ? `<label class="tp-f"><span>Their book</span><input id="f-book" value="${esc(F.book)}" placeholder="e.g. Family and Friends 2" autocomplete="off"></label><div class="tp-note2">Own program: for groups like kids who start from letters. Each lesson has your notes.</div>`
      : planned(F.lvl) ? `<div class="tp-f"><span>They are on</span><div class="tp-2col"><select id="f-week">${L.units.map((u) => `<option value="${u.n}" ${u.n === +F.week ? 'selected' : ''}>${u.final ? 'Level test' : 'Week ' + u.n + ' · ' + esc(u.title)}</option>`).join('')}</select><select id="f-les">${(F.lvl === 'IT' ? weekOf('IT', F.week).lessons.map((x) => x.n) : [1, 2, 3]).map((n) => `<option value="${n}" ${n === +F.les ? 'selected' : ''}>${F.lvl === 'IT' ? esc(weekOf('IT', F.week).lessons[n - 1].day + ' · ' + weekOf('IT', F.week).lessons[n - 1].title) : dayWord(F.lvl) + ' ' + n}</option>`).join('')}</select></div></div>`
      : `<div class="tp-note2">This level is planned next. You can add the group now.</div>`}</div>
    <div class="tp-f"><span>Days</span><div class="tp-chips2 days">${DAYS.map((d, i) => `<button class="${F.days.includes(i) ? 'on' : ''}" data-f-day="${i}">${d}</button>`).join('')}</div></div>
    <div class="tp-f"><span>Time · each day can have its own</span><div class="f-times">${F.days.length ? [...F.days].sort((a, b) => a - b).map((d) => `<label class="f-trow"><b>${DAYS_LONG[d]}</b><input id="f-time-${d}" type="time" value="${esc((F.times || {})[d] || F.time)}"></label>`).join('') : '<div class="tp-note2">Tick the days first.</div>'}</div>
      <div class="tp-note2">Groups, days and times are one list shared with Budget: change them here or in Budget's schedule, both always show the same.</div></div>
    <label class="tp-f"><span>Lesson length (minutes)</span><input id="f-len" type="number" inputmode="numeric" min="20" max="240" step="5" value="${F.len || 80}"></label>`;
  const colour = F.color || F.colorOpen ? `<div class="tp-f"><span>Colour</span><div class="tp-swatches" id="f-colors"><button class="auto${F.color ? '' : ' on'}" data-f-color="" aria-label="Automatic colour">A</button>${Object.entries(COLORS).map(([k, c]) => `<button class="${F.color === k ? 'on' : ''}" style="--g1:${c[0]};--g2:${c[1]}" data-f-color="${k}" aria-label="${k}"></button>`).join('')}</div></div>`
    : `<div class="tp-f"><span>Colour</span><div class="f-colauto"><i></i><span><b>Automatic</b><small>the app picks one for this group</small></span><button class="tp-pill" data-f-colopen>Change</button></div></div>`;
  const two = `<div class="tp-f"><span>Students · ${F.students.length}</span><div class="tp-stulist">${F.students.map((x, i) => `<span>${esc(x.name)}<button data-f-rm="${i}" aria-label="Remove ${esc(x.name)}">${ic('X')}</button></span>`).join('')}</div>
      <div class="tp-addrow"><input id="f-stu" placeholder="Student's name" autocomplete="off" enterkeyhint="done"><button data-f-add aria-label="Add student">${ic('UserPlus')}</button></div></div>
    ${feeForm(F)}
    ${colour}
    ${g ? `<button class="tp-danger" data-delgroup="${g.id}">Remove this group</button>` : ''}`;
  return head + (step === 1 ? one : two);
}
function sheetLesson(s) {
  const ed = S.edits[s.key] || {};
  return `<div class="tp-sh-h"><button class="tp-back" data-closesheet>Cancel</button><b>Edit lesson</b><button class="tp-back strong" data-savelesson="${esc(s.key)}">Save</button></div>
    <label class="tp-f"><span>Your notes</span><textarea id="f-notes" rows="4" placeholder="e.g. Bring the animal cards">${esc(ed.notes || '')}</textarea></label>
    <label class="tp-f"><span>Video or audio link</span><input id="f-link" value="${esc(ed.link || '')}" placeholder="https://…" inputmode="url" autocomplete="off"></label>
    <label class="tp-f"><span>Extra homework</span><input id="f-hw" value="${esc(ed.hw || '')}" placeholder="e.g. Learn the words for a quiz" autocomplete="off"></label>`;
}
function sheetMedia(s) {
  const L = C.levels[T.bookLvl];
  return `<div class="tp-sh-h"><button class="tp-back" data-closesheet>Cancel</button><b>${s.kind === 'audio' ? 'Add audio' : 'Add a link'} · ${esc(LVNAME(L.id))}</b><button class="tp-back strong" data-savemedia="${s.kind}">Add</button></div>
    <label class="tp-f"><span>Name</span><input id="f-mname" placeholder="${s.kind === 'audio' ? 'e.g. 4000 Essential Words 3, Unit 1' : 'e.g. Fable Cottage: Goldilocks'}" autocomplete="off"></label>
    ${s.kind === 'audio' ? `<label class="tp-f"><span>File</span><input id="f-mfile" type="file" accept="audio/*"></label>` : `<label class="tp-f"><span>Link</span><input id="f-murl" placeholder="https://…" inputmode="url" autocomplete="off"></label>`}`;
}
function sheetBook(s) {
  const f = s.book, b = bookMeta(f), have = S.files[f];
  return `<div class="tp-sh-h"><button class="tp-back" data-closesheet>Close</button><b>${esc(b.t)}</b><span></span></div>
    <div class="bk-sheet">${bookCover(f)}<div><b>${esc(b.t)}</b><span>${esc(b.sub)}</span><span>${have ? `On this phone · ${fmtSize(have.size)}` : 'Not on this phone yet'}</span></div></div>
    ${have ? `<button class="tp-cta" data-openbook="${esc(f)}">${ic('BookOpen')} Open</button>` : ''}
    <label class="tp-cta ${have ? 'ghost' : ''} filepick">${ic('FileUp')} ${have ? 'Replace the PDF' : 'Add the PDF from this phone'}<input type="file" accept="application/pdf,.pdf" data-pickbook="${esc(f)}" hidden></label>
    <p class="tp-small">Look for “${esc(f)}” in Telegram, Drive or Downloads. It is kept inside the app, so it opens offline.</p>
    ${have ? `<button class="tp-danger" data-rmbook="${esc(f)}">Remove it from the app</button>` : ''}`;
}
function sheetSettings(s) {
  const n = S.groups.reduce((a, g) => a + g.students.length, 0);
  const P = profileGet();
  return `<div class="tp-sh-h"><span></span><b>Profile and settings</b><button class="tp-back strong" data-closesheet>Done</button></div>
    <div class="tp-prof"><span class="tp-avatar big">${initials(P.name) || ic('UserRound')}</span><div><b>${esc(P.name || 'Your name')}</b><span>${esc(P.role || 'Teacher')}</span></div></div>
    <label class="tp-f"><span>Your name</span><input id="f-pname" value="${esc(P.name || '')}" placeholder="e.g. Aziz Karimov" autocomplete="off" data-profile></label>
    <label class="tp-f"><span>Your role</span><input id="f-prole" value="${esc(P.role || '')}" placeholder="e.g. English teacher" autocomplete="off" data-profile></label>
    <div class="tp-f"><span>Look</span><div class="tp-seg2 slide" id="look-seg" style="--n:2"><span class="seg-thumb" style="--i:${lookGet() === 'glass' ? 1 : 0}"></span><button class="${lookGet() === 'normal' ? 'on' : ''}" data-look="normal">Normal</button><button class="${lookGet() === 'glass' ? 'on' : ''}" data-look="glass">Glass</button></div></div>
    ${dotsSettingsHtml()}
    <div class="tp-card2"><div class="h">${ic('ShieldCheck')}Your data</div><p>${S.groups.length} group${S.groups.length === 1 ? '' : 's'} · ${n} student${n === 1 ? '' : 's'}. Everything stays on this phone, with a second copy and automatic daily copies.</p></div>
    <button class="tp-lrow" data-backup>${ic('Download')}<span class="tx"><b>Save a backup file</b><span>Send it to yourself in Telegram or Drive</span></span></button>
    <label class="tp-lrow">${ic('Upload')}<span class="tx"><b>Restore from a backup file</b><span>Replaces what is in the app now (a copy is kept first)</span></span><input type="file" accept=".json,application/json,text/plain" data-restore hidden></label>
    <button class="tp-lrow" data-sheet="copies">${ic('History')}<span class="tx"><b>Automatic copies</b><span>One a day for two weeks, then one a month</span></span><span class="tp-chev">${ic('ChevronRight')}</span></button>
    <p class="tp-small">${VERSION_LABEL} · the course: Elementary + Pre-Intermediate</p>`;
}
function sheetCopies(s) {
  if (!s.list) { copyList().then((l) => { if (T.sheet === s) { s.list = l; draw(); } }).catch(() => { s.list = []; draw(); }); }
  const list = s.list;
  return `<div class="tp-sh-h"><button class="tp-back" data-sheet="settings">${ic('ChevronLeft')} Back</button><b>Automatic copies</b><span></span></div>
    ${!list ? '<p class="tp-small">Loading…</p>' : !list.length ? `<div class="tp-empty2">${ic('History')}<b>No copies yet</b><span>The first one is made today once you have a group.</span></div>`
      : list.map((c) => `<button class="tp-lrow" data-usecopy="${esc(c.key)}">${ic('History')}<span class="tx"><b>${esc(new Date(c.at).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))}</b><span>${c.groups} groups · ${c.students} students${c.why === 'before' ? ' · before ' + esc(c.note || 'a restore') : ''}</span></span></button>`).join('')}
    <p class="tp-small">Tap a copy to bring it back. What is in the app now is kept as a copy first.</p>`;
}
const PAGES = [() => pgHomeNew(), pgUnits, () => pgStudents(), pgBooks, () => pgPayments()]; // NEXT (15 Nov): 5 tabs; Books stays page 3 for the level pager
const PUSH = { group: (f) => scGroup(f), pay: (f) => scPay(f), week: (f) => (f.lvl === 'IT' ? turboWeek(f) : scWeek(f)), lesson: (f) => (f.lvl === 'IT' ? turboLesson(f) : scLesson(f)), own: scOwn, register: scRegister, big: scBig };
const SHEETS = { pkfiles: (s) => sheetPkFiles(s), pkgroups: (s) => sheetPkGroups(s), owegrp: (s) => sheetOweGrp(s), paypick: (s) => sheetPayPick(s), extra: (s) => sheetExtra(s), extradet: (s) => sheetExtraDet(s), xpay: (s) => sheetXPay(s), homecfg: (s) => sheetHomeCfg(s), payrec: (s) => sheetPayRec(s), gdisc: (s) => sheetGDisc(s), group: sheetGroup, lesson: sheetLesson, media: sheetMedia, book: sheetBook, settings: sheetSettings, copies: sheetCopies };

/* ===================== drawing, back button, swipe, tab slide =====================
   The app is drawn into a fixed frame (4 pages, a screen on top, the tab bar, a sheet). draw() rebuilds only the parts
   whose content changed, so nothing that stayed the same jumps, loses its scroll or restarts an animation:
   - a page or screen keeps its scroll; a chip strip keeps its sideways scroll and glides the chosen chip into view;
   - a new screen slides in over the old one; going back slides it away and shows the one below as it was;
   - a sheet slides up, follows the finger when pulled down (from anywhere, when its content is at the top), and closes
     with a pull, a flick, a tap outside, Cancel or the phone's Back button. */
let root, R = null;
const TABS = [['House', 'Home'], ['BookOpen', 'Units'], ['Users', 'Students'], ['Library', 'Library'], ['Wallet', 'Payments']];
const TAB_ORDER = [0, 1, 2, 4, 3]; // the bar, left to right: Home, Units, Students, Payments, Library
const tabPos = (i) => TAB_ORDER.indexOf(i);
function frame() {
  root.innerHTML = `<div class="tp-viewport"><div class="tp-track">${PAGES.map(() => '<section class="tp-page"></section>').join('')}</div></div>
    <div class="tp-screens"></div>
    <nav class="tp-tabs"><span class="tp-ind"></span>${TAB_ORDER.map((i) => `<button data-tab="${i}">${ic(TABS[i][0])}<span>${TABS[i][1]}</span></button>`).join('')}</nav><button class="tp-fab" data-sheet="quick" aria-label="Add"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
    <div class="tp-sheets"></div>`;
  R = { vp: root.querySelector('.tp-viewport'), track: root.querySelector('.tp-track'), pages: [...root.querySelectorAll('.tp-page')],
    screens: root.querySelector('.tp-screens'), tabs: root.querySelector('.tp-tabs'), ind: root.querySelector('.tp-ind'), sheets: root.querySelector('.tp-sheets'),
    screen: null, sheet: null, anim: -1 };
  root.addEventListener('pointerdown', (e) => { R.lastDown = e.timeStamp; }, true); // which touch a click belongs to (T51)
  /* NEXT (user, 15 Nov): no finger swipe between tabs */ bindTabSlide(); bindSegSlide();
}
// Chip strips: remember their sideways scroll across a redraw, then glide the chosen chip into view if it is hidden.
function stripsOf(el) { return [...el.querySelectorAll('.tp-segs')].map((s) => s.scrollLeft); }
function restoreStrips(el, xs) {
  el.querySelectorAll('.tp-segs').forEach((s, i) => {
    if (xs[i] !== undefined) s.scrollLeft = xs[i];
    const on = s.querySelector('.on'); if (!on) return;
    const a = s.getBoundingClientRect(), b = on.getBoundingClientRect();
    if (b.left < a.left + 8 || b.right > a.right - 8) s.scrollTo({ left: s.scrollLeft + (b.left - a.left) - (a.width - b.width) / 2, behavior: xs[i] === undefined ? 'auto' : 'smooth' });
  });
}
// Put new content into el, changing as little as possible: blocks that stayed the same are kept as they are, changed
// blocks are replaced (with a soft fade-in when swap is set), and chip strips / switches keep their element and only
// move the highlight, so it glides and the strip keeps its scroll.
const STRIPS = ['tp-segs', 'tp-seg2', 'tp-chips2'];
function sameStrip(o, n) {
  const k = STRIPS.find((c) => o.classList.contains(c)); if (!k || !n.classList.contains(k)) return false;
  const a = o.children, b = n.children; if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i].tagName !== b[i].tagName || a[i].dataset.unitlvl !== b[i].dataset.unitlvl || a[i].dataset.booklvl !== b[i].dataset.booklvl || a[i].dataset.bookseg !== b[i].dataset.bookseg || a[i].dataset.kidlvl !== b[i].dataset.kidlvl || a[i].dataset.aud !== b[i].dataset.aud) return false;
  return true;
}
function syncStrip(o, n) {
  [...n.children].forEach((b, i) => { const x = o.children[i]; if (x.className !== b.className) x.className = b.className; if (x.innerHTML !== b.innerHTML) x.innerHTML = b.innerHTML; if ((x.getAttribute('style') || '') !== (b.getAttribute('style') || '')) x.setAttribute('style', b.getAttribute('style') || ''); });
  if ((o.getAttribute('style') || '') !== (n.getAttribute('style') || '')) o.setAttribute('style', n.getAttribute('style') || '');
}
function setHTML(el, html, swap) {
  if (el._html === html) return false;
  const xs = stripsOf(el), tpl = document.createElement('template'); tpl.innerHTML = html;
  const neu = [...tpl.content.children], old = [...el.children];
  const textOnTop = [...tpl.content.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim());
  const quiet = el._html !== undefined && !swap; // a plain redraw (a tap, a tick) must not replay the entrance of every card: class "nin" (bridge.css)
  if (el._html !== undefined && !textOnTop && neu.length === old.length && neu.every((x, i) => x.tagName === old[i].tagName)) {
    neu.forEach((x, i) => {
      const o = old[i];
      if (o.outerHTML === x.outerHTML) return;
      if (sameStrip(o, x)) { syncStrip(o, x); return; }
      if (quiet) x.classList.add('nin');
      o.replaceWith(x);
      if (swap) x.classList.add('swapin-el');
    });
  } else {
    if (quiet) neu.forEach((x) => x.classList.add('nin'));
    el.replaceChildren(tpl.content);
    if (swap && el._html !== undefined) { el.classList.remove('swapin'); void el.offsetWidth; el.classList.add('swapin'); }
  }
  el._html = html;
  restoreStrips(el, xs);
  return true;
}
function safe(fn, arg) {
  try { return fn(arg); } catch (e) {
    console.error(e);
    return `<div class="tp-inner"><div class="tp-empty2">${ic('TriangleAlert')}<b>Something went wrong on this screen</b><span>Your data is safe. ${esc(e.message)}</span><button class="tp-cta" data-reset-ui>Back to Home</button></div></div>`;
  }
}
function fixTables() { // each attendance table opens scrolled to the lesson being looked at
  root.querySelectorAll('[data-gtwrap]').forEach((w) => {
    if (w._cur === w.dataset.cur) return; w._cur = w.dataset.cur;
    const h = w.querySelector('.rt-d.cur'); if (h) w.scrollLeft = Math.max(0, h.offsetLeft - h.offsetWidth * 1.5); // one and a half earlier days stay in view
  });
}
function checkLocks() { // a register opens by itself when its lesson starts
  let stale = false;
  root.querySelectorAll('[data-lock]').forEach((el) => {
    const g = gById(el.dataset.lock); if (!g) return;
    const sig = el.dataset.dates.split(',').map((k) => (lessonOpen(g, fromIso(k)) ? 1 : 0)).join('');
    if (sig !== el.dataset.open) stale = true;
  });
  if (stale) draw();
}
// The four tab pages: only the one on show is built at once; the others are marked "stale" and built when the phone is idle
// (about a quarter of a second later), or at the moment you swipe to them. Every tap used to rebuild all four.
function renderPage(i) { if (R.stale) R.stale.delete(i); setHTML(R.pages[i], safe(PAGES[i]), R.anim === i); }
function renderPages() {
  R.stale = R.stale || new Set();
  PAGES.forEach((p, i) => { if (i === T.tab) renderPage(i); else R.stale.add(i); });
  // 13 Dec (audit T2): hidden tabs are built only when the phone is quiet (no finger on it for 1.2 s), or at once when you go to them
  clearTimeout(R.staleT); R.staleT = setTimeout(flushStale, 1400);
}
function flushStale() {
  if (!R.stale || !R.stale.size) return;
  if (R.sliding || T.sheet || (R.screen && R.screen.classList.contains('prep')) || performance.now() - (window.T13_touch || 0) < 1200) { R.staleT = setTimeout(flushStale, 600); return; }
  renderPage(R.stale.values().next().value); // one page per idle turn
  if (R.stale.size) R.staleT = setTimeout(() => idle(flushStale), 40);
}
const needPage = (i) => { if (R.stale && R.stale.has(i)) renderPage(i); };
// draw(true) = a screen or sheet is sliding in: build only that, and redraw the pages underneath once it has stopped
// (they are covered and unchanged; building them first delayed the first frame of the slide).
function draw(lite) {
  if (!R) frame();
  R.drawnAt = performance.now();
  clearTimeout(R.lateDraw);
  if (lite) R.lateDraw = setTimeout(() => draw(), 520);
  else { renderPages(); R.anim = -1; }
  syncScreen(); syncSheet(); syncTabs();
  if (lite) return;
  fixTables();
  if ((T.tab === 1 || T.tab === 3) && !R.lvEnd) lvIdle(T.tab);
}
// ---------- screens on top (week, lesson, register…), kept as a stack like on an iPhone ----------
// Each open screen keeps its element: going back slides the top one away and the one below glides back, exactly as
// it was (same scroll), instead of being drawn again. Only the top screen is updated when something changes.
function syncScreen() {
  const want = T.push, stack = R.stack || (R.stack = []);
  let k = 0; while (k < want.length && k < stack.length && stack[k]._sc === want[k]) k++;
  const gone = stack.splice(k), adding = want.length - k;
  gone.forEach((el, n) => { el._sc._scroll = el.scrollTop; if (n === gone.length - 1 && !adding) slideAway(el); else el.remove(); });
  for (let n = k; n < want.length; n++) {
    const el = document.createElement('div'), slide = n === want.length - 1 && !gone.length;
    el.className = 'tp-push' + (slide ? ' prep' : '');
    el._sc = want[n];
    R.screens.appendChild(el);
    setHTML(el, withLights(safe(PUSH[want[n].s], want[n])));
    if (want[n]._scroll) el.scrollTop = want[n]._scroll;
    stack.push(el);
    if (slide) { void el.offsetHeight; afterPaint(() => { el.classList.remove('prep'); lightsPlay(el); }); } // drawn first, then it slides in whole
  }
  const top = stack[stack.length - 1];
  const set = (el, below) => { if (el.classList.contains('under') !== below) el.classList.toggle('under', below); if (el.inert !== below) el.inert = below; };
  stack.forEach((el) => set(el, el !== top));
  // the pages under a screen: only shifted and hidden from screen readers. Not inert: that restyles every page and
  // was the slowest part of opening and closing a screen; the screen covers them, so no tap can reach them anyway.
  const under = stack.length > 0;
  if (R.vp.classList.contains('under') !== under) { R.vp.classList.toggle('under', under); R.vp.toggleAttribute('aria-hidden', under); }
  R.screen = top || null;
  if (top && !adding) { setHTML(top, withLights(safe(PUSH[top._sc.s], top._sc)), top._swap); top._swap = false; }
}
function slideAway(el) {
  el.inert = true; el.classList.remove('under'); el.classList.add('gone');
  setTimeout(() => el.remove(), 540);
}
// ---------- the sheet ----------
function syncSheet() {
  const cur = R.sheet, sh = T.sheet;
  if (cur && sh && cur._sh === sh) { setHTML(cur._panel, safe(SHEETS[sh.s], sh)); return; }
  if (cur && sh) { // another sheet in the same place (Settings → Automatic copies): a soft cross-fade
    cur._sh = sh; setHTML(cur._panel, safe(SHEETS[sh.s], sh), true); cur._panel.scrollTop = 0; markClean(cur); return;
  }
  if (cur && !sh) { R.sheet = null; closeAnim(cur); return; }
  if (!sh) return;
  const el = document.createElement('div');
  el.className = 'tp-sheet';
  el.innerHTML = '<div class="scrim"></div><div class="panel" role="dialog" aria-modal="true"></div>';
  el._sh = sh; el._panel = el.querySelector('.panel'); el._scrim = el.querySelector('.scrim');
  setHTML(el._panel, safe(SHEETS[sh.s], sh));
  R.sheets.appendChild(el); R.sheet = el;
  markClean(el); el._panel.addEventListener('input', () => { el._dirty = true; }); el._panel.addEventListener('change', () => { el._dirty = true; });
  bindSheetDrag(el);
  void el._panel.offsetHeight; afterPaint(() => el.classList.add('show')); // drawn below the screen first, then it slides up
}
// 10 Nov (audit T17): a changed form is not thrown away by a tap outside or a pull down. The first one only asks; doing it
// again within 4 seconds closes without saving. Cancel still closes at once.
const FORM_SHEETS = ['group', 'extra', 'disc', 'gdisc', 'lesson', 'media', 'stu'];
const snapOf = (sh) => JSON.stringify([sh.form, sh.f], (k, v) => (['step', 'colorOpen', 'times', 'len0', 'students'].includes(k) ? undefined : v)); // typed times fire "input" anyway
const idsOf = (a) => (a || []).map((x) => x.id).join(',');
function markClean(el) { el._dirty = false; el._ask = 0; el._snap = snapOf(el._sh); }
function sheetDirty(el) {
  const sh = el && el._sh; if (!sh || !FORM_SHEETS.includes(sh.s)) return false;
  if (el._dirty || snapOf(sh) !== el._snap) return true;
  if (sh.s === 'group' && sh.form) { const g = sh.g && gById(sh.g); return idsOf(sh.form.students) !== idsOf(g ? g.students : []); } // a saved student removed with the X is already gone from the group too
  return false;
}
function askDiscard(el, again) { // true = stay open this time
  if (!sheetDirty(el) || (el._ask && Date.now() - el._ask < 4000)) return false;
  el._ask = Date.now(); toast(`Discard your changes? ${again} to close without saving.`); return true;
}
// Run fn once the browser has drawn the new element (two frames), or after 120 ms if frames are paused.
function afterPaint(fn) { let done = false; const go = () => { if (!done) { done = true; fn(); } }; requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 120); }
function closeAnim(el) {
  if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  el.classList.remove('dragging'); el.classList.add('closing');
  el._panel.style.transform = ''; el._scrim.style.opacity = '';
  el.classList.remove('show');
  setTimeout(() => el.remove(), 540);
}
// Pull the sheet down to close it — from ANYWHERE inside it (fields, chips, the student list…). If its content is
// scrolled down, the same pull first scrolls it back to the top and then carries the sheet down (like iOS). A short
// quick flick is enough; a plain tap never closes it (it types, chooses, presses as usual).
function bindSheetDrag(el) {
  const p = el._panel, s = el._scrim; let st = null;
  const move = (y) => {
    const now = performance.now(); st.v = (y - st.last) / Math.max(1, now - st.lt); st.last = y; st.lt = now;
    st.dy = Math.max(0, y - st.y0);
    if (st.band) { p.style.transform = `translateY(${Motion.band(st.dy)}px)`; return; } // 14 Dec: typed data: it only gives a little
    p.style.transform = `translateY(${st.dy}px)`;
    s.style.opacity = String(Math.max(0.1, 1 - st.dy / (p.offsetHeight || 600)));
  };
  // Closing by pulling down only counts when the finger LANDED on a sheet that was already at the top (or on its top bar), and not while
  // you are typing. Scrolling back up to reach Save can then never turn into "close the sheet" halfway through the same swipe.
  const start = (x, y, t) => {
    const ae = document.activeElement, typing = !!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && p.contains(ae));
    st = { x0: x, y0: y, mode: null, dy: 0, last: y, lt: performance.now(), v: 0, top0: p.scrollTop, head: !!(t && t.closest && t.closest('.tp-sh-h')), typing, band: sheetDirty(el) };
  };
  const follow = (x, y, e) => {
    if (!st) return;
    if (st.mode === null) {
      const ddx = x - st.x0, ddy = y - st.y0;
      if (Math.abs(ddx) < 6 && Math.abs(ddy) < 6) return;
      st.mode = Math.abs(ddx) > Math.abs(ddy) ? 'none' : 'wait'; // sideways moves belong to chips and fields
    }
    if (st.mode === 'none') return;
    if (st.mode === 'wait') {
      if (((st.top0 <= 0 && !st.typing) || st.head) && p.scrollTop <= 0 && y > st.last) { st.mode = 'drag'; st.y0 = st.last; el.classList.add('dragging'); if (document.activeElement && p.contains(document.activeElement)) document.activeElement.blur(); }
      else { st.last = y; st.lt = performance.now(); return; } // the content scrolls back up first
    }
    if (e && e.cancelable) e.preventDefault();
    move(y);
  };
  const release = () => {
    if (!st) return; const k = st; st = null;
    if (k.mode !== 'drag') return;
    el._dragged = Date.now(); el.classList.remove('dragging');
    if (k.band) { p.style.transform = ''; s.style.opacity = ''; if (k.dy > 40) Motion.ask().then((ok) => { if (ok && R.sheet === el) closeSheetNow(); }); return; }
    if (k.dy > Math.min(110, p.offsetHeight * 0.2) || (k.v > 0.35 && k.dy > 16)) closeSheetNow();
    else { p.style.transform = ''; s.style.opacity = ''; }
  };
  p.addEventListener('touchstart', (e) => start(e.touches[0].clientX, e.touches[0].clientY, e.target), { passive: true });
  p.addEventListener('touchmove', (e) => follow(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  p.addEventListener('touchend', release); p.addEventListener('touchcancel', release);
  p.addEventListener('pointerdown', (e) => { // a mouse can pull the top bar
    if (e.pointerType !== 'mouse' || !e.target.closest('.tp-sh-h') || e.target.closest('button')) return;
    start(e.clientX, e.clientY, e.target);
    const mv = (ev) => follow(ev.clientX, ev.clientY, ev), up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); release(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });
  s.addEventListener('click', () => { if (sheetDirty(el)) Motion.ask().then((ok) => { if (ok && R.sheet === el) closeSheetNow(); }); else closeSheetNow(); }); // 14 Dec: a changed form asks first // a tap outside the sheet closes it (a changed form asks first)
}
// A switch with a gliding highlight (Books | Audio | Videos): tap an option, or press and slide along it — the
// highlight follows the finger and the option under it is chosen when the finger lifts (like iOS).
function bindSegSlide() {
  let st = null;
  root.addEventListener('pointerdown', (e) => {
    const sw = e.target.closest('.tp-seg2.slide'); if (!sw) return;
    const btns = [...sw.querySelectorAll('button')], th = sw.querySelector('.seg-thumb');
    st = { sw, btns, th, x0: e.clientX, y0: e.clientY, id: e.pointerId, t0: e.timeStamp, on: false, i: btns.findIndex((b) => b.classList.contains('on')) };
  });
  root.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.on) { if (Math.abs(e.clientY - st.y0) > Math.abs(e.clientX - st.x0) && Math.abs(e.clientY - st.y0) > 4) { st = null; return; } // scrolling the page, not sliding the switch
      if (Math.abs(e.clientX - st.x0) < 10) return; st.on = true; st.sw.classList.add('sliding'); try { st.sw.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } }
    const r = st.sw.getBoundingClientRect(), w = (r.width - 6) / st.btns.length, x = Math.max(0, Math.min(w * (st.btns.length - 1), e.clientX - r.left - 3 - w / 2));
    st.th.style.transform = `translateX(${x}px)`; st.i = Math.round(x / w);
    st.btns.forEach((b, k) => b.classList.toggle('on', k === st.i));
  });
  const up = (e) => {
    if (!st || e.pointerId !== st.id) return; const k = st; st = null;
    if (!k.on) return;
    k.sw.classList.remove('sliding'); k.th.style.transform = ''; k.sw._slid = k.t0;
    const seg = k.btns[k.i].dataset.bookseg, au = k.btns[k.i].dataset.aud;
    if (au) { if (au !== T.aud) { T.aud = au; keepUi(); } return draw(); }
    if (seg) { if (seg !== T.bookSeg) { T.bookSeg = seg; R.anim = 3; } return draw(); }
    k.sw._slid = 0; k.btns[k.i].click(); k.sw._slid = k.t0; // any other switch (P / L / A, the week strip): as if the chosen option was tapped
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
}
// ---------- the tab bar and the pages' position ----------
function syncTabs() {
  if (!R.sliding) {
    R.track.style.transform = `translateX(${-T.tab * (100 / PAGES.length)}%)`;
    R.ind.style.transform = `translateX(${tabPos(T.tab) * 100}%)`;
  }
  R.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.tab === T.tab));
}
// The phone's Back button closes the sheet or the screen on top, like in other apps.
function stepIn() { try { history.pushState({ tp: ((history.state && history.state.tp) || 0) + 1 }, ''); } catch (e) { /* fine without */ } }
// Cancel / ← Back close at once; the history then steps back quietly (its popstate is skipped).
function goBack() { if (!closeTop()) return; if (history.state && history.state.tp) { R.skipPop = (R.skipPop || 0) + 1; history.back(); } }
// Close everything at once (after removing a group or restoring data): step back exactly as far as we stepped in.
function unwind() { const d = (history.state && history.state.tp) || 0; if (d > 0) { R.skipPop = (R.skipPop || 0) + 1; try { history.go(-d); } catch (e) { R.skipPop--; } } }
window.addEventListener('popstate', () => {
  if (R && R.skipPop > 0) { R.skipPop--; return; }
  if (T.sheet && R && R.sheet && sheetDirty(R.sheet)) { const el = R.sheet; stepIn(); Motion.ask().then((ok) => { if (ok && R.sheet === el) closeSheetNow(); }); return; } // 14 Dec: Back on a changed form asks
  closeTop();
}); // the phone's Back button
function closeTop() {
  if (T.sheet) { T.sheet = null; draw(); return true; }
  if (typeof PV !== 'undefined' && PV.el) { pvClose(); return true; }
  if (T.push.length) { T.push.pop(); draw(); return true; }
  return false;
}
function openSheet(sh) { const replacing = !!T.sheet; T.sheet = sh; if (!replacing) stepIn(); draw(!replacing); }
function closeSheetNow() { if (T.sheet) goBack(); }
function pushScreen(sc) { T.push.push(sc); stepIn(); draw(true); }
// 12 Nov 2026 (user): a TAP on a tab goes straight to that page with a short fade, like iPhone apps. It used to slide past the
// pages in between (Home -> Books flew over Units and Attendance: that was the lag). A finger swipe still slides (slide = true).
function goTab(i, slide) {
  if (i === T.tab && !T.push.length) { R.pages[i].scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (i !== 3 && player) stopAudio(); // leaving Books stops the recording (T23)
  const hadPush = T.push.length; T.tab = i; T.push = [];
  if (hadPush) unwind();
  R.track.classList.toggle('settle', !!slide);
  draw();
  const pg = R.pages[i];
  // NEXT (user, 15 Nov): a tab switches at once, with no effect; only new screens slide in
  lightsPlay(pg);
}
function paintSwipe(s) { if (s.dx === undefined || s.lv) return; tabFx(T.tab - s.dx / s.W); R.track.style.transform = `translateX(calc(${-T.tab * 25}% + ${s.dx}px))`; R.ind.style.transform = `translateX(${(T.tab - s.dx / s.W) * 100}%)`; }
function bindSwipe() {
  const vp = R.vp, tr = R.track; let st = null;
  vp.addEventListener('pointerdown', (e) => { if (e.button > 0 || e.target.closest('[data-noswipe],input,textarea,select')) return; st = { x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId, t0: e.timeStamp, pts: [] }; });
  vp.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
    if (!st.on) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.2) { st = null; return; }
      st.on = true; st.W = vp.offsetWidth; R.sliding = true; try { vp.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
      const page = R.pages[T.tab], pane = false && page.querySelector('[data-lvpane]') // user: a swipe only moves between the tabs; levels are chosen by tapping, cur = pane ? lvIndex(T.tab) : -1, n = cur + (dx < 0 ? 1 : -1);
      if (pane && n >= 0 && n < lvList(T.tab).length) { if (R.lvEnd) R.lvEnd(); clearTimeout(R.lvBackT); const p = page.querySelector('[data-lvpane]'); p.style.transition = 'none'; st.lv = { page, pane: p, cur: lvIndex(T.tab), dir: 0, peek: null, w: p.offsetWidth + LV_GAP }; }
      else { tr.classList.remove('settle'); needPage(T.tab - 1); needPage(T.tab + 1); movingFor(1500); }
    }
    st.pts.push([e.timeStamp, e.clientX]); if (st.pts.length > 6) st.pts.shift();
    if (st.lv) { // paging through the levels: the pane follows the finger, the next level comes in beside it
      const L = st.lv, dir = dx < 0 ? 1 : -1, n = L.cur + dir, has = n >= 0 && n < lvList(T.tab).length;
      if (dir !== L.dir) { lvHide(L.peek); L.peek = has ? lvPeek(T.tab, dir) : null; if (L.peek) { L.at = lvPlace(L.page, L.pane, L.peek); L.peek.style.transition = 'none'; L.peek.classList.add('on'); } L.dir = dir; }
      st.dx = has ? dx : dx / 3;
      L.pane.style.transform = `translate3d(${st.dx}px,0,0)`; if (L.peek) lvMove(L.peek, L.at.x + st.dx + dir * L.w, L.at.y);
      return;
    }
    st.dx = (T.tab === 0 && dx > 0) || (T.tab === 3 && dx < 0) ? dx / 3 : dx;
    if (!st.raf) st.raf = requestAnimationFrame(() => { st.raf = 0; paintSwipe(st); });
  });
  const end = (e) => {
    if (!st || e.pointerId !== st.id) return; const s = st; st = null; if (!s.on) return;
    if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; paintSwipe(s); }
    R.sliding = false;
    // finger speed over its last 120 ms only (a slow first frame must not hide a flick); held still = no flick
    const b = s.pts[s.pts.length - 1], a = b && (s.pts.find((p) => b[0] - p[0] <= 120) || b), a2 = a === b ? s.pts[s.pts.length - 2] : a;
    const v = b && a2 && b[0] > a2[0] && e.timeStamp - b[0] < 100 ? (b[1] - a2[1]) / (b[0] - a2[0]) : 0;
    if (s.lv) {
      const L = s.lv; vp._moved = s.t0;
      // a flick counts only when the finger really travelled that way (moving out and back, then letting go, stays)
      const go = L.peek && (L.dir > 0 ? s.dx < -L.w * 0.25 || (v < -0.3 && s.dx < -24) : s.dx > L.w * 0.25 || (v > 0.3 && s.dx > 24));
      if (go) return lvGo(T.tab, L.cur + L.dir, s.dx, v, { peek: L.peek, at: L.at });
      // not far enough: both glide back
      const ms = Math.round(Math.max(180, Math.min(360, Math.abs(s.dx) / Math.max(Math.abs(v), 0.9)))), ease = `transform ${ms}ms cubic-bezier(.15,.8,.3,1)`;
      L.pane.style.transition = ease; L.pane.style.transform = 'translate3d(0,0,0)';
      if (L.peek) { L.peek.style.transition = ease; lvMove(L.peek, L.at.x + L.dir * L.w, L.at.y); }
      clearTimeout(R.lvBackT); R.lvBackT = setTimeout(() => { if (L.pane.isConnected) L.pane.removeAttribute('style'); if (L.peek && !L.peek.classList.contains('live')) lvHide(L.peek); }, ms + 40);
      return;
    }
    let i = T.tab; if ((s.dx < -s.W * 0.3 || v < -0.3) && T.tab < 3) i++; else if ((s.dx > s.W * 0.3 || v > 0.3) && T.tab > 0) i--;
    // finish at the finger's speed: a quick flick glides fast, a slow drag settles gently (like iOS)
    const left = Math.abs((T.tab - i) * s.W + s.dx), ms = Math.round(Math.max(180, Math.min(420, left / Math.max(Math.abs(v), 0.9))));
    tabFxTo(T.tab - s.dx / s.W, i, ms); movingFor(ms + 120);
    tr.style.transitionDuration = ms + 'ms'; tr.classList.add('settle', 'glide');
    clearTimeout(tr._t); tr._t = setTimeout(() => { tr.style.transitionDuration = ''; tr.classList.remove('glide'); }, ms + 40);
    vp._moved = s.t0;
    if (i !== T.tab) return goTab(i, true);
    syncTabs();
  };
  vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
}
function bindTabSlide() {
  const bar = R.tabs, ind = R.ind; let st = null;
  bar.addEventListener('pointerdown', (e) => { st = { x0: e.clientX, on: false, id: e.pointerId, t0: e.timeStamp, over: tabPos(T.tab) }; });
  bar.addEventListener('pointermove', (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.on) { if (Math.abs(e.clientX - st.x0) < 8) return; st.on = true; R.sliding = true; bar.classList.add('sliding'); try { bar.setPointerCapture(e.pointerId); } catch (_) { /* ok */ } }
    const N = TAB_ORDER.length, r = bar.getBoundingClientRect(), w = (r.width - 10) / N, x = Math.max(0, Math.min(w * (N - 1), e.clientX - r.left - 5 - w / 2));
    ind.style.transform = `translateX(${x}px)`; st.over = Math.round(x / w); bar.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === st.over));
  });
  const up = (e) => { if (!st || e.pointerId !== st.id) return; const s = st; st = null; bar.classList.remove('sliding'); R.sliding = false; if (s.on) { bar._slid = s.t0; const to = TAB_ORDER[s.over]; if (to !== T.tab || T.push.length) goTab(to); else syncTabs(); } };
  bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
}
// ---------- level pager (Units and Books) ----------
// A sideways swipe on Units or Books moves to the next or previous level: the level's page follows the finger and the
// neighbouring level slides in beside it, like turning a page. Only at the first or last level does the swipe move to
// the next tab. Tapping a level chip slides the pages the same way. The new level is chosen the moment the finger lifts
// (or the chip is tapped), so a quick next tap is never lost.
// For smoothness the two neighbouring levels are drawn ahead of time, out of sight, in a layer over the pages; a swipe
// then only moves pictures that are ready. The page itself is redrawn once the slide has finished.
const LV_GAP = 16;
const lvIndex = (tab) => (tab === 1 ? UNIT_LV().findIndex((l) => l.id === T.unitLvl) : T.bookLvl);
function lvSet(tab, i) { if (tab === 1) T.unitLvl = UNIT_LV()[i].id; else T.bookLvl = i; keepUi(); }
function lvLayer() { if (!R.lvLayer) { R.lvLayer = document.createElement('div'); R.lvLayer.className = 'lv-layer'; R.vp.appendChild(R.lvLayer); } return R.lvLayer; }
function lvBuild(tab, i, w, side) { // the pane of another level, drawn and parked just off the screen, ready to slide in
  const k = tab === 1 ? 'unitLvl' : 'bookLvl', was = T[k];
  T[k] = tab === 1 ? UNIT_LV()[i].id : i;
  let el;
  try { const t = document.createElement('template'); t.innerHTML = safe(PAGES[tab]); el = t.content.querySelector('[data-lvpane]'); } finally { T[k] = was; }
  el.removeAttribute('data-lvpane'); el.classList.add('lv-float'); el.setAttribute('aria-hidden', 'true'); el.inert = true; el.style.width = w + 'px';
  el._side = side || { x: -2 * w - 99, y: 0 }; lvMove(el, el._side.x, el._side.y);
  lvLayer().appendChild(el); return el;
}
function lvDrop(tab) { const c = R.lvc && R.lvc[tab]; if (c) { Object.values(c.els).forEach((e) => e.remove()); delete R.lvc[tab]; } }
// Draw the levels on both sides of the current one (only again when the page has changed). With one = true it draws at
// most one of them, so the work is done in small pieces while the phone is idle.
function lvSide(tab, dir) { // the drawn neighbour on one side, drawing it now if needed (build = false: only if ready)
  const page = R.pages[tab], pane = page.querySelector('[data-lvpane]'), n = lvIndex(tab) + dir;
  if (!pane || n < 0 || n >= lvList(tab).length) return null;
  const w = pane.offsetWidth, key = page._html + '|' + w; let c = (R.lvc || (R.lvc = {}))[tab];
  if (!c || c.key !== key) { lvDrop(tab); c = R.lvc[tab] = { key, els: {} }; }
  // parked well past the edge of the screen (shadows included). Measured on screen, not with offsetLeft: that counts
  // from the start of the row of pages, so Units' left neighbour once waited ON the screen, over every tab.
  if (!c.els[dir] && arguments[2] !== false) { const vr = R.vp.getBoundingClientRect(); c.els[dir] = lvBuild(tab, n, w, { x: dir > 0 ? vr.width + 60 : -w - 60, y: pane.getBoundingClientRect().top - vr.top }); }
  return c.els[dir] || null;
}
function lvPrep(tab, one) {
  if (R.lvEnd || !R.pages[tab].querySelector('[data-lvpane]')) return false;
  for (const dir of [1, -1]) {
    if (lvSide(tab, dir, false)) continue;
    const n = lvIndex(tab) + dir; if (n < 0 || n >= lvList(tab).length) continue;
    lvSide(tab, dir);
    if (one) return true; // more to do next time
  }
  return false;
}
function lvIdle(tab) { // only when nothing is moving: never in the middle of a slide, a sheet or a new screen
  if (lvIdle[tab]) return; lvIdle[tab] = true;
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 4000 }) : setTimeout(run, 300));
  const run = () => {
    if (R.sliding || R.lvEnd || performance.now() - (R.drawnAt || 0) < 450) { setTimeout(later, 200); return; }
    if (R.stale && R.stale.has(tab)) { setTimeout(later, 300); return; } // that page is not built yet
    if (lvPrep(tab, true)) { setTimeout(later, 60); return; }
    lvIdle[tab] = false;
  };
  later();
}
const lvPeek = (tab, dir) => lvSide(tab, dir); // for a swipe: drawn now if it isn't ready yet
// Where the neighbour sits on screen: level with the current pane. If the neighbour is shorter and the page is scrolled
// far down, it sits where the page will end up after the swap, so nothing jumps at the end.
function lvPlace(page, pane, peek) {
  const pr = pane.getBoundingClientRect(), vr = R.vp.getBoundingClientRect(), sc = page.scrollTop;
  const sc2 = Math.min(sc, Math.max(0, page.scrollHeight - pane.offsetHeight + peek.offsetHeight - page.clientHeight));
  return { x: pr.left - vr.left, y: pr.top - vr.top + (sc - sc2), sc2 };
}
const lvMove = (el, x, y) => { el.style.transform = `translate3d(${x}px,${y}px,0)`; };
function lvHide(peek) { if (!peek) return; peek.classList.remove('on', 'live'); peek.style.transition = ''; lvMove(peek, peek._side.x, peek._side.y); peek.inert = true; peek.setAttribute('aria-hidden', 'true'); }
function lvChips(tab) { // the chosen chip lights up at once and glides into view
  const page = R.pages[tab];
  page.querySelectorAll('.tp-segs button').forEach((b) => b.classList.toggle('on', tab === 1 ? b.dataset.unitlvl === T.unitLvl : +b.dataset.booklvl === T.bookLvl));
  restoreStrips(page, stripsOf(page));
}
// Choose level i on this tab and slide: the old pane leaves to one side, the new one arrives from the other.
// d = where the finger left the pane (0 for a tap), v = finger speed (px/ms) so the glide finishes at that speed.
function lvGo(tab, i, d = 0, v = 0, ready) {
  if (R.lvEnd) R.lvEnd(); // a slide still running finishes at once
  clearTimeout(R.lvBackT);
  const page = R.pages[tab], pane = page.querySelector('[data-lvpane]'), from = lvIndex(tab);
  if (!pane || i === from || i < 0 || i >= lvList(tab).length) return;
  const dir = i > from ? 1 : -1, W = pane.offsetWidth + LV_GAP;
  const peek = (ready && ready.peek) || (Math.abs(i - from) === 1 ? lvSide(tab, dir, false) : null);
  if (!peek) { // a far level (or a neighbour not drawn yet): draw it in place; it glides in from the side it lies on
    lvSet(tab, i); draw();
    const p = page.querySelector('[data-lvpane]');
    if (p && p.animate) p.animate([{ transform: `translate3d(${dir * 56}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    return;
  }
  peek.classList.add('on');
  const at = (ready && ready.at) || lvPlace(page, pane, peek);
  lvSet(tab, i); lvChips(tab);
  peek.classList.add('on', 'live'); peek.inert = false; peek.removeAttribute('aria-hidden'); // taps on the arriving level work at once
  pane.style.pointerEvents = 'none'; pane.style.transition = peek.style.transition = 'none';
  pane.style.transform = `translate3d(${d}px,0,0)`; lvMove(peek, at.x + d + dir * W, at.y);
  void peek.offsetWidth;
  const ms = v ? Math.round(Math.max(180, Math.min(420, Math.abs(d + dir * W) / Math.max(Math.abs(v), 0.9)))) : 340;
  pane.style.transition = peek.style.transition = `transform ${ms}ms cubic-bezier(.15,.8,.3,1)`;
  pane.style.transform = `translate3d(${-dir * W}px,0,0)`; lvMove(peek, at.x, at.y);
  const t = setTimeout(() => R.lvEnd && R.lvEnd(), ms + 30);
  R.lvEnd = () => { // the page now draws the new level exactly where the sliding picture is, then the picture goes
    R.lvEnd = null; clearTimeout(t);
    draw();
    const p = page.querySelector('[data-lvpane]'); if (p) p.removeAttribute('style');
    if (page.scrollTop !== at.sc2) page.scrollTop = at.sc2;
    peek.remove(); lvDrop(tab); lvIdle(tab);
  };
}
let toastT = 0;
function toast(msg) {
  if (!root) return;
  let el = root.querySelector('.tp-toast'); if (!el) { el = document.createElement('div'); el.className = 'tp-toast'; root.appendChild(el); }
  el.textContent = msg; el.classList.remove('hide'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toastT); toastT = setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 300); }, 2600);
}
const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value.trim() : ''; };
function keepForm() {
  const F = T.sheet && T.sheet.form; if (!F) return;
  [['f-name', 'name'], ['f-book', 'book']].forEach(([id, k]) => { if (root.querySelector('#' + id)) F[k] = val(id); });
  F.times = F.times || {}; F.days.forEach((d) => { const el = root.querySelector('#f-time-' + d); if (el && el.value) F.times[d] = el.value; });
  if (root.querySelector('#f-len')) F.len = Math.min(240, Math.max(20, +val('f-len') || 80));
  if (root.querySelector('#f-week')) F.week = +val('f-week'); if (root.querySelector('#f-les')) F.les = +val('f-les');
  if (root.querySelector('#f-fee')) F.fee = +String(val('f-fee')).replace(/\D/g, '') || '';
}

function onClick(e) {
  const b = e.target.closest('button,a,label'); if (!b || !root.contains(b)) return;
  if (b.tagName === 'A' || b.tagName === 'LABEL') return;
  // 10 Nov (audit T51): only the click that ends a swipe or a slide is skipped (same touch), not a quick new tap right after it
  if ((R.vp._moved && R.vp._moved === R.lastDown) || (R.tabs._slid && R.tabs._slid === R.lastDown)) return;
  if (R.sheet && R.sheet._dragged && Date.now() - R.sheet._dragged < 350) return; // the end of a pull isn't a tap
  const sw = b.closest('.tp-seg2'); if (sw && sw._slid && sw._slid === R.lastDown) return; // nor the end of a slide
  const d = b.dataset, top = T.push[T.push.length - 1];
  if (d.look !== undefined) {
    try { localStorage.setItem('teacher-look', d.look === 'glass' ? 'glass' : 'normal'); } catch (err) { /* not needed */ }
    lookApply(); const sg = root.querySelector('#look-seg');
    if (sg) { sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); sg.querySelector('.seg-thumb').style.setProperty('--i', d.look === 'glass' ? 1 : 0); }
    return;
  }
  if (d.light !== undefined || d.pvopen !== undefined || d.pvclose !== undefined) return; // the three dots and the file viewer: jslights.js
  if (d.tab !== undefined) return goTab(+d.tab);
  if (d.pop !== undefined) return goBack();
  if (d.resetUi !== undefined) { T.push = []; T.sheet = null; T.tab = 0; unwind(); return draw(); }
  if (home2Click(b, d)) return;
  if (feesClick(b, d)) return;
  if (d.push) return pushScreen({ s: d.push, lvl: d.lvl, w: +d.w, l: +d.l, g: d.g, date: d.date });
  if (d.unitlvl) { if (d.unitlvl === T.unitLvl) return; return lvGo(1, UNIT_LV().findIndex((l) => l.id === d.unitlvl)); }
  if (d.booklvl) { if (+d.booklvl === T.bookLvl) return; return lvGo(3, +d.booklvl); }
  if (d.bgshow) { const st = T.big[d.bgshow]; if (st) { st.shown = true; draw(); } return; }
  if (d.bgpick) { const [key, j] = d.bgpick.split('|'), st = T.big[key]; if (st && st.sel < 0) { st.sel = +j; draw(); } return; }
  if (d.bgnav) { const [key, dl] = d.bgnav.split('|'); bigMove(key, +dl); return; }
  if (d.aud) { if (d.aud === T.aud) return; T.aud = d.aud; keepUi(); return draw(); }
  if (d.kidlvl) { if (d.kidlvl === T.kidLvl) return; T.kidLvl = d.kidlvl; keepUi(); return draw(); }
  if (d.kshow) { T.open['tr-' + d.kshow] = !T.open['tr-' + d.kshow]; return draw(); }
  if (d.attday) { if (d.attday === T.attDay) return; T.attDay = d.attday; R.anim = 2; return draw(); } // a new day: the cards slide in again
  if (d.bookseg) { if (d.bookseg === T.bookSeg) return; T.bookSeg = d.bookseg; R.anim = 3; return draw(); }
  if (d.gcell !== undefined) { // a square of the attendance table: saved at once, changed in place (no redraw)
    const gt = b.closest('.rt'), g = gById(gt.dataset.g), k = d.gdate, dt = fromIso(k), sid = d.gcell, was = !!(S.saved[g.id] || {})[k];
    if (!hasLesson(g, dt) && !was) return;
    if (!lessonOpen(g, dt)) return notOpenToast(g, dt);
    const r = rec(g, dt, true);
    if (!was) { r.att[sid] = sid in r.att ? NEXT[r.get(sid)] : 'absent'; return takeRegister(g, k); } // the first tap on a day takes its register: everyone is here, this student is absent
    r.att[sid] = sid in r.att ? NEXT[r.get(sid)] : 'here'; save();
    const a = r.get(sid); b.className = 'gc ' + a + (a !== 'absent' && !r.hwOf(sid) ? ' nohw' : '') + (b.classList.contains('cur') ? ' cur' : ''); b.textContent = GSYM[a];
    const pc = gridPct(g, gt.dataset.dates.split(','), sid), pe = gt.querySelector(`[data-gpct="${sid}"]`); if (pe) pe.textContent = pc === null ? '' : pc + '%';
    const st = top && top.date === k && R.screen && R.screen.querySelector('[data-regst]'); if (st) st.textContent = regStatus(g, dt);
    return;
  }
  if (d.saveday) { // "Everyone is here"
    const g = gById(d.saveday), dt = fromIso(d.date);
    if (!hasLesson(g, dt) && !(S.saved[g.id] || {})[d.date]) return toast('This is not a lesson day for this group');
    if (!lessonOpen(g, dt)) return notOpenToast(g, dt);
    return takeRegister(g, d.date);
  }
  if (d.moveplan) { // T14: a register saved more than a week late moves the plan only when you say so
    const [gid, k] = d.moveplan.split('|'), g = gById(gid); if (!g) return;
    autoTaught(g, k, true); save(); draw();
    return payToast(`${g.name} is now on Week ${g.week} · ${dayWord(g.lvl)} ${g.les}`, () => unmarkTaught(g, k));
  }
  if (d.gcancel) { // 11 Nov (user): a group's ONE lesson canceled (or an added lesson taken away), with Undo
    const [gid, k, u] = d.gcancel.split('|'), g = gById(gid); if (!g) return; const c = calOf(g);
    if (u) { delete c.st[k]; save(); draw(); return toast(`The lesson is back: ${shortDay(k)}`); }
    const added = !!c.add[k] && !onWeekday(g, fromIso(k));
    if (added) delete c.add[k]; else c.st[k] = 'cancel';
    if (S.pend[g.id]) delete S.pend[g.id][k];
    save(); if (added && top && top.s === 'register') { const p = lastLesson(g); top.date = p ? iso(p) : null; } draw();
    return payToast(`No lesson ${shortDay(k) === 'Today' ? 'today' : 'on ' + shortDay(k)}. The plan waits.`, () => { if (added) c.add[k] = true; else delete c.st[k]; });
  }
  if (d.ride) { const [gid, k, v] = d.ride.split('|'), g = gById(gid); if (!g) return; rideSet(g, k, v === '1'); save(); draw(); return toast(v === '1' ? 'Added to today' : 'Not today: it waits for the next day that fits'); }
  if (d.lessonday) { top.date = d.lessonday; if (R.screen) R.screen._swap = true; return draw(); }
  if (d.rmreg) {
    const g = gById(d.g); if (!g) return;
    undoTaught(g, d.rmreg); [S.rec, S.hw, S.saved, S.pend, S.rep, S.dbl || {}].forEach((m) => { if (m[g.id]) delete m[g.id][d.rmreg]; });
    save(); const p = lastLesson(g); top.date = p ? iso(p) : null; if (R.screen) R.screen._swap = true; toast('Register removed'); return draw();
  }
  if (d.regtoday !== undefined) { top.date = iso(TODAY); if (R.screen) R.screen._swap = true; return draw(); }
  if (d.addstu) { const n = val('tp-newstu'), g = gById(d.addstu); if (!n) return toast('Type the name first'); if (!g) return; const twin = sameName(g.students, n); g.students.push({ id: uid(), name: n, added: Date.now() }); save(); draw(); return toast(twin ? n + ' added. ' + twinNote(n) : n + ' added'); }
  if (d.taught) {
    const g = gById(d.taught), k = iso(TODAY), t = taughtOn(g, TODAY);
    if (t) { unmarkTaught(g, k); save(); draw(); return toast('Undone'); }
    markTaught(g, k); save(); draw();
    return toast(`Taught. ${g.name} moves to the next lesson.`);
  }
  if (d.owndone) { const g = gById(d.owndone), k = iso(TODAY), m = (S.ownDone[g.id] = S.ownDone[g.id] || {}); if (m[k]) delete m[k]; else m[k] = true; save(); draw(); return toast(m[k] ? 'Taught' : 'Undone'); }
  if (d.packshare) return packShare(d.packshare, d.pt);
  if (d.packshareall) return packShareAll(d.packshareall, d.pt);
  if (d.sharelink) return shareLink(d.sharelink, d.pt);
  if (d.book) return openSheet({ s: 'book', book: d.book });
  if (d.openbook) { try { localStorage.setItem('teacher-lastbook', d.openbook); } catch (err) { /* not needed */ } return openBook(d.openbook); } // remembered for Continue on Books
  if (d.rmbook) { if (!confirmTwice(b, 'Tap again to remove it')) return; const f = d.rmbook, was = S.files[f]; delete S.files[f]; save(); closeSheetNow(); return removedFile('Removed from the app', () => { S.files[f] = was; }, () => !!S.files[f], 'pdf:' + f); }
  if (d.play) return playAudio(b, d.play);
  if (d.openmat) return openMat(d.openmat);
  if (d.rmmat) { if (!confirmTwice(b, '')) return; const r = takeOut(S.mats, d.key, d.rmmat); if (!r) return; save(); draw(); return removedFile('Removed', r.back, () => Object.values(S.mats).some((l) => l.some((x) => x.id === d.rmmat)), 'mat:' + d.rmmat); }
  if (d.rmaudio) { if (!confirmTwice(b, '')) return; const r = takeOut(S.audio, C.levels[T.bookLvl].id, d.rmaudio); if (!r) return; if (playing === d.rmaudio) stopAudio(); save(); draw(); return removedFile('Removed', r.back, () => Object.values(S.audio).some((l) => l.some((x) => x.id === d.rmaudio)), 'audio:' + d.rmaudio); }
  if (d.rmlink) { if (!confirmTwice(b, '')) return; const r = takeOut(S.links, C.levels[T.bookLvl].id, d.rmlink); if (!r) return; save(); draw(); return payToast('Removed', r.back); }
  if (d.sheet) return openSheet({ s: d.sheet, g: d.g, key: d.key, kind: d.kind, sid: d.sid });
  if (d.closesheet !== undefined) return closeSheetNow();
  if (d.fLvl) { // 10 Nov (audit T29): a new program keeps the week and lesson when the new level has them, and says so when it can't
    keepForm(); const F = T.sheet.form; if (F.lvl === d.fLvl) return;
    const L2 = planned(d.fLvl) && lv(d.fLvl), w = L2 && +F.week <= L2.units.length ? +F.week : 1, max = L2 ? weekOf(d.fLvl, w).lessons.length : 3, l = w === +F.week ? Math.min(+F.les || 1, max) : 1;
    const moved = T.sheet.g && planned(F.lvl) && L2 && (w !== +F.week || l !== +F.les), was = `Week ${F.week} · ${dayWord(F.lvl)} ${F.les}`;
    Object.assign(F, { lvl: d.fLvl, week: w, les: l }); draw();
    if (moved) toast(`${LVNAME(d.fLvl)} has no ${was}. It is now Week ${w} · ${dayWord(d.fLvl)} ${l}: check it below.`);
    return;
  }
  if (d.fColor !== undefined) { keepForm(); T.sheet.form.color = d.fColor; b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); return; }
  if (d.fStep) { keepForm(); const F = T.sheet.form; if (d.fStep === '2' && !F.name) return toast('Give the group a name first'); F.step = +d.fStep; return draw(); }
  if (d.fColopen !== undefined) { keepForm(); T.sheet.form.colorOpen = true; return draw(); }
  if (d.opengrp) { const sec = b.closest('.tl-sec'), on = !sec.classList.contains('open'); T.open[d.opengrp] = on; sec.classList.toggle('open', on); b.setAttribute('aria-expanded', on); return; }
  if (d.fDay !== undefined) { keepForm(); const ds = T.sheet.form.days, k = +d.fDay; T.sheet.form.days = ds.includes(k) ? ds.filter((x) => x !== k) : [...ds, k].sort(); return draw(); }
  if (d.fAdd !== undefined) { keepForm(); addFormStudent(); return; }
  if (d.fRm !== undefined) { keepForm(); return formRemoveStudent(b, +d.fRm); }
  if (d.savegroup !== undefined) return saveGroup();
  if (d.delgroup) { // 10 Nov (audit T4): ask once, Undo for 8 seconds; what the group leaves behind is cleaned only after that
    if (!confirmTwice(b, 'Tap again to remove the group')) return;
    const i = S.groups.findIndex((g) => g.id === d.delgroup); if (i < 0) return;
    const g = S.groups[i]; S.groups.splice(i, 1); save(); T.sheet = null; T.push = [];
    unwind(); draw();
    payToast(`${g.name} removed`, () => { if (!S.groups.some((x) => x.id === g.id)) S.groups.splice(Math.min(i, S.groups.length), 0, g); });
    setTimeout(() => { if (!S.groups.some((x) => x.id === g.id)) { dropGroupData(g); save(); } }, 8500);
    return;
  }
  if (d.savelesson) { const v = { notes: val('f-notes'), link: val('f-link'), hw: val('f-hw') }; if (v.notes || v.link || v.hw) S.edits[d.savelesson] = v; else delete S.edits[d.savelesson]; save(); closeSheetNow(); return toast('Lesson saved'); }
  if (d.savemedia) return saveMedia(d.savemedia);
  if (d.backup !== undefined) return backup();
  if (d.usecopy) return useCopy(d.usecopy);
}
function confirmTwice(b, msg) {
  if (b._armed && Date.now() - b._armed < 3000) return true;
  b._armed = Date.now(); const old = b.innerHTML; if (msg) b.textContent = msg; else b.classList.add('armed');
  setTimeout(() => { if (b.isConnected) { b.innerHTML = old; b.classList.remove('armed'); } b._armed = 0; }, 3000);
  if (!msg) toast('Tap again to remove');
  return false;
}
// 10 Nov (audit T33): two students (or groups) with the same name are allowed, but the app says so, so they can be told apart
const sameName = (list, n) => list.some((x) => x.name.trim().toLowerCase() === n.trim().toLowerCase());
const twinNote = (n) => `There are now two "${n}" in this group. Add a last name to tell them apart.`;
function addFormStudent() {
  const n = val('f-stu'); if (!n) return;
  const twin = sameName(T.sheet.form.students, n);
  T.sheet.form.students.push({ id: uid(), name: n, added: Date.now() }); draw();
  if (twin) toast(twinNote(n));
  const inp = root.querySelector('#f-stu'); if (inp) inp.focus();
}
// 10 Nov (audit T2): the X next to a saved student in Edit group works like Remove on the student's page: ask once, then
// Undo for 8 seconds. A student who still owes money goes to his page instead, where "Stopped coming" keeps the money on the books.
function formRemoveStudent(b, i) {
  const s = T.sheet, F = s.form, x = F.students[i]; if (!x) return;
  const g = s.g && gById(s.g), st = g && g.students.find((t) => t.id === x.id);
  if (!st) { F.students.splice(i, 1); return draw(); } // added in this form and not saved yet: nothing to keep
  const owe = hasFee(g) ? ledger(g, st, ymOf(TODAY)).debt : 0, first = st.name.split(' ')[0];
  if (owe > 0) {
    if (sheetDirty(R.sheet)) return toast(`${first} still owes ${dMoney(owe)} so'm. Save the group first, then tap the X again.`);
    openSheet({ s: 'stu', g: g.id, sid: st.id });
    return toast(`${first} still owes ${dMoney(owe)} so'm. If ${first} stopped coming, choose "Stopped coming": the money stays on the books.`);
  }
  if (!confirmTwice(b, '')) return;
  removeStudent(g, st);
}
// Remove = gone from every month (g.gone keeps the name). Used by the X in Edit group and by Remove on the student's page.
function removeStudent(g, st) {
  const i = g.students.indexOf(st); if (i < 0) return;
  const formOf = () => (T.sheet && T.sheet.s === 'group' && T.sheet.g === g.id ? T.sheet.form : null);
  g.students.splice(i, 1); g.gone = [...(g.gone || []), st]; save();
  const F = formOf(), fi = F ? F.students.findIndex((x) => x.id === st.id) : -1;
  if (fi >= 0) { F.students.splice(fi, 1); draw(); }
  payToast(`${st.name} removed from ${g.name}`, () => {
    if (!g.students.includes(st)) g.students.splice(Math.min(i, g.students.length), 0, st);
    g.gone = (g.gone || []).filter((x) => x.id !== st.id);
    const F2 = formOf(); if (F2 && !F2.students.some((x) => x.id === st.id)) F2.students.splice(Math.min(fi < 0 ? i : fi, F2.students.length), 0, { ...st });
  });
}
// 10 Nov (audit T4): what a removed group leaves behind (registers, plan, fees, discounts, charges, its students' payments),
// cleaned once its 8-second Undo is over.
function dropGroupData(g) {
  const id = g.id, P = S.pay, sids = new Set([...g.students, ...(g.left || []), ...(g.gone || [])].map((s) => s.id));
  ['rec', 'hw', 'saved', 'taught', 'pend', 'rep', 'dbl', 'ownDone', 'cal', 'done', 'ride'].forEach((k) => { if (S[k]) delete S[k][id]; });
  delete P.plan[id];
  ['disc', 'dex'].forEach((k) => Object.keys(P[k] || {}).forEach((x) => { if (x.startsWith(id + '|')) delete P[k][x]; }));
  P.dsc = (P.dsc || []).filter((x) => x.gid !== id);
  const xs = P.extras.filter((x) => x.gid === id); P.extras = P.extras.filter((x) => x.gid !== id);
  xs.forEach((x) => Object.keys(P.xpaid).forEach((k) => { if (k.startsWith(x.id + '|')) delete P.xpaid[k]; }));
  P.pays = P.pays.filter((p) => !sids.has(p.sid));
  ['stuFee', 'from', 'lost'].forEach((k) => { if (P[k]) sids.forEach((sid) => delete P[k][sid]); });
  ['sfee', 'sdisc', 'sfree'].forEach((k) => Object.keys(P[k] || {}).forEach((x) => { if (sids.has(x.split('|')[0])) delete P[k][x]; }));
  S.pauses = S.pauses.filter((p) => { if (!p.gids.includes(id)) return true; p.gids = p.gids.filter((x) => x !== id); p.disc = p.disc.filter((x) => x.gid !== id); return p.gids.length > 0; }); // a break for this group only goes too ("no groups" would mean every group)
  const key = 'own-' + id; delete S.edits[key]; (S.mats[key] || []).forEach((a) => delFile('mat:' + a.id).catch(() => {})); delete S.mats[key];
}
function saveGroup() {
  keepForm(); const F = T.sheet.form; if (!F.name) return toast('Give the group a name');
  const old = T.sheet.g && gById(T.sheet.g);
  // 10 Nov (audit T26): an empty fee box no longer takes the fee away without a word: the first Save asks
  if (old && planOf(old) && !(+F.fee > 0) && !(T.sheet.noFee && Date.now() - T.sheet.noFee < 5000)) { T.sheet.noFee = Date.now(); return toast('The fee is empty. Tap Save again to remove the fee from this group.'); }
  const pending = val('f-stu'); if (pending) F.students.push({ id: uid(), name: pending, added: Date.now() });
  if (F.solo && !F.students.length && !(old && (old.left || []).length)) F.students.push({ id: uid(), name: F.name, added: Date.now() }); // 4 Dec: an individual saved with no student was a class with nobody in it (missing from Students, Payments, Units): the name is the student
  if (old && S.done && `${old.lvl}|${old.week}|${old.les}` !== `${F.lvl}|${+F.week || 1}|${+F.les || 1}`) delete S.done[old.id]; // 11 Nov: a new place in the course starts the list of taught lessons again
  const g = Object.assign(old || { id: uid(), created: Date.now(), gone: [], ci: newCi() }, { name: F.name, lvl: F.lvl, book: F.lvl === 'own' ? F.book || 'Own book' : '', days: F.days, time: (F.times || {})[[...F.days].sort((a, b) => a - b)[0]] || F.time || '15:00', times: Object.fromEntries(F.days.map((d) => [d, (F.times || {})[d] || F.time || '15:00'])), len: +F.len || 80, color: F.color || '', week: +F.week || 1, les: +F.les || 1, solo: !!F.solo });
  if (old && g.lens && !(+F.len === (T.sheet.form.len0 || +F.len))) delete g.lens; // a new length for all days replaces the per-day lengths from Budget
  if (g.lens) Object.keys(g.lens).forEach((d) => { if (!g.days.includes(+d)) delete g.lens[d]; });
  // 10 Nov (audit T2): nobody is dropped here any more. The X removes a saved student at once (with Undo); a student who left
  // while the form was open stays in g.left, and one added somewhere else while it was open is kept.
  const was = old ? old.students : [], left = new Set([...(g.left || []), ...(g.gone || [])].map((s) => s.id)), inForm = new Set(F.students.map((s) => s.id));
  g.students = [...F.students.filter((s) => !left.has(s.id)), ...was.filter((s) => !inForm.has(s.id))];
  if (planned(g.lvl)) { const p = advance(g, 0); g.week = p.w; g.les = p.l; }
  if (!old) S.groups.push(g);
  if (+F.fee > 0) S.pay.plan[g.id] = F.feeKind === 'single' ? { kind: 'single', rate: +F.fee } : { kind: 'group', fee: +F.fee }; else delete S.pay.plan[g.id];
  save(); closeSheetNow();
  const twin = sameName(S.groups.filter((x) => x !== g), g.name); // T33
  toast((old ? 'Group saved' : `${g.name} added`) + (twin ? `. Another group is also called "${g.name}": a different name tells them apart.` : ''));
}
async function saveMedia(kind) {
  const n = val('f-mname'), id = C.levels[T.bookLvl].id;
  if (kind === 'audio') {
    const inp = root.querySelector('#f-mfile'), file = inp && inp.files[0];
    if (!file) return toast('Choose an audio file');
    const a = { id: uid(), name: n || file.name.replace(/\.[^.]+$/, ''), size: file.size };
    try { await putFile('audio:' + a.id, file); } catch (e) { return toast('Could not keep the file: not enough space?'); }
    (S.audio[id] = S.audio[id] || []).push(a); T.bookSeg = 'audio';
  } else {
    const u = val('f-murl'); if (!n || !u) return toast('Add a name and a link');
    (S.links[id] = S.links[id] || []).push({ id: uid(), name: n, url: u }); T.bookSeg = 'video';
  }
  save(); closeSheetNow(); toast('Added');
}
// 10 Nov (audit T32): a removed file, recording or link can be brought back for 8 seconds; the file itself is deleted only after that
function takeOut(box, key, id) { // take one item out of box[key]; back() puts it where it was
  const list = box[key] || [], i = list.findIndex((a) => a.id === id); if (i < 0) return null;
  const a = list[i]; box[key] = list.filter((x) => x !== a); if (!box[key].length) delete box[key];
  return { back: () => { const l = box[key] || (box[key] = []); if (!l.some((x) => x.id === a.id)) l.splice(Math.min(i, l.length), 0, a); } };
}
function removedFile(msg, back, isBack, fileKey) { payToast(msg, back); setTimeout(() => { if (!isBack()) delFile(fileKey).catch(() => {}); }, 8500); }
// 10 Nov (audit T23): one recording plays at a time; its address is freed when it ends or stops, it stops when you leave Books,
// and its button keeps "Pause" after a redraw (pgBooks reads `playing`).
let player = null, playing = null, playerUrl = '';
function stopAudio() {
  if (player) { player.onended = null; player.pause(); }
  if (playerUrl) URL.revokeObjectURL(playerUrl);
  player = null; playing = null; playerUrl = '';
  if (root) root.querySelectorAll('[data-play]').forEach((x) => { x.innerHTML = ic('Play'); });
}
async function playAudio(btn, id) {
  const again = playing === id && player; stopAudio(); if (again) return;
  const blob = await getFile('audio:' + id).catch(() => null); if (!blob) return toast('The file is missing; add it again');
  stopAudio(); // another tap may have started one while the file was loading
  playerUrl = URL.createObjectURL(blob); player = new Audio(playerUrl); playing = id;
  const b = root.querySelector(`[data-play="${id}"]`) || btn; b.innerHTML = ic('Pause');
  player.onended = () => stopAudio();
  player.play().catch(() => { stopAudio(); toast('Could not play this file'); });
}
async function openBook(f) {
  const blob = await getFile('pdf:' + f).catch(() => null); if (!blob) return toast('The PDF is missing; add it again');
  const file = new File([blob], f, { type: 'application/pdf' });
  const url = URL.createObjectURL(file), w = window.open(url, '_blank');
  if (!w && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: f }); } catch (e) { /* closed */ } }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function pickBook(input) {
  const f = input.dataset.pickbook, file = input.files[0]; if (!file) return;
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast('Choose a PDF file');
  toast('Adding…');
  try { await putFile('pdf:' + f, file); } catch (e) { return toast('Could not keep the PDF: not enough space?'); }
  S.files[f] = { size: file.size, at: Date.now() }; save(); draw(); toast('Added to the app');
}
async function pickMat(input) {
  const key = input.dataset.pickmat, files = [...input.files]; if (!files.length) return;
  toast('Adding…'); const xs = S.mats[key] || [];
  for (const file of files) {
    const a = { id: uid(), name: file.name, size: file.size, type: file.type || '' };
    try { await putFile('mat:' + a.id, file); } catch (e) { toast('Could not keep the file: not enough space?'); break; }
    xs.push(a);
  }
  if (xs.length) S.mats[key] = xs; save(); draw(); toast(files.length > 1 ? 'Files added' : 'File added');
}
async function openMat(id) {
  const a = Object.values(S.mats).flat().find((x) => x.id === id), blob = await getFile('mat:' + id).catch(() => null);
  if (!a || !blob) return toast('The file is missing on this phone; add it again');
  const file = new File([blob], a.name, { type: a.type || blob.type }), url = URL.createObjectURL(file);
  // pictures, PDFs, recordings and videos open in the phone's viewer; Word, PowerPoint and others go to the app that opens them
  const shown = /^(image|audio|video|text)\//.test(file.type) || /pdf/.test(file.type);
  const w = shown ? window.open(url, '_blank') : null;
  if (!w) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: a.name }); } catch (e) { /* closed */ } }
    else { const l = document.createElement('a'); l.href = url; l.download = a.name; document.body.appendChild(l); l.click(); l.remove(); }
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function backup() {
  const blob = new Blob([JSON.stringify({ app: 'teacher', v: 1, at: new Date().toISOString(), data: S }, null, 1)], { type: 'application/json' });
  const name = `teacher-backup-${iso(new Date())}.json`, file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return toast('Backup ready'); } catch (e) { if (e && e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast('Backup saved to Downloads');
}
async function restore(input) {
  const file = input.files[0]; if (!file) return;
  try {
    const j = JSON.parse(await file.text()), data = j && j.app === 'teacher' ? j.data : j && Array.isArray(j.groups) ? j : null;
    if (!data) return toast('This is not a Teacher backup file');
    await replaceAll(data, 'a restore'); T.push = []; T.sheet = null; unwind();
    draw(); toast('Backup restored');
  } catch (e) { toast('Could not read this file'); }
}
async function useCopy(key) {
  try { const json = await copyJson(key); if (!json) return toast('This copy is missing'); await replaceAll(JSON.parse(json), 'going back to a copy'); T.sheet = null; T.push = []; unwind(); draw(); toast('Copy restored'); }
  catch (e) { toast('Could not open this copy'); }
}
function onChange(e) {
  const t = e.target;
  if (home2Change(t)) return;
  if (t.dataset.pickbook) return pickBook(t);
  if (t.dataset.pickmat) return pickMat(t);
  if (t.dataset.restore !== undefined) return restore(t);
  if (t.dataset.profile !== undefined) { const nm = root.querySelector('#f-pname'), ro = root.querySelector('#f-prole'); profileSet({ name: (nm ? nm.value : '').trim().slice(0, 40), role: (ro ? ro.value : '').trim().slice(0, 40) }); return draw(); }
}
function onKey(e) {
  const sc = R.screen && R.screen._sc;
  if (sc && sc.s === 'big' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === ' ')) { e.preventDefault(); const key = bigKey(sc), st = T.big[key]; if (e.key === ' ' && st && !st.shown) { st.shown = true; return draw(); } return bigMove(key, e.key === 'ArrowLeft' ? -1 : 1); }
  if (e.key !== 'Enter') return;
  if (e.target.id === 'f-stu') { e.preventDefault(); keepForm(); addFormStudent(); }
  if (e.target.id === 'tp-newstu') { e.preventDefault(); const b = root.querySelector('[data-addstu]'); if (b) b.click(); }
}

// The first lesson screen and sheet a phone draws are slow (fonts, shapes, styles drawn for the first time).
// Draw one of each invisibly when the app is idle, so the first real tap opens as fast as the next ones.
function prewarm() {
  const run = () => {
    if (T.sheet || T.push.length) return;
    // 22 Nov: ONE piece per idle moment (all five at once froze the phone for about a second right after opening)
    const parts = [() => scWeek({ lvl: 'B2', w: 3 }), () => scLesson({ lvl: 'B2', w: 8, l: 3 }), () => scLesson({ lvl: 'A2', w: 1, l: 1 }), () => scLesson({ lvl: 'I2', w: 1, l: 1 }), () => `<div class="tp-sheet show"><div class="panel">${sheetGroup({})}</div></div>`];
    const one = (i) => { if (i >= parts.length || T.sheet || T.push.length) return; const el = document.createElement('div'); el.className = 'tp-push still'; el.style.visibility = 'hidden'; el.setAttribute('aria-hidden', 'true'); try { el.innerHTML = parts[i](); R.screens.appendChild(el); void el.offsetHeight; } catch (e) { /* skip */ } requestAnimationFrame(() => requestAnimationFrame(() => { el.remove(); ('requestIdleCallback' in window) ? requestIdleCallback(() => one(i + 1), { timeout: 3000 }) : setTimeout(() => one(i + 1), 200); })); };
    one(0);
  };
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2000 }); else run();
  lvIdle(1); lvIdle(3); // the levels beside the current one on Units and Books, ready for a swipe
}

// ---------- start ----------
async function start() {
  root = document.getElementById('tp');
  try { history.replaceState({ tp: 0 }, ''); } catch (e) { /* fine without */ } // a fresh start has nothing open
  const hadQuick = loadQuick();
  draw(); lightsPlay(R.pages[T.tab]);
  root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('keydown', onKey);
  const took = await startSecond(hadQuick); if (took) draw();
  if (window.quickBad && typeof f17Damaged === 'function') f17Damaged(took);
  makeCopy('day');
  // 13 Dec (audit T1): no hidden "get ready" screens at the start; on a phone they cost more than they saved
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* the browser decides */ }
  setInterval(clockRefresh, 15000);
}
// 10 Nov (audit T13): Home's "in 25 min / Now / ends in 40 min / Not marked" follow the clock, and a new day starts at midnight
// even when the app stays open. Every 15 s: registers that should open now (checkLocks); once a minute, Home is drawn again
// only if what it shows has changed.
let minuteSig = '';
function clockRefresh() {
  if (document.hidden || !R) return;
  const now = new Date(), day = midnight(now);
  if (iso(day) !== iso(TODAY)) { TODAY = day; makeCopy('day'); minuteSig = ''; return draw(); }
  checkLocks();
  const sig = iso(day) + ' ' + now.getHours() + ':' + now.getMinutes(); if (sig === minuteSig) return; minuteSig = sig;
  if (T.tab === 0 && !T.push.length && !T.sheet && !R.sliding && safe(PAGES[0]) !== R.pages[0]._html) draw();
}
// 10 Nov (audit T50): ONE visibilitychange handler (there were six in store, bridge, home2, leave and here, each drawing on its own).
// Leaving: the second copy is written at once and Budget gets the newest list. Coming back: a new day, Budget's schedule changes
// and lessons that ended meanwhile are taken in quietly, then the app draws once.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (next) writeSecond(); publishRoster(); return; }
  if (!root || !R) return;
  const now = midnight(new Date()); if (iso(now) !== iso(TODAY)) { TODAY = now; makeCopy('day'); }
  lessonPull(true);
  if (typeof clockTick === 'function') clockTick(true); // js/leave.js
  draw();
});
window.addEventListener('error', (e) => { // 10 Nov (audit T19): only for a mistake in this app's own scripts, not harmless browser messages
  const f = String((e && e.filename) || '');
  if (!f.startsWith(location.origin) || /\/media\/|pdf\.worker|pdf\.min/.test(f) || /ResizeObserver/.test(e.message || '')) return;
  try { toast('Something went wrong: ' + (e.message || 'error')); } catch (_) { /* ignore */ }
});
// 9 Nov: the first screen is drawn only after ALL the scripts have loaded (the newer Home code is in the files after this one).
// Before, the app drew the old Home at once and swapped in the new one half a second later.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
