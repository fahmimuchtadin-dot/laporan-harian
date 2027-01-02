// Service worker Teman Tumbuh. Data Supabase tidak pernah disimpan di sini.
const PREFIX = 'teman-tumbuh-';
const CACHE = PREFIX + 'v1';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/motion@11.18.2/dist/motion.js'
];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)
    // Library disimpan sejak pemasangan; kalau gagal, instalasi tetap jalan.
    .then(() => Promise.all(LIBS.map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r)).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function save(key, res) {
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(key, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Halaman dan file sendiri: ambil versi terbaru dulu, cache kalau offline.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => save(req, r))
      .catch(async () => (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? caches.match('./') : Response.error())));
  } else if (CDN.includes(url.hostname)) {
    // Library dan font: pakai cache kalau sudah ada.
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => save(req, r))));
  }
});

// Notifikasi laporan baru
self.addEventListener('push',e=>{const d=e.data?e.data.json():{};
 e.waitUntil(self.registration.showNotification(d.judul||'Laporan baru',{body:d.isi||'',tag:d.tag}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
 e.waitUntil(clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():clients.openWindow('./')))});
