// Service worker: network-first para os arquivos do app, cache como reserva offline.
// Os dados offline ficam com o Firestore, não aqui.
const VERSAO = 2;
const CACHE = `app-v${VERSAO}`;

const ARQUIVOS = [
  './', './index.html', './manifest.webmanifest', './privacidade.html',
  './css/app.css', './js/app.js', './js/config.js', './js/versao.js', './js/icones.js', './js/catalogo.js',
  './js/util.js', './js/schema.js', './js/model.js', './js/store.js', './js/ui.js', './js/componentes.js',
  './js/firebase.js', './js/mock.js',
  './js/telas/inicio.js', './js/telas/adega.js', './js/telas/quero-provar.js', './js/telas/perfil.js',
  './js/telas/formulario.js', './js/telas/seletores.js', './js/telas/filtros.js', './js/telas/vinho.js',
  './js/telas/vinicola.js', './js/telas/vinicolas.js', './js/telas/lista.js', './js/telas/exportar.js', './js/telas/admin.js',
  './fonts/manrope-latin-400-normal.woff2', './fonts/manrope-latin-500-normal.woff2',
  './fonts/manrope-latin-600-normal.woff2', './fonts/manrope-latin-800-normal.woff2',
  './icons/icone.svg', './icons/icone-192.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const doApp = url.origin === location.origin;
  const sdkFirebase = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (!doApp && !sdkFirebase) return;   // Firestore, Auth e Google seguem direto para a rede

  if (sdkFirebase) {
    // Versão fixada: cache primeiro.
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((resp) => { const c = resp.clone(); caches.open(CACHE).then((x) => x.put(req, c)); return resp; })));
    return;
  }

  e.respondWith(
    fetch(req).then((resp) => {
      if (resp.ok) { const c = resp.clone(); caches.open(CACHE).then((x) => x.put(req, c)); }
      return resp;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))),
  );
});
