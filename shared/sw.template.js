/* 自然科模擬動畫：離線用的 service worker。
   這個檔由 tools/pwa.py 從 shared/sw.template.js 產生，不要直接改 sw.js。
   做法：
   - 安裝時把全站檔案都存起來（沒改過的檔案直接從舊快取搬，只下載有改的）。
   - 有網路時一律先拿網路上的最新版（頁面和程式不會新舊混搭），順便更新快取；
     沒網路或網路太慢才用快取。
   - Google 字型存在另一個快取，第一次看到就留下來。 */
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'sim-' + VERSION, FONTS = 'sim-fonts', META = 'sim-meta';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), meta = await caches.open(META);
    let old = {};
    try { const r = await meta.match('hashes'); if (r) old = await r.json(); } catch (_) {}
    const prev = (await caches.keys()).filter(k => k.startsWith('sim-') && k !== CACHE && k !== FONTS && k !== META);
    await Promise.all(FILES.map(async ([url, h]) => {
      if (old[url] === h) {
        for (const k of prev) {
          const r = await (await caches.open(k)).match(url);
          if (r) { await c.put(url, r); return; }
        }
      }
      try { const r = await fetch(new Request(url, { cache: 'reload' })); if (r.ok) await c.put(url, r); } catch (_) {}
    }));
    await meta.put('hashes', new Response(JSON.stringify(Object.fromEntries(FILES))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith('sim-') && k !== CACHE && k !== FONTS && k !== META) await caches.delete(k);
    await self.clients.claim();
  })());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(FONTS), hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') { c.put(req, r.clone()); return r; } return Response.error(); }
      catch (_) { return Response.error(); }
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const fromCache = async () => (await c.match(req, { ignoreSearch: true })) ||
      (req.mode === 'navigate' ? await c.match(new URL('./', self.registration.scope).href) : undefined);
    try {
      const r = await Promise.race([fetch(req), timeout(6000)]);
      if (r.ok && url.pathname.startsWith(new URL(self.registration.scope).pathname)) c.put(req, r.clone());
      return r;
    } catch (_) {
      const hit = await fromCache();
      return hit || new Response('離線中，這個檔案還沒有下載。', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'version') e.source.postMessage({ version: VERSION, files: FILES.length });
});
