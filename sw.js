// Permite jugar sin conexión: guarda una copia de los archivos del juego.
// Con internet usa siempre la última versión; sin internet (o si va muy lento), la copia.
const PREFIJO = 'quien-es-quien-';
const CACHE = PREFIJO + 'v2';
const ESPERA_MS = 2500;
const ARCHIVOS = [
  './', 'index.html', 'styles.css', 'fondo.svg', 'manifest.webmanifest',
  'js/app.js', 'js/datos.js', 'js/ejemplos.js', 'js/recorte.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(
        ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  const red = fetch(e.request, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(CACHE)).put(url.origin + url.pathname, r.clone());
    return r;
  });
  e.waitUntil(red.catch(() => {}));

  e.respondWith((async () => {
    const copia = await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true });
    if (!copia) return red;
    const espera = new Promise((ok) => setTimeout(() => ok(copia), ESPERA_MS));
    return Promise.race([red.then((r) => (r.ok ? r : copia), () => copia), espera]);
  })());
});
