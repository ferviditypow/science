/* 自然科模擬動畫：離線用的 service worker。
   這個檔由 tools/pwa.py 從 shared/sw.template.js 產生，不要直接改 sw.js。
   做法：
   - 安裝時把全站檔案都存起來（沒改過的檔案直接從舊快取搬，只下載有改的）。
   - 有網路時一律先拿網路上的最新版（頁面和程式不會新舊混搭），順便更新快取；
     沒網路或網路太慢才用快取。
   - Google 字型存在另一個快取，第一次看到就留下來。 */
const VERSION = '0861b23f60';
const FILES = [["acidbase/index.html","4d91aec93b"],["acidbase/","4d91aec93b"],["atom/index.html","d5fe824548"],["atom/","d5fe824548"],["buoyancy/index.html","ea8a4055d4"],["buoyancy/","ea8a4055d4"],["chemlife/index.html","60d50b66a8"],["chemlife/","60d50b66a8"],["circuit/index.html","2b83143fbf"],["circuit/","2b83143fbf"],["circulation/index.html","904600eb6b"],["circulation/","904600eb6b"],["colligative/index.html","45a46ebcdb"],["colligative/","45a46ebcdb"],["color/index.html","7af6867f0b"],["color/","7af6867f0b"],["combustion/index.html","6aa66a446e"],["combustion/","6aa66a446e"],["coord/index.html","4d2a2caf9b"],["coord/","4d2a2caf9b"],["doppler/index.html","560b9af09b"],["doppler/","560b9af09b"],["echem/index.html","c40bdade5f"],["echem/","c40bdade5f"],["emwave/index.html","1ff69117cc"],["emwave/","1ff69117cc"],["energy/index.html","579b636fe0"],["energy/","579b636fe0"],["gas/index.html","9604d7578f"],["gas/","9604d7578f"],["gasmix/index.html","07caba20a8"],["gasmix/","07caba20a8"],["homeo/index.html","24656e15e6"],["homeo/","24656e15e6"],["hybrid/index.html","a6c4fc437c"],["hybrid/","a6c4fc437c"],["icons/apple-180.png","edfab532ae"],["icons/favicon-64.png","a5622d567e"],["icons/icon-192.png","7f0633acd6"],["icons/icon-512.png","d7cbe98251"],["icons/maskable-512.png","86a081e775"],["imf/index.html","e1612f1ddc"],["imf/","e1612f1ddc"],["index.html","efbb24e620"],["./","efbb24e620"],["induction/index.html","a05fe305c5"],["induction/","a05fe305c5"],["interference/index.html","da51c6f517"],["interference/","da51c6f517"],["lens/3d.html","5048cdcd45"],["lens/index.html","e9fcce502c"],["lens/","e9fcce502c"],["lens3d/index.html","107e6cf701"],["lens3d/","107e6cf701"],["magnet/index.html","9d5fd7f764"],["magnet/","9d5fd7f764"],["manifest.webmanifest","ab605904fe"],["mirror/index.html","2b2b9a52ee"],["mirror/","2b2b9a52ee"],["moon/index.html","99298997f4"],["moon/","99298997f4"],["moon3d/index.html","3c3cb06d89"],["moon3d/","3c3cb06d89"],["motor/index.html","c066917545"],["motor/","c066917545"],["nuclear/index.html","a65706ba01"],["nuclear/","a65706ba01"],["orbital/index.html","d156ebab14"],["orbital/","d156ebab14"],["periodic/index.html","6db722fa2e"],["periodic/","6db722fa2e"],["pinhole/index.html","ba108d75e9"],["pinhole/","ba108d75e9"],["power/index.html","e5ee4c14e9"],["power/","e5ee4c14e9"],["pressure/index.html","45b09f2a52"],["pressure/","45b09f2a52"],["quantum/index.html","f9a9ee7776"],["quantum/","f9a9ee7776"],["rate/index.html","e35e11edfa"],["rate/","e35e11edfa"],["redox/index.html","f49bc16ef3"],["redox/","f49bc16ef3"],["reflection/curved.html","d9e8b0d9b2"],["reflection/index.html","131368ab63"],["reflection/","131368ab63"],["refraction/index.html","e11bcf0471"],["refraction/","e11bcf0471"],["ripple/index.html","95cb3beddd"],["ripple/","95cb3beddd"],["seasons/index.html","a7e6b5fbdb"],["seasons/","a7e6b5fbdb"],["seasons3d/index.html","11cd84f867"],["seasons3d/","11cd84f867"],["shared/anatomy.js","6a7be36f2d"],["shared/body/LICENSE.txt","c800d38d17"],["shared/body/core.bin.gz","d0a85b0dd2"],["shared/body/hand.bin.gz","d60556d365"],["shared/body/organs.bin.gz","a631ff5f9a"],["shared/body/rig.json","6ba63c09b2"],["shared/body/sit.bin.gz","14db85a258"],["shared/body/stand.bin.gz","14064e69d6"],["shared/em3d.js","18beb962cd"],["shared/human.js","76d7be1d16"],["shared/kit.css","a15dc5f9f4"],["shared/kit.js","64d18a80db"],["shared/machine.js","690a51dbf6"],["shared/optics.js","2589809159"],["shared/pwa.js","6e565d93f2"],["shared/site.js","5a4c95261c"],["shared/studio.js","3f8eaf7a30"],["shared/ui.css","de031dcc56"],["sound/index.html","0a7acc9d05"],["sound/","0a7acc9d05"],["spectrum/index.html","4a0c7d1779"],["spectrum/","4a0c7d1779"],["static/index.html","470e98a445"],["static/","470e98a445"],["structure/index.html","e56274e353"],["structure/","e56274e353"],["thermo/index.html","c2bb3cbb86"],["thermo/","c2bb3cbb86"],["torque/index.html","2eb607e52d"],["torque/","2eb607e52d"],["universe/index.html","b7e456bbf7"],["universe/","b7e456bbf7"],["universe3d/index.html","a0dee00d45"],["universe3d/","a0dee00d45"],["vendor/three/OrbitControls.js","7909173281"],["vendor/three/THREE-LICENSE.txt","ab826c12f6"],["vendor/three/three.module.min.js","666591d8b6"],["wave/index.html","ddbc029c8b"],["wave/","ddbc029c8b"],["wave3d/index.html","0929fef42e"],["wave3d/","0929fef42e"],["wavetank/index.html","bf850313c2"],["wavetank/","bf850313c2"],["wavetype/index.html","4b5ebb5613"],["wavetype/","4b5ebb5613"]];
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
