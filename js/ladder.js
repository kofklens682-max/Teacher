'use strict';
/* The Ladder course (Elementary A2 + Pre-Intermediate B1, made by drafts\Ladder\to_app.js).
   21 Dec 2026 (user, after the phone test):
   - Each group / student has its OWN course next to the official one. Grammar (Murphy) follows the week; the READING texts and the
     EEW units are a list each group moves through at its own pace (S.prog[group] = { rd: next text, ew: next EEW unit }).
     A strong new student put on week 7 still starts the reading day with the FIRST texts.
   - The lesson report: one short line per thing (tap or swipe: done / not done), "Texts read" with − / + (read 2 extra, 1 or none).
     It is a real sheet, so the phone's Back closes it. Marking a lesson taught saves the plan as done at once (so the next lesson
     already moves on), then the report opens to correct it.
   - A lesson that is no longer taught (undo, stay on this lesson) gives its texts back by itself (ladSync).
   - Your classes show only this week + the next 2. */
// Only Slides (this day's own decks) + Notes sheet (PDF) per day
PK_KINDS.unshift(['sl', 'Slides', 'Only today · tap or → for the next step'], ['tq', 'Speaking questions', 'PDF · A4 · open questions for you to ask'], ['nn', 'Notes sheet', 'PDF · A4 · the student fills it in']);
const ladOn = (L) => !!(L && L.lad);
const ladCarry = (g) => ((g && S.carry && S.carry[g.id]) || []).filter((c) => !c.st); // c.st = an old 10.49/10.50 line ("Slides: …"), not shown
const LAD_RC = { 'L&L': '#30A46C', 'F&F': '#F76B15', 'T&N': '#8E4EC6' }, LAD_EW = '#0A84FF';
const ladIsText = (r) => !!LAD_RC[r[0]], ladIsEew = (r) => /^EEW/.test(r[0]);
// a group that changes level starts that level's texts from the beginning
function ladProg(g) { if (!S.prog || typeof S.prog !== 'object') S.prog = {}; const p = S.prog[g.id]; if (!p || typeof p !== 'object' || (p.lvl && p.lvl !== g.lvl)) S.prog[g.id] = { rd: 0, ew: 0, lvl: g.lvl }; else p.lvl = g.lvl; return S.prog[g.id]; }
const ladSeq = (L) => L._seq || (L._seq = L.units.flatMap((u) => u.lessons.map((l) => ({ w: u.n, l: l.n, les: l }))));
const ladIdx = (L, w, l) => ladSeq(L).findIndex((x) => x.w === w && x.l === l);
const ladRecs = (g) => { S.lrep = S.lrep || {}; return (S.lrep[g.id] = S.lrep[g.id] || {}); };
// a lesson whose "taught" was taken back (undo) gives its texts / units back. Moving a student back a few weeks does NOT:
// the texts they really read stay read.
function ladSync(g) {
  const L = lv(g.lvl); if (!ladOn(L)) return; const R = ladRecs(g), p = ladProg(g), tg = S.taught[g.id] || {}; let ch = false;
  for (const k of Object.keys(R)) { const r = R[k]; if (!r.k || tg[r.k] || r.lvl && r.lvl !== g.lvl) continue;
    p.rd = Math.max(0, p.rd - (r.rd || 0)); p.ew = Math.max(0, p.ew - (r.ew || 0)); delete R[k]; ch = true;
    const [w, n] = k.split('-'), cur = ((S.carry && S.carry[g.id]) || []).filter((c) => c.from !== `W${w} D${n}`);
    const back = (r.cb || []).filter((c) => r.items && r.items[c.t] && !cur.some((x) => x.t === c.t && x.from === c.from)); // 23 Dec: ticked in the lesson that was undone = not done again
    if (S.carry && (S.carry[g.id] || back.length)) S.carry[g.id] = [...back, ...cur]; }
  if (ch) save();
}
const ladTextRow = (t) => [t[0], LAD_RC[t[0]] || '#30A46C', `${t[1]} · ${t[2]}`, `p.${t[3]}–${t[4]}`];
const ladEewRow = (e) => ['EEW 1', LAD_EW, `Unit ${e[0]}`, `p.${e[1]}–${e[2]}`];
// the rows of "Today's pages" for this group: grammar from the week, texts + EEW from where THIS group really is
function ladRows(L, u, l, g) {
  if (!ladOn(L) || !l.bk) return [];
  if (!g || !L.rd) return l.bk;
  ladSync(g);
  const rec = ladRecs(g)[`${u.n}-${l.n}`], i = ladIdx(L, u.n, l.n), now = ladIdx(L, g.week, g.les);
  if (rec && rec.rows) return rec.rows;
  if (i < now || now < 0) return l.bk; // an old lesson with no report: the course as planned
  let rd = ladProg(g).rd, ew = ladProg(g).ew; const seq = ladSeq(L);
  for (let k = now; k < i; k++) { rd += seq[k].les.rdN || 0; ew += seq[k].les.ewN || 0; }
  const keep = l.bk.filter((r) => !ladIsText(r) && !ladIsEew(r)), texts = L.rd.slice(rd, rd + (l.rdN || 0)).map(ladTextRow);
  const eew = l.ewN ? (L.ew[ew] ? [ladEewRow(L.ew[ew])] : [['EEW 1', LAD_EW, 'Book finished', '']]) : [];
  const done = l.rdN && !texts.length ? [['Texts', '#30A46C', 'All texts are read 🎉', '']] : [];
  return [...texts, ...done, ...eew, ...keep];
}
// the rows of lesson index i as if the group were still on lesson index i0 (used right after a double lesson moved it on)
function ladRowsAt(L, u, l, g, i0, i) {
  let rd = ladProg(g).rd, ew = ladProg(g).ew; const seq = ladSeq(L);
  const keep = l.bk.filter((r) => !ladIsText(r) && !ladIsEew(r)), texts = L.rd.slice(rd, rd + (l.rdN || 0)).map(ladTextRow);
  return [...texts, ...(l.ewN && L.ew[ew] ? [ladEewRow(L.ew[ew])] : []), ...keep];
}
// one short line from the rows: "L&L 1–3 · p.6–11", "Murphy 13, 35 · mini 61", "EEW 7 · p.43–48 · L&L 4 · p.12–13"
function ladPagesOf(rows) {
  const t = rows.filter(ladIsText), m = rows.filter((r) => r[0] === 'Murphy'), mi = rows.filter((r) => r[0] === 'Mini'), e = rows.filter(ladIsEew).filter((r) => r[3]);
  const num = (r) => r[2].split(' · ')[0], unit = (r) => r[3].replace('Unit ', '');
  const txt = t.length ? `${t[0][0]} ${num(t[0])}${t.length > 1 ? '–' + num(t[t.length - 1]) : ''} · p.${t[0][3].split('–')[0].slice(2)}–${t[t.length - 1][3].split('–')[1]}` : '';
  return [m.length ? `Murphy ${m.map(unit).join(', ')}` : '', e.length ? `EEW ${e[0][2].replace('Unit ', '')} · ${e[0][3]}` : '', txt, mi.length ? `mini ${mi.map(unit).join(', ')}` : ''].filter(Boolean).join(' · ') || rows.map((r) => r[2]).join(' · ');
}
const ladPages = (L, u, l, g) => (ladOn(L) ? ladPagesOf(ladRows(L, u, l, g)) : l.pages || '');
// Day 2 "Reading · L&L 1–3", Day 3 "Words · EEW unit 1" for THIS group
function ladSub(L, u, l, g) {
  if (!ladOn(L) || !g || l.n === 1) return l.subtopic; const rows = ladRows(L, u, l, g), t = rows.filter(ladIsText), e = rows.filter(ladIsEew);
  if (l.n === 2) return t.length ? `Reading · ${t[0][0]} ${t[0][2].split(' · ')[0]}${t.length > 1 ? '–' + t[t.length - 1][2].split(' · ')[0] : ''}` : 'Reading';
  return e.length && e[0][3] ? `Words · EEW ${e[0][2].toLowerCase()}` : 'Words';
}

