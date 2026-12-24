// 這台電腦上的存檔（IndexedDB）。每一筆寫完先存這裡，OneDrive 上的 PDF 再由 cloud.js 補上去。
// notes 每份筆記一筆、pages 每頁一筆、files 用到的檔案、kv 設定和資料夾權限、thumbs 首頁縮圖
const Store = (() => {
  let db = null; const P = r => new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });
  const done = t => new Promise((y, n) => { t.oncomplete = () => y(); t.onerror = t.onabort = () => n(t.error); });
  const pre = k => IDBKeyRange.bound(k + '/', k + '/\uffff'), one = (s, k) => P(db.transaction(s).objectStore(s).get(k));
  const put = async (s, k, v) => { const t = db.transaction(s, 'readwrite'); t.objectStore(s).put(v, k); await done(t); };
  return {
    async open() { if (db) return; const r = indexedDB.open('class-notes', 1); r.onupgradeneeded = () => { for (const s of ['notes', 'pages', 'files', 'kv', 'thumbs']) r.result.createObjectStore(s); }; db = await P(r); try { navigator.storage?.persist?.(); } catch {} },
    get ok() { return !!db; },
    // 只存有改到的頁
    async save(id, note, puts, del) { const t = db.transaction(['notes', 'pages'], 'readwrite'), p = t.objectStore('pages'), s = t.objectStore('notes'); for (const [k, v] of puts) p.put(v, id + '/' + k); for (const k of del) p.delete(id + '/' + k); const old = await P(s.get(id)); s.put({ ...old, ...note }, id); await done(t); },
    async patch(id, o) { const t = db.transaction('notes', 'readwrite'), s = t.objectStore('notes'), n = await P(s.get(id)); if (n) s.put({ ...n, ...o }, id); await done(t); return n && { ...n, ...o }; },
    // 從 PDF 讀進來的整份筆記：一次換掉
    async load(id) { const t = db.transaction(['notes', 'pages']), n = P(t.objectStore('notes').get(id)), o = t.objectStore('pages'), ks = P(o.getAllKeys(pre(id))), vs = P(o.getAll(pre(id))); const note = await n, m = new Map(), k = await ks, v = await vs; k.forEach((x, i) => m.set(x.slice(id.length + 1), v[i])); return { note, pages: note.order.map(i => m.get(String(i))).filter(Boolean) }; },
    async replace(id, note, pages, files) { const t = db.transaction(['notes', 'pages', 'files'], 'readwrite'); t.objectStore('pages').delete(pre(id)); t.objectStore('files').delete(pre(id)); for (const [k, v] of files) t.objectStore('files').put(v, k); for (const p of pages) t.objectStore('pages').put(p, id + '/' + p.id); t.objectStore('notes').put(note, id); await done(t); },
    note: id => one('notes', id), async list() { return (await P(db.transaction('notes').objectStore('notes').getAll())).sort((a, b) => b.at - a.at); },
    file: (k, b) => put('files', k, b), getFile: k => one('files', k),
    get: k => one('kv', k), set: (k, v) => put('kv', k, v), thumb: k => one('thumbs', k), setThumb: (k, v) => put('thumbs', k, v),
    async remove(id) { const t = db.transaction(['notes', 'pages', 'files'], 'readwrite'); t.objectStore('notes').delete(id); t.objectStore('pages').delete(pre(id)); t.objectStore('files').delete(pre(id)); await done(t); }
  };
})();
