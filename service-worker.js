const CACHE_NAME = 'si-consulting-shell-v36';
const APP_ROOT = new URL('./', self.registration.scope);
const CORE_FILES = [
  './accueil.html','./produits.html','./incinerateur.html','./entreprise.html','./documentation.html',
  './actualites.html','./coordonnees.html','./mentions-legales.html','./confidentialite.html',
  './style.css','./script.js','./site-cms.js','./translations.js','./manifest.webmanifest',
  './icon.svg','./icon-192.svg','./icon-512.svg','./offline.html'
].map((path) => new URL(path, APP_ROOT).toString());
const IMAGE_FILES = [
  './logo.jpg','./images/charbon actif.webp','./images/charbon actif coque.webp',
  './images/recuperation or.webp','./images/traitement eau.webp','./images/filtration.webp',
  './images/reactivation.webp','./images/purification liquide.webp','./images/donau-carbon-brand.webp',
  './images/sirexe_2026_photo_01_max_quality.webp','./images/sirexe_2026_photo_02_max_quality.webp',
  './images/sirexe_2026_photo_03_max_quality.webp','./images/sirexe_2026_photo_04_max_quality.webp'
].map((path) => new URL(path, APP_ROOT).toString());

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_FILES);
    await Promise.allSettled(IMAGE_FILES.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);
  if (request.method !== 'GET' || requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname.startsWith('/api/')) return;
  if (request.headers.has('range') || requestUrl.pathname.includes('/images/03_Videos_Recuperation_Or_CIP_CIL/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      if (response && response.status === 200) { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); }
      return response;
    }).catch(async () => {
      const cachedPage = await caches.match(request);
      return cachedPage || caches.match(new URL('./offline.html', APP_ROOT).toString());
    }));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response && response.status === 200 && response.type === 'basic') { const copy = response.clone(); caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); }
      return response;
    });
  }));
});
