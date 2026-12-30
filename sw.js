/* 自然科模擬動畫：離線用的 service worker。
   這個檔由 tools/pwa.py 從 shared/sw.template.js 產生，不要直接改 sw.js。
   做法：
   - 安裝時把全站檔案都存起來（沒改過的檔案直接從舊快取搬，只下載有改的）。
   - 有網路時一律先拿網路上的最新版（頁面和程式不會新舊混搭），順便更新快取；
     沒網路或網路太慢才用快取。
   - Google 字型存在另一個快取，第一次看到就留下來。 */
const VERSION = 'b801b685ca';
const FILES = [["acidbase/index.html","d01131a8cc"],["acidbase/","d01131a8cc"],["atom/index.html","d5fe824548"],["atom/","d5fe824548"],["blackbody/index.html","57106b7775"],["blackbody/","57106b7775"],["buoyancy/index.html","bde03c2630"],["buoyancy/","bde03c2630"],["chemlife/index.html","60d50b66a8"],["chemlife/","60d50b66a8"],["circuit/index.html","475f6f3898"],["circuit/","475f6f3898"],["circulation/index.html","8651e82346"],["circulation/","8651e82346"],["colligative/index.html","a17b10c50a"],["colligative/","a17b10c50a"],["color/index.html","7af6867f0b"],["color/","7af6867f0b"],["combustion/index.html","5139677591"],["combustion/","5139677591"],["coord/index.html","c8eed6a2e3"],["coord/","c8eed6a2e3"],["doppler/index.html","560b9af09b"],["doppler/","560b9af09b"],["drug/index.html","4499b69b01"],["drug/","4499b69b01"],["echem/index.html","c40bdade5f"],["echem/","c40bdade5f"],["emwave/index.html","41e9b72ff9"],["emwave/","41e9b72ff9"],["energy/index.html","579b636fe0"],["energy/","579b636fe0"],["gas/index.html","2adb6d20eb"],["gas/","2adb6d20eb"],["gasmix/index.html","cd6659a5cc"],["gasmix/","cd6659a5cc"],["heart/index.html","06fc7b1aa2"],["heart/","06fc7b1aa2"],["homeo/index.html","34f99fb1b5"],["homeo/","34f99fb1b5"],["hybrid/index.html","526a950cd3"],["hybrid/","526a950cd3"],["icons/apple-180.png","edfab532ae"],["icons/favicon-64.png","a5622d567e"],["icons/icon-192.png","7f0633acd6"],["icons/icon-512.png","d7cbe98251"],["icons/maskable-512.png","86a081e775"],["imf/index.html","b5ae65dea1"],["imf/","b5ae65dea1"],["index.html","2e52d77a00"],["./","2e52d77a00"],["induction/index.html","c1fc66e44c"],["induction/","c1fc66e44c"],["interference/index.html","862f915638"],["interference/","862f915638"],["kinetics/index.html","2129c617df"],["kinetics/","2129c617df"],["lens/3d.html","0b2c77f046"],["lens/index.html","7f48c8a498"],["lens/","7f48c8a498"],["lens3d/index.html","107e6cf701"],["lens3d/","107e6cf701"],["magnet/index.html","d78b03096a"],["magnet/","d78b03096a"],["manifest.webmanifest","ab605904fe"],["mirror/index.html","2b2b9a52ee"],["mirror/","2b2b9a52ee"],["moon/index.html","0dab149f8d"],["moon/","0dab149f8d"],["moon/m3.js","9d7dc9b537"],["moon3d/index.html","da439a8f80"],["moon3d/","da439a8f80"],["motor/index.html","f894f930fc"],["motor/","f894f930fc"],["nano/index.html","14256485c2"],["nano/","14256485c2"],["nuclear/index.html","ba999b79f4"],["nuclear/","ba999b79f4"],["orbital/index.html","51d124ac86"],["orbital/","51d124ac86"],["periodic/index.html","6db722fa2e"],["periodic/","6db722fa2e"],["pinhole/index.html","4ed0319a06"],["pinhole/","4ed0319a06"],["polymer/index.html","ba5a47f5d0"],["polymer/","ba5a47f5d0"],["power/index.html","e5ee4c14e9"],["power/","e5ee4c14e9"],["pressure/index.html","45b09f2a52"],["pressure/","45b09f2a52"],["protein/index.html","2a18a7878c"],["protein/","2a18a7878c"],["quantum/index.html","fcf5f92661"],["quantum/","fcf5f92661"],["rate/index.html","c1afa32261"],["rate/","c1afa32261"],["redox/index.html","f49bc16ef3"],["redox/","f49bc16ef3"],["reflection/curved.html","d9e8b0d9b2"],["reflection/index.html","131368ab63"],["reflection/","131368ab63"],["refraction/index.html","541c29b2b1"],["refraction/","541c29b2b1"],["repro/index.html","f8c6960fa5"],["repro/","f8c6960fa5"],["reproduction/index.html","51ca660747"],["reproduction/","51ca660747"],["ripple/index.html","e435980975"],["ripple/","e435980975"],["seasons/index.html","4748b9ce84"],["seasons/","4748b9ce84"],["seasons3d/index.html","df1f072449"],["seasons3d/","df1f072449"],["shared/anatomy.js","f8a8df14fc"],["shared/body/LICENSE.txt","35be5d7156"],["shared/body/core.bin.gz","d0a85b0dd2"],["shared/body/hand.bin.gz","d60556d365"],["shared/body/heart.bin.gz","2be9b028fa"],["shared/body/heart_vsd.bin.gz","140e9ac869"],["shared/body/organs.bin.gz","a631ff5f9a"],["shared/body/rig.json","6ba63c09b2"],["shared/body/sit.bin.gz","14db85a258"],["shared/body/stand.bin.gz","14064e69d6"],["shared/em3d.js","091917343c"],["shared/human.js","76d7be1d16"],["shared/kit.css","2a61cf5c7e"],["shared/kit.js","0212ae067d"],["shared/map.js","912b787eb7"],["shared/optics.js","2589809159"],["shared/pwa.js","6e565d93f2"],["shared/site.js","5a53261895"],["shared/studio.js","f5f0d9b359"],["shared/ui.css","58c076dd25"],["soap/index.html","7006450e5f"],["soap/","7006450e5f"],["sound/index.html","483bf85989"],["sound/","483bf85989"],["spectra/index.html","b5f91d349b"],["spectra/","b5f91d349b"],["spectrum/index.html","3cbea6e018"],["spectrum/","3cbea6e018"],["static/index.html","c6a99849de"],["static/","c6a99849de"],["structure/index.html","64b45668d2"],["structure/","64b45668d2"],["sugar/index.html","23ce1dabd4"],["sugar/","23ce1dabd4"],["thermo/index.html","c2bb3cbb86"],["thermo/","c2bb3cbb86"],["thumbs/acidbase.webp","3dd63ab847"],["thumbs/atom.webp","ffe25f4857"],["thumbs/blackbody.webp","b9ae0af0c7"],["thumbs/buoyancy.webp","df67558352"],["thumbs/chemlife.webp","26515001ec"],["thumbs/circuit.webp","410f0a6de3"],["thumbs/circulation.webp","ab77017e76"],["thumbs/colligative.webp","eef08e43dc"],["thumbs/color.webp","192b129cbf"],["thumbs/combustion.webp","db54abe81f"],["thumbs/coord.webp","334b58497b"],["thumbs/doppler.webp","9ab8bd9013"],["thumbs/drug.webp","a6e23b9d30"],["thumbs/echem.webp","a51555bb3f"],["thumbs/emwave.webp","4d1683f060"],["thumbs/energy.webp","19a06c7ffd"],["thumbs/gas.webp","58127bfa84"],["thumbs/gasmix.webp","168029d90b"],["thumbs/heart.webp","be874a0b1c"],["thumbs/homeo.webp","91f69ec2ec"],["thumbs/hybrid.webp","540637cf15"],["thumbs/imf.webp","9261e9cac9"],["thumbs/induction.webp","de29237cd2"],["thumbs/interference.webp","5b09499486"],["thumbs/kinetics.webp","3fcdb8497c"],["thumbs/lens.webp","b258833b0e"],["thumbs/magnet.webp","9875f1df7e"],["thumbs/moon.webp","716819cc55"],["thumbs/motor.webp","b9d1d47878"],["thumbs/nano.webp","d10b5c7517"],["thumbs/nuclear.webp","70c65d492c"],["thumbs/orbital.webp","6a6e4b95f7"],["thumbs/periodic.webp","e824625fc8"],["thumbs/pinhole.webp","80ee053cc8"],["thumbs/polymer.webp","0cf8f3af07"],["thumbs/power.webp","d526b977ca"],["thumbs/pressure.webp","5287eba79d"],["thumbs/protein.webp","d82461e810"],["thumbs/quantum.webp","5dea6ae772"],["thumbs/rate.webp","498d5d0fcf"],["thumbs/redox.webp","cf98094440"],["thumbs/reflection.webp","9872f20e9f"],["thumbs/refraction.webp","5ccb101a27"],["thumbs/repro.webp","deb47953be"],["thumbs/reproduction.webp","a31be96f79"],["thumbs/seasons3d.webp","7f3cd1d0bd"],["thumbs/soap.webp","0d7569c2a2"],["thumbs/sound.webp","c35d5fcc35"],["thumbs/spectra.webp","51dc51c019"],["thumbs/spectrum.webp","66132c4796"],["thumbs/static.webp","f4d6aa88c5"],["thumbs/structure.webp","b7f0d298c3"],["thumbs/sugar.webp","f5ebb34ed6"],["thumbs/thermo.webp","06d2935666"],["thumbs/torque.webp","d07763a067"],["thumbs/universe3d.webp","480f02d94a"],["thumbs/water.webp","34504f5c7a"],["thumbs/wave.webp","40db9f7737"],["thumbs/wavetank.webp","484bc5b404"],["thumbs/wavetype.webp","57a46ea3a6"],["torque/index.html","2eb607e52d"],["torque/","2eb607e52d"],["universe/index.html","95d5d7e5ba"],["universe/","95d5d7e5ba"],["universe3d/index.html","36e5c33890"],["universe3d/","36e5c33890"],["vendor/three/OrbitControls.js","eeb29e2ec6"],["vendor/three/THREE-LICENSE.txt","ab826c12f6"],["vendor/three/three.module.min.js","85511d555e"],["water/index.html","6b26f5cccc"],["water/","6b26f5cccc"],["wave/index.html","2a2fd3d042"],["wave/","2a2fd3d042"],["wave3d/index.html","a850c19331"],["wave3d/","a850c19331"],["wavetank/index.html","51cdfaede6"],["wavetank/","51cdfaede6"],["wavetype/index.html","7fc3cebc89"],["wavetype/","7fc3cebc89"]];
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
