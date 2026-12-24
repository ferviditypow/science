// 離線也能開。頁面和程式先拿網路上的最新版，2.5 秒內沒回應就用存好的；字型和 PDF 工具存一次就不再下載。
// VERSION 和 FILES 由 tools/note.py 產生
const VERSION = '202b82957b', FILES = ['./', 'manifest.webmanifest', 'ink.js?v=d88155ae0d', 'paint.js?v=d88155ae0d', 'store.js?v=d88155ae0d', 'cloud.js?v=d88155ae0d', 'app.js?v=d88155ae0d', 'home.js?v=d88155ae0d', 'pdfw.js?v=d88155ae0d', 'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'lib/pdf-lib.min.js', 'icons/icon-192.png'];
const C = 'notes-' + VERSION, KEEP = 'notes-keep';
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' })))); self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('notes-') && k !== C && k !== KEEP) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => { const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (!font && u.origin !== location.origin) return;
  if (font || u.pathname.includes('/lib/') || u.pathname.includes('/icons/')) { e.respondWith((async () => { const hit = await caches.match(r, { ignoreSearch: true }); if (hit) return hit; const x = await fetch(r); if (x.ok || x.type === 'opaque') (await caches.open(KEEP)).put(r, x.clone()); return x; })()); return; }
  e.respondWith((async () => { const c = await caches.open(C), old = async () => (await c.match(r)) || (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && await c.match('./')); if (u.search && FILES.includes(u.pathname.split('/').pop() + u.search)) { const h = await c.match(r); if (h) return h; }
    try { const x = await Promise.race([fetch(new Request(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' })), new Promise((_, n) => setTimeout(n, 2500))]); if (x.ok) c.put(r, x.clone()); return x; } catch { return (await old()) || fetch(r); } })()); });
