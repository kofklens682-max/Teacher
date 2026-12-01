'use strict';
/* 1 Dec 2026, second round (he: "make it 90 or 120, as smooth as it can be; every opening worked through"). Loaded LAST.
   A web app draws as often as the phone screen does (60 or 120 Hz); it cannot pick 120 by itself. What it CAN do is never
   miss a picture: every moving thing must be moved by the graphics chip (transform, opacity, filter), not redrawn by the
   app's own code on each picture. Measured on every opening (5 tabs, 10 screens, 7 + menu rows, Pay): the slides and
   pop-ups already move this way. One place did not:
   The + menu: choosing a row folded the menu with a clip (redrawn by the app on each picture) exactly while the new
      pop-up was being built, so the fold stuttered. Now a chosen row makes the menu fade away (graphics chip); closing it
      with the + or a tap outside still folds it as before.
   (The finger swipe between tabs is switched off since 15 Nov, so its blur effect never runs and needs nothing.) */

/* ---------- + menu: a chosen row fades the menu away ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.d1-plus button'); if (!b) return;
  const m = b.closest('.d1-plus'); m.classList.add('d2-pick');
  clearTimeout(m._d2t);
  m._d2t = setTimeout(() => { if (m.classList.contains('open')) { m.classList.remove('d2-pick'); return; } m.style.transition = 'none'; m.classList.remove('d2-pick'); void m.offsetWidth; m.style.transition = ''; }, 700);
}, true);

/* ---------- 1 Dec evening: "Bend while scrolling" is gone ----------
   His phone (Redmi Note, Chrome) draws the bending lens as blue blocks while the page moves (17 Nov and again in his 1 Dec
   screenshots), and it costs the graphics chip a full redraw of the bar on every picture. His 18:34 screenshot still said
   bend:on although he had tried to switch it off. So the switch is removed and the bar always bends only when the page
   stands still (the "Off" behaviour, safe on every phone). */
try { localStorage.setItem('glass-live', '0'); } catch (e) { /* private mode */ }
document.documentElement.classList.remove('g2-live');
if (window.GlassBend && GlassBend.html) {
  const _gb = GlassBend.html;
  GlassBend.html = function () { return _gb.apply(this, arguments).replace(/<button class="gb-live" data-glasslive[\s\S]*?<\/button>/, ''); };
}
