/* 自然科模擬動畫：離線用的 service worker。
   這個檔由 tools/pwa.py 從 shared/sw.template.js 產生，不要直接改 sw.js。
   做法：
   - 安裝時把全站檔案都存起來（沒改過的檔案直接從舊快取搬，只下載有改的）。
   - 有網路時一律先拿網路上的最新版（頁面和程式不會新舊混搭），順便更新快取；
     沒網路或網路太慢才用快取。
   - Google 字型存在另一個快取，第一次看到就留下來。 */
const VERSION = 'c3d92e6f23';
const FILES = [["acidbase/index.html","d01131a8cc"],["acidbase/","d01131a8cc"],["atom/index.html","d5fe824548"],["atom/","d5fe824548"],["blackbody/index.html","124660cd52"],["blackbody/","124660cd52"],["buoyancy/index.html","bde03c2630"],["buoyancy/","bde03c2630"],["chemlife/index.html","60d50b66a8"],["chemlife/","60d50b66a8"],["circuit/index.html","ae4ae60f81"],["circuit/","ae4ae60f81"],["circulation/index.html","904600eb6b"],["circulation/","904600eb6b"],["colligative/index.html","45a46ebcdb"],["colligative/","45a46ebcdb"],["color/index.html","7af6867f0b"],["color/","7af6867f0b"],["combustion/index.html","6aa66a446e"],["combustion/","6aa66a446e"],["coord/index.html","c8eed6a2e3"],["coord/","c8eed6a2e3"],["doppler/index.html","560b9af09b"],["doppler/","560b9af09b"],["drug/index.html","e18ed50948"],["drug/","e18ed50948"],["echem/index.html","c40bdade5f"],["echem/","c40bdade5f"],["emwave/index.html","1ff69117cc"],["emwave/","1ff69117cc"],["energy/index.html","579b636fe0"],["energy/","579b636fe0"],["gas/index.html","cec7accc51"],["gas/","cec7accc51"],["gasmix/index.html","cd6659a5cc"],["gasmix/","cd6659a5cc"],["heart/index.html","eb62339c1a"],["heart/","eb62339c1a"],["homeo/index.html","34f99fb1b5"],["homeo/","34f99fb1b5"],["hybrid/index.html","f3028f991d"],["hybrid/","f3028f991d"],["icons/apple-180.png","edfab532ae"],["icons/favicon-64.png","a5622d567e"],["icons/icon-192.png","7f0633acd6"],["icons/icon-512.png","d7cbe98251"],["icons/maskable-512.png","86a081e775"],["imf/index.html","b5ae65dea1"],["imf/","b5ae65dea1"],["index.html","2e52d77a00"],["./","2e52d77a00"],["induction/index.html","c1fc66e44c"],["induction/","c1fc66e44c"],["interference/index.html","da51c6f517"],["interference/","da51c6f517"],["kinetics/index.html","2129c617df"],["kinetics/","2129c617df"],["lens/3d.html","5048cdcd45"],["lens/index.html","e9fcce502c"],["lens/","e9fcce502c"],["lens3d/index.html","107e6cf701"],["lens3d/","107e6cf701"],["magnet/index.html","d78b03096a"],["magnet/","d78b03096a"],["manifest.webmanifest","ab605904fe"],["mirror/index.html","2b2b9a52ee"],["mirror/","2b2b9a52ee"],["moon/index.html","0dab149f8d"],["moon/","0dab149f8d"],["moon/m3.js","9d7dc9b537"],["moon3d/index.html","da439a8f80"],["moon3d/","da439a8f80"],["motor/index.html","4500122408"],["motor/","4500122408"],["nano/index.html","496c52e172"],["nano/","496c52e172"],["nuclear/index.html","ba999b79f4"],["nuclear/","ba999b79f4"],["orbital/index.html","7a11298f02"],["orbital/","7a11298f02"],["periodic/index.html","6db722fa2e"],["periodic/","6db722fa2e"],["pinhole/index.html","ba108d75e9"],["pinhole/","ba108d75e9"],["polymer/index.html","95053893c4"],["polymer/","95053893c4"],["power/index.html","e5ee4c14e9"],["power/","e5ee4c14e9"],["pressure/index.html","45b09f2a52"],["pressure/","45b09f2a52"],["protein/index.html","ec1c004989"],["protein/","ec1c004989"],["quantum/index.html","fcf5f92661"],["quantum/","fcf5f92661"],["rate/index.html","c1afa32261"],["rate/","c1afa32261"],["redox/index.html","f49bc16ef3"],["redox/","f49bc16ef3"],["reflection/curved.html","d9e8b0d9b2"],["reflection/index.html","131368ab63"],["reflection/","131368ab63"],["refraction/index.html","541c29b2b1"],["refraction/","541c29b2b1"],["repro/index.html","54ecf64c90"],["repro/","54ecf64c90"],["ripple/index.html","e435980975"],["ripple/","e435980975"],["seasons/index.html","4748b9ce84"],["seasons/","4748b9ce84"],["seasons3d/index.html","5ddfc6b0ba"],["seasons3d/","5ddfc6b0ba"],["shared/anatomy.js","f8a8df14fc"],["shared/body/LICENSE.txt","35be5d7156"],["shared/body/core.bin.gz","d0a85b0dd2"],["shared/body/hand.bin.gz","d60556d365"],["shared/body/heart.bin.gz","2be9b028fa"],["shared/body/heart_vsd.bin.gz","140e9ac869"],["shared/body/organs.bin.gz","a631ff5f9a"],["shared/body/rig.json","6ba63c09b2"],["shared/body/sit.bin.gz","14db85a258"],["shared/body/stand.bin.gz","14064e69d6"],["shared/em3d.js","091917343c"],["shared/human.js","76d7be1d16"],["shared/kit.css","2a61cf5c7e"],["shared/kit.js","9db24dfce0"],["shared/map.js","dedf0d597a"],["shared/optics.js","2589809159"],["shared/pwa.js","6e565d93f2"],["shared/site.js","3022b81bda"],["shared/studio.js","f5f0d9b359"],["shared/ui.css","e92581f50b"],["soap/index.html","2b46130c35"],["soap/","2b46130c35"],["sound/index.html","0a7acc9d05"],["sound/","0a7acc9d05"],["spectra/index.html","b2a1661ee3"],["spectra/","b2a1661ee3"],["spectrum/index.html","4a0c7d1779"],["spectrum/","4a0c7d1779"],["static/index.html","470e98a445"],["static/","470e98a445"],["structure/index.html","f9d6ff1422"],["structure/","f9d6ff1422"],["sugar/index.html","44ba6afbae"],["sugar/","44ba6afbae"],["thermo/index.html","c2bb3cbb86"],["thermo/","c2bb3cbb86"],["thumbs/acidbase.webp","3dd63ab847"],["thumbs/atom.webp","ffe25f4857"],["thumbs/blackbody.webp","b9ae0af0c7"],["thumbs/buoyancy.webp","df67558352"],["thumbs/chemlife.webp","26515001ec"],["thumbs/circuit.webp","410f0a6de3"],["thumbs/circulation.webp","ab77017e76"],["thumbs/colligative.webp","eef08e43dc"],["thumbs/color.webp","192b129cbf"],["thumbs/combustion.webp","db54abe81f"],["thumbs/coord.webp","334b58497b"],["thumbs/doppler.webp","9ab8bd9013"],["thumbs/drug.webp","a6e23b9d30"],["thumbs/echem.webp","a51555bb3f"],["thumbs/emwave.webp","4d1683f060"],["thumbs/energy.webp","19a06c7ffd"],["thumbs/gas.webp","58127bfa84"],["thumbs/gasmix.webp","168029d90b"],["thumbs/heart.webp","be874a0b1c"],["thumbs/homeo.webp","91f69ec2ec"],["thumbs/hybrid.webp","540637cf15"],["thumbs/imf.webp","9261e9cac9"],["thumbs/induction.webp","de29237cd2"],["thumbs/interference.webp","5b09499486"],["thumbs/kinetics.webp","3fcdb8497c"],["thumbs/lens.webp","b258833b0e"],["thumbs/magnet.webp","9875f1df7e"],["thumbs/moon.webp","716819cc55"],["thumbs/motor.webp","b9d1d47878"],["thumbs/nano.webp","d10b5c7517"],["thumbs/nuclear.webp","70c65d492c"],["thumbs/orbital.webp","6a6e4b95f7"],["thumbs/periodic.webp","e824625fc8"],["thumbs/pinhole.webp","80ee053cc8"],["thumbs/polymer.webp","0cf8f3af07"],["thumbs/power.webp","d526b977ca"],["thumbs/pressure.webp","5287eba79d"],["thumbs/protein.webp","d82461e810"],["thumbs/quantum.webp","5dea6ae772"],["thumbs/rate.webp","498d5d0fcf"],["thumbs/redox.webp","cf98094440"],["thumbs/reflection.webp","9872f20e9f"],["thumbs/refraction.webp","5ccb101a27"],["thumbs/repro.webp","deb47953be"],["thumbs/seasons3d.webp","7f3cd1d0bd"],["thumbs/soap.webp","0d7569c2a2"],["thumbs/sound.webp","c35d5fcc35"],["thumbs/spectra.webp","51dc51c019"],["thumbs/spectrum.webp","66132c4796"],["thumbs/static.webp","f4d6aa88c5"],["thumbs/structure.webp","b7f0d298c3"],["thumbs/sugar.webp","f5ebb34ed6"],["thumbs/thermo.webp","06d2935666"],["thumbs/torque.webp","d07763a067"],["thumbs/universe3d.webp","480f02d94a"],["thumbs/water.webp","34504f5c7a"],["thumbs/wave.webp","40db9f7737"],["thumbs/wavetank.webp","484bc5b404"],["thumbs/wavetype.webp","57a46ea3a6"],["torque/index.html","2eb607e52d"],["torque/","2eb607e52d"],["universe/index.html","95d5d7e5ba"],["universe/","95d5d7e5ba"],["universe3d/index.html","e498e36d35"],["universe3d/","e498e36d35"],["vendor/three/OrbitControls.js","b753c0c553"],["vendor/three/THREE-LICENSE.txt","ab826c12f6"],["vendor/three/three.module.min.js","85511d555e"],["water/index.html","daea4eed8a"],["water/","daea4eed8a"],["wave/index.html","2a2fd3d042"],["wave/","2a2fd3d042"],["wave3d/index.html","a850c19331"],["wave3d/","a850c19331"],["wavetank/index.html","08858f4800"],["wavetank/","08858f4800"],["wavetype/index.html","4b5ebb5613"],["wavetype/","4b5ebb5613"]];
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
