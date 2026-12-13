var CACHE_NAME = 'horta-encantada-v1';

var ARQUIVOS_ESSENCIAIS = [
  './',
  './index.html',
  './css/style.css',
  './js/plantas.js',
  './js/dominio.js',
  './js/storage.js',
  './js/main.js',
  './assets/logo.png',
  './assets/favicon.png',
  './assets/icon-192.png',
  './assets/images/planta-rabanete.svg',
  './assets/images/planta-alface.svg',
  './assets/images/planta-cenoura.svg',
  './assets/images/planta-tomate.svg',
  './assets/images/planta-abobora.svg',
  './assets/images/planta-morango-encantado.svg',
  './assets/fonts/playfair/fontes.css',
  './assets/fonts/playfair/playfair-700-latin.woff2',
  './assets/fonts/playfair/playfair-700-latin-ext.woff2',
  './assets/fonts/poppins/fontes.css',
  './assets/fonts/poppins/poppins-400-latin.woff2',
  './assets/fonts/poppins/poppins-400-latin-ext.woff2',
  './assets/fonts/poppins/poppins-600-latin.woff2',
  './assets/fonts/poppins/poppins-600-latin-ext.woff2',
  './assets/fonts/poppins/poppins-700-latin.woff2',
  './assets/fonts/poppins/poppins-700-latin-ext.woff2',
  './assets/fonts/material-symbols-outlined/fontes.css',
  './assets/fonts/material-symbols-outlined/material-symbols-outlined-variavel.woff2',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ARQUIVOS_ESSENCIAIS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(
        nomes
          .filter(function (nome) {
            return nome !== CACHE_NAME;
          })
          .map(function (nome) {
            return caches.delete(nome);
          })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(function (respostaCache) {
      if (respostaCache) {
        return respostaCache;
      }
      return fetch(event.request).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
