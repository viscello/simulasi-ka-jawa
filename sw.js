// Service worker — simpan cangkang aplikasi + data agar bisa dibuka offline.
// (Peta/tiles tetap butuh internet; jadwal, rute & simulasi jalan offline.)
const CACHE = 'ka-jawa-202612301000';
const ASSETS = ['./', './index.html', './app_stations.json', './app_trains.json', './app_tambahan.json',
                './app_rail.json', './app_sarana.json', './app_cross.json', './app_tarif.json', './manifest.webmanifest', './icon.svg',
                './tema/tema.css', './tema/ikon.js', './tema/barlow-400.woff2', './tema/barlow-500.woff2', './tema/barlow-600.woff2', './tema/barlow-700.woff2',
                './tema/barlow-sc-600.woff2', './tema/barlow-sc-700.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // biarkan tiles/CDN langsung ke jaringan
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const cp = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, cp));
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
