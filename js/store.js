'use strict';
/* Saving. Everything stays on this phone; nothing is sent anywhere.
   - localStorage "teacher-app-v1" is the quick copy the app opens from.
   - IndexedDB "teacher-app" holds a second copy (written a moment after every change), automatic copies
     (one a day, kept two weeks, plus the first copy of each month for a year, plus one just before a
     backup is restored) and the files you attach (PDF books, audio).
   - Every save has a number (S.rev); at start the newer of the two copies wins.
   Budget and Notes live on the same site: they use "budget-…" / "notes-…" names, so nothing here touches them. */

const KEY = 'teacher-app-v1', DBN = 'teacher-app', COPY_DAYS = 14, COPY_MONTHS = 12;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Fees: see js/fees.js. start = the first month the app counts fees (months before it are never shown as unpaid).
const localYm = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }; // 10 Nov (audit T21): this phone's month, not the UTC month
const blankPay = () => ({ start: localYm(), plan: {}, stuFee: {}, disc: {}, sdisc: {}, sfee: {}, dex: {}, pays: [], extras: [], xpaid: {} });
const blank = () => ({ v: 1, rev: 0, groups: [], rec: {}, hw: {}, saved: {}, taught: {}, edits: {}, links: {}, audio: {}, files: {}, mats: {}, ownDone: {}, rep: {}, dbl: {}, pend: {}, pauses: [], pay: blankPay(), created: Date.now() });
let S = blank(), topRev = 0, quickFailed = false;