// 23 Dec: two short lines so the repetition and the homework are never forgotten (from the course plans + this group's own pages)
function ladHome(rows, l) {
  const u = rows.filter((r) => (r[0] === 'Murphy' || r[0] === 'Mini') && r[3] !== 'our slides').map((r) => r[3].replace('Unit ', '')).filter(Boolean), e = rows.find((r) => ladIsEew(r) && r[3]);
  return [u.length ? `Murphy ${u.join(', ')}` : '', e ? `EEW ${e[2].replace('Unit ', '')}` : '', l.old ? `1 old: ${l.old}` : ''].filter(Boolean).join(' · ');
}
const ladLines = (rows, l) => { const h = ladHome(rows, l); return (l.back ? `<div class="lad-ln"><b>${ic('RotateCcw')}Bring back</b><span>${esc(l.back)}</span></div>` : '') + (h ? `<div class="lad-ln"><b>${ic('House')}Homework</b><span>${esc(h)}</span></div>` : ''); };
// 25 Dec: a long name may break after "/" ("Countable/uncountable 1" ran into "Unit 61")
const ladT = (t) => esc(t).replace(/\//g, '/<wbr>');
// 25 Dec: missed topics = ONE quiet row, only on the lesson this group is on now: the earliest missed unit that is not in today's pages anyway
const ladUnitNo = (t) => +((/unit (\d+)/i.exec(t || '') || [])[1] || 0);
function ladMissed(L, u, l, g, rows) {
  if (!g || ladIdx(L, u.n, l.n) !== ladIdx(L, g.week, g.les)) return '';
  const today = new Set(rows.map((r) => ladUnitNo(r[3])).filter(Boolean)), at = (c) => { const m = /W(\d+) D(\d)/.exec(c.from || ''); return m ? m[1] * 3 + +m[2] : 0; };
  const left = ladCarry(g).filter((c) => !today.has(ladUnitNo(c.t))).sort((a, b) => at(a) - at(b)), c = left[0]; if (!c) return '';
  const n = ladUnitNo(c.t), row = n && ladSeq(L).flatMap((x) => x.les.bk || []).find((r) => r[3] === 'Unit ' + n);
  return `<div class="lad-r lad-miss"><span class="lad-b">Missed</span><span class="lad-t">${ladT(row ? row[2] : c.t.replace(/^(Mini|Unit \d+) · /, ''))}<small>Catch up today</small></span>${n ? `<b class="lad-pg">Unit ${n}</b>` : ''}</div>`;
}
// the yellow box
function ladBox(L, u, l, g) {
  if (!ladOn(L) || !l.bk) return '';
  const rows = ladRows(L, u, l, g);
  return `<div class="lad-box"><div class="lad-k">${ic('BookOpen')}Today's pages</div>`
    + rows.map(([b, c, t, p]) => `<div class="lad-r"><span class="lad-b" style="--c:${c}">${esc(b)}</span><span class="lad-t">${ladT(t)}</span>${p ? `<b class="lad-pg">${esc(p)}</b>` : ''}</div>`).join('')
    + ladMissed(L, u, l, g, rows)
    + ladLines(rows, l)
    + (g ? `<div class="lad-acts"><button class="lad-rep" data-ladrep="${g.id}|${u.n}|${l.n}">${ic('ClipboardCheck')}Lesson report</button><button class="lad-rep" data-ladprog="${g.id}">${ic('BookOpen')}Reading progress</button></div>` : '') + '</div>';
}

/* ---------- the report: a sheet ---------- */
function ladForm(g, w, n, rows) {
  const o0 = ladRecs(g)[`${w}-${n}`], old = o0 && o0.rows ? o0 : null; // a 10.49/10.50 report (done / part / not) is not read back
  const here = `W${w} D${n}`, was = (old && old.cb) || ladCarry(g).filter((c) => c.from !== here); // 23 Dec: what was open when this lesson was taught
  const items = [...was.map((c) => ({ t: c.t, from: c.from, old: 1 })),
    ...rows.filter((r) => r[0] === 'Murphy' || r[0] === 'Mini').map((r) => ({ t: `${r[0] === 'Mini' ? 'Mini · ' : 'Murphy '}${r[3] === 'our slides' ? r[2] : r[3].replace('Unit ', 'unit ')}`, sub: r[3] === 'our slides' ? 'our slides' : r[2] }))];
  // 23 Dec: an old "not done" thing stays not done until YOU tick it (before, marking the next lesson taught counted it as done)
  items.forEach((it) => { it.ok = it.old ? !ladCarry(g).some((c) => c.t === it.t && c.from === it.from) : old && old.items && it.t in old.items ? !!old.items[it.t] : true; });
  const texts = rows.filter(ladIsText), eew = rows.find((r) => ladIsEew(r) && r[3]);
  const L = lv(g.lvl), t0 = texts[0], at = t0 ? (L.rd || []).findIndex((x) => x[0] === t0[0] && x[1] === +t0[2].split(' · ')[0]) : -1;
  return { g: g.id, w, n, rows, items, cb: was.map((c) => ({ t: c.t, from: c.from })), rd: old ? old.rd || 0 : texts.length, ew: old ? !!old.ew : !!eew, hasEew: !!eew, start: old && old.start !== undefined ? old.start : at >= 0 ? at : ladProg(g).rd };
}
function sheetLadRep(s) {
  const g = gById(s.g); if (!g) return '<p class="tp-small">Not found.</p>';
  const L = lv(g.lvl), F = s.f, name = g.solo && g.students[0] ? g.students[0].name : g.name;
  const ck = (on) => `<i class="lr-ck${on ? ' on' : ''}">${ic('Check')}</i>`;
  const rd = L.rd || [], from = F.start, a = rd[from], b = rd[from + F.rd - 1];
  const range = F.rd ? `${a ? a[0] + ' ' + a[1] : ''}${F.rd > 1 && b ? '–' + b[1] : ''}` : 'none';
  const hasTexts = F.rows.some(ladIsText) || F.rd;
  return `<div class="tp-sh-h"><button class="tp-back" data-closesheet>Later</button><b>Day ${F.n} report</b><button class="tp-back strong" data-ladsave>Save</button></div>
    <p class="lr-sub">${esc(name)} · Week ${F.w} · tap or swipe a line</p>
    <div class="lr-list">
      ${F.items.map((it, i) => `<div class="lr-t${it.ok ? ' on' : ''}" data-lrt="${i}">${ck(it.ok)}<span><b>${esc(it.t)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : it.old ? `<small>left from ${esc(it.from || 'last time')}</small>` : ''}</span><em>${it.ok ? 'Done' : 'Not done'}</em></div>`).join('')}
      ${F.hasEew ? `<div class="lr-t${F.ew ? ' on' : ''}" data-lrt="ew">${ck(F.ew)}<span><b>EEW unit</b><small>${esc((F.rows.find((r) => ladIsEew(r)) || [])[2] || '')}</small></span><em>${F.ew ? 'Done' : 'Not done'}</em></div>` : ''}
      ${hasTexts ? `<div class="lr-n"><span><b>Texts read</b><small id="lr-range">${esc(range)}</small></span><div class="lr-step"><button data-lrd="-1" aria-label="One less">−</button><b id="lr-num">${F.rd}</b><button data-lrd="1" aria-label="One more">+</button></div></div>` : ''}
    </div>
    <p class="lr-note">Not done moves to the next lesson. The next reading starts after the last text read.</p>`;
}
function ladOpenRep(gid, w, n, rows) {
  const g = gById(gid); if (!g) return; const L = lv(g.lvl), u = weekOf(g.lvl, w), l = u && u.lessons[n - 1]; if (!ladOn(L) || !l) return;
  openSheet({ s: 'ladrep', g: gid, f: ladForm(g, w, n, rows || ladRows(L, u, l, g)) });
}
function ladSave(F, quiet) {
  const g = gById(F.g); if (!g) return; const L = lv(g.lvl), R = ladRecs(g), k = `${F.w}-${F.n}`, old = R[k], p = ladProg(g);
  const rdMax = Math.max(0, (L.rd || []).length - F.start); F.rd = Math.max(0, Math.min(F.rd, rdMax));
  p.rd = Math.max(0, p.rd - (old ? old.rd || 0 : 0) + F.rd); p.ew = Math.max(0, p.ew - (old && old.ew ? 1 : 0) + (F.hasEew && F.ew ? 1 : 0));
  const rows = [...(L.rd || []).slice(F.start, F.start + F.rd).map(ladTextRow), ...F.rows.filter((r) => !ladIsText(r))];
  R[k] = { date: iso(TODAY), k: F.k || R[k] && R[k].k, lvl: g.lvl, rows, rd: F.rd, ew: F.hasEew && F.ew ? 1 : 0, start: F.start, items: Object.fromEntries(F.items.map((it) => [it.t, it.ok])), cb: F.cb || [] };
  const from = (it) => (it.old ? it.from : `W${F.w} D${F.n}`), mine = new Set(F.items.map((it) => it.t + '|' + from(it)));
  S.carry = S.carry || {}; S.carry[g.id] = [...F.items.filter((it) => !it.ok).map((it) => ({ t: it.t, from: from(it) })), ...ladCarry(g).filter((c) => !mine.has(c.t + '|' + c.from))]; // what other lessons left open is kept
  save(); if (!quiet) toast(S.carry[g.id].length ? `Saved · ${S.carry[g.id].length} moved to next time` : 'Saved ✓');
}
SHEETS.ladrep = (s) => sheetLadRep(s);

/* ---------- reading progress: where this group starts the next text / EEW unit (a new student who read nothing, or one who read ahead) ---------- */
SHEETS.ladprog = function (s) {
  const g = gById(s.g); if (!g) return ''; const L = lv(g.lvl), p = ladProg(g); if (s.rd === undefined) { s.rd = p.rd; s.ew = p.ew; }
  const t = (L.rd || [])[s.rd], e = (L.ew || [])[s.ew], name = g.solo && g.students[0] ? g.students[0].name : g.name;
  return `<div class="tp-sh-h"><button class="tp-back" data-closesheet>Cancel</button><b>Reading progress</b><button class="tp-back strong" data-ladpsave>Save</button></div>
    <p class="lr-sub">${esc(name)} · the next lessons start here</p>
    <div class="lr-list">
      <div class="lr-n"><span><b>Next text</b><small>${t ? esc(`${t[0]} ${t[1]} · ${t[2]} · p.${t[3]}`) : 'All texts are read'}</small></span><div class="lr-step"><button data-lps="rd|-1">−</button><b>${t ? t[1] : '✓'}</b><button data-lps="rd|1">+</button></div></div>
      <div class="lr-n"><span><b>Next EEW unit</b><small>${e ? `EEW 1 · p.${e[1]}–${e[2]}` : 'Book finished'}</small></span><div class="lr-step"><button data-lps="ew|-1">−</button><b>${e ? e[0] : '✓'}</b><button data-lps="ew|1">+</button></div></div>
    </div>
    <div class="tp-chips2 dr-fill" style="margin-top:10px"><button data-lps="zero">From the start</button><button data-lps="plan">As the course plans it</button></div>
    <p class="lr-note">Grammar follows the week. Texts and EEW follow what this student really did.</p>`;
};

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-ladrep],[data-ladprog],[data-ladsave],[data-lrd],[data-lps],[data-ladpsave]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const d = b.dataset, s = T.sheet;
  if (d.ladrep) { const [gid, w, n] = d.ladrep.split('|'); return ladOpenRep(gid, +w, +n); }
  if (d.ladprog) return openSheet({ s: 'ladprog', g: d.ladprog });
  if (d.ladsave !== undefined && s && s.s === 'ladrep') { ladSave(s.f); closeSheetNow(); return draw(); }
  if (d.lrd && s && s.s === 'ladrep') { const g = gById(s.f.g), L = g && lv(g.lvl); s.f.rd = Math.max(0, Math.min((L.rd || []).length - s.f.start, s.f.rd + +d.lrd)); return draw(); }
  if (d.lps && s && s.s === 'ladprog') { const g = gById(s.g), L = lv(g.lvl);
    if (d.lps === 'zero') { s.rd = 0; s.ew = 0; }
    else if (d.lps === 'plan') { const seq = ladSeq(L), i = Math.max(0, ladIdx(L, g.week, g.les)); s.rd = 0; s.ew = 0; for (let k = 0; k < i; k++) { s.rd += seq[k].les.rdN || 0; s.ew += seq[k].les.ewN || 0; } }
    else { const [k, v] = d.lps.split('|'); const max = k === 'rd' ? (L.rd || []).length : (L.ew || []).length; s[k] = Math.max(0, Math.min(max, s[k] + +v)); }
    return draw(); }
  if (d.ladpsave !== undefined && s && s.s === 'ladprog') { const g = gById(s.g), p = ladProg(g); p.rd = s.rd; p.ew = s.ew; save(); closeSheetNow(); toast('Saved · the next lessons start there'); return draw(); }
}, true);
// a line: tap = switch, swipe right = done, swipe left = not done (no redraw, so it feels instant)
{
  let x0 = null, el0 = null;
  const set = (el, on) => { const s = T.sheet; if (!s || s.s !== 'ladrep') return; const k = el.dataset.lrt;
    if (k === 'ew') s.f.ew = on; else s.f.items[+k].ok = on;
    el.classList.toggle('on', on); el.querySelector('.lr-ck').classList.toggle('on', on); el.querySelector('em').textContent = on ? 'Done' : 'Not done'; };
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest && e.target.closest('[data-lrt]'); x0 = el ? e.clientX : null; el0 = el; }, true);
  document.addEventListener('pointerup', (e) => { const el = el0; el0 = null; if (!el || x0 === null) return; const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 28) set(el, dx > 0); else set(el, !el.classList.contains('on')); }, true);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-lrt]')) { e.preventDefault(); e.stopPropagation(); } }, true);
}

