// Service worker — simpan cangkang aplikasi + data agar bisa dibuka offline.
// (Peta/tiles tetap butuh internet; jadwal, rute & simulasi jalan offline.)
// CACHE dan ASET diisi oleh perbarui_sw.py. Jalankan setiap kali salah satu berkas di bawah berubah.
const CACHE = 'ka-jawa-0260b1881047';
const ASET = {
  './index.html': '497c769b952fd4c7',
  './app_stations.json': 'f57d146249063bbd',
  './app_trains.json': '6e8cc1933a91bc48',
  './app_tambahan.json': '7a0d0fb169f90cf1',
  './app_whoosh.json': '49f647fd3e31d093',
  './app_rail.json': '31701a2a574b811f',
  './app_sarana.json': '809b443cfb9ad990',
  './app_cross.json': '6b8b95b39896a41a',
  './app_tarif.json': '08b92dc0883682ba',
  './manifest.webmanifest': 'e8789a5ac88d391b',
  './icon.svg': '8fb548a418840852',
  './tema/tema.css': '8258f3e2f6d2c83b',
  './tema/ikon.js': '332927773f3c40c1',
  './tema/barlow-400.woff2': 'ecda3dececea6918',
  './tema/barlow-500.woff2': '2bb52fb4fc06f72b',
  './tema/barlow-600.woff2': '87bea23eaaaeb69e',
  './tema/barlow-700.woff2': '988f33884418f5bf',
  './tema/barlow-sc-600.woff2': '45e423d6c56a508c',
  './tema/barlow-sc-700.woff2': '86e035b00784f53b',
  './ppka/index.html': '6d4903343c455e95',
  './ppka/emplasemen.json': 'aeaa7ee3b25651b9',
};

const sidik = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');

// Ambil satu berkas: pakai salinan yang isinya sama bila ada (dari versi lama atau pemasangan yang terputus), selain itu unduh.
async function siapkan(baru, jalur, kode) {
  for (const k of await caches.keys()) {
    const r = await (await caches.open(k)).match(jalur);
    if (r && await sidik(await r.clone().arrayBuffer()) === kode) { if (k !== CACHE) await baru.put(jalur, r); return; }
  }
  for (let coba = 1; ; coba++) {
    try {
      const r = await fetch(jalur + '?v=' + kode, { cache: 'no-store' });
      if (!r.ok || await sidik(await r.clone().arrayBuffer()) !== kode) throw new Error('Isi berkas belum sesuai versi ini: ' + jalur);
      await baru.put(jalur, r); return;
    } catch (e) { if (coba === 4) throw e; await new Promise(s => setTimeout(s, coba * 2000)); }
  }
}
async function pasang() {
  const baru = await caches.open(CACHE);
  const hasil = await Promise.allSettled(Object.entries(ASET).map(([j, k]) => siapkan(baru, j, k)));   // yang berhasil tetap tersimpan
  const gagal = hasil.find(h => h.status === 'rejected'); if (gagal) throw gagal.reason;
  for (const d of ['./', './ppka/']) await baru.put(d, await baru.match(d + 'index.html'));
}
// Beri tahu halaman yang masih memakai versi lama. Halaman yang belum mengenal pesan ini dimuat ulang langsung; permainan PPKA tidak diganggu.
async function kabari() {
  for (const k of await self.clients.matchAll({ type: 'window' })) {
    if (k.url.includes('/ppka/')) continue;
    const s = new MessageChannel(), dijawab = new Promise(r => { s.port1.onmessage = () => r(true); setTimeout(() => r(false), 3000); });
    k.postMessage('versi-baru', [s.port2]);
    dijawab.then(ya => { if (!ya) return k.navigate(k.url); }).catch(() => {});
  }
}

self.addEventListener('install', e => { e.waitUntil(pasang().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(async ks => {
    const lama = ks.filter(k => k !== CACHE);
    await Promise.all(lama.map(k => caches.delete(k)));
    await self.clients.claim();
    if (lama.length) kabari();          // tidak ditunggu: pemuatan ulang baru dilayani setelah aktivasi selesai
  }));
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
