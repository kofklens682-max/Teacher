'use strict';
/* 21 Dec 2026: the Ladder course (Elementary A2 + Pre-Intermediate B1, made by drafts\Ladder\to_app.js).
   - Lesson files: Lesson plan (week page opened on today's tab) · Slides · Notes sheet · Homework, + the Fable Cottage cartoon link.
   - The yellow box at the top of a lesson: what we cover today + the pages, and anything left from the last lesson.
   - After-lesson report: when a lesson is marked taught, a sheet asks done / part / not done for each item;
     anything not done (or only part done) is carried to that group's / student's next lesson (the fixed course itself does not change). */
PK_KINDS.unshift(['lp', 'Lesson plan', 'Minute plan for today · tap the tabs for the whole week'], ['sl', 'Slides', 'For the TV: tap or → to show the next step · works offline'],
  ['nn', 'Notes sheet', 'Guided notes for the student · A4 · print'], ['hw', 'Homework', 'What to do after each day']);
const ladOn = (L) => !!(L && L.lad);
const LAD_ST = [['done', 'Done', '#34C759'], ['part', 'Part', '#FF9500'], ['not', 'Not done', '#FF3B30']];
const ladCarry = (g) => (g && S.carry && S.carry[g.id]) || [];

// the yellow box (put right under the lesson title by scLesson)
function ladBox(L, u, l, g) {
  if (!ladOn(L) || !l.pages) return '';
  const left = ladCarry(g);
  return `<div class="lad-box"><div class="lad-k">${ic('BookOpen')}Today · ${esc(l.subtopic)}</div><div class="lad-p">${esc(l.pages)}</div>`
    + (left.length ? `<div class="lad-left"><b>${ic('RotateCcw')}Left from last lesson</b>${left.map((c) => `<span>${esc(c.t)}${c.st === 'part' ? ' (part)' : ''} · ${esc(c.from)}</span>`).join('')}</div>` : '')
    + (g ? `<button class="lad-rep" data-ladrep="${g.id}|${u.n}|${l.n}">${ic('ClipboardCheck')}Lesson report</button>` : '') + '</div>';
}