// marking a Ladder lesson taught: save the plan as done at once (the next lesson moves on), then open the report to correct it
(function () {
  const mt = markTaught;
  markTaught = function (g, k) {
    const w = g.week, n = g.les, had = !!(S.taught[g.id] || {})[k], L = lv(g.lvl), u = ladOn(L) && weekOf(g.lvl, w), l = u && u.lessons[n - 1];
    const rows = l ? ladRows(L, u, l, g) : null, i0 = l ? ladIdx(L, w, n) : -1;
    mt.apply(this, arguments);
    if (had || !rows || !(S.taught[g.id] || {})[k]) return;
    // every lesson passed now (2 on a double day) is saved as planned, so the next lesson starts after them; the report opens for the first
    const i1 = ladIdx(L, g.week, g.les), seq = ladSeq(L);
    for (let i = i0; i < (i1 > i0 ? i1 : i0 + 1); i++) { const x = seq[i]; if (!x || ladRecs(g)[`${x.w}-${x.l}`]) continue;
      const ux = weekOf(g.lvl, x.w), rx = i === i0 ? rows : ladRowsAt(L, ux, x.les, g, i0, i);
      const F = ladForm(g, x.w, x.l, rx); F.k = k; ladSave(F, true); }
    setTimeout(() => ladOpenRep(g.id, w, n), 450);
  };
})();

