'use strict';
/* Teacher 10.20 (2 Dec 2026), his last wishes for this round:
   1) Students: he chooses each group's picture himself. A tap on a group's picture opens a small chooser
      (12 pictures, all in the group's own colour). Saved in S.gicon { groupId: name } (kept in backups and the online copy).
   2) Units > Courses and Settings: a nicer set in the iPhone app-icon look - a rounded square with a soft colour
      gradient and shine, and a small detailed white picture inside (not a flat glyph).
   Loaded after art.js: it replaces those drawings in window.ART and adds the group pictures. */
(function () {
  if (!window.ART) return;
  const A = window.ART;
  const svg = (inner) => `<svg viewBox="0 0 44 44" aria-hidden="true">${inner}</svg>`;
  // ---------- app-icon tiles: rounded square, gradient, top shine, soft inner edge ----------
  let gid = 0;
  const tile = (c1, c2, inner) => { const id = 'a2g' + (++gid);
    return svg(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`
      + `<rect x="2" y="2" width="40" height="40" rx="11" fill="url(#${id})"/>`
      + `<path d="M13 2h18a11 11 0 0 1 11 11v3C33 12 13 12 2 17v-4A11 11 0 0 1 13 2z" fill="#fff" opacity=".2"/>`
      + `<rect x="2.5" y="2.5" width="39" height="39" rx="10.5" fill="none" stroke="#fff" stroke-opacity=".25"/>` + inner); };
  const W = '#fff', WS = 'rgba(255,255,255,.62)';
  // Units > Courses
  Object.assign(A, {
    beginner: tile('#7BE495', '#28B463', `<path d="M14 29h16l-1.8 7.2a2 2 0 0 1-2 1.5h-8.4a2 2 0 0 1-2-1.5z" fill="${W}"/><rect x="12.5" y="27" width="19" height="3.6" rx="1.8" fill="${WS}"/><path d="M22 27v-9" stroke="${W}" stroke-width="2.2" stroke-linecap="round"/><path d="M22 20c-1-4.6-4.6-6.6-9-5.8.2 4.4 3.8 6.8 9 5.8z" fill="${W}"/><path d="M22 18c1-4.8 4.8-7 9.4-6.2-.2 4.6-4 7.2-9.4 6.2z" fill="${WS}"/>`),
    elementary: tile('#5EE7DF', '#16A9B8', `<rect x="9" y="29" width="8" height="7" rx="1.6" fill="${WS}"/><rect x="17" y="23" width="8" height="13" rx="1.6" fill="${W}" opacity=".85"/><rect x="25" y="17" width="8" height="19" rx="1.6" fill="${W}"/><path d="M29 17V8" stroke="${W}" stroke-width="1.8" stroke-linecap="round"/><path d="M29 8.5h7l-1.8 2.3 1.8 2.3h-7z" fill="#FFD60A"/>`),
    preint: tile('#7DD3FC', '#2F80ED', `<path d="M22 14.5c-3.6-2.6-8.6-3-12.6-2.2v20.4c4-.8 9-.4 12.6 2.2z" fill="${W}"/><path d="M22 14.5c3.6-2.6 8.6-3 12.6-2.2v20.4c-4-.8-9-.4-12.6 2.2z" fill="${WS}"/><path d="M13 18h5.6M13 21.6h5.6M13 25.2h4" stroke="#7DB7F5" stroke-width="1.6" stroke-linecap="round"/><path d="M28 10.5v8.5l2.2-1.5 2.2 1.5v-8.5z" fill="#FF6B6B"/>`),
    inter: tile('#6EA8FF', '#2353D9', `<path d="M8 14a4.5 4.5 0 0 1 4.5-4.5h12A4.5 4.5 0 0 1 29 14v5.5a4.5 4.5 0 0 1-4.5 4.5H16l-4.5 3.6V24A4.5 4.5 0 0 1 8 19.5z" fill="${W}"/><path d="M16 22.5a4.5 4.5 0 0 1 4.5-4.5h11a4.5 4.5 0 0 1 4.5 4.5V28a4.5 4.5 0 0 1-3.6 4.4V36l-4.4-3.5h-7.5A4.5 4.5 0 0 1 16 28z" fill="${WS}"/><circle cx="21.6" cy="25.4" r="1.4" fill="#2F6BEA"/><circle cx="26" cy="25.4" r="1.4" fill="#2F6BEA"/><circle cx="30.4" cy="25.4" r="1.4" fill="#2F6BEA"/>`),
    upper: tile('#A78BFA', '#5B3FD9', `<path d="M7 34l11-17 6 8.6 3.4-4.4L37 34z" fill="${W}"/><path d="M18 17l3.6 5.6-2 1.2-1.6-1.6-1.8 2-1.2-1.4z" fill="#C9B8FF"/><path d="M18 17V9" stroke="${W}" stroke-width="1.8" stroke-linecap="round"/><path d="M18 9.5h7l-1.8 2.3 1.8 2.3h-7z" fill="#FFB340"/>`),
    ielts: tile('#FF9F6B', '#F2453D', `<circle cx="21" cy="23.5" r="11.5" fill="${W}"/><circle cx="21" cy="23.5" r="8" fill="#FF8A65"/><circle cx="21" cy="23.5" r="4.6" fill="${W}"/><circle cx="21" cy="23.5" r="1.8" fill="#F2453D"/><path d="M21 23.5L33 11.5" stroke="#3A3A3C" stroke-width="2" stroke-linecap="round"/><path d="M31 9.5l4.2-.8-.8 4.2-2.6.4z" fill="#FFD60A"/>`),
    ielts7: tile('#FFE27A', '#F5A623', `<path d="M15 10h14v8a7 7 0 0 1-14 0z" fill="${W}"/><path d="M15 12h-4v2.4a4.8 4.8 0 0 0 4.8 4.8M29 12h4v2.4a4.8 4.8 0 0 1-4.8 4.8" fill="none" stroke="${W}" stroke-width="2"/><rect x="20" y="24.5" width="4" height="4.5" fill="${W}"/><rect x="15.5" y="29" width="13" height="5" rx="1.6" fill="${WS}"/><path d="M22 12.4l1.1 2.2 2.4.4-1.7 1.7.4 2.4-2.2-1.2-2.2 1.2.4-2.4-1.7-1.7 2.4-.4z" fill="#F5A623"/>`),
    turbo: tile('#F472B6', '#9333EA', `<path d="M24.5 8L13 24h7.6l-2.6 12L30 19.6h-7.6z" fill="${W}"/><path d="M24.5 8L13 24h7.6z" fill="${WS}"/>`),
  });
  // Settings
  Object.assign(A, {
    account: tile('#5EEAD4', '#0E9AA7', `<path d="M22 8l11 4v8.4c0 7-4.6 11.8-11 15-6.4-3.2-11-8-11-15V12z" fill="${W}"/><path d="M22 8l11 4v8.4c0 7-4.6 11.8-11 15z" fill="${WS}"/><rect x="17.5" y="20" width="9" height="7.4" rx="1.8" fill="#0E9AA7"/><path d="M19.4 20v-2.2a2.6 2.6 0 0 1 5.2 0V20" fill="none" stroke="#0E9AA7" stroke-width="1.8"/>`),
    home: tile('#60A5FA', '#1D4ED8', `<path d="M11 21L22 12l11 9v12a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="${W}"/><path d="M9 22L22 10.5 35 22" fill="none" stroke="${WS}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="19" y="26" width="6" height="9" rx="1.6" fill="#3B82F6"/><rect x="26.6" y="23" width="4" height="3.6" rx="1" fill="#93C5FD"/>`),
    lessons: tile('#FDBA74', '#EA580C', `<path d="M22 14c-3.6-2.6-8.6-3-12.6-2.2v20.4c4-.8 9-.4 12.6 2.2z" fill="${W}"/><path d="M22 14c3.6-2.6 8.6-3 12.6-2.2v20.4c-4-.8-9-.4-12.6 2.2z" fill="${WS}"/><path d="M13 18h5.4M13 21.6h5.4M25.6 18H31M25.6 21.6H31" stroke="#F59E0B" stroke-width="1.6" stroke-linecap="round"/>`),
    students: tile('#86EFAC', '#16A34A', `<circle cx="15" cy="18" r="3.6" fill="${WS}"/><circle cx="29" cy="18" r="3.6" fill="${WS}"/><path d="M8.6 30c0-4 2.8-6.4 6.4-6.4s6.4 2.4 6.4 6.4zM22.6 30c0-4 2.8-6.4 6.4-6.4s6.4 2.4 6.4 6.4z" fill="${WS}"/><circle cx="22" cy="20" r="4.4" fill="${W}"/><path d="M14.4 34c0-4.8 3.4-7.6 7.6-7.6s7.6 2.8 7.6 7.6z" fill="${W}"/>`),
    payments: tile('#FDA4AF', '#E11D48', `<rect x="9" y="15" width="26" height="19" rx="4.6" fill="${W}"/><path d="M9 19.6a4.6 4.6 0 0 1 4.6-4.6h15l-2.4-3.4H13.6A4.6 4.6 0 0 0 9 16.2z" fill="${WS}"/><rect x="25" y="21" width="11" height="7.4" rx="3.7" fill="#FDA4AF"/><circle cx="29.4" cy="24.7" r="1.7" fill="${W}"/><circle cx="32" cy="12" r="4.4" fill="#FFD60A" stroke="${W}" stroke-width="1.4"/>`),
    look: tile('#C4B5FD', '#7C3AED', `<path d="M22 10c-7.4 0-12.6 5.4-12.6 12.2 0 6.8 5 12.2 11.4 12.2 1.9 0 2.7-1.2 2.7-2.4 0-2-1.7-2.4.5-4.1 1.3-1 3.6-.5 5.2-.5 3.8 0 5.4-2.5 5.4-5.7C34.6 15.2 29.1 10 22 10z" fill="${W}"/><circle cx="15.6" cy="22" r="2.4" fill="#FF3B30"/><circle cx="18.4" cy="16.2" r="2.4" fill="#FFCC00"/><circle cx="24.6" cy="15" r="2.4" fill="#34C759"/><circle cx="29.2" cy="19.6" r="2.4" fill="#007AFF"/>`),
    backup: tile('#7DD3FC', '#0284C7', `<path d="M14.6 32.6a6.4 6.4 0 0 1-.8-12.7 8.4 8.4 0 0 1 16.3-1.6 6.8 6.8 0 0 1-.3 14.3z" fill="${W}"/><path d="M22 29.4v-8M18.4 24.4l3.6-3.6 3.6 3.6" fill="none" stroke="#0EA5E9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`),
    about: tile('#4B5563', '#111827', `<path d="M10.5 20l11.5-5.6L33.5 20 22 25.6z" fill="${W}"/><path d="M15.4 22.6v5.2c3.6 3 9.6 3 13.2 0v-5.2L22 25.8z" fill="${WS}"/><path d="M33.5 20v6.4" stroke="#FFD60A" stroke-width="1.8" stroke-linecap="round"/><circle cx="33.5" cy="27.4" r="1.4" fill="#FFD60A"/>`),
  });

  // ---------- group pictures he can choose (each in the group's colour) ----------
  const lt = (c, p) => `color-mix(in srgb, ${c} ${p}%, #fff)`;
  const face = '#FFE0C2', hair = '#6B4A2F';
  const head = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${face}"/><path d="M${cx - r} ${cy - r * .2}a${r} ${r} 0 0 1 ${2 * r} 0c-1.6-1-3.2-1.4-${r}-1.4s-2.6.4-${r} 1.4z" fill="${hair}"/>`;
  const GP = {
    people: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M6.8 33c0-4.6 3.2-7.2 7.4-7.2s7.4 2.6 7.4 7.2zM22.4 33c0-4.6 3.2-7.2 7.4-7.2s7.4 2.6 7.4 7.2z" fill="${lt(c, 60)}"/>` + head(14.2, 19.6, 4.2) + head(29.8, 19.6, 4.2) + `<path d="M13 36c0-5.6 4-8.8 9-8.8s9 3.2 9 8.8z" fill="${c}" stroke="#fff" stroke-width="1.4"/>` + head(22, 22, 5)),
    cap: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M6 19l16-7.5L38 19l-16 7.5z" fill="${c}"/><path d="M13 22.4v6.6c4.6 4 13.4 4 18 0v-6.6l-9 4.2z" fill="${lt(c, 70)}"/><path d="M38 19v8" stroke="#FFCC00" stroke-width="2" stroke-linecap="round"/><circle cx="38" cy="28.4" r="1.8" fill="#FFCC00"/>`),
    books: (c) => svg(`<rect x="8" y="27" width="28" height="7" rx="2" fill="${c}"/><rect x="10" y="20" width="25" height="7" rx="2" fill="${lt(c, 55)}"/><rect x="7" y="13" width="26" height="7" rx="2" fill="${lt(c, 80)}"/><path d="M11 30.5h14M13 23.5h14M10 16.5h14" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/><path d="M29 13v8l2-1.4 2 1.4v-8z" fill="#FF3B30"/>`),
    abc: (c) => svg(`<rect x="5" y="22" width="13" height="13" rx="3" fill="${c}"/><rect x="17" y="10" width="13" height="13" rx="3" fill="${lt(c, 60)}"/><rect x="26" y="22" width="13" height="13" rx="3" fill="${lt(c, 80)}"/><text x="11.5" y="32" font-size="9" font-weight="800" text-anchor="middle" fill="#fff" font-family="-apple-system,Segoe UI,Roboto,sans-serif">A</text><text x="23.5" y="20" font-size="9" font-weight="800" text-anchor="middle" fill="#fff" font-family="-apple-system,Segoe UI,Roboto,sans-serif">B</text><text x="32.5" y="32" font-size="9" font-weight="800" text-anchor="middle" fill="${c}" font-family="-apple-system,Segoe UI,Roboto,sans-serif">C</text>`),
    star: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M22 8.5l4.1 8.4 9.2 1.3-6.7 6.5 1.6 9.1L22 29.5l-8.2 4.3 1.6-9.1-6.7-6.5 9.2-1.3z" fill="${c}"/><path d="M22 8.5l4.1 8.4 9.2 1.3L22 22z" fill="#fff" opacity=".25"/>`),
    globe: (c) => svg(`<circle cx="22" cy="22" r="15" fill="${lt(c, 55)}"/><path d="M14 13c3 1 3 4 6 4s2 4 0 5-4 1-4 4-2 3-4 2c-2-3-3-6-2-10zM26 9.5c2 2 1 4 3 5s4-1 5 2c.6 2-1 3-3 3s-3 2-2 4 3 3 3 6c-2 2-4 3-6 3 0-3-2-4-2-7s2-4 1-6-3-2-2-5z" fill="${c}"/><circle cx="22" cy="22" r="15" fill="none" stroke="#fff" stroke-width="1.4" opacity=".7"/>`),
    bulb: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M22 8a10 10 0 0 0-6 18c1 .8 1.6 2 1.6 3.2V30h8.8v-.8c0-1.2.6-2.4 1.6-3.2A10 10 0 0 0 22 8z" fill="#FFCC00"/><path d="M18 13.5a6 6 0 0 1 4-1.8" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="17.6" y="30.6" width="8.8" height="2.6" rx="1.3" fill="${c}"/><rect x="18.6" y="33.6" width="6.8" height="2.6" rx="1.3" fill="${lt(c, 60)}"/>`),
    palette: (c) => svg(`<path d="M22 6C12.6 6 6 12.8 6 21.5 6 30 12.4 37 20.6 37c2.4 0 3.4-1.5 3.4-3 0-2.6-2.2-3 .6-5.2 1.6-1.2 4.6-.6 6.6-.6C36 28.2 38 25 38 21 38 12.6 31 6 22 6z" fill="${lt(c, 22)}" stroke="${lt(c, 55)}"/><circle cx="14" cy="21" r="3.2" fill="#FF3B30"/><circle cx="17.5" cy="13.5" r="3.2" fill="#FFCC00"/><circle cx="25.5" cy="12" r="3.2" fill="#34C759"/><circle cx="31.5" cy="18" r="3.2" fill="${c}"/>`),
    music: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M17 30V13l15-3v16" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="14" cy="30.5" rx="4.4" ry="3.4" fill="${c}"/><ellipse cx="29" cy="26.5" rx="4.4" ry="3.4" fill="${c}"/><path d="M17 16.5l15-3" stroke="${lt(c, 60)}" stroke-width="2.6"/>`),
    ball: (c) => svg(`<circle cx="22" cy="22" r="15" fill="#fff" stroke="rgba(0,0,0,.12)"/><path d="M22 15.5l5.6 4-2.1 6.6h-7l-2.1-6.6z" fill="${c}"/><path d="M22 15.5V8.4M27.6 19.5l6.6-2.4M25.5 26.1l4 5.6M18.5 26.1l-4 5.6M16.4 19.5l-6.6-2.4" stroke="${c}" stroke-width="1.6"/><path d="M18 8.6l4-1.4 4 1.4-1 3h-6zM34.6 14.6l1.6 4-1.6 3.6-2.4-2 .4-4.6zM9.4 14.6l-1.6 4 1.6 3.6 2.4-2-.4-4.6z" fill="${lt(c, 55)}"/>`),
    puzzle: (c) => svg(`<path d="M8 12h9a3.4 3.4 0 1 1 6.8 0H33v9.4a3.4 3.4 0 1 0 0 6.8V36H23.8a3.4 3.4 0 1 0-6.8 0H8z" fill="${c}"/><path d="M8 12h9a3.4 3.4 0 1 1 6.8 0H33v9.4H8z" fill="#fff" opacity=".2"/><path d="M20.4 12v24M8 24h25" stroke="#fff" stroke-width="1.4" opacity=".55"/>`),
    trophy: (c) => svg(`<circle cx="22" cy="22" r="18" fill="${lt(c, 16)}"/><path d="M15 10h14v8a7 7 0 0 1-14 0z" fill="#FFCC00"/><path d="M15 12h-4v2.4a4.8 4.8 0 0 0 4.8 4.8M29 12h4v2.4a4.8 4.8 0 0 1-4.8 4.8" fill="none" stroke="#FFB800" stroke-width="2"/><rect x="20" y="24.5" width="4" height="4.5" fill="#FFB800"/><rect x="15.5" y="29" width="13" height="5" rx="1.6" fill="${c}"/>`),
  };
  const GLIST = ['people', 'cap', 'books', 'abc', 'star', 'globe', 'bulb', 'palette', 'music', 'ball', 'puzzle', 'trophy'];
  const GNAME = { people: 'Class', cap: 'Graduates', books: 'Books', abc: 'Letters', star: 'Stars', globe: 'World', bulb: 'Ideas', palette: 'Art', music: 'Music', ball: 'Sport', puzzle: 'Puzzle', trophy: 'Winners' };
  const chosen = (gid) => (S.gicon && S.gicon[gid]) || 'people';
  A.group = (c, gidArg) => (GP[chosen(gidArg)] || GP.people)(c);
  window.ART_GROUP = GP;

  // put the chosen picture on every group row (Students tab, group lists): art.js calls ART.group(colour); we pass the id too
  function decoGroups(root) {
    if (!root || !root.querySelectorAll || !window.ART_PLACES || !ART_PLACES.students) return;
    root.querySelectorAll('.nx-row[data-nxpush="sgrp"] > .nx-tile').forEach((t) => {
      const row = t.parentElement, g = row.dataset.g || row.dataset.gid, c = t.style.getPropertyValue('--c').trim() || getComputedStyle(t).getPropertyValue('--c').trim() || '#007AFF';
      const name = chosen(g); if (t.dataset.gk === name + c) return;
      t.innerHTML = GP[name](c); t.classList.add('art-t', 'a2-pick'); t.dataset.art = 'group'; t.dataset.gk = name + c;
    });
  }
  const mo = new MutationObserver(() => { if (!mo.p) { mo.p = 1; requestAnimationFrame(() => { mo.p = 0; decoGroups(document.getElementById('tp')); }); } });
  const start = () => { const tp = document.getElementById('tp') || document.body; mo.observe(tp, { childList: true, subtree: true }); decoGroups(tp); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

  // ---------- the chooser: tap a group's picture ----------
  if (typeof SHEETS !== 'undefined') {
    SHEETS.a2gicon = (s) => {
      const g = typeof gById === 'function' && gById(s.g); if (!g) return '';
      const c = gColor(g), cur = chosen(g.id);
      return `<div class="tp-sh-h"><span></span><b>Picture for ${esc(g.name)}</b><button class="tp-back strong" data-closesheet>Done</button></div>
        <p class="a2-note">Choose how ${esc(g.name)} looks in Students. The colour stays the group's colour.</p>
        <div class="a2-grid">${GLIST.map((n) => `<button class="a2-opt${n === cur ? ' on' : ''}" data-a2g="${g.id}|${n}"><span>${GP[n](c)}</span><small>${GNAME[n]}</small></button>`).join('')}</div>`;
    };
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.nx-row[data-nxpush="sgrp"] > .nx-tile.a2-pick');
    if (t) { e.preventDefault(); e.stopPropagation(); const row = t.parentElement, g = row.dataset.g || row.dataset.gid; if (g && typeof openSheet === 'function') openSheet({ s: 'a2gicon', g }); return; }
    const o = e.target.closest && e.target.closest('[data-a2g]'); if (!o) return;
    e.preventDefault(); e.stopPropagation();
    const [g, n] = o.dataset.a2g.split('|'); S.gicon = Object.assign({}, S.gicon || {}, { [g]: n }); if (n === 'people') delete S.gicon[g];
    save(); draw();
  }, true);
})();