function normalize(d) {
  const out = Object.assign(blank(), d && typeof d === 'object' ? d : {});
  for (const k of ['rec', 'hw', 'saved', 'taught', 'edits', 'links', 'audio', 'files', 'mats', 'ownDone', 'rep', 'pend']) if (!out[k] || typeof out[k] !== 'object' || Array.isArray(out[k])) out[k] = {};
  { const o = out.once && typeof out.once === 'object' && !Array.isArray(out.once) ? out.once : {}, w = {}; Object.keys(o).forEach((id) => { const x = o[id]; if (x && Array.isArray(x.off) && x.add && typeof x.add === 'object') w[id] = { off: x.off.map(String), add: x.add }; }); out.once = w; } // one-date changes from Budget's schedule
  out.pauses = (Array.isArray(out.pauses) ? out.pauses : []).filter((x) => x && /^\d{4}-\d\d-\d\d$/.test(x.from) && /^\d{4}-\d\d-\d\d$/.test(x.to) && x.from <= x.to).map((x) => ({ id: String(x.id || uid()), from: x.from, to: x.to, label: String(x.label || '').slice(0, 40), gids: Array.isArray(x.gids) ? x.gids.map(String) : [], disc: (Array.isArray(x.disc) ? x.disc : []).filter((d) => d && d.gid && /^\d{4}-\d\d$/.test(d.ym) && +d.amount > 0).map((d) => ({ gid: String(d.gid), ym: d.ym, amount: +d.amount })) })); // breaks: no lessons from..to (gids empty = every group)
  if (!Array.isArray(out.groups)) out.groups = [];
  out.groups = out.groups.filter((g) => g && typeof g === 'object').map((g, i) => ({
    ci: Number.isInteger(g.ci) && g.ci >= 0 ? g.ci : i, // 10 Nov: the group's own color number, kept from when it was made (a group from before keeps its place)
    id: String(g.id || uid()), name: String(g.name || 'Group'), lvl: !g.lvl || g.lvl === 'A1' ? 'A2' : String(g.lvl) /* 23 Dec: Beginner was removed (21 Dec); such a group starts Elementary */, book: String(g.book || ''),
    days: Array.isArray(g.days) ? g.days.map(Number).filter((x) => x >= 0 && x <= 6) : [],
    time: /^\d\d:\d\d$/.test(g.time) ? g.time : '15:00', len: Math.min(240, Math.max(20, +g.len || 80)),
    ...(g.lens && typeof g.lens === 'object' ? { lens: Object.fromEntries(Object.entries(g.lens).filter(([k, v]) => /^[0-6]$/.test(k) && +v >= 5 && +v <= 600).map(([k, v]) => [k, Math.round(+v)])) } : {}),
    ...(g.times && typeof g.times === 'object' ? { times: Object.fromEntries(Object.entries(g.times).filter(([k, v]) => /^[0-6]$/.test(k) && /^\d\d:\d\d$/.test(v))) } : {}), week: g.lvl === 'A1' ? 1 : Math.max(1, +g.week || 1), les: g.lvl === 'A1' ? 1 : Math.min(8, Math.max(1, +g.les || 1)) /* 4 Nov 2026: IELTS Turbo weeks have 4 lessons; advance() keeps it in range */,
    students: (Array.isArray(g.students) ? g.students : []).map((s) => (typeof s === 'string' ? { id: uid(), name: s } : { id: String(s.id || uid()), name: String(s.name || ''), ...(s.added ? { added: +s.added } : {}), ...(/^\d{4}-\d\d$/.test(s.until || '') ? { until: s.until } : {}) })).filter((s) => s.name),
    left: (Array.isArray(g.left) ? g.left : []).filter((s) => s && s.id && s.name && /^\d{4}-\d\d$/.test(s.until || '')).map((s) => ({ id: String(s.id), name: String(s.name), until: s.until, ...(s.added ? { added: +s.added } : {}) })), // students who stopped coming: their old months stay on the books
    color: String(g.color || ''), gone: Array.isArray(g.gone) ? g.gone : [], created: g.created || Date.now(), ...(g.solo ? { solo: true } : {}),
  }));
  // 4 Dec 2026: an individual saved with no student (the name only) gets the name as its student, so Students, Payments and Units show it
  out.groups.forEach((g) => { if (g.solo && !g.students.length && !g.left.length && !g.gone.length) g.students.push({ id: g.id + 's', name: g.name, added: +g.created || Date.now() }); });
  // 23 Nov 2026 (teacher): Round-Up Starter restarted with the new 1-2-weeks-ahead plan; once, every Round-Up group goes back to week 1 lesson 1 (24 Nov).
  if (!out.ruNew2311) { out.groups.forEach((g) => { if (g.lvl === 'RU') { g.week = 1; g.les = 1; } }); out.ruNew2311 = 1; }
  const P = out.pay && typeof out.pay === 'object' && !Array.isArray(out.pay) ? out.pay : {}, bp = blankPay();
  const first = /^\d{4}-\d\d$/.test(P.start) ? P.start : bp.start; // 27 Oct 2026: fees count from September (once; after that the saved start is kept)
  out.pay = { start: P.sep26 ? first : (first > '2026-09' ? '2026-09' : first), sep26: 1, pays: Array.isArray(P.pays) ? P.pays.filter((x) => x && x.sid && x.date && +x.amount > 0).map((x) => ({ ...x, amount: +x.amount })) : [] };
  for (const k of ['plan', 'stuFee', 'disc', 'sdisc', 'sfee', 'sfree', 'dex', 'xpaid', 'from', 'lost', 'forgive']) out.pay[k] = P[k] && typeof P[k] === 'object' && !Array.isArray(P[k]) ? P[k] : {};
  // 30 Nov 2026: these two were dropped here on every start, so 'pays by the lesson / by the month' went back after the app reopened
  { const H = P.shist && typeof P.shist === 'object' && !Array.isArray(P.shist) ? Object.fromEntries(Object.entries(P.shist).map(([k, v]) => [k, (Array.isArray(v) ? v : []).filter((x) => x && /^\d{4}-\d\d$/.test(x.from) && (x.mode === 'single' || x.mode === 'group')).map((x) => ({ from: x.from, mode: x.mode, price: x.price == null || !(+x.price >= 0) ? null : +x.price }))]).filter(([, v]) => v.length)) : {}; if (Object.keys(H).length) out.pay.shist = H; } // S.pay.shist (fix19.js): each student's way of paying, by month
  if (P.pick && typeof P.pick === 'object' && !Array.isArray(P.pick)) out.pay.pick = P.pick; // S.pay.pick (fix30.js): the lesson days you chose as paid
  out.pay.dsc = Array.isArray(P.dsc) ? P.dsc.filter((d) => d && d.id && d.gid && Array.isArray(d.months) && d.months.length && +d.v > 0 && (d.kind === 'pct' || d.kind === 'sum')).map((d) => ({ ...d, v: +d.v, sid: d.sid || null })) : []; // 4 Nov: discounts for chosen months (js/discount.js)
  out.pay.fresh1 = +P.fresh1 || 0; // the one fresh start of payments (30 Oct 2026): kept in the data only; nothing acts on it any more (10 Nov)
  out.pay.extras = Array.isArray(P.extras) ? P.extras.filter((x) => x && x.id && x.gid && +x.amount > 0) : []; // extra charges: a book, a trip...
  // 11 Nov 2026 (lessons that move): S.cal[group] = { st: { date: 'cancel' | 'moved' | 'done' }, add: { date: true }, off: { date: true } } (individual students AND groups);
  // S.done[group] = { 'week-lesson': 'YYYY-MM-DD' } (IELTS Turbo: lessons taught); S.ride[group] = { date: 0 } (the missed short lesson: "Not today")
  const okMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  out.cal = okMap(out.cal) ? Object.fromEntries(Object.entries(out.cal).filter(([, c]) => okMap(c)).map(([id, c]) => [id, { ...c, st: okMap(c.st) ? c.st : {}, add: okMap(c.add) ? c.add : {}, off: okMap(c.off) ? c.off : {} }])) : {};
  for (const k of ['done', 'ride']) out[k] = okMap(out[k]) ? Object.fromEntries(Object.entries(out[k]).filter(([, m]) => okMap(m))) : {};
  out.rev = +out.rev || 0;
  if (!out.lsm || typeof out.lsm !== 'object' || Array.isArray(out.lsm)) out.lsm = {}; // lesson record: what both apps last agreed on, per group
  return out;
}

