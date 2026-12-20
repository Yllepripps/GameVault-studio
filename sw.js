"use strict";
importScripts("./sound-files.js");

const CACHE = "arcade-studio-v25";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./upgrades.css",
  "./app.js",
  "./games.js",
  "./art.js",
  "./audio-dsp.js",
  "./reverse.js",
  "./challenges.js",
  "./runtime.js",
  "./sound-files.js",
  "./sound.js",
  "./pause.js",
  "./personality.js",
  "./more-games.js",
  "./stack.js",
  "./pointers.js",
  "./sand.js",
  "./setup.js",
  "./word-data.js",
  "./word-simon.js",
  "./table-games.js",
  "./duel-games.js",
  "./pet-engine.js",
  "./pet-ui.js",
  "./arcade-worlds.js",
  "./card-art.js",
  "./Fredoka.ttf",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  ...SOUND_ASSETS,
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// network-first so a deploy lands on the next load; cache is the offline fallback
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === self.location.origin && /\/audio\/.*\.(ogg|wav)$/i.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const response = await fetch(e.request);
      if (response.ok) await cache.put(e.request,response.clone());
      return response;
    }));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.ok && new URL(e.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html")))
  );
});
