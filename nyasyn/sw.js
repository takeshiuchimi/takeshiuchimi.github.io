/* NyaSyn Service Worker — 一度開けば、オフラインでも動くようにする。
   アプリを更新したら、下のCACHE_VERSIONを必ず上げること(上げないと、古い版が使われ続ける)。 */
const CACHE_VERSION = 'nyasyn-v0.1.2';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png',
];

self.addEventListener('install', (event)=>{
  event.waitUntil(caches.open(CACHE_VERSION).then(c=> c.addAll(PRECACHE)).then(()=> self.skipWaiting()));
});

self.addEventListener('activate', (event)=>{
  event.waitUntil(
    caches.keys()
      .then(keys=> Promise.all(keys.filter(k=> k.startsWith('nyasyn-') && k !== CACHE_VERSION).map(k=> caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

// キャッシュ優先(オフラインで即起動)。無いものだけネットワークから取って保存する
self.addEventListener('fetch', (event)=>{
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return; // 外部のものには触らない
  event.respondWith(
    caches.match(req, { ignoreSearch:true }).then(hit=>{
      if(hit) return hit;
      return fetch(req).then(res=>{
        if(res && res.ok){ const copy = res.clone(); caches.open(CACHE_VERSION).then(c=> c.put(req, copy)); }
        return res;
      }).catch(()=>{
        if(req.mode === 'navigate') return caches.match('./index.html'); // ページ移動中の失敗は、本体を返す
        return Response.error();
      });
    })
  );
});
