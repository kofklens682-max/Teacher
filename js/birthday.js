'use strict';
/* 17 Nov 2026 (user, chose option B): a Birthday tile on Home, under a smaller "Owe 2+ months" tile, both in the right column next
   to the tall Paid card. Owe 2+ keeps at least one name (+N more). The Birthday tile shows the nearest birthday in the next 30 days
   (or the nearest at all), how many days are left, whose and when; a tap opens the list of all birthdays. Birthdays = the student's
   Edit > Birthday (day and month only, S.prof[sid].bday = "MM-DD"). Styles: birthday.css. */
(function () {
  if (typeof PUSH === 'undefined' || typeof PAGES === 'undefined') return;
  const WDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON3 = (m) => MONTHS[m].slice(0, 3);
  const day0 = () => { const t = new Date(TODAY); t.setHours(0, 0, 0, 0); return t; };
  function nextOf(md) { // "MM-DD" -> the next date it falls on (today counts); 29 Feb -> 28 Feb in other years
    const t = day0(), [m, d] = String(md).split('-').map(Number); if (!m || !d) return null;
    const at = (y) => { const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; return new Date(y, m - 1, m === 2 && d === 29 && !leap ? 28 : d); };
    let x = at(t.getFullYear()); if (x < t) x = at(t.getFullYear() + 1); return x;
  }
  window.f20Birthdays = function () { // [{ st, g, date, days }] soonest first, one row per person (a merged student counts once)
    const seen = new Set(), out = []; let none = 0;
    S.groups.forEach((g) => (g.students || []).forEach((st) => {
      let key = st.id; try { const C = classesOf(st); if (C && C.all && C.all.length) key = C.all.map((x) => x.st.id).sort()[0]; } catch (e) { /* plain id */ }
      if (seen.has(key)) return; seen.add(key);
      const b = prof(st.id).bday, dt = b && nextOf(b); if (!dt) { none++; return; }
      out.push({ st, g, date: dt, days: Math.round((dt - day0()) / 864e5) });
    }));
    out.sort((a, b) => a.days - b.days || byName(a.st, b.st)); out.none = none; return out;
  };
  const when = (x) => `${WDAY[x.date.getDay()]} ${x.date.getDate()} ${MON3(x.date.getMonth())}`;
  const left = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`);
  // A name is never cut or broken inside a word (user, 17 Nov). Beside the number there is room for about 10 letters of a word:
  // a longer word -> a smaller font; longer still -> the name gets its own full-width line above the number.
  const fit = (name) => { const L = Math.max(...String(name).split(/\s+/).map((w) => w.length)); return L <= 9 ? '' : L <= 11 ? ' f20-s12' : L <= 15 ? ' f20-stack' : ' f20-stack f20-s11'; };
  window.f20Fit = fit;
  function tile() {
    const L = f20Birthdays(), soon = L.filter((x) => x.days <= 30), x = L[0];
    if (!x) return `<button class="nx-card f20-bday" style="--bc:${typeof f20BdayCol === 'function' ? f20BdayCol() : '#FF2D55'}" data-nxpush="bdays"><div class="nx-ch"><b>${ic('PartyPopper')} Birthday</b></div><span class="f20-none">Add birthdays in each student’s Edit</span></button>`;
    const mo = Math.round(x.days / 30.4); // far away: months, so the number stays narrow and the name fits beside it
    const big = x.days === 0 ? '<b class="big f20-today">Today</b>' : x.days > 99 ? `<b class="big f20-num">${mo}<small>${mo === 1 ? 'month' : 'months'}</small></b>` : `<b class="big f20-num">${x.days}<small>${x.days === 1 ? 'day' : 'days'}</small></b>`;
    const more = soon.length > 1 ? `<small class="f20-more">+${soon.length - 1} more</small>` : '';
    return `<button class="nx-card f20-bday${x.days === 0 ? ' on' : ''}" style="--bc:${typeof f20BdayCol === 'function' ? f20BdayCol() : '#FF2D55'}" data-nxpush="bdays"><div class="nx-ch"><b>${ic('PartyPopper')} Birthday</b></div><div class="f20-orow${x.days === 0 ? ' f20-col2' : fit(x.st.name)}">${big}<span class="f20-on"><b>${esc(x.st.name)}</b><small>${when(x)}</small>${more}</span></div></button>`;
  }
  const _home = PAGES[0];
  PAGES[0] = function () {
    const h = _home.apply(this, arguments);
    if (!h.includes('nx-wowe')) return h;
    try {
      const t = document.createElement('template'); t.innerHTML = h; const o = t.content.querySelector('.nx-wowe'); if (!o) return h;
      // Owe 2+: the number and the first name side by side, then "+N more" (the other names are on its own page)
      const nms = [...o.querySelectorAll('.nm:not(.more)')], more = o.querySelector('.nm.more'), big = o.querySelector('.big');
      const extra = Math.max(0, nms.length - 1) + (more ? +((more.textContent.match(/\d+/) || [0])[0]) : 0);
      const row = document.createElement('div'); row.className = 'f20-orow';
      if (big) row.appendChild(big);
      const side = document.createElement('span'); side.className = 'f20-on';
      if (nms[0]) {
        const em = nms[0].querySelector('em'), nm = document.createElement('b'), sm = document.createElement('small');
        nm.textContent = nms[0].firstChild ? nms[0].firstChild.textContent.trim() : nms[0].textContent; sm.textContent = em ? em.textContent + ' unpaid' : ''; side.append(nm, sm);
        row.className += fit(nm.textContent);
      } else { const sm = document.createElement('small'); sm.className = 'ok'; sm.textContent = 'Nobody'; side.append(sm); }
      if (extra) { const m = document.createElement('small'); m.className = 'f20-more'; m.textContent = `+${extra} more`; side.append(m); }
      row.appendChild(side); nms.forEach((x) => x.remove()); if (more) more.remove(); o.appendChild(row); o.classList.add('f20-owe');
      const col = document.createElement('div'); col.className = 'f20-col'; o.replaceWith(col); col.appendChild(o);
      col.insertAdjacentHTML('beforeend', tile());
      return t.innerHTML;
    } catch (e) { return h; }
  };
  /* 1 Dec 2026 (user): "two tabs, this year and the next year" - the birthdays still to come this year, and next year's.
     Each tab lists them month by month, soonest first. A tap on the switch only shows the other list (nothing is rebuilt);
     the choice is kept on the screen (sc.yr), so coming back from a student page keeps the same tab. */
  const leftL = (n) => (n > 60 ? `in ${Math.round(n / 30.4)} months` : left(n));
  PUSH.bdays = function (sc) {
    const L = f20Birthdays(), Y = day0().getFullYear();
    const thisY = L.filter((x) => x.date.getFullYear() === Y), nextY = L.filter((x) => x.date.getFullYear() > Y);
    const yr = sc && sc.yr === 'next' ? 'next' : 'this';
    const row = (x) => `<button class="nx-row" data-nxpush="sprof" data-g="${x.g.id}" data-sid="${x.st.id}">${nxAv(x.st)}<span class="nx-tx"><b>${esc(x.st.name)}</b><small>${when(x)} · ${esc(x.g.solo ? 'Individual' : x.g.name)}</small></span><em class="f20-left${x.days === 0 ? ' on' : ''}">${leftL(x.days)}</em>${chev()}</button>`;
    const months = (rows) => { const by = []; rows.forEach((x) => { const m = x.date.getMonth(), last = by[by.length - 1]; if (last && last.m === m) last.rows.push(x); else by.push({ m, rows: [x] }); });
      return by.map((b) => `<div class="nx-sec">${MONTHS[b.m]}<span class="b2-n">${b.rows.length}</span></div><div class="nx-list">${b.rows.map(row).join('')}</div>`).join(''); };
    const pane = (rows, which, y) => `<div class="b2-pane${yr === which ? ' on' : ''}" data-b2pane="${which}">
      <p class="nx-sub b2-sub">${rows.length ? `${rows.length} ${rows.length === 1 ? 'birthday' : 'birthdays'} ${which === 'this' ? `still to come in ${y}` : `in ${y}`}` : which === 'this' ? `No more birthdays in ${y}` : `No birthdays in ${y} yet`}</p>
      ${rows.length ? months(rows) : `<div class="tp-empty2">${ic('PartyPopper')}<b>${which === 'this' ? `Nothing left in ${y}` : 'Nothing here yet'}</b><span>${which === 'this' ? 'The next ones are in Next year.' : 'Open a student, tap Edit and fill in Birthday.'}</span></div>`}</div>`;
    return `${backBar('Back', '')}<div class="tp-inner b2-page" style="--bc:${typeof f20BdayCol === 'function' ? f20BdayCol() : '#FF2D55'}">
      <div class="nx-title">Birthdays</div>
      ${L.length ? `<div class="nx-seg big b2-seg" data-noswipe><button class="${yr === 'this' ? 'on' : ''}" data-b2yr="this">This year</button><button class="${yr === 'next' ? 'on' : ''}" data-b2yr="next">Next year</button></div>
      ${pane(thisY, 'this', Y)}${pane(nextY, 'next', Y + 1)}` : `<p class="nx-sub">No birthdays saved yet</p><div class="tp-empty2">${ic('PartyPopper')}<b>No birthdays yet</b><span>Open a student, tap Edit and fill in Birthday.</span></div>`}
      ${L.none ? `<p class="nx-foot">${L.none} student${L.none === 1 ? ' has' : 's have'} no birthday saved. Open the student, tap Edit, fill in Birthday.</p>` : ''}</div>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-b2yr]'); if (!b) return;
    const page = b.closest('.b2-page'); if (!page) return;
    const yr = b.dataset.b2yr;
    b.parentNode.querySelectorAll('[data-b2yr]').forEach((x) => x.classList.toggle('on', x === b));
    page.querySelectorAll('[data-b2pane]').forEach((p) => p.classList.toggle('on', p.dataset.b2pane === yr));
    const top = T.push && T.push[T.push.length - 1]; if (top && top.s === 'bdays') top.yr = yr;
    const scr = page.closest('.tp-push'); if (scr && scr.scrollTop > 0) scr.scrollTop = 0;
  });
})();