// the report sheet
function ladReport(gid, w, n, k) {
  const g = gById(gid); if (!g) return;
  const L = lv(g.lvl), u = weekOf(g.lvl, w), l = u && u.lessons[n - 1]; if (!ladOn(L) || !l) return;
  k = k || TODAY;
  const old = ((S.lrep || {})[g.id] || {})[`${w}-${n}`] || {};
  const items = [...ladCarry(g).filter((c) => c.from !== `W${w} L${n}`).map((c) => ({ t: c.t, from: c.from })), ...(l.items || []).map((t) => ({ t, from: `W${w} L${n}` }))];
  const el = document.createElement('div'); el.className = 'lad-sheet';
  el.innerHTML = `<div class="lad-card"><div class="lad-h">Lesson report<small>${esc(g.name)} · Week ${w} · Lesson ${n}</small></div><p class="lad-s">What did you really cover? Anything not done moves to the next lesson for ${esc(g.name)} only.</p>`
    + items.map((it, i) => `<div class="lad-row"><span>${esc(it.t)}${it.from !== `W${w} L${n}` ? `<small>from ${esc(it.from)}</small>` : ''}</span><div class="lad-seg" data-i="${i}">${LAD_ST.map(([v, t]) => `<button data-v="${v}" class="${(old.items || {})[it.t] === v || (!(old.items || {})[it.t] && v === 'done') ? 'on' : ''}">${t}</button>`).join('')}</div></div>`).join('')
    + `<div class="lad-btns"><button class="lad-cancel">Later</button><button class="lad-save">Save report</button></div></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('.lad-seg button'); if (b) { b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); return; }
    if (e.target === el || e.target.closest('.lad-cancel')) return close();
    if (e.target.closest('.lad-save')) {
      const res = {}; const carry = [];
      el.querySelectorAll('.lad-seg').forEach((s) => { const it = items[+s.dataset.i], v = (s.querySelector('.on') || {}).dataset.v || 'done'; res[it.t] = v; if (v !== 'done') carry.push({ t: it.t, from: it.from, st: v }); });
      S.lrep = S.lrep || {}; (S.lrep[g.id] = S.lrep[g.id] || {})[`${w}-${n}`] = { date: k, items: res };
      S.carry = S.carry || {}; S.carry[g.id] = carry;
      save(); close(); toast(carry.length ? `${carry.length} item${carry.length > 1 ? 's' : ''} moved to the next lesson` : 'All done ✓'); if (typeof draw === 'function') draw();
    }
  });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-ladrep]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const [gid, w, n] = b.dataset.ladrep.split('|'); ladReport(gid, +w, +n); }, true);

// open the report by itself when a Ladder lesson is marked taught (solo Done, register, end of lesson)
(function () {
  const mt = markTaught;
  markTaught = function (g, k) {
    const w = g.week, n = g.les, had = !!(S.taught[g.id] || {})[k];
    mt.apply(this, arguments);
    if (!had && (S.taught[g.id] || {})[k] && ladOn(lv(g.lvl))) setTimeout(() => ladReport(g.id, w, n, k), 450);
  };
})();

(function () {
  const st = document.createElement('style');
  st.textContent = `.lad-box{background:linear-gradient(135deg,#FFF6CC,#FFE58A);border-radius:18px;padding:14px 16px;margin:10px 0 12px;color:#3a2f00;box-shadow:0 1px 0 #0000000d}
.lad-k{display:flex;align-items:center;gap:6px;font-weight:700;font-size:15px}.lad-k svg{width:17px;height:17px}
.lad-p{font-size:17px;font-weight:600;margin-top:4px;line-height:1.35}
.lad-left{margin-top:10px;padding-top:8px;border-top:1px solid #0000001a;font-size:14px;display:flex;flex-direction:column;gap:3px}.lad-left b{display:flex;align-items:center;gap:5px}.lad-left svg{width:14px;height:14px}
.lad-rep{margin-top:10px;border:0;background:#ffffffb3;border-radius:12px;padding:8px 12px;font:600 14px -apple-system,system-ui,sans-serif;color:#7a5a00;display:inline-flex;align-items:center;gap:6px}.lad-rep svg{width:16px;height:16px}
.lad-sheet{position:fixed;inset:0;z-index:9999;background:#0006;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .25s}.lad-sheet.in{opacity:1}
.lad-card{background:#fff;color:#1c1c1e;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(30px);transition:transform .25s}.lad-sheet.in .lad-card{transform:none}
.lad-h{font-size:20px;font-weight:700;display:flex;flex-direction:column}.lad-h small{font-size:14px;color:#6e6e73;font-weight:500}.lad-s{color:#6e6e73;font-size:14px;margin:6px 0 10px}
.lad-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #eee}.lad-row>span{font-size:15px;display:flex;flex-direction:column}.lad-row small{color:#FF9500;font-size:12px}
.lad-seg{display:flex;background:#f2f2f7;border-radius:10px;padding:2px;flex-shrink:0}.lad-seg button{border:0;background:none;padding:6px 8px;border-radius:8px;font:600 13px -apple-system,system-ui,sans-serif;color:#6e6e73}
.lad-seg button.on[data-v=done]{background:#34C759;color:#fff}.lad-seg button.on[data-v=part]{background:#FF9500;color:#fff}.lad-seg button.on[data-v=not]{background:#FF3B30;color:#fff}
.lad-btns{display:flex;gap:10px;margin-top:14px}.lad-btns button{flex:1;border:0;border-radius:14px;padding:13px;font:600 16px -apple-system,system-ui,sans-serif}.lad-cancel{background:#f2f2f7;color:#1c1c1e}.lad-save{background:#007AFF;color:#fff}`;
  document.head.appendChild(st);
})();
// the yellow box sits right under the title, above the lesson files (final.js moves the files up first)
{
  const _l = PUSH.lesson;
  PUSH.lesson = (f) => { const html = _l(f); if (typeof html !== 'string' || !html.includes('lad-box')) return html;
    const t = document.createElement('template'); t.innerHTML = html; const box = t.content.querySelector('.lad-box'), head = t.content.querySelector('.tp-whead');
    if (box && head) head.after(box); return t.innerHTML; };
}