// ---------- IndexedDB ----------
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((resolve, reject) => {
    let r;
    try { r = indexedDB.open(DBN, 1); } catch (e) { reject(e); return; }
    r.onupgradeneeded = () => { for (const s of ['data', 'copies', 'info', 'files']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbP = null; }; d.onclose = () => { dbP = null; }; resolve(d); };
    r.onerror = () => { dbP = null; reject(r.error); };
    r.onblocked = () => { dbP = null; reject(new Error('Storage is busy')); };
  });
  return dbP;
}
async function tx(names, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(names, mode), req = fn(names.map((n) => t.objectStore(n)));
    let out;
    if (req) req.onsuccess = () => { out = req.result; };
    t.oncomplete = () => resolve(out);
    t.onerror = t.onabort = () => reject(t.error || new Error('Storage error'));
  });
}
const idbGet = (store, key) => tx([store], 'readonly', ([s]) => s.get(key));
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// ---------- saving ----------
let gate = Promise.resolve(), next = null, timer = 0;
function save() {
  S.rev = topRev = Math.max(topRev, S.rev) + 1;
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); quickFailed = false; } catch (e) { quickFailed = true; }
  next = { rev: S.rev, json };
  clearTimeout(timer);
  timer = setTimeout(writeSecond, quickFailed ? 0 : 400);
}
async function writeSecond() {
  clearTimeout(timer); timer = 0;
  await gate.catch(() => {});
  const k = next; if (!k) return; next = null;
  try {
    await tx(['data'], 'readwrite', ([s]) => s.put({ rev: k.rev, at: Date.now(), json: k.json }, 'main'));
    if (quickFailed) { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ } }
  } catch (e) { if (quickFailed) toast('Could not save on this phone. Free up some space.'); }
}
// leaving the app: write the second copy at once (the visibilitychange part is in app.js's one handler, 10 Nov)
window.addEventListener('pagehide', () => { if (next) writeSecond(); });

