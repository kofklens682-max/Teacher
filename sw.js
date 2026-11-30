// Offline support. Bump VERSION whenever the app files change so phones pick up the update:
// the new worker installs, takes over, and the open app reloads into the new version.
const VERSION = 'teacher-v123';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './js/icons.js',
  './data/course.js',
  './data/packs.js',
  './data/kids.js',
  './data/kids3.js',
  './data/kids4.js',
  './data/kids5.js',
  './data/kidsx.js',
  './data/roundup.js',
  './data/turbo.js',
  './js/store.js',
  './js/lessonfiles.js',
  './js/fees.js',
  './js/home2.js',
  './js/bridge.js',
  './js/turbo.js',
  './liquid.js',
  './js/app.js',
  './js/people.js',
  './js/discount.js',
  './js/leave.js',
  './js/lights.js',
  './data/ffsys.js',
  './js/ffsys.js',
  './js/ffcharts.js',
  './js/ffhome.js',
  './js/ffpolish.js',
  './js/ffliquid.js',
  './js/ffunits3.js',
  './js/ffwk.js',
  './js/ffv71.js',
  './js/ffv72.js',
  './next.css',
  './next3.css',
  './bounce.css',
  './next4.css',
  './glass.css',
  './next5.css',
  './next6.css',
  './fix17.css',
  './js/sficons.js',
  './js/next.js',
  './js/bio.js',
  './js/next3.js',
  './js/bounce.js',
  './js/palette.js',
  './js/glass.js',
  './js/library.js',
  './js/groupform.js',
  './js/datepick.js',
  './js/tabshrink.js',
  './js/final.js',
  './js/glassbend.js',
  './js/fix17.js',
  './js/account.js',
  './js/acct.js',
  './fix18.css',
  './js/fix18.js',
  './fix19.css',
  './js/segdrag.js',
  './js/fix19.js',
  './js/updatenow.js',
  './fix20.css',
  './birthday.css',
  './js/fix20.js',
  './js/library2.js',
  './js/birthday.js',
  './js/wcolors.js',
  './fix21.css',
  './js/fix21.js',
  './hold.css',
  './js/hold.js',
  './js/theme.js',
  './f22.css',
  './js/press.js',
  './js/fix30.js',
  './fix30.css',
  './js/r30.js',
  './r30.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './fonts/inter-latin.woff2',
  './fonts/inter-latin-ext.woff2',
  './fonts/inter-cyrillic.woff2',
  './fonts/inter-cyrillic-ext.woff2',
];

// '?v=' makes GitHub's servers hand over this version's files, never an old copy they kept
// (the fetch handler matches with ignoreSearch, so the address works without it).
const fresh = (u) => new Request(u + (u.includes('?') ? '&' : '?') + 'v=' + VERSION, { cache: 'reload' });
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map(fresh))).then(() => self.skipWaiting()));
});

// Pictures and voices of the lesson presentations (media/…): a separate cache that every app update keeps, filled the
// first time each file is used and by the app's quiet download when the phone is idle.
const MEDIA = 'teacher-media';

// Budget ("budget-…") and Notes ("notes-…") live on the same site with their own caches: only clear ours.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('teacher-') && k !== VERSION && k !== MEDIA).map((k) => caches.delete(k))))
      // the old slide-deck pictures and voices are not used any more: keep only the lesson files (IELTS Turbo files keep their names when rebuilt: fetch them again)
      // 10 Nov 2026: this used to delete everything outside media/packs on EVERY update, so the week icons (media/wk), the file reader (media/pdfjs)
      // and the kids pictures (media/k) needed internet again after each update. Now only folders the app no longer uses are removed.
      .then(() => caches.open(MEDIA).then((c) => c.keys().then((ks) => Promise.all(ks.filter((r) => !/\/media\/(packs|pdfjs|wk|k|covers)\//.test(r.url) || r.url.includes('/media/packs/turbo/')).map((r) => c.delete(r))))))
      .then(() => self.clients.claim())
  );
});

// The app opens straight from the phone's copy; new versions arrive through a new service worker.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const scopeP = new URL(self.registration.scope).pathname; // only the app page itself comes from the saved copy: other pages (the repair page reset.html) always come from the network
  if (req.mode === 'navigate' && url.pathname !== scopeP && url.pathname !== scopeP + 'index.html') return;
  if (url.pathname.includes('/media/')) { // pictures and voices: from the phone if kept, else fetched once and kept
    e.respondWith(caches.open(MEDIA).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true }); if (hit) return hit;
      try { const res = await fetch(req); if (res && res.ok) cache.put(req, res.clone()); return res; } catch (err) { return Response.error(); }
    }));
    return;
  }
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const key = req.mode === 'navigate' ? './index.html' : req;
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      } catch (err) {
        return (req.mode === 'navigate' && (await cache.match('./index.html', { ignoreSearch: true }))) || Response.error();
      }
    })
  );
});
