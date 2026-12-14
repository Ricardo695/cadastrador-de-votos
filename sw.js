// Service worker: guarda o app no aparelho para abrir sem internet.
const VERSAO = 'cv-1.7.1';
const ARQUIVOS = [
  './', 'index.html', 'manifest.json', 'css/app.css',
  'js/config.js', 'js/db.js', 'js/app.js', 'js/eca.js',
  'vendor/supabase.js', 'vendor/leaflet.js', 'vendor/leaflet.css',
  'vendor/images/marker-icon.png', 'vendor/images/marker-icon-2x.png', 'vendor/images/marker-shadow.png',
  'vendor/images/layers.png', 'vendor/images/layers-2x.png',
  'icons/icone-192.png', 'icons/icone-512.png', 'fonts/bebas-neue.woff2'
];
const MAPAS = 'cv-mapas';
const LIMITE_MAPAS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)));
});

self.addEventListener('message', (e) => { if (e.data === 'ativar') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && k !== MAPAS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function guardarMapa(req, resp) {
  const c = await caches.open(MAPAS);
  await c.put(req, resp);
  const ks = await c.keys();
  if (ks.length > LIMITE_MAPAS) for (const k of ks.slice(0, ks.length - LIMITE_MAPAS)) await c.delete(k);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pedaços do mapa: usa o guardado; se não tiver, baixa e guarda.
  if (url.hostname.endsWith('tile.openstreetmap.org') || url.hostname === 'server.arcgisonline.com') {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((resp) => {
      if (resp.ok || resp.type === 'opaque') guardarMapa(req, resp.clone());
      return resp;
    })));
    return;
  }

  // Arquivos do próprio app: guardado primeiro, sempre funciona sem internet.
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).catch(() => caches.match('index.html'))));
  }
  // Servidor (Supabase) e demais: sempre pela internet.
});
