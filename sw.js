'use strict';
const scope = self.registration.scope;
const prefix = 'livret-jeanne-cedric-' + scope + ':';
const cacheName = prefix + '20261219-invites-r2';
const paths = ['index.html','livret.css','livret.js','couverture.jpg','livret.webmanifest','icone-192.png','icone-512.png','apple-touch-icon.png'];
const assets = paths.map(p => new URL(p,scope).href);
const valid = new Set(assets);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(u => new Request(u,{cache:'reload',credentials:'same-origin'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'LIVRET_CACHE_CHECK' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const found = await Promise.all(assets.map(u=>cache.match(u)));
    event.ports[0].postMessage({type:'LIVRET_CACHE',complete:found.every(r=>r?.ok)});
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;
  url.search = ''; url.hash = '';
  const fallback = assets[0];
  const key = request.mode === 'navigate' && (url.href === scope || url.href === fallback) ? fallback : url.href;
  if (!valid.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(request);
  })());
});
