'use strict';
/* Teacher 10.20 (2 Dec 2026): detailed picture icons, in the same style as the Owe 2+ icon he called "perfect":
   small drawings with a few tones, a white page or object, a coloured part and a little badge - not plain line icons.
   Used in: the + menu, Students (groups, New group, Archived), Settings rows, Units course list, the student page
   buttons and the Payments summary. He will pick the ones he likes; each place can be switched off in ART_PLACES.
   How: a light watcher puts the picture into each icon spot after the app draws it (the app's own code is untouched). */
(function () {
  // ---------- drawing pieces (all in a 44 x 44 box) ----------
  const svg = (inner) => `<svg viewBox="0 0 44 44" aria-hidden="true">${inner}</svg>`;
  const shine = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" opacity=".28"/>`;
  // a calendar page: white, a coloured top, two ring tabs, two grey lines
  const page = (x, y, w, h, top, dark) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5.5" fill="#fff" stroke="rgba(0,0,0,.09)"/>`
    + `<path d="M${x} ${y + 5.5}a5.5 5.5 0 0 1 5.5-5.5h${w - 11}a5.5 5.5 0 0 1 5.5 5.5V${y + 9}H${x}z" fill="${top}"/>`
    + `<rect x="${x + 5}" y="${y - 2.5}" width="2.6" height="6" rx="1.3" fill="${dark}"/><rect x="${x + w - 7.6}" y="${y - 2.5}" width="2.6" height="6" rx="1.3" fill="${dark}"/>`
    + `<rect x="${x + 4}" y="${y + 13}" width="${w - 12}" height="2.4" rx="1.2" fill="#E5E5EA"/><rect x="${x + 4}" y="${y + 18}" width="${w - 16}" height="2.4" rx="1.2" fill="#E5E5EA"/>`;
  // a round badge with a white sign inside
  const G = {
    x: 'M-2.6-2.6l5.2 5.2M2.6-2.6l-5.2 5.2', plus: 'M0-3v6M-3 0h6', check: 'M-3 .2l2 2 4-4.4', clock: 'M0-3.4V0l2.3 1.5',
    arrow: 'M-3 0h5.6M.6-2.6L3.2 0 .6 2.6', up: 'M0 3V-2.6M-2.6 0L0-2.6 2.6 0', down: 'M0-3v5.6M-2.6 0L0 2.6 2.6 0',
  };
  const badge = (cx, cy, c, g, r = 7.5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2"/><path transform="translate(${cx} ${cy})" d="${G[g]}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  // a person: head and shoulders, with a lighter face
  const bust = (cx, cy, s, c, face = '#FFE0C2') => `<path d="M${cx - 9 * s} ${cy + 11 * s}c0-5.5 4-8.5 ${9 * s}-8.5s${9 * s} 3 ${9 * s} 8.5z" fill="${c}"/>`
    + `<circle cx="${cx}" cy="${cy - 3 * s}" r="${5.2 * s}" fill="${face}"/><path d="M${cx - 5.2 * s} ${cy - 4 * s}a${5.2 * s} ${5.2 * s} 0 0 1 ${10.4 * s} 0c-2-1.4-4-1.8-${5.2 * s}-1.8s-3.2.4-${5.2 * s} 1.8z" fill="#6B4A2F"/>`;
  const coin = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFB800"/><circle cx="${cx}" cy="${cy}" r="${r - 2.2}" fill="#FFD233"/><path d="M${cx - r * .35} ${cy - r * .5}a${r * .6} ${r * .6} 0 0 1 ${r * .7} 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"/>`;
  const wallet = (c, dk) => `<rect x="6" y="12" width="30" height="24" rx="6" fill="${c}"/><path d="M6 18a6 6 0 0 1 6-6h17l-3-4H12a6 6 0 0 0-6 6z" fill="${dk}"/>`
    + `<rect x="25" y="20" width="13" height="9" rx="4.5" fill="${dk}"/><circle cx="30" cy="24.5" r="2" fill="#fff"/>` + shine(9, 14, 13, 3, 1.5);

  const A = {
    // + menu
    pay: svg(wallet('#34C759', '#248A3D') + coin(32, 11, 6.5) + coin(24, 7.5, 5)),
    addStudent: svg(`<circle cx="22" cy="22" r="17" fill="#E8F1FF"/>` + bust(21, 21, 1.15, '#007AFF') + badge(33, 32, '#34C759', 'plus')),
    newGroup: svg(bust(13, 22, .85, '#AF52DE') + bust(31, 22, .85, '#FF9500') + bust(22, 24, 1.05, '#5856D6') + badge(35, 34, '#007AFF', 'plus', 6.5)),
    cancel: svg(page(7, 9, 26, 27, '#FF3B30', '#B3261E') + badge(33, 32, '#FF3B30', 'x')),
    move: svg(`<g transform="rotate(-10 18 24)">${page(5, 11, 22, 23, '#FFD6A8', '#E08600').replace(/#fff"/, '#FFF7EE"')}</g>` + page(13, 9, 24, 26, '#FF9500', '#C46A00') + badge(34, 33, '#FF9500', 'clock')),
    extra: svg(page(7, 9, 26, 27, '#AF52DE', '#7D2FA8') + badge(33, 32, '#AF52DE', 'plus')),
    break: svg(`<rect x="4" y="27" width="36" height="11" rx="5.5" fill="#5AC8FA"/><path d="M4 31c4-2 8 2 12 0s8 2 12 0 8 2 12 0v2H4z" fill="#fff" opacity=".55"/>`
      + `<circle cx="22" cy="18" r="8" fill="#FFCC00"/><circle cx="22" cy="18" r="5.5" fill="#FFE066"/>`
      + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="21" y="4.5" width="2" height="4" rx="1" fill="#FF9500" transform="rotate(${a} 22 18)"/>`).join('')),
    // Students
    group: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${c}" opacity=".14"/>` + bust(14.5, 22, .8, c) + bust(29.5, 22, .8, c) + bust(22, 24.5, 1, c).replace(`fill="${c}"`, `fill="${c}" stroke="#fff" stroke-width="1.6"`)),
    archive: svg(`<rect x="7" y="10" width="30" height="8" rx="3" fill="#AEAEB2"/><rect x="9" y="17" width="26" height="19" rx="4" fill="#D1D1D6"/><rect x="17" y="22" width="10" height="3" rx="1.5" fill="#8E8E93"/>` + shine(10, 11.5, 14, 2.4, 1.2) + badge(33, 33, '#8E8E93', 'clock', 6.5)),
    // Settings
    account: svg(`<path d="M22 5l14 5v10c0 9-6 15-14 19C14 35 8 29 8 20V10z" fill="#30B0C7"/><path d="M22 5l14 5v10c0 9-6 15-14 19z" fill="#1F8FA3"/><path d="M15.5 21.5l4.5 4.5 8.5-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` + shine(11, 10.5, 8, 2.4, 1.2)),
    home: svg(`<path d="M8 21L22 9l14 12v14a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#fff" stroke="rgba(0,0,0,.09)"/><path d="M5 22L22 7l17 15" fill="none" stroke="#FF3B30" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="18" y="26" width="8" height="11" rx="2" fill="#007AFF"/><rect x="27" y="22" width="6" height="5" rx="1.2" fill="#5AC8FA"/><rect x="11" y="22" width="5" height="5" rx="1.2" fill="#5AC8FA"/>`),
    lessons: svg(`<path d="M22 12c-4-3-10-3.5-15-2.5v24c5-1 11-.5 15 2.5z" fill="#fff" stroke="rgba(0,0,0,.1)"/><path d="M22 12c4-3 10-3.5 15-2.5v24c-5-1-11-.5-15 2.5z" fill="#FFF4E0" stroke="rgba(0,0,0,.1)"/><path d="M11 16h7M11 20h7M11 24h5M26 16h7M26 20h7" stroke="#D1D1D6" stroke-width="1.8" stroke-linecap="round"/><path d="M29 8v12l3-2 3 2V8z" fill="#FF9500"/>`),
    students: svg(bust(14.5, 22, .85, '#34C759') + bust(29.5, 22, .85, '#007AFF') + bust(22, 24.5, 1.05, '#FF9500')),
    payments: svg(wallet('#FF3B30', '#C9281F') + coin(31, 10, 6)),
    look: svg(`<path d="M22 6C12.6 6 6 12.8 6 21.5 6 30 12.4 37 20.6 37c2.4 0 3.4-1.5 3.4-3 0-2.6-2.2-3 .6-5.2 1.6-1.2 4.6-.6 6.6-.6C36 28.2 38 25 38 21 38 12.6 31 6 22 6z" fill="#F2E2C4" stroke="rgba(0,0,0,.08)"/>`
      + `<circle cx="14" cy="21" r="3.2" fill="#FF3B30"/><circle cx="17.5" cy="13.5" r="3.2" fill="#FFCC00"/><circle cx="25.5" cy="12" r="3.2" fill="#34C759"/><circle cx="31.5" cy="18" r="3.2" fill="#007AFF"/><circle cx="14.5" cy="29" r="3" fill="#AF52DE"/>`),
    backup: svg(`<path d="M13 33a8 8 0 0 1-1-15.9A10.5 10.5 0 0 1 32.4 15 8.5 8.5 0 0 1 32 33z" fill="#5AC8FA"/><path d="M13 33a8 8 0 0 1-1-15.9A10.5 10.5 0 0 1 22 9z" fill="#7FD6FB"/><path d="M22 30v-10M17.5 24l4.5-4.5 4.5 4.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`),
    about: svg(`<rect x="6" y="6" width="32" height="32" rx="9" fill="#007AFF"/>` + shine(9, 8, 18, 4, 2) + `<path d="M12 20l10-5 10 5-10 5z" fill="#fff"/><path d="M16 22.5v5c3 2.5 9 2.5 12 0v-5l-6 3z" fill="#CFE3FF"/><path d="M32 20v6" stroke="#FFCC00" stroke-width="2" stroke-linecap="round"/>`),
    paidDays: svg(page(7, 9, 26, 27, '#34C759', '#248A3D') + badge(33, 32, '#34C759', 'check')),
    // Units: one picture per course
    beginner: svg(`<path d="M12 27h20l-2.5 10a2 2 0 0 1-2 1.5h-11a2 2 0 0 1-2-1.5z" fill="#C46A3B"/><rect x="10.5" y="25" width="23" height="4.5" rx="2" fill="#E07B45"/><path d="M22 25V15" stroke="#34C759" stroke-width="2.6" stroke-linecap="round"/><path d="M22 17c-1-5-5-7-10-6 0 5 4 7.5 10 6z" fill="#34C759"/><path d="M22 15c1-5 5-7.5 10-6.5 0 5-4 7.8-10 6.5z" fill="#5BD47A"/>`),
    elementary: svg(`<rect x="6" y="28" width="9" height="9" rx="2" fill="#30B0C7"/><rect x="15" y="21" width="9" height="16" rx="2" fill="#40C8E0"/><rect x="24" y="14" width="9" height="23" rx="2" fill="#30B0C7"/><path d="M28.5 14V4" stroke="#8E8E93" stroke-width="1.8" stroke-linecap="round"/><path d="M28.5 4.5h8l-2 2.5 2 2.5h-8z" fill="#FF3B30"/>` + shine(16.5, 22.5, 6, 2, 1)),
    preint: svg(`<path d="M22 13c-4-3-10-3.5-15-2.5v23c5-1 11-.5 15 2.5z" fill="#5AC8FA"/><path d="M22 13c4-3 10-3.5 15-2.5v23c-5-1-11-.5-15 2.5z" fill="#34AADC"/><path d="M22 13v23" stroke="#fff" stroke-width="1.6"/><path d="M11 17h7M11 21h7M26 17h7M26 21h7" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`),
    inter: svg(`<path d="M6 12a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5H15l-5 4v-4.4A5 5 0 0 1 6 19z" fill="#007AFF"/><path d="M15 21a5 5 0 0 1 5-5h13a5 5 0 0 1 5 5v7a5 5 0 0 1-4 4.9V37l-5-4H20a5 5 0 0 1-5-5z" fill="#5AC8FA" stroke="#fff" stroke-width="1.6"/><circle cx="21.5" cy="24.5" r="1.6" fill="#fff"/><circle cx="26.5" cy="24.5" r="1.6" fill="#fff"/><circle cx="31.5" cy="24.5" r="1.6" fill="#fff"/>`),
    upper: svg(`<path d="M4 37l13-21 7 10 4-5 12 16z" fill="#5856D6"/><path d="M17 16l4.6 7.4L19 25l-2-2-2.4 2.6-1.4-1.6z" fill="#fff"/><path d="M28 21l3.3 4.4-2.1.8-1.2-1.4z" fill="#fff" opacity=".85"/><path d="M17 16V6" stroke="#8E8E93" stroke-width="1.8" stroke-linecap="round"/><path d="M17 6.5h8l-2 2.5 2 2.5h-8z" fill="#FF9500"/>`),
    ielts: svg(`<circle cx="21" cy="23" r="15" fill="#fff" stroke="rgba(0,0,0,.08)"/><circle cx="21" cy="23" r="11" fill="#FF3B30"/><circle cx="21" cy="23" r="7" fill="#fff"/><circle cx="21" cy="23" r="3.4" fill="#FF3B30"/><path d="M21 23L36 8" stroke="#3A3A3C" stroke-width="2.2" stroke-linecap="round"/><path d="M33 6l5-1-1 5-3 .5z" fill="#FF9500"/>`),
    ielts7: svg(`<path d="M13 7h18v9a9 9 0 0 1-18 0z" fill="#FFCC00"/><path d="M13 9H8v3a6 6 0 0 0 6 6M31 9h5v3a6 6 0 0 1-6 6" fill="none" stroke="#FFB800" stroke-width="2.4"/><rect x="19.5" y="24" width="5" height="6" fill="#FFB800"/><rect x="13" y="30" width="18" height="6" rx="2" fill="#A2845E"/>` + shine(15.5, 9, 4, 9, 2) + `<path d="M22 10.5l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="#fff"/>`),
    turbo: svg(`<circle cx="22" cy="22" r="17" fill="#FFF1D6"/><path d="M25 5L11 25h9l-3 14 15-21h-9z" fill="#FF9500"/><path d="M25 5L11 25h9z" fill="#FFB340"/>`),
    // student page buttons, Payments summary
    phone: svg(`<rect x="12" y="5" width="20" height="34" rx="5" fill="#3A3A3C"/><rect x="14" y="9" width="16" height="25" rx="2" fill="#5AC8FA"/><rect x="19" y="6.5" width="6" height="1.6" rx=".8" fill="#8E8E93"/><circle cx="22" cy="36.5" r="1.3" fill="#8E8E93"/>` + shine(15, 10, 6, 10, 2)),
    collect: svg(coin(15, 28, 8) + coin(27, 26, 8) + coin(21, 16, 8) + badge(34, 34, '#FF3B30', 'down', 6.5)),
    paidIn: svg(wallet('#34C759', '#248A3D') + badge(34, 33, '#007AFF', 'check', 6.5)),
  };
  window.ART = A;

  // which drawing for which label
  const BY_LABEL = {
    'Pay': 'pay', 'Add a student': 'addStudent', 'New group': 'newGroup', 'Cancel a lesson': 'cancel', 'Move a lesson': 'move',
    'Extra lesson': 'extra', 'Break or holiday': 'break', 'Archived': 'archive',
    'Account and safety': 'account', 'Home': 'home', 'Lessons': 'lessons', 'Students and groups': 'students', 'Payments': 'payments',
    'Look': 'look', 'Backup and update': 'backup', 'Paid days': 'paidDays',
    'Beginner': 'beginner', 'Elementary': 'elementary', 'Pre-Intermediate': 'preint', 'Intermediate': 'inter',
    'Upper-Intermediate': 'upper', 'IELTS 5.5-6.5': 'ielts', 'IELTS 7+': 'ielts7', 'IELTS Turbo': 'turbo',
  };
  // each place can be switched off here after he chooses (true = picture icons)
  const ART_PLACES = window.ART_PLACES || { plus: true, students: true, settings: true, units: true, student: true, payments: true };
  window.ART_PLACES = ART_PLACES;
  const put = (el, name, col) => { const a = A[name]; if (!a) return; el.innerHTML = typeof a === 'function' ? a(col) : a; el.classList.add('art-t'); el.dataset.art = name; };
  const label = (row) => { if (!row) return ''; const b = row.querySelector('.nx-tx b') || row.querySelector('b') || row.querySelector('span:not(.nx-tile):not(.r30-li):not(.art-b)') || row; return b.textContent.trim().replace(/\s+/g, ' '); };

  function deco(root) {
    if (!root || !root.querySelectorAll) return;
    if (ART_PLACES.plus) root.querySelectorAll('.d1-plus button > i:not([data-art])').forEach((i) => { const n = BY_LABEL[label(i.parentElement)]; if (n) put(i, n); });
    root.querySelectorAll('.nx-row > .nx-tile:not([data-art])').forEach((t) => {
      const row = t.parentElement, lab = label(row), page = row.closest('.tp-push, .tp-page, .panel');
      if (row.dataset.nxpush === 'sgrp' || (row.matches('[data-nxpush]') && /group/.test(row.dataset.nxpush || '') && ART_PLACES.students)) {
        if (ART_PLACES.students) put(t, 'group', t.style.getPropertyValue('--c').trim() || getComputedStyle(t).getPropertyValue('--c').trim() || '#007AFF');
        return;
      }
      const n = BY_LABEL[lab]; if (!n) { if (/^Teacher \d/.test(lab) && ART_PLACES.settings) put(t, 'about'); return; }
      const isSet = ['account', 'home', 'lessons', 'students', 'payments', 'look', 'backup'].includes(n);
      if (isSet && !ART_PLACES.settings) return;
      if ((n === 'newGroup' || n === 'archive') && !ART_PLACES.students) return;
      if (n === 'paidDays' && !ART_PLACES.student) return;
      put(t, n);
    });
    if (ART_PLACES.units) root.querySelectorAll('.r30-lrow > .r30-li:not([data-art])').forEach((t) => { const n = BY_LABEL[label(t.parentElement)]; if (n) put(t, n); });
    if (ART_PLACES.student) root.querySelectorAll('.nx-pacts > a, .nx-pacts > button').forEach((a) => {
      const s = a.querySelector('svg:not(.art)'); if (!s || a.dataset.art) return; const t = a.textContent.trim();
      const n = /phone|call/i.test(t) ? 'phone' : /pay/i.test(t) ? 'pay' : ''; if (!n) return;
      const sp = document.createElement('span'); sp.className = 'art-b'; sp.innerHTML = A[n]; s.replaceWith(sp); a.dataset.art = n;
    });
    if (ART_PLACES.payments) root.querySelectorAll('.r30-stats > div > span:first-child').forEach((e) => {
      if (e.children.length || e.dataset.art) return; const t = e.textContent.trim();
      const n = t === 'Still to collect' ? 'collect' : /^Paid for [A-Z][a-z]{2}$/.test(t) ? 'paidIn' : ''; if (!n) return;
      e.dataset.art = n; e.insertAdjacentHTML('afterbegin', `<span class="art-s">${A[n]}</span>`);
    });
  }
  window.artDeco = deco;
  // after every draw: one pass on the next frame, only over what changed
  let q = new Set(), pend = false;
  const run = () => { pend = false; const list = [...q]; q.clear(); list.forEach((n) => { try { deco(n); } catch (e) { /* the plain icon stays */ } }); };
  const mo = new MutationObserver((ms) => { ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) q.add(n.parentElement || n); })); if (!pend && q.size) { pend = true; requestAnimationFrame(run); } });
  const start = () => { const tp = document.getElementById('tp') || document.body; mo.observe(tp, { childList: true, subtree: true }); deco(tp); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
