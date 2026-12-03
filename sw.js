// Permite abrir la app sin internet. Cambie VERSION al publicar cambios.
const VERSION = 'cm-v1';
const APP = ['./', './index.html', './config.js', './manifest.json', './icono-192.png', './icono-512.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(APP);
    for (const u of LIBS) { try { await c.add(new Request(u, { mode: 'cors' })); } catch (err) {} }
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return;            // los datos siempre van a Supabase
  const isApp = url.origin === location.origin;
  if (isApp) {
    // Primero la red (para recibir actualizaciones); si no hay internet, la copia guardada
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  } else {
    // Librerías y fuentes: primero la copia guardada
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return res;
    })));
  }
});