// ---------- start ----------
function loadQuick() {
  try { const raw = localStorage.getItem(KEY); if (raw) { S = normalize(JSON.parse(raw)); topRev = S.rev; return true; } } catch (e) { window.quickBad = true; /* damaged: the second copy decides */ }
  return false;
}
// Resolves true when the second copy was newer and has been taken.
function startSecond(hadQuick) {
  let took = false;
  gate = (async () => {
    let main = null;
    try { main = await withTimeout(idbGet('data', 'main'), 4000); } catch (e) { return; }
    if (main && typeof main.json === 'string' && (+main.rev || 0) > S.rev) {
      try { S = normalize(JSON.parse(main.json)); S.rev = +main.rev; topRev = Math.max(topRev, S.rev); took = true; } catch (e) { /* keep the quick copy */ }
    } else if (!main && hadQuick) next = next || { rev: S.rev, json: JSON.stringify(S) };
  })();
  return gate.then(() => {
    if (took) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* the second copy still has it */ } }
    else if (next && !timer) timer = setTimeout(writeSecond, 400);
    return took;
  });
}

// ---------- automatic copies ----------
const isoNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hasData = () => S.groups.length > 0 || Object.keys(S.edits).length > 0;
async function makeCopy(why, note = '') {
  if (!hasData()) return;
  const day = isoNow(), t = new Date(), key = why === 'day' ? day : `${day}T${String(t.getHours()).padStart(2, '0')}${String(t.getMinutes()).padStart(2, '0')}${String(t.getSeconds()).padStart(2, '0')}`;
  try {
    await gate;
    const info = { at: Date.now(), why, note, groups: S.groups.length, students: S.groups.reduce((a, g) => a + g.students.length, 0) }, json = JSON.stringify(S);
    await tx(['copies', 'info'], 'readwrite', ([c, i]) => {
      if (why === 'day') { const r = i.get(key); r.onsuccess = () => { if (!r.result) { c.put(json, key); i.put(info, key); } }; return null; }
      c.put(json, key); i.put(info, key); return null;
    });
    const keys = (await tx(['info'], 'readonly', ([s]) => s.getAllKeys())).map(String).sort();
    const recent = new Date(Date.now() - COPY_DAYS * 864e5).toISOString().slice(0, 10), d0 = new Date(); d0.setMonth(d0.getMonth() - COPY_MONTHS);
    const oldest = d0.toISOString().slice(0, 7), months = new Set(), drop = [];
    for (const k of keys) { if (k.slice(0, 10) >= recent) continue; const m = k.slice(0, 7); if (k.length === 10 && m >= oldest && !months.has(m)) { months.add(m); continue; } drop.push(k); }
    if (drop.length) await tx(['copies', 'info'], 'readwrite', ([c, i]) => { drop.forEach((k) => { c.delete(k); i.delete(k); }); return null; });
  } catch (e) { /* no IndexedDB: the quick copy and backup files still work */ }
}
async function copyList() {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction('info', 'readonly'), s = t.objectStore('info'); let keys = [], vals = [];
    s.getAllKeys().onsuccess = (e) => { keys = e.target.result; };
    s.getAll().onsuccess = (e) => { vals = e.target.result; };
    t.oncomplete = () => resolve(keys.map((k, i) => ({ key: String(k), ...vals[i] })).sort((a, b) => b.at - a.at));
    t.onerror = t.onabort = () => reject(t.error || new Error('Storage error'));
  });
}
const copyJson = (key) => idbGet('copies', key);

// Replace everything (a backup file or an automatic copy); a copy of what was there is kept first.
async function replaceAll(data, note) {
  const d = normalize(data);
  await makeCopy('before', note);
  d.rev = Math.max(topRev, S.rev) + 1;
  S = d; topRev = d.rev;
  save();
}

// ---------- attached files (PDF books, audio) ----------
const putFile = (key, blob) => tx(['files'], 'readwrite', ([s]) => s.put(blob, key));
const getFile = (key) => idbGet('files', key);
const delFile = (key) => tx(['files'], 'readwrite', ([s]) => s.delete(key));
