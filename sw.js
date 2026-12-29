// ★ 每次更新 App 時，把這裡的版本號改一下（例如 v5、v6）
const CACHE_NAME = 'baby-feed-v7';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

// 安裝：快取所有檔案
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// 啟動：刪除所有舊版快取
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 網路請求：優先從網路拿最新版，失敗才用快取
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  // 資料庫連線不經過快取
  if (/(^|\.)firebasedatabase\.app$|(^|\.)firebaseio\.com$/.test(url.hostname)) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        // 只存成功的回應，免得錯誤頁面蓋掉好的版本
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: req.mode === 'navigate' })
          .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
          .then(hit => hit || Response.error())
      )
  );
});
