'use strict';
/* 3 Dec 2026 (user): "make a rule so that one thing cannot have the same color as another. Every single class that I make has its own
   unique color." Before: Budget's schedule got colors from a second list (PIE, which has repeats in it), and Teacher's own list (IOS,
   10 colors) starts again after 10 classes, so 1B and Imron could both be red.
   Now: one owner, hc(g) (Teacher's group color, Settings > Look > Widget colors), and Budget reads the same (grpColor = hc).
   Rule, checked on every save: no two classes (individual students included) share a color family (red, orange, yellow, green,
   mint, teal, cyan, blue, indigo, purple, pink, brown). A color you chose yourself wins; a class that clashes moves to the first
   free Apple color (then to the other shades when all 12 are taken). Choosing a color another class has = the two swap. */
(function () {
  if (typeof IOS === 'undefined' || typeof hc !== 'function' || IOS.length < 200) return;
  const FAMS = [['#D70015', '#FF3B30', '#FF453A', '#FF6961'], ['#C93400', '#FF9500', '#FF9F0A', '#FFB340'], ['#B25000', '#FFCC00', '#FFD60A', '#FFD426'],
    ['#248A3D', '#34C759', '#30D158', '#30DB5B'], ['#0C817B', '#00C7BE', '#63E6E2', '#66D4CF'], ['#008299', '#30B0C7', '#40C8E0', '#5DE6FF'],
    ['#0071A4', '#32ADE6', '#64D2FF', '#70D7FF'], ['#0040DD', '#007AFF', '#0A84FF', '#409CFF'], ['#3634A3', '#5856D6', '#5E5CE6', '#7D7AFF'],
    ['#8944AB', '#AF52DE', '#BF5AF2', '#DA8FFF'], ['#D30F45', '#FF2D55', '#FF375F', '#FF6482'], ['#7F6545', '#A2845E', '#AC8E68', '#B59469']];
  const fam = (c) => { const u = String(c || '').toUpperCase(); const i = FAMS.findIndex((l) => l.includes(u)); return i < 0 ? u : 'f' + i; };
  // the order new colors are given: the 12 actual Apple colors first, then the bright shades, then the darker ones
  const ORDER = [1, 2, 0, 3].flatMap((s) => [7, 3, 1, 9, 10, 4, 2, 8, 6, 0, 5, 11].map((f) => FAMS[f][s]));
  const slotOf = (c) => { const i = IOS.indexOf(c, 200); return i >= 200 ? i : -1; };
  const picked = (g) => !!(S.wcol && S.wcol.orig && g.id in S.wcol.orig);
  function uniqueColors() {
    const used = new Map(); let changed = false; // family -> group id
    const gs = S.groups.slice().sort((a, b) => (picked(b) - picked(a)) || ((a.created || 0) - (b.created || 0)));
    gs.forEach((g) => {
      const f = fam(hc(g));
      if (!used.has(f)) { used.set(f, g.id); return; }
      // clash: the first color nobody has (by family; when all 12 families are taken, the first color not used exactly)
      const taken = new Set(S.groups.filter((x) => x !== g).map((x) => hc(x).toUpperCase()));
      const c = ORDER.find((x) => !used.has(fam(x))) || ORDER.find((x) => !taken.has(x.toUpperCase()));
      const s = c ? slotOf(c) : -1; if (s < 0) return;
      g.ci = s; used.set(fam(c), g.id); changed = true;
    });
    return changed;
  }
  window.ucUnique = uniqueColors;
  window.ucSwap = (g, c) => { const o = S.groups.find((x) => x !== g && fam(hc(x)) === fam(c)), s = slotOf(hc(g)); if (o && s >= 0 && fam(hc(g)) !== fam(c)) o.ci = s; }; // the class that has this color takes the old one
  // Budget's schedule reads the same color as Teacher
  { const _save = save; save = function () { try { uniqueColors(); } catch (e) { /* colors stay */ } return _save.apply(this, arguments); }; } // eslint-disable-line no-global-assign
  // picking a color another class already has: that class takes your old color (a swap)
  if (typeof home2Click === 'function') {
    const _hc = home2Click;
    home2Click = function (b, d) { // eslint-disable-line no-global-assign
      if (d && d.wcset !== undefined && /^g:/.test(d.wcset)) {
        const i = d.wcset.indexOf('|'), gid = d.wcset.slice(2, i), c = d.wcset.slice(i + 1), me = S.groups.find((x) => x.id === gid);
        const was = me ? hc(me) : null, other = c && S.groups.find((x) => x.id !== gid && fam(hc(x)) === fam(c));
        const r = _hc.apply(this, arguments);
        if (other && was) { const s = slotOf(was.toUpperCase()) >= 0 ? slotOf(was.toUpperCase()) : slotOf(ORDER.find((x) => fam(x) === fam(was)) || ''); if (s >= 0) { other.ci = s; save(); if (typeof draw === 'function') draw(); } }
        return r;
      }
      return _hc.apply(this, arguments);
    };
  }
  // once at start: fix what is already there
  const start = () => { try { if (S && S.groups && S.groups.length && uniqueColors()) save(); } catch (e) { /* next save */ } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 300)); else setTimeout(start, 300);
})();
