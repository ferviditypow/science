// OneDrive 資料夾：直接讀寫這台電腦上已經同步的資料夾（不用登入微軟）。
// 上課筆記／班級／筆記.pdf 是正本；講義旁邊再放一份「講義名（上課筆記 班級）.pdf」。
// 每一筆先存在這台電腦（store.js），停筆幾秒後在背景做成 PDF 寫進資料夾。
pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
const openPdf = async blob => pdfjsLib.getDocument({ data: await blob.arrayBuffer(), cMapUrl: 'lib/cmaps/', cMapPacked: true, standardFontDataUrl: 'lib/fonts/' }).promise;
const Cloud = (() => {
  const NAME = '上課筆記', PREF = '_設定.json', can = 'showDirectoryPicker' in window;
  let st = can ? 'none' : 'no', base = null, notes = null, extra = [], subs = [], fail = 0, last = '';
  const tell = m => subs.forEach(f => f(m)), rid = () => crypto.randomUUID().slice(0, 13);
  const safe = s => s.replace(/[\\/:*?"<>|]/g, c => '＼／：＊？＂＜＞｜'['\\/:*?"<>|'.indexOf(c)]).replace(/[. ]+$/, '').trim() || '筆記';
  const split = p => { const a = p.split('/'); return [a.slice(0, -1), a[a.length-1]]; };

  // ---- 背景程式 ----
  let w = null, wn = 0; const wait = new Map();
  function job(op, a) { if (!w) { w = new Worker('pdfw.js' + (VER)); w.onmessage = e => { const { n, r, err } = e.data, q = wait.get(n); wait.delete(n); err ? q[1](new Error(err)) : q[0](r); }; w.onerror = e => { for (const q of wait.values()) q[1](new Error(e.message || 'worker')); wait.clear(); w = null; }; }
    return new Promise((y, n) => { wait.set(++wn, [y, n]); w.postMessage({ n: wn, op, a }); }); }

  // ---- 資料夾 ----
  const dir = async (r, p, make) => { for (const x of p) if (x) r = await r.getDirectoryHandle(x, { create: !!make }); return r; };
  const fileAt = async p => { const [d, f] = split(p); return (await dir(notes, d)).getFileHandle(f); };
  const stat = async h => { const f = await h.getFile(); return { mt: f.lastModified, size: f.size }; };
  const statAt = async p => { try { return await stat(await fileAt(p)); } catch { return null; } };
  async function write(d, name, bytes) { let e, had = true; try { await d.getFileHandle(name); } catch { had = false; } for (let i = 0; i < 3; i++) { try { const h = await d.getFileHandle(name, { create: true }), s = await h.createWritable(); try { await s.write(bytes); await s.close(); } catch (x) { try { await s.abort(); } catch {} throw x; } return stat(h); } catch (x) { e = x; await new Promise(r => setTimeout(r, 700 * (i + 1))); } } if (!had) try { await d.removeEntry(name); } catch {} throw e; }     // OneDrive 正在上傳時檔案會鎖一下，等等再寫
  const perm = async (h, ask) => { if (!h.queryPermission) return 'granted'; let p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && ask) p = await h.requestPermission({ mode: 'readwrite' }); return p; };
  async function use(h, save) { base = h; notes = h.name === NAME ? h : await h.getDirectoryHandle(NAME, { create: true }); if (save) await Store.set('dirs', { base, extra }); st = 'ok'; fail = 0; tell('state'); prefs(); setTimeout(pending, 800); }
  async function init() { if (!can) return; const d = await Store.get('dirs'); if (!d) return; base = d.base; extra = d.extra || []; try { if (await perm(base) === 'granted') { for (const x of extra) await perm(x); await use(base); } else { st = 'ask'; tell('state'); } } catch { st = 'lost'; tell('state'); } }
  async function connect() { if (st === 'ask' && base) { if (await perm(base, true) !== 'granted') return false; for (const x of extra) try { await perm(x, true); } catch {} await use(base); return true; } return pick(); }
  async function pick(sure) { let h; try { h = await showDirectoryPicker({ id: 'onedrive', mode: 'readwrite' }); } catch (e) { if (e.name === 'AbortError') return false; throw e; } if (sure && !/^onedrive/i.test(h.name) && h.name !== NAME && !await sure(h.name)) return false; await use(h, true); return true; }
  async function addFolder() { let h; try { h = await showDirectoryPicker({ id: 'jiangyi', mode: 'readwrite' }); } catch { return false; } for (const x of extra) if (await x.isSameEntry(h)) return true; extra = [...extra, h]; await Store.set('dirs', { base, extra }); tell('state'); return true; }
  const roots = () => st === 'ok' ? [base, ...extra] : [];

  // ---- 講義在哪個資料夾 ----
  async function whereIs(h) { for (const r of roots()) try { const p = await r.resolve(h); if (p && p.length) return { root: r.name, p: p.slice(0, -1) }; } catch {} return null; }
  async function inNotes(h) { try { const p = st === 'ok' && await notes.resolve(h); return p && p.length ? p.join('/') : null; } catch { return null; } }
  async function sideDir(s) { if (!s) return null; for (const r of roots()) { const k = r.name === s.root ? s.p : s.p.includes(r.name) ? s.p.slice(s.p.indexOf(r.name) + 1) : null; if (k) try { return await dir(r, k); } catch {} } return null; }
  const sideName = n => `${safe(n.name)}（${NAME} ${n.cls.split('/')[0] || '未分類'}）.pdf`;

  // ---- 清單 ----
  async function walk() { const out = [], dirs = []; if (st !== 'ok') return { files: out, dirs };
    const go = async (d, p, lv) => { const fs = []; for await (const [n, h] of d.entries()) { if (n.startsWith('.') || n.startsWith('_')) continue; if (h.kind === 'directory') { if (lv < 4) { dirs.push(p + n); fs.push(go(h, p + n + '/', lv + 1)); } } else if (/\.pdf$/i.test(n)) fs.push(stat(h).then(s => out.push({ path: p + n, name: n.replace(/\.pdf$/i, ''), cls: p.slice(0, -1), ...s, h })).catch(() => {})); } await Promise.all(fs); };
    try { await go(notes, '', 0); } catch (e) { st = 'lost'; tell('state'); throw e; } return { files: out, dirs: dirs.sort((a, b) => a.localeCompare(b, 'zh-Hant', { numeric: true })) }; }
  const pathOf = (cls, name) => (cls ? cls + '/' : '') + safe(name) + '.pdf';
  async function freePath(cls, name) { const l = await Store.list(); for (let i = 1; ; i++) { const n = i > 1 ? `${name} ${i}` : name, p = pathOf(cls, n); if (!l.some(x => x.path === p) && !(await statAt(p))) return { path: p, name: n }; } }

  // ---- 存進資料夾 ----
  let q = Promise.resolve(); const busyIds = new Set();
  const sync = id => q = q.catch(() => {}).then(() => one(id));
  async function one(id) {
    const n = await Store.note(id); if (!n || !(n.at > (n.sync || 0))) return true; if (st !== 'ok') return false; busyIds.add(id); tell('busy');
    try { const rv = rid(); let r = await job('build', [id, { rv }]); if (r.raster) { await rasterize(id); r = await job('build', [id, { rv }]); if (r.raster) throw new Error('raster'); }
      const m = await Store.note(id); let path = m.path, name = m.name, clash = false; const now = path && await statAt(path);
      if (now && (!m.file || now.mt !== m.file.mt || now.size !== m.file.size)) { const x = await job('read', [await (await (await fileAt(path)).getFile()).arrayBuffer()]).catch(() => null); if (!x || x.j.rv !== m.rv) clash = true; }
      if (clash) { const f = await freePath(m.cls, `${name}（另一台也改過）`); path = f.path; name = f.name; }          // 兩台都改過：兩份都留，不互相蓋掉
      const [d, f] = split(path), s = await write(await dir(notes, d, true), f, r.bytes);
      const v = await Store.patch(id, { path, name, file: s, rv, sync: r.at }); if (clash) tell({ clash: id, name });
      try { const sd = await sideDir(m.side); if (sd) await write(sd, sideName(v), r.bytes); } catch {}
      fail = 0; last = ''; tell('saved'); return true;
    } catch (e) { fail++; last = String(e && e.message || e); console.warn('存進資料夾失敗', e); if (e && e.name === 'NotAllowedError') st = 'ask'; tell('fail'); return false; } finally { busyIds.delete(id); tell('busy'); } }
  async function pending() { if (st !== 'ok') return; for (const n of await Store.list()) if (n.at > (n.sync || 0)) await sync(n.id); }
  let tm = 0, t0 = 0; function touch(id) { if (!t0) t0 = Date.now(); clearTimeout(tm); const go = () => { if (Ed.working() && Date.now() - t0 < 60000) { tm = setTimeout(go, 1500); return; } t0 = 0; sync(id).then(ok => { if (!ok && st === 'ok' && fail < 6) tm = setTimeout(() => touch(id), 15000); }); }; tm = setTimeout(go, 5000); }
  async function now(id) { clearTimeout(tm); t0 = 0; return sync(id); }

  // 加密或格式特別的 PDF 不能直接改，改成把每頁畫成圖再放進去（原檔也一起藏在裡面，再打開還是清楚的）
  async function rasterize(id) { const { pages } = await Store.load(id), f = pages.find(p => p.src).src.f, d = await openPdf(await Store.getFile(f));
    for (const p of pages) if (p.src) { while (Ed.working()) await new Promise(r => setTimeout(r, 400)); const pg = await d.getPage(p.src.n), s = Math.min(200 / 72, 3000 / Math.max(p.w, p.h)), c = document.createElement('canvas'); c.width = Math.round(p.w * s); c.height = Math.round(p.h * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: g, viewport: pg.getViewport({ scale: s }) }).promise; await Store.file(id + '/r' + p.src.n, await new Promise(r => c.toBlob(r, 'image/jpeg', .86))); }
    d.destroy(); await Store.patch(id, { raster: true }); }

  // ---- 從資料夾打開 ----
  async function open(path) {                 // 回傳這台電腦上的筆記編號
    const rec = (await Store.list()).find(n => n.path === path), s = await statAt(path);
    if (rec && (!s || (rec.file && s.mt === rec.file.mt && s.size === rec.file.size))) return rec.id;
    const f = await (await fileAt(path)).getFile(), buf = await f.arrayBuffer(), x = await job('read', [buf.slice(0)]);
    if (rec && x && x.j.rv === rec.rv) { await Store.patch(rec.id, { file: s }); return rec.id; }
    if (rec && rec.at > (rec.sync || 0)) { const p = await freePath(rec.cls, `${rec.name}（這台沒存到的）`); await Store.patch(rec.id, { path: p.path, name: p.name, file: null, at: Date.now() }); tell({ clash: rec.id, name: p.name }); sync(rec.id); }
    const keep = rec && !(rec.at > (rec.sync || 0)) ? rec.id : null; return take(x, new Blob([buf], { type: 'application/pdf' }), path, s, keep); }
  async function take(x, blob, path, s, keep) { const [d, fn] = split(path), name = fn.replace(/\.pdf$/i, ''), cls = d.join('/');
    if (!x) return create(blob, { name, cls, path, file: s, id: keep, sync: Date.now() });
    const id = keep || (await Store.note(x.j.id) ? rid() : x.j.id), files = Object.entries(x.files).map(([k, u]) => [id + '/' + k, new Blob([u], { type: k[0] === 'c' ? 'application/pdf' : u[0] === 0xff ? 'image/jpeg' : 'image/png' })]); if (x.base) files.push([id + '/src', new Blob([x.base], { type: 'application/pdf' })]); let k = 0;
    const pages = x.j.pages.map(p => ({ id: p.id, w: p.w, h: p.h, m: p.m, src: p.src ? { f: id + '/src', n: p.rn || ++k } : null, items: p.items.map(i => i.t === 'img' ? { ...i, ref: id + '/' + i.ref } : i.t === 'clip' ? { ...i, ref: { f: id + '/' + i.ref.f, n: 1 } } : i) }));
    await Store.replace(id, { id, name, cls, side: x.j.side, at: x.j.at, order: pages.map(p => p.id), n: pages.length, cur: x.j.cur || 0, path, file: s, rv: x.j.rv, sync: x.j.at }, pages, files); return id; }
  // 新筆記：blob 是講義（空白筆記就不給）
  async function create(blob, o) { const id = o.id || rid(); let pages, n = 1; if (blob) { const d = await openPdf(blob); pages = []; for (let i = 1; i <= d.numPages; i++) { const v = (await d.getPage(i)).getViewport({ scale: 1 }); pages.push({ id: rid(), w: v.width, h: v.height, m: 0, src: { f: id + '/src', n: i }, items: [] }); } n = d.numPages; d.destroy(); } else pages = [{ id: rid(), w: 595, h: 842, m: 0, src: null, items: [] }];
    let { path, name } = o; if (!path) ({ path, name } = await freePath(o.cls, safe(o.name)));
    const t = o.sync || Date.now(); await Store.replace(id, { id, name, cls: o.cls, side: o.side || null, at: t, sync: t, order: pages.map(p => p.id), n, cur: 0, path, file: o.file || null }, pages, blob ? [[id + '/src', blob]] : []); return id; }

  // ---- 改名、搬移、刪除 ----
  async function relocate(path, cls, name0) { const s0 = await statAt(path); let rec = (await Store.list()).find(n => n.path === path); if (!rec && s0) rec = await Store.note(await open(path));
    const name = safe(name0), to = pathOf(cls, name); if (to === path) return path; if (await statAt(to) || (await Store.list()).some(n => n.path === to)) throw new Error('same'); const olds = await sideDir(rec.side), on = sideName(rec);
    if (s0 && st === 'ok') { const bytes = await (await (await fileAt(path)).getFile()).arrayBuffer(), [d, f] = split(to), s = await write(await dir(notes, d, true), f, bytes), [d0, f0] = split(path); await (await dir(notes, d0)).removeEntry(f0); rec = await Store.patch(rec.id, { path: to, name, cls, file: s }); if (olds) { try { await write(olds, sideName(rec), bytes); if (sideName(rec) !== on) await olds.removeEntry(on); } catch {} } }
    else rec = await Store.patch(rec.id, { path: to, name, cls }); return to; }
  async function remove(path) { const rec = (await Store.list()).find(n => n.path === path); let side = rec && rec.side; if (!rec) try { const x = await job('read', [await (await (await fileAt(path)).getFile()).arrayBuffer()]); side = x && x.j.side; } catch {}
    if (st === 'ok') { try { const [d, f] = split(path); await (await dir(notes, d)).removeEntry(f); } catch (e) { if (e.name !== 'NotFoundError') throw e; } const sd = await sideDir(side); if (sd) try { await sd.removeEntry(sideName(rec || { name: split(path)[1].replace(/\.pdf$/i, ''), cls: split(path)[0].join('/') })); } catch {} } if (rec) await Store.remove(rec.id); }
  const mkdir = p => dir(notes, p.split('/').map(safe), true);
  async function rmdir(p) { const [d, f] = split(p); await (await dir(notes, d)).removeEntry(f); }         // 只刪得掉空的

  // ---- 筆的顏色、工具順序：兩台電腦共用 ----
  let pt = 0; async function prefs() { try { const f = await (await notes.getFileHandle(PREF)).getFile(), o = JSON.parse(await f.text()); if (o.t > (Ed.prefs().t || 0)) Ed.prefs(o); else if (o.t < Ed.prefs().t) savePrefs(); } catch { savePrefs(); } }
  function savePrefs() { if (st !== 'ok' || !Ed.prefs().t) return; clearTimeout(pt); pt = setTimeout(() => write(notes, PREF, JSON.stringify(Ed.prefs())).catch(() => {}), 4000); }

  return { init, connect, pick, addFolder, walk, open, create, sync, now, touch, relocate, remove, mkdir, rmdir, whereIs, inNotes, job, safe, pathOf, freePath, statAt, savePrefs, use: h => use(h, false), read: async p => (await fileAt(p)).getFile(), on: f => subs.push(f),
    get state() { return st; }, get fail() { return fail; }, get last() { return last; }, get where() { return base ? (base.name === NAME ? NAME : base.name + ' › ' + NAME) : ''; }, get extra() { return extra.map(x => x.name); }, get base() { return base; }, busy: () => busyIds.size > 0 || !!t0 };
})();
