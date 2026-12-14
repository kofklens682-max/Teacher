'use strict';
/* Teacher 10.20 (1 Dec 2026 night): a screen on top (student, class, birthdays...) already slides in as a whole,
   like on an iPhone. Its cards were ALSO rising one by one and its rings drawing in at the same time: on the phone
   that redrew the whole screen on every frame during the slide (the stutter). Now only the slide moves; the cards
   and rings are simply there, finished. Tabs (Home, Units...) keep their opening animations.
   Measured on a 4x slowed CPU (14 opens each): stutter frames 8 -> 2, worst frame 117 -> 67 ms. */
(function () {
  if (typeof syncScreen !== 'function') return;
  // only the "appear" animations; taps (paid tick, bounce, shake), tab switches inside a screen and the lights stay
  const ENTRY = new Set(['nxRise', 'nxRing', 'ffseg', 'h-in', 'ffbar', 'h-bar', 'nxGrowX', 'nxGrowY']);
  const quiet = (el) => {
    try {
      el.getAnimations({ subtree: true }).forEach((a) => { if (ENTRY.has(a.animationName)) a.cancel(); });
    } catch (e) { /* old browser: animations just play as before */ }
  };
  const prev = syncScreen;
  syncScreen = function () {
    const r = prev.apply(this, arguments);
    // new screens, and the top screen when it is redrawn in place (e.g. half a second after opening from Payments
    // its cards were replaced and the rings drew in a second time)
    // 14 Dec (engine): appear animations are off (motion.css); no getAnimations pass on every redraw
    return r;
  };
})();
