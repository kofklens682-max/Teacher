'use strict';
/* Teacher 10.22 (2 Dec 2026): the student page, rearranged like an iPhone contact (his "really badly organized", ideas S1-S3).
   It reuses every piece the old page already draws (so all buttons keep working) and only puts them in a new order:
   - top: picture, name, one line about the class (group: days + time; individual: course + week + lesson);
   - S2: a strip of facts that sat at the very bottom (with you N months, paid in total, usually pays around..., mostly by ...);
   - four actions in one row (Call, Message or Add phone, Note, Class / Lesson); Pay is ONLY on the money card now;
   - the money card, then "Next lesson";
   - three tabs instead of one long scroll: Months (or Lessons) | Payments | Info. Empty details are hidden behind "Add info";
   - an individual's month calendar shows THIS WEEK only, "Show the whole month" opens it;
   - S3: a payment is removed by swiping its row to the left (the red button is no longer on every row).
   Remove this file (and sp2.css) from index.src.html to get the old page back. */
(function () {
  if (typeof PUSH === 'undefined' || typeof PUSH.sprof !== 'function') return;
  const _sp = PUSH.sprof;
  PUSH.sprof = function (sc) {
    const h = _sp.apply(this, arguments);
    if (!sc || typeof h !== 'string') return h;
    if (sc._sp2in === h && typeof sc._sp2out === 'string' && sc._sp2k === key(sc)) return sc._sp2out;
    let out = h;
    try { out = build(sc, h); } catch (e) { out = h; }
    sc._sp2in = h; sc._sp2out = out; sc._sp2k = key(sc);
    return out;
  };
  const key = (sc) => (sc._sp2tab || '') + '|' + (sc._sp2cal ? 1 : 0);
  const PHONE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>';
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  function nextLesson(g) { // the next lesson of this class: today if it has not ended, else the next lesson day
    for (let i = 0; i < 40; i++) {
      const d = addDays(TODAY, i);
      if (!hasLesson(g, d)) continue;
      if (i === 0 && (doneOn(g, d) || nowMin() >= endMin(g, d))) continue;
      const when = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${DAYS_LONG[wd(d)]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
      let topic = '';
      try { if (planned(g.lvl)) { const c = curLes(g), W = weekOf(g.lvl, c.w), l = W && (W.lessons[c.l - 1] || W.lessons[0]); topic = l && l.subtopic ? String(l.subtopic).replace(/^(Day|Lesson) \d+ · /, '') : ''; } } catch (e) { /* no topic */ }
      return { when, time: timeOn(g, d), topic };
    }
    return null;
  }

  function came(g, sid) { // this month's lessons of the class: came / late / missed / not marked / coming
    const y = TODAY.getFullYear(), m = TODAY.getMonth(), last = new Date(y, m + 1, 0).getDate(), out = []; let here = 0, held = 0;
    for (let d = 1; d <= last; d++) {
      const dt = new Date(y, m, d), k = iso(dt), r = ((S.rec[g.id] || {})[k] || {})[sid];
      if (!hasLesson(g, dt) && !r) continue;
      const past = dt <= TODAY, c = r === 'here' ? 'c' : r === 'late' ? 'l' : r === 'absent' ? 'x' : past ? 'm' : 'f';
      if (r) { held++; if (r !== 'absent') here++; }
      out.push(`<span class="${c}"><small>${DAYS[wd(dt)].slice(0, 2)}</small><b>${d}</b></span>`);
    }
    if (!out.length) return '<p class="sp2-hint">No lessons this month</p>';
    return `<div class="sp2-came"><div class="sp2-ch"><b>${MONTHS[m]}</b><span>${held ? `Came ${here} of ${held}` : 'Nothing marked yet'}</span></div><div class="sp2-cg">${out.join('')}</div>
      <div class="sp2-leg"><span><i class="c"></i>Came</span><span><i class="l"></i>Late</span><span><i class="x"></i>Missed</span><span><i class="m"></i>Not marked</span></div></div>`;
  }

  function build(sc, h) {
    const g = gById(sc.g); if (!g) return h;
    const t = document.createElement('template'); t.innerHTML = h;
    const inner = t.content.querySelector('.tp-inner'), head = inner && inner.querySelector('.nx-phead'); if (!head) return h;
    const solo = !!g.solo, kids = [...inner.children];
    const tab = sc._sp2tab || 'cls';

    // ---- top line ----
    const p = head.querySelector('p');
    if (p && !/\+|archived/.test(p.textContent)) {
      if (solo) { let s = LVNAME(g.lvl); try { if (planned(g.lvl)) { const c = curLes(g); s += ` · Week ${c.w} · ${dayWord(g.lvl)} ${c.l}`; } } catch (e) { /* course only */ } p.textContent = 'Individual · ' + s; }
      else p.textContent = `${g.name} · ${(g.days || []).map((d) => DAYS[d]).join(' ')} · ${g.time}`;
    }

    // ---- S2: the facts strip (from the tiles that were at the bottom) ----
    const tiles = inner.querySelector('.nx-tiles');
    if (tiles) {
      const f = [...tiles.children].map((d) => [txt(d.querySelector('span')), txt(d.querySelector('b'))]);
      const chips = [];
      f.forEach(([k, v]) => {
        if (!v || v === '—' || v === '0') return;
        if (/with you/i.test(k)) chips.push(`${v} with you`);
        else if (/paid in total/i.test(k)) chips.push(`${v} paid in all`);
        else if (/usually/i.test(k)) chips.push(`Pays ${v}`);
        else if (/mostly/i.test(k)) chips.push(`Mostly ${v}`);
      });
      tiles.remove();
      if (chips.length) (p || head.querySelector('h2')).insertAdjacentHTML('afterend', `<div class="sp2-facts" data-noswipe>${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`);
    }

    // ---- four actions ----
    const acts = head.querySelector('.nx-pacts');
    if (acts) {
      const call = acts.querySelector('a[href^="tel:"]'), tg = acts.querySelector('a[href*="t.me"]');
      const ed = `data-sheet="nxedit" data-g="${g.id}" data-sid="${esc(sc.sid)}"`;
      const a = [];
      if (call) a.push(`<a class="sp2-a" href="${call.getAttribute('href')}"><i class="c1">${PHONE}</i>Call</a>`);
      if (tg) a.push(`<a class="sp2-a" href="${tg.getAttribute('href')}" target="_blank" rel="noopener"><i class="c2">${ic('MessageCircle')}</i>Message</a>`);
      if (!call) a.push(`<button class="sp2-a" ${ed}><i class="c1">${PHONE}</i>Add phone</button>`);
      a.push(`<button class="sp2-a" ${ed} data-sp2note><i class="c3">${ic('StickyNote') || ic('Pencil')}</i>Note</button>`);
      a.push(solo ? `<button class="sp2-a" ${openLessonAttr(g)}><i class="c4">${ic('BookOpen')}</i>Lesson</button>` : `<button class="sp2-a" data-nxpush="sgrp" data-g="${g.id}"><i class="c4">${ic('Users')}</i>Class</button>`);
      acts.outerHTML = `<div class="sp2-acts n${a.length}">${a.join('')}</div>`;
    }

    // ---- sections -> tabs ----
    const secs = {}; let cur = null; const top = [];
    kids.forEach((el) => {
      if (el === head || el === tiles) return;
      if (el.classList.contains('nx-sec')) { const n = txt(el).toLowerCase(); cur = /payment/.test(n) ? 'pay' : /detail/.test(n) ? 'info' : 'cls'; (secs[cur] = secs[cur] || []); el.remove(); return; }
      if (el.querySelector && el.querySelector('[data-sheet="leave"]')) { (secs.end = secs.end || []).push(el); el.remove(); return; }
      if (!cur) { top.push(el); return; } // the money card and anything before the first heading stay on top
      secs[cur].push(el); el.remove();
    });

    // one class only: its card does not repeat the class name, the price or a second Pay button
    const cards = (secs.cls || []).filter((x) => x.classList.contains('nx-card'));
    if (cards.length === 1) { const c = cards[0]; c.classList.add('sp2-one'); c.querySelectorAll('.nx-btn[data-nxpay],.nx-owe,.nx-ok').forEach((x) => x.remove()); }
    // "Paid days 0 of 0" next to "All paid" said nothing: hidden when there are no lessons to pay
    (secs.cls || []).forEach((x) => x.querySelectorAll('.f30-prow').forEach((r) => { if (/\b0 of 0\b/.test(r.textContent)) x.remove(); }));

    // individual: this week of the calendar only
    let calBtn = '';
    (secs.cls || []).forEach((x) => x.querySelectorAll('.ic-cal').forEach((cal) => {
      const grid = cal.querySelector('.ic-g'), today = grid && grid.querySelector('.today'); if (!grid || !today) return;
      const cells = [...grid.children], k = cells.indexOf(today), row = Math.floor(k / 7);
      if (!sc._sp2cal) { cells.forEach((c, i) => { if (Math.floor(i / 7) !== row) c.classList.add('sp2-hide'); }); cal.classList.add('sp2-week'); }
      calBtn = `<button class="sp2-more" data-sp2cal>${sc._sp2cal ? 'Show this week' : 'Show the whole month'}</button>`;
      cal.insertAdjacentHTML('afterend', calBtn);
    }));

    // Info: only what is filled in; the rest behind "Add info"
    let missing = 0;
    (secs.info || []).forEach((list) => list.querySelectorAll('.nx-row.still').forEach((r) => { const v = txt(r.querySelector('em.v')); if (!v || v === '—' || /\?$/.test(v)) { r.remove(); missing++; } }));
    const addInfo = missing ? `<button class="sp2-more" data-sheet="nxedit" data-g="${g.id}" data-sid="${esc(sc.sid)}">Add info</button>` : '';

    // payments: swipe a row left to remove it
    const nPay = (secs.pay || []).reduce((a, x) => a + x.querySelectorAll('.f20-pay').length, 0);
    (secs.pay || []).forEach((x) => x.querySelectorAll('.f20-pay').forEach((r) => { r.classList.add('sp2-sw'); r.setAttribute('data-noswipe', ''); }));
    const payHint = nPay ? '<p class="sp2-hint">Swipe a payment to the left to remove it</p>' : '';

    // next lesson
    const nx = nextLesson(g);
    const next = nx ? `<button class="sp2-next" ${openLessonAttr(g)}><span><b>Next lesson</b><small>${esc(nx.when)} · ${esc(nx.time)}${nx.topic ? ' · ' + esc(nx.topic) : ''}</small></span>${ic('ChevronRight')}</button>` : '';

    const L = solo ? 'Lessons' : 'Months';
    const panel = (k, nodes, extra) => `<div class="sp2-pn" data-sp2p="${k}">${(nodes || []).map((n) => n.outerHTML).join('')}${extra || ''}</div>`;
    const tabs = solo ? [['cls', L]] : [['cls', L], ['att', 'Came']];
    const seg = `<div class="sp2-seg n${tabs.length + 2}" data-noswipe role="tablist">${[...tabs, ['pay', 'Payments' + (nPay ? ` <em>${nPay}</em>` : '')], ['info', 'Info']].map(([k, n]) => `<button role="tab" data-sp2tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>`;

    inner.innerHTML = '';
    inner.append(head); top.forEach((x) => inner.append(x));
    inner.insertAdjacentHTML('beforeend', `${next}<div class="sp2" data-tab="${tab}">${seg}${panel('cls', secs.cls)}${solo ? '' : panel('att', [], came(g, sc.sid))}${panel('pay', secs.pay, payHint)}${panel('info', secs.info, addInfo + (secs.end || []).map((n) => n.outerHTML).join(''))}</div>`);
    inner.classList.add('sp2-page');
    return t.innerHTML;
  }

  // ---- taps: tabs, calendar week/month, Note ----
  document.addEventListener('click', (e) => {
    const tb = e.target.closest && e.target.closest('[data-sp2tab]');
    if (tb) {
      e.preventDefault(); e.stopPropagation();
      const box = tb.closest('.sp2'), k = tb.dataset.sp2tab; if (!box || box.dataset.tab === k) return;
      box.dataset.tab = k; box.querySelectorAll('[data-sp2tab]').forEach((b) => b.classList.toggle('on', b === tb));
      const sc = T.push[T.push.length - 1]; if (sc && sc.s === 'sprof') sc._sp2tab = k; // remembered while this page is open (not part of what is saved)
      const pn = box.querySelector(`[data-sp2p="${k}"]`); if (pn) { try { pn.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }); } catch (x) { /* shows at once */ } }
      return;
    }
    const cb = e.target.closest && e.target.closest('[data-sp2cal]');
    if (cb) { e.preventDefault(); e.stopPropagation(); const sc = T.push[T.push.length - 1]; if (sc && sc.s === 'sprof') { sc._sp2cal = !sc._sp2cal; draw(); } return; }
    if (e.target.closest && e.target.closest('[data-sp2note]')) setTimeout(() => { const n = document.getElementById('nx-note'); if (n) { try { n.focus({ preventScroll: false }); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { /* fine */ } } }, 450);
  }, true);

  // ---- S3: swipe a payment row to the left -> its red Remove shows; tap anywhere else closes it ----
  let sw = null;
  const closeAll = (but) => document.querySelectorAll('.sp2-sw.open').forEach((r) => { if (r !== but) r.classList.remove('open'); });
  document.addEventListener('pointerdown', (e) => {
    const r = e.target.closest && e.target.closest('.sp2-sw');
    if (!r) { closeAll(); return; }
    if (e.target.closest('.f20-rm')) return;
    closeAll(r);
    sw = { r, x: e.clientX, y: e.clientY, dx: 0, on: false, base: r.classList.contains('open') ? -84 : 0 };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 8) return; sw.on = true; sw.r.classList.add('drag'); }
    sw.dx = Math.max(-110, Math.min(0, sw.base + dx));
    sw.r.style.setProperty('--sx', sw.dx + 'px');
  }, true);
  const end = () => {
    if (!sw) return; const s = sw; sw = null; if (!s.on) return;
    s.r.classList.remove('drag'); s.r.style.removeProperty('--sx');
    s.r.classList.toggle('open', s.dx < -42);
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); }; // the finger lifting after a swipe is not a tap
    document.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', stop, true), 60);
  };
  document.addEventListener('pointerup', end, true);
  document.addEventListener('pointercancel', end, true);
})();
