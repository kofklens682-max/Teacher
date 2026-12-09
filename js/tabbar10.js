'use strict';
/* 10 Dec 2026 (user): the tab bar like iOS 26 (bar "3" from the Lab), see tabbar10.css.
   1. Lens: a map made for the exact size of the bar and the +; near the rim the picture behind is pulled inward
      (the bend at the ends of Apple's bar). Rebuilt when the size changes (the bar gets smaller while you scroll).
   2. Gradual blue: a blue copy of the icons sits over the bar, cut to the capsule's shape every frame while it moves,
      so a tab turns blue only as far as the capsule covers it.
   3. Liquid wobble: the capsule stretches with its speed and springs back with a small bounce (CSS "scale", which
      does not fight the app's own translateX). The loop runs only while the capsule moves, then stops. */
(() => {
  const NS = 'http://www.w3.org/2000/svg', made = {};
  let svg = null;
  function lens(id, el, band, scale) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight), r = Math.round(h / 2);
    if (!w || !h) return; const key = w + 'x' + h; if (made[id] === key) return; made[id] = key;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const cx = Math.min(Math.max(px + .5, r), w - r), cy = Math.min(Math.max(py + .5, r), h - r);
      const vx = px + .5 - cx, vy = py + .5 - cy, len = Math.sqrt(vx * vx + vy * vy);
      let dist, nx = 0, ny = 0;
      if (len > 0) { dist = r - len; nx = -vx / len; ny = -vy / len; }
      else { const dl = px + .5, dr = w - px - .5, dt = py + .5, db = h - py - .5; dist = Math.min(dl, dr, dt, db); if (dist === dl) nx = 1; else if (dist === dr) nx = -1; else if (dist === dt) ny = 1; else ny = -1; }
      const k = dist < band ? Math.pow(1 - Math.max(dist, 0) / band, 2) : 0, i = (py * w + px) * 4;
      d[i] = 128 + nx * k * 127; d[i + 1] = 128 + ny * k * 127; d[i + 2] = 128; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute'; document.body.appendChild(svg); }
    const old = document.getElementById(id); if (old) old.remove();
    const f = document.createElementNS(NS, 'filter'); f.id = id;
    [['x', 0], ['y', 0], ['width', w], ['height', h], ['filterUnits', 'userSpaceOnUse'], ['color-interpolation-filters', 'sRGB']].forEach((a) => f.setAttribute(a[0], a[1]));
    const add = (tag, at) => { const n = document.createElementNS(NS, tag); Object.keys(at).forEach((k2) => n.setAttribute(k2, at[k2])); f.appendChild(n); };
    add('feImage', { href: c.toDataURL(), x: 0, y: 0, width: w, height: h, result: 'm' });
    // red, green and blue bend a little differently: the faint colour edge Apple's glass has
    [['r', 1, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['g', .93, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'], ['b', .86, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']].forEach((ch) => {
      add('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale: scale * ch[1], xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + ch[0] });
      add('feColorMatrix', { in: 'd' + ch[0], type: 'matrix', values: ch[2], result: 'c' + ch[0] });
    });
    add('feBlend', { in: 'cr', in2: 'cg', mode: 'screen', result: 'rg' }); add('feBlend', { in: 'rg', in2: 'cb', mode: 'screen' });
    svg.appendChild(f);
    el.style.display = 'none'; void el.offsetHeight; el.style.display = ''; // Chrome draws the new map at once
  }

  function setup() {
    const bar = document.querySelector('.tp-tabs'), ind = bar && bar.querySelector('.tp-ind'), fab = document.querySelector('.tp-fab');
    if (!bar || !ind || bar._tb10) return !!bar; bar._tb10 = 1;
    const lenses = () => { lens('tb10-lens-tabs', bar, 16, 46); if (fab) lens('tb10-lens-fab', fab, 14, 40); };

    // the blue copy of the icons (not real buttons: no data-tab, cannot be tapped or focused)
    const blue = document.createElement('div'); blue.className = 'tb10-blue'; blue.setAttribute('aria-hidden', 'true'); blue.inert = true;
    const real = [...bar.querySelectorAll(':scope > button')];
    real.forEach((b) => { const c = b.cloneNode(true); c.removeAttribute('data-tab'); c.classList.remove('on'); c.tabIndex = -1; blue.appendChild(c); });
    bar.appendChild(blue); bar.classList.add('tb10');
    const place = () => real.forEach((b, i) => { const s = blue.children[i].style; s.left = b.offsetLeft + 'px'; s.top = b.offsetTop + 'px'; s.width = b.offsetWidth + 'px'; s.height = b.offsetHeight + 'px'; });

    // the capsule: follow it, cut the blue copy to it, wobble with its speed
    let raf = 0, last = null, calm = 0, sx = 1, sy = 1, vx = 0, vy = 0;
    function frame() {
      raf = 0;
      const br = bar.getBoundingClientRect(), ir = ind.getBoundingClientRect(), k = br.width / (bar.offsetWidth || 1) || 1;
      const cx = (ir.left + ir.right) / 2, v = last === null ? 0 : cx - last; last = cx;
      // stretch along the way it moves, a little thinner; a spring with light damping gives the small bounce
      const sp = Math.min(Math.abs(v), 40), tx = 1 + sp * .012, ty = 1 - sp * .006;
      vx = (vx + (tx - sx) * .2) * .7; sx += vx; vy = (vy + (ty - sy) * .2) * .7; sy += vy;
      ind.style.scale = Math.abs(sx - 1) < .002 && Math.abs(sy - 1) < .002 ? '' : sx.toFixed(4) + ' ' + sy.toFixed(4);
      const L = (ir.left - br.left) / k, R = (br.right - ir.right) / k, T = (ir.top - br.top) / k, B = (br.bottom - ir.bottom) / k, rad = (ir.height / k) / 2;
      blue.style.clipPath = `inset(${T.toFixed(1)}px ${R.toFixed(1)}px ${B.toFixed(1)}px ${L.toFixed(1)}px round ${rad.toFixed(1)}px)`;
      calm = Math.abs(v) < .05 && Math.abs(sx - 1) < .002 && Math.abs(vx) < .001 ? calm + 1 : 0;
      if (calm < 12) raf = requestAnimationFrame(frame); else last = null;
    }
    const wake = () => { calm = 0; if (!raf) raf = requestAnimationFrame(frame); };
    new MutationObserver(wake).observe(ind, { attributes: true, attributeFilter: ['style'] });
    ['pointerdown', 'pointermove', 'pointerup'].forEach((t) => bar.addEventListener(t, wake, { passive: true }));
    ind.addEventListener('transitionrun', wake);
    const re = () => { place(); lenses(); wake(); };
    if (window.ResizeObserver) { const ro = new ResizeObserver(re); ro.observe(bar); if (fab) ro.observe(fab); }
    window.addEventListener('resize', () => setTimeout(re, 200));
    re();
    return true;
  }
  // the bar is drawn by the app after start; try until it is there
  let n = 0; const go = () => { if (!setup() && ++n < 60) setTimeout(go, 250); };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