// the group's own pages on Home, the week screen and the class page
{
  // the week screen of a group: each day's pages from where the group really is
  const _w = PUSH.week;
  PUSH.week = function (f) {
    const L = lv(f.lvl), g = f.g && gById(f.g); if (!ladOn(L) || !g || g.lvl !== L.id) return _w.apply(this, arguments);
    const u = weekOf(f.lvl, f.w); if (!u) return _w.apply(this, arguments);
    const keep = u.lessons.map((l) => l.pages); u.lessons.forEach((l) => { l.pages = ladPages(L, u, l, g); });
    try { return _w.apply(this, arguments); } finally { u.lessons.forEach((l, i) => { l.pages = keep[i]; }); }
  };
  // Your classes > a class: only this week + the next 2; the day tiles say what THIS group reads
  // (wrapped after every script has run: r30.js replaces PUSH.r30cls later in the page)
  const wrapCls = () => { if (!PUSH.r30cls || PUSH.r30cls._lad) return;
    const _c = PUSH.r30cls;
    PUSH.r30cls = function (f) {
      const g = gById(f.g), L = g && lv(g.lvl); if (!ladOn(L)) return _c.apply(this, arguments);
      const c = curLes(g), max = Math.min(L.units.length, c.w + 2); if (f.w > max) f.w = max;
      const u = weekOf(g.lvl, f.w || c.w), keep = u ? u.lessons.map((l) => l.subtopic) : [];
      if (u) u.lessons.forEach((l) => { l.subtopic = ladSub(L, u, l, g); });
      let h; try { h = _c.apply(this, arguments); } finally { if (u) u.lessons.forEach((l, i) => { l.subtopic = keep[i]; }); }
      h = h.replace('Full lesson: plan and steps', 'Open this day');
      // the course list of this class: weeks up to 2 ahead, each with what THIS group will read
      if (h.includes('un-list')) {
        const t = document.createElement('template'); t.innerHTML = h;
        t.content.querySelectorAll('.un-row2[data-w]').forEach((r) => { const w = +r.dataset.w;
          if (w > max) return r.remove();
          if (w < c.w) { const sp = r.querySelector('.tx>span:not(.k):not(.un-dots)'); if (sp) sp.textContent = sp.textContent.split(' · ').filter((x) => /^Murphy|^Our/.test(x)).join(' · ') || 'Done'; return; } const uw = weekOf(g.lvl, w), sub = r.querySelector('.tx>span:not(.k):not(.un-dots)'); if (!uw || !sub) return;
          const all = uw.lessons.flatMap((l) => ladRows(L, uw, l, g)), tx = all.filter(ladIsText), ew = all.find((x) => ladIsEew(x) && x[3]), mu = all.filter((x) => x[0] === 'Murphy');
          sub.textContent = [mu.length ? 'Murphy ' + mu.map((x) => x[3].replace('Unit ', '')).join(', ') : '', tx.length ? `${tx[0][0]} ${tx[0][2].split(' · ')[0]}–${tx[tx.length - 1][2].split(' · ')[0]}` : '', ew ? 'EEW ' + ew[2].replace('Unit ', '') : ''].filter(Boolean).join(' · '); });
        const list = t.content.querySelector('.un-list'); if (list && max < L.units.length) list.insertAdjacentHTML('beforeend', `<p class="lad-more">Week ${max + 1} and later appear as you go: they start where ${esc(g.solo && g.students[0] ? g.students[0].name.split(' ')[0] : g.name)} really is.</p>`);
        const sec = t.content.querySelector('.tp-sec h4'); if (sec) sec.textContent = `Weeks 1–${max} of ${L.units.length}`;
        const cu = weekOf(g.lvl, c.w), cl = cu && cu.lessons[c.l - 1], hs = t.content.querySelector('.hn-sub'); if (cl && hs) hs.textContent = `Next: Day ${c.l} · ${ladSub(L, cu, cl, g)}`;
        h = t.innerHTML;
      }
      if ((f.w || c.w) >= max) h = h.replace(/(<button data-r30cl="\d+\|0" )((?:(?!disabled)[^>])*aria-label="Next we)/, '$1disabled $2');
      return h;
    };
    PUSH.r30cls._lad = 1; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapCls); else setTimeout(wrapCls, 0);
}
// the yellow box sits right under the title, above the lesson files (final.js moves the files up first)
{
  const _l = PUSH.lesson;
  PUSH.lesson = (f) => { const html = _l(f); if (typeof html !== 'string' || !html.includes('lad-box')) return html;
    const t = document.createElement('template'); t.innerHTML = html; const box = t.content.querySelector('.lad-box'), head = t.content.querySelector('.tp-whead');
    if (box && head) head.after(box); return t.innerHTML; };
}

(function () {
  const st = document.createElement('style');
  st.textContent = `.lad-box{background:linear-gradient(160deg,#FFF8DC,#FFEFB3);border-radius:20px;padding:12px 12px 10px;margin:8px 0 14px;color:#3a2f00;box-shadow:0 1px 2px #0000000f}
.lad-k{display:flex;align-items:center;gap:6px;font:700 13px -apple-system,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#9a6b00;margin:0 4px 8px}.lad-k svg{width:15px;height:15px}
.lad-r{display:flex;align-items:center;gap:10px;background:#ffffffd9;border-radius:14px;padding:10px 12px;margin-top:6px}
.lad-b{flex-shrink:0;min-width:58px;text-align:center;background:var(--c);color:#fff;border-radius:8px;padding:4px 6px;font:700 12px -apple-system,system-ui,sans-serif}
.lad-t{flex:1;min-width:0;overflow-wrap:anywhere;padding-right:4px;font-size:15px;font-weight:500;color:#1c1c1e;line-height:1.25}
.lad-pg{flex-shrink:0;font-size:17px;font-weight:700;color:#1c1c1e;white-space:nowrap}
.lad-miss{background:#ffffff80}.lad-miss .lad-b{background:#FFDD80;color:#6b4a00}.lad-miss small{display:block;margin-top:2px;font-size:13px;font-weight:500;color:#7a5a00}
.lad-ln{display:flex;gap:10px;margin:9px 4px 0;font-size:14px;line-height:1.3}.lad-ln b{display:flex;align-items:center;gap:5px;flex:0 0 104px;height:18px;color:#7a5a00}.lad-ln svg{width:14px;height:14px}.lad-ln span{flex:1;color:#1c1c1e}
.lad-acts{display:flex;gap:8px;flex-wrap:wrap;margin:10px 2px 0}
.lad-rep{border:0;background:#ffffffb3;border-radius:12px;padding:8px 12px;font:600 14px -apple-system,system-ui,sans-serif;color:#7a5a00;display:inline-flex;align-items:center;gap:6px}.lad-rep svg{width:16px;height:16px}
.lad-wk .tp-lesrow2 .tx>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lr-sub{margin:2px 4px 12px;color:#6e6e73;font-size:14px}
.lr-list{background:#fff;border-radius:16px;overflow:hidden}
.lr-t,.lr-n{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid #f0f0f3;user-select:none;-webkit-user-select:none;touch-action:pan-y}
.lr-t:last-child,.lr-n:last-child{border-bottom:0}
.lr-t>span,.lr-n>span{flex:1;min-width:0;display:flex;flex-direction:column}.lr-t b,.lr-n b{font-size:16px;font-weight:600;color:#1c1c1e}.lr-t small,.lr-n small{font-size:13px;color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lr-t em{font-style:normal;font-size:13px;font-weight:600;color:#FF3B30;flex-shrink:0}.lr-t.on em{color:#34C759}
.lr-ck{width:26px;height:26px;border-radius:50%;border:2px solid #d1d1d6;display:grid;place-items:center;flex-shrink:0;transition:background .15s,border-color .15s}.lr-ck svg{width:15px;height:15px;color:#fff;opacity:0}
.lr-ck.on{background:#34C759;border-color:#34C759}.lr-ck.on svg{opacity:1}
.lr-step{display:flex;align-items:center;gap:4px;background:#f2f2f7;border-radius:12px;padding:3px;flex-shrink:0}.lr-step button{display:grid;place-items:center;padding:0;line-height:1;width:38px;height:34px;border:0;border-radius:9px;background:#fff;font:600 20px system-ui,sans-serif;color:#007AFF;box-shadow:0 1px 2px #0001}.lr-step b{min-width:30px;text-align:center;font-size:18px}
.lr-note{margin:10px 4px 0;color:#8e8e93;font-size:13px}
.lad-more{margin:8px 6px 0;color:#8e8e93;font-size:13px;text-align:center}`;
  document.head.appendChild(st);
})();

/* ---------- 24 Dec 2026: the new Elementary (apply.js adds this part to ladder.js) ---------- */
// 1) "Speaking questions" of Day 2 / Day 3 follow what THIS group reads: the same texts as the plan = the day's PDF; other texts = one PDF per text / EEW unit
const LAD_TQ = {}; // key -> the day's own tq file
function ladTune(key, gid) {
  const P = PACKS[key], m = /^a2-w(\d+)-l([23])$/.exec(key || ''), L = m && lv('A2'); if (!P || !m || !L || !L.tq || !(P.tq || LAD_TQ[key])) return;
  if (!PK_KINDS.some((x) => x[0] === 'tq1')) { const at = PK_KINDS.findIndex((x) => x[0] === 'tq'); PK_KINDS.splice(at + 1, 0, ...[1, 2, 3, 4, 5, 6].map((n) => ['tq' + n, 'Questions', 'PDF · A4 · open questions for you to ask'])); }
  LAD_TQ[key] = LAD_TQ[key] || P.tq; P.tq = LAD_TQ[key]; for (let n = 1; n <= 6; n++) delete P['tq' + n];
  const g = gid && gById(gid); if (!g || g.lvl !== 'A2') return;
  const u = weekOf('A2', +m[1]), l = u && u.lessons[+m[2] - 1]; if (!l) return;
  const pick = (rows) => rows.filter((r) => ladIsText(r) || ladIsEew(r)).map((r) => (ladIsText(r) ? ['t' + parseInt(r[2], 10), r[2].replace(/^\d+ · /, '')] : ['u' + parseInt(r[2].replace(/\D+/, ''), 10), '4000 Words ' + r[2].toLowerCase()]));
  const own = pick(ladRows(L, u, l, g)), plan = pick(l.bk), id = (a) => a.map((x) => x[0]).sort().join();
  if (id(own) === id(plan)) return;
  delete P.tq;
  own.filter((x) => L.tq[x[0]]).slice(0, 6).forEach(([k, name], i) => { P['tq' + (i + 1)] = L.tq[k]; PK_KINDS.find((x) => x[0] === 'tq' + (i + 1))[1] = 'Questions: ' + name; });
}
{
  const _l = PUSH.lesson; PUSH.lesson = function (f) { if (f && f.lvl) ladTune(`${String(f.lvl).toLowerCase()}-w${f.w}-l${f.l}`, f.g); return _l.apply(this, arguments); };
  const _s = sheetPkFiles; sheetPkFiles = function (s) { ladTune(s.key, s.gid); return _s.apply(this, arguments); }; // eslint-disable-line no-global-assign
  const _f = fileGo; fileGo = function (kind, c) { if (c && c.key) { ladTune(c.key, c.gid); if (kind === 'tq' && PACKS[c.key] && !PACKS[c.key].tq && PACKS[c.key].tq1) kind = 'tq1'; } return _f.call(this, kind, c); }; // eslint-disable-line no-global-assign
  const _n = stepFile; stepFile = function () { const c = lightCtx(); if (c.key) ladTune(c.key, c.gid); return _n.apply(this, arguments); }; // eslint-disable-line no-global-assign
}

// 2) groups that were already in Elementary move to the new grammar plan: same week, same day, nothing taught is changed.
//    What the new plan taught before this day and the old plan did not = "missed" (goes to the group's missed topics (ladMissed));
//    what they already did and the new plan has later = "repeat" (quick review only).
const LAD_OLD = [[1,2,53],[59],[60],[3,4,54],[68],[],[5,6,7,31],[88],[],[8,25,55],[58],[],[11,9,36],[91],[],[10,12,94],[95],[],[13,35,61],[62],[],[21,22,70],[77],[],[23,24,63],[64],[],[14,26,79],[80],[],[27,28,81],[82],[],[29,30,83],[84],[],[15,89,85],[86],[65],[16,17,66],[92],[],[18,19,96],[99],[]], LAD_NEW = [[1,2],[59],[60],[5,6,7],[53],[54],[3,4],[68],[88],[8,25],[14],[31,96],[11,9],[91],[55,58],[10,103],[94],[95],[61,62,70,77],[30],[78],[12],[13],[],[21,22],[63],[64],[23,24],[26],[79],[27,29],[28],[80],[81,82,83,84],[85],[86],[15,36],[89],[65],[16,17],[66],[56],[18,19],[92],[]], LAD_T = {"1":"Am/is/are","2":"Am/is/are questions","3":"Present continuous","4":"Present continuous questions","5":"Present simple","6":"Present simple negative","7":"Present simple questions","8":"Present continuous and simple","9":"Past simple (watched/went)","10":"Past simple negative + questions","11":"Was/were","12":"Past continuous","13":"Past continuous and past simple","14":"Have / has (got)","15":"Present perfect 1","16":"Have you ever…?","17":"How long have you…?","18":"For / since / ago","19":"Present perfect and past simple","21":"Present for the future","22":"Going to","23":"Will/shall 1","24":"Will/shall 2","25":"Can and could","26":"May and might","27":"Must","28":"Should","29":"Have to","30":"Would you like…?","31":"There is / there are","35":"Be/have/do in present + past","36":"Regular / irregular verbs","53":"I/me he/him","54":"My/his/their","55":"Whose is this? It's mine","56":"I/me/my/mine","58":"-'s (Ann's camera)","59":"A/an","60":"Plurals","61":"Countable/uncountable 1","62":"Countable/uncountable 2","63":"A/an and the","64":"The","65":"Go home / go to work","66":"I like music (no the)","68":"This/that/these/those","70":"Some / any","77":"A lot / much / many","78":"(a) little / (a) few","79":"Adjectives","80":"Adverbs","81":"Old/older, more expensive","82":"Older than…","83":"Not as … as","84":"The oldest","85":"Enough","86":"Too","88":"Word order 2","89":"Still / yet","91":"At / on / in (time)","92":"From…to, until, since, for","94":"In / at (places)","95":"To / in / at (places)","96":"On / under / behind","99":"Afraid of, on holiday","103":"And / but / or / so / because"}, LAD_AT = 1798126619663;
const ladWD = (i) => `W${Math.floor(i / 3) + 1} D${i % 3 + 1}`;
function ladMoveList(i) {
  const at = (P) => { const o = {}; P.forEach((d, k) => d.forEach((n) => { o[n] = k; })); return o; }, o = at(LAD_OLD), n = at(LAD_NEW);
  return { miss: Object.keys(n).filter((k) => n[k] < i && !(o[k] < i)).map(Number).sort((a, b) => n[a] - n[b]), rep: Object.keys(n).filter((k) => n[k] >= i && o[k] < i).map(Number).sort((a, b) => n[a] - n[b]), at: n };
}
function ladMove() {
  if (S.ladmove || !S.groups.length || !lv('A2') || !lv('A2').tq) return;
  const G = {};
  S.groups.forEach((g) => { if (g.lvl !== 'A2' || (g.created || 0) > LAD_AT) return; const i = (g.week - 1) * 3 + g.les - 1; if (!(i > 0)) return;
    const { miss, rep, at } = ladMoveList(Math.min(i, 45)); G[g.id] = { i, miss, rep };
    if (!miss.length) return; S.carry = S.carry || {}; const cur = S.carry[g.id] || [];
    S.carry[g.id] = [...cur, ...miss.filter((n) => !cur.some((c) => new RegExp('unit ' + n + '\\b', 'i').test(c.t))).map((n) => ({ t: `Unit ${n} · ${LAD_T[n]}`, from: `new plan (${ladWD(at[n])})` }))]; });
  S.ladmove = { v: 1, date: iso(TODAY), g: G, seen: Object.keys(G).length ? 0 : 1 }; save();
}
SHEETS.ladmove = function (s) {
  const M = (S.ladmove && S.ladmove.g) || {}, ids = Object.keys(M).filter((id) => gById(id) && (!s.g || s.g === id)), { at } = ladMoveList(0);
  const line = (a) => a.map((n) => `<div class="lm-r"><b>${n}</b><span>${ladT(LAD_T[n])}</span><em>${ladWD(at[n])}</em></div>`).join('');
  return `<div class="tp-sh-h"><span></span><b>New Elementary plan</b><button class="tp-back strong" data-closesheet>Done</button></div>
    <p class="lr-sub">Every group stays on its week and day. Missed topics come back one at a time, in the next lessons.</p>
    ${ids.map((id) => { const g = gById(id), m = M[id], name = g.solo && g.students[0] ? g.students[0].name : g.name; return `<div class="lm-g"><h4>${esc(name)} <small>moved on ${ladWD(Math.min(m.i, 44))}</small></h4>
      ${m.miss.length ? `<p class="lm-h mi">Missed: teach these</p>${line(m.miss)}` : '<p class="lm-h ok">Nothing missed ✓</p>'}
      ${m.rep.length ? `<p class="lm-h re">Will repeat: quick review only</p>${line(m.rep)}` : ''}</div>`; }).join('') || '<p class="tp-small">No groups were moved.</p>'}
    <p class="lr-note">The number is the Murphy unit. On the right: where its slides are.</p>`;
};
{ // an old lesson (taught before the move, no report) still shows the grammar it really had
  const _r = ladRows; ladRows = function (L, u, l, g) { const r = _r.apply(this, arguments), m = g && L.id === 'A2' && S.ladmove && S.ladmove.g && S.ladmove.g[g.id]; if (!m) return r; // eslint-disable-line no-global-assign
    const i = ladIdx(L, u.n, l.n), rec = ladRecs(g)[`${u.n}-${l.n}`]; if (i >= m.i || (rec && rec.rows) || ladIdx(L, g.week, g.les) <= i) return r;
    return [...r.filter((x) => x[0] !== 'Murphy' && x[0] !== 'Mini'), ...(LAD_OLD[i] || []).map((n) => ['Murphy', '#E5484D', LAD_T[n], 'Unit ' + n])]; };
  const _b = ladBox; ladBox = function (L, u, l, g) { const h = _b.apply(this, arguments), m = g && S.ladmove && S.ladmove.g && S.ladmove.g[g.id]; return m && h && L.id === 'A2' && (m.miss.length || m.rep.length) ? h.replace('<div class="lad-acts">', `<div class="lad-acts"><button class="lad-rep" data-ladmove="${g.id}">${ic('Info')}New plan</button>`) : h; }; // eslint-disable-line no-global-assign
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-ladmove]'); if (!b) return; e.preventDefault(); e.stopPropagation(); openSheet({ s: 'ladmove', g: b.dataset.ladmove }); }, true);
  // once after the update: move the groups at once (before any lesson report opens), then show the list on the first quiet moment
  const mv = () => { try { if (S.ladmove) return; ladMove(); if (S.ladmove && !T.sheet) draw(); } catch (e) { console.warn('ladmove', e); } };
  const run = () => { mv(); try { if (!S.ladmove) return setTimeout(run, 8000); if (S.ladmove.seen) return; if (document.hidden || T.sheet || T.push.length || (typeof PV !== 'undefined' && PV.el)) return setTimeout(run, 4000);
    S.ladmove.seen = 1; save(); openSheet({ s: 'ladmove' }); } catch (e) { console.warn('ladmove', e); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mv); else mv();
  setTimeout(run, 2500);
  const st = document.createElement('style'); st.textContent = `.lm-g{background:#fff;border-radius:16px;padding:12px 14px;margin:0 0 10px}.lm-g h4{margin:0 0 4px;font-size:17px;color:#1c1c1e}.lm-g h4 small{font-weight:500;font-size:13px;color:#6e6e73}.lm-h{margin:8px 0 2px;font-size:13px;font-weight:700}.lm-h.mi{color:#C4271B}.lm-h.re{color:#9A6B00}.lm-h.ok{color:#17713A}.lm-r{display:flex;gap:10px;align-items:baseline;padding:4px 0;font-size:15px;color:#1c1c1e}.lm-r b{flex:0 0 32px}.lm-r span{flex:1;min-width:0;overflow-wrap:anywhere}.lm-r em{font-style:normal;font-size:13px;color:#6e6e73}`; document.head.appendChild(st);
}
