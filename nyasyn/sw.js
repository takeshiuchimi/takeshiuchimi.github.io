/* NyaSyn Service Worker — 一度開けば、オフラインでも動くようにする。
   更新の手順(ニャーベル方式):
   1) index.html の <meta name="nyasyn-build"> と、nyasyn-version.json の build と、下の BUILD を、同じ新しい番号にそろえる(年月日.連番 例 20270102.02)
   2) 公開する。アプリを開くと「新しいバージョンがあります」が出て、「更新する」を押したときだけ切り替わる
   (この sw.js は自動では切り替わらない。画面から SKIP_WAITING が届いたときだけ切り替える) */
const BUILD = '20270102.02';
const CACHE_VERSION = 'nyasyn-' + BUILD;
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
  // skipWaiting はここでは呼ばない(利用者が「更新する」を押すまで、いまの版のまま)
  event.waitUntil(caches.open(CACHE_VERSION).then(c=> c.addAll(PRECACHE.map(u=> new Request(u, { cache:'reload' })))));
});

self.addEventListener('message', (event)=>{
  if(event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event)=>{
  event.waitUntil(
    caches.keys()
      .then(keys=> Promise.all(keys.filter(k=> k.startsWith('nyasyn-') && k !== CACHE_VERSION).map(k=> caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

// キャッシュ優先(オフラインで即起動)。バージョン確認用の nyasyn-version.json だけは、常にネットワークから取る
self.addEventListener('fetch', (event)=>{
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return; // 外部のものには触らない
  if(url.pathname.endsWith('/nyasyn-version.json')) return; // キャッシュしない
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
