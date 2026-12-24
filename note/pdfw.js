// 背景工作：把筆記做成 PDF、把 PDF 還原成筆記。整個在另一條執行緒跑，不會卡到寫字。
// 筆記 PDF ＝ 原講義頁面（不動）＋每頁一塊向量筆跡＋藏在檔案裡的編輯資料（目錄的 /CNNote）。
// 其他軟體看到的是一般 PDF；這個程式打開時把筆跡拿掉、讀回編輯資料，就能接著寫。
const Q = self.location.search; importScripts('ink.js' + Q, 'paint.js' + Q, 'store.js' + Q, 'lib/pdf-lib.min.js');
const { PDFDocument, PDFName: N, PDFNumber, PDFArray, PDFDict, PDFRawStream, PDFRef, PDFHexString, PDFString, decodePDFRawStream } = PDFLib;
const f2 = v => { const t = v.toFixed(2); return t.endsWith('00') ? t.slice(0, -3) : t.endsWith('0') ? t.slice(0, -1) : t; };

// ---- 模仿畫布的物件：把 paint() 的動作寫成 PDF 指令 ----
class PPath {
  constructor() { this.o = []; }
  moveTo(x, y) { this.o.push(f2(x) + ' ' + f2(y) + ' m'); this.x = x; this.y = y; }
  lineTo(x, y) { this.o.push(f2(x) + ' ' + f2(y) + ' l'); this.x = x; this.y = y; }
  bezierCurveTo(a, b, c, d, x, y) { this.o.push([a, b, c, d, x, y].map(f2).join(' ') + ' c'); this.x = x; this.y = y; }
  quadraticCurveTo(a, b, x, y) { this.bezierCurveTo(this.x + (a - this.x) * 2/3, this.y + (b - this.y) * 2/3, x + (a - x) * 2/3, y + (b - y) * 2/3, x, y); }
  rect(x, y, w, h) { this.o.push([x, y, w, h].map(f2).join(' ') + ' re'); }
  closePath() { this.o.push('h'); }
  ellipse(cx, cy, rx, ry, r, a0, a1, ccw) {      // 只會用到整圈；方向要和畫布一致，外框重疊時才不會變成洞
    const n = 4, k = 4/3 * Math.tan(Math.PI / 2 / n) * (ccw ? -1 : 1), at = a => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], s = at(a0), first = !this.o.length || this.x !== s[0] || this.y !== s[1];
    if (first) this.o.length && /[lc]$/.test(this.o[this.o.length-1]) ? this.lineTo(...s) : this.moveTo(...s);
    for (let i = 0; i < n; i++) { const a = a0 + (ccw ? -1 : 1) * i * Math.PI / 2, b = a + (ccw ? -1 : 1) * Math.PI / 2, p = at(a), q = at(b); this.bezierCurveTo(p[0] - k * rx * Math.sin(a), p[1] + k * ry * Math.cos(a), q[0] + k * rx * Math.sin(b), q[1] - k * ry * Math.cos(b), q[0], q[1]); }
  }
  arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
}
mkPath = () => new PPath();
const rgb = c => [1, 3, 5].map(i => +(parseInt(c.slice(i, i+2), 16) / 255).toFixed(4)).join(' ');
class Ctx {
  constructor(res) { this.out = []; this.res = res; this.st = []; Object.assign(this, { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, globalAlpha: 1, globalCompositeOperation: 'source-over', dash: [] }); this.p = new PPath(); }
  save() { const { fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, miterLimit, globalAlpha, globalCompositeOperation, dash } = this; this.st.push({ fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, miterLimit, globalAlpha, globalCompositeOperation, dash }); this.out.push('q'); }
  restore() { Object.assign(this, this.st.pop()); this.out.push('Q'); }
  setLineDash(d) { this.dash = d; }
  beginPath() { this.p = new PPath(); }
  gs() { const a = this.globalAlpha, m = this.globalCompositeOperation === 'multiply'; return a < 1 || m ? '/' + this.res.gs(a, m) + ' gs ' : ''; }
  fill(p) { this.out.push('q ' + this.gs() + rgb(this.fillStyle) + ' rg ' + (p || this.p).o.join(' ') + ' f Q'); }
  stroke(p) { this.out.push('q ' + this.gs() + rgb(this.strokeStyle) + ' RG ' + f2(this.lineWidth) + ' w ' + { butt: 0, round: 1, square: 2 }[this.lineCap] + ' J ' + { miter: 0, round: 1, bevel: 2 }[this.lineJoin] + ' j ' + this.miterLimit + ' M ' + (this.dash.length ? '[' + this.dash.map(f2).join(' ') + '] 0 d ' : '') + (p || this.p).o.join(' ') + ' S Q'); }
  clip(p) { this.out.push((p || this.p).o.join(' ') + ' W n'); }
  drawImage(im, x, y, w, h) { this.out.push(`q ${this.gs()}${f2(w)} 0 0 ${f2(-h)} ${f2(x)} ${f2(y + h)} cm /${this.res.xo(im)} Do Q`); }
}
for (const k of ['moveTo', 'lineTo', 'quadraticCurveTo', 'arc', 'ellipse', 'rect', 'closePath']) Ctx.prototype[k] = function (...a) { this.p[k](...a); };

// ---- 頁面座標：和 pdf.js 的 viewport 同一套算法 ----
function geo(page) {
  const mb = page.getMediaBox(), cb = page.getCropBox(), nm = b => [Math.min(b.x, b.x + b.width), Math.min(b.y, b.y + b.height), Math.max(b.x, b.x + b.width), Math.max(b.y, b.y + b.height)], M = nm(mb), C = nm(cb);
  let b = [Math.max(M[0], C[0]), Math.max(M[1], C[1]), Math.min(M[2], C[2]), Math.min(M[3], C[3])]; if (b[2] <= b[0] || b[3] <= b[1]) b = M;
  const r = ((page.getRotation().angle % 360) + 360) % 360, [x0, y0, x1, y1] = b;
  return { b, r, t: r === 90 ? [0, 1, 1, 0, -y0, -x0] : r === 180 ? [-1, 0, 0, 1, x1, -y0] : r === 270 ? [0, -1, -1, 0, y1, x1] : [1, 0, 0, -1, -x0, y1], w: r % 180 ? y1 - y0 : x1 - x0, h: r % 180 ? x1 - x0 : y1 - y0 };
}
const inv = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
const ap = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const zip = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const enc = s => new TextEncoder().encode(s), dec = b => new TextDecoder().decode(b);

// ---- 圖片與擷取圖的快取（同一份筆記一直重存，不用每次重算） ----
const pics = new Map(), cuts = new Map(); const keep = (m, k, v) => { m.set(k, v); if (m.size > 60) m.delete(m.keys().next().value); return v; };
async function picOf(ref) {
  if (pics.has(ref)) return pics.get(ref); const f = await Store.getFile(ref), u = new Uint8Array(await f.arrayBuffer());
  if (u[0] === 0xff && u[1] === 0xd8) return keep(pics, ref, { jpg: u });
  const b = await createImageBitmap(f), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d'); g.drawImage(b, 0, 0); const d = g.getImageData(0, 0, b.width, b.height).data, n = b.width * b.height, C = new Uint8Array(n * 3), A = new Uint8Array(n); let op = true;
  for (let i = 0, j = 0, k = 0; i < n; i++, k += 4) { C[j++] = d[k]; C[j++] = d[k+1]; C[j++] = d[k+2]; if ((A[i] = d[k+3]) < 255) op = false; }
  return keep(pics, ref, { w: b.width, h: b.height, c: await zip(C), a: op ? null : await zip(A), raw: u });
}
async function cutOf(r) { const k = r.f + '|' + r.n; if (cuts.has(k)) return cuts.get(k); const s = await PDFDocument.load(await (await Store.getFile(r.f)).arrayBuffer(), { updateMetadata: false }), o = await PDFDocument.create(); clean(s); const [p] = await o.copyPages(s, [r.n - 1]); o.addPage(p); return keep(cuts, k, await o.save({ objectsPerTick: Infinity })); }

// 把這個程式以前加進去的東西全部拿掉，還原成乾淨的講義。回傳編輯資料
function clean(doc) {
  const c = doc.context, root = doc.catalog, d = root.lookup(N.of('CNNote')); if (!(d instanceof PDFDict)) return null; let j = null, files = {};
  try { j = JSON.parse(dec(decodePDFRawStream(d.lookup(N.of('J'))).decode())); const F = d.lookup(N.of('F')); if (F) for (const [k, v] of F.entries()) files[k.decodeText()] = c.lookup(v).contents.slice(); } catch { j = null; }
  const mine = new Set((d.lookup(N.of('O'))?.asArray() || []).map(r => r.tag)); const ps = doc.getPages();
  if (!j || j.pages.length !== ps.length) j = null;
  ps.forEach((p, i) => { const n = p.node, ct = n.get(N.of('Contents')), a = ct instanceof PDFRef ? c.lookup(ct) : ct; if (a instanceof PDFArray) { const k = a.asArray().filter(r => !(r instanceof PDFRef && mine.has(r.tag))); n.set(N.of('Contents'), c.obj(k)); }
    const x = n.Resources()?.lookup(N.of('XObject')); if (x instanceof PDFDict) for (const k of x.keys()) if (k.decodeText().startsWith('CNInk')) x.delete(k);
    const bx = j && j.pages[i].bx; if (bx) for (const [k, b] of [['MediaBox', bx[0]], ['CropBox', bx[1]]]) b ? n.set(N.of(k), c.obj(b)) : n.delete(N.of(k)); });
  if (j) for (let i = ps.length - 1; i >= 0; i--) if (!j.pages[i].src && ps.length > 1) { const r = doc.getPage(i).ref; doc.removePage(i); c.delete(r); }
  for (const r of d.lookup(N.of('O'))?.asArray() || []) c.delete(r); const rr = root.get(N.of('CNNote')); if (rr instanceof PDFRef) c.delete(rr); root.delete(N.of('CNNote'));
  return j && { j, files };
}

// ---- 筆記 → PDF ----
async function build(id, o = {}) {
  const { note, pages } = await Store.load(id), srcs = [...new Set(pages.filter(p => p.src).map(p => p.src.f))], srcBlob = srcs[0] && await Store.getFile(srcs[0]);
  if (o.plain === 'clean') { if (!srcBlob) throw new Error('nosrc'); return { bytes: new Uint8Array(await srcBlob.arrayBuffer()) }; }
  let doc, ras = null; const raster = srcs[0] && note.raster;
  if (srcBlob && !raster) { try { doc = await PDFDocument.load(await srcBlob.arrayBuffer(), { updateMetadata: false }); if (doc.getPageCount() < Math.max(...pages.map(p => p.src ? p.src.n : 0))) throw 0; clean(doc); } catch { return { raster: true }; } } else doc = await PDFDocument.create({ updateMetadata: false });
  const c = doc.context, O = [], reg = x => { const r = c.register(x); O.push(r); return r; }, stream = (u8, d = {}) => reg(PDFRawStream.of(c.obj({ ...d, Length: u8.length }), u8));
  // 頁面：講義頁留在原位，空白頁插進去
  const kept = new Map();
  if (raster) { for (const p of pages) if (p.src) { const pg = doc.addPage([p.w, p.h]), im = await doc.embedJpg(await (await Store.getFile(id + '/r' + p.src.n)).arrayBuffer()); pg.drawImage(im, { x: 0, y: 0, width: p.w, height: p.h }); kept.set(p, pg); } }
  else { const all = doc.getPages(), use = new Set(pages.map(p => p.src && p.src.n)); for (const p of pages) if (p.src) kept.set(p, all[p.src.n - 1]); for (let i = all.length - 1; i >= 0; i--) if (!use.has(i + 1)) doc.removePage(i); }
  pages.forEach((p, i) => { if (!p.src) kept.set(p, doc.insertPage(i, [p.w, p.h])); });
  // 共用資源
  const gsm = new Map(), files = new Map(), fname = new Map(), xos = new Map(); let gi = 0;
  const gs = (a, m) => { const k = a + '|' + m; if (!gsm.has(k)) gsm.set(k, ['G' + gsm.size, reg(c.obj({ Type: 'ExtGState', ca: a, CA: a, ...(m ? { BM: 'Multiply' } : {}) }))]); return gsm.get(k); };
  const imgXo = async ref => { if (xos.has(ref)) return xos.get(ref); const p = await picOf(ref); let r; if (p.jpg) { const e = await doc.embedJpg(p.jpg); await e.embed(); r = e.ref; O.push(r); } else { const D = { Type: 'XObject', Subtype: 'Image', Width: p.w, Height: p.h, BitsPerComponent: 8, Filter: 'FlateDecode' }, sm = p.a && stream(p.a, { ...D, ColorSpace: 'DeviceGray' }); r = stream(p.c, { ...D, ColorSpace: 'DeviceRGB', ...(sm ? { SMask: sm } : {}) }); }
    xos.set(ref, r); if (!fname.has(ref)) { fname.set(ref, 'i' + fname.size); files.set(fname.get(ref), p.jpg || p.raw); } return r; };
  const cutXo = async ref => { const k = ref.f + '|' + ref.n; if (xos.has(k)) return xos.get(k); const by = await cutOf(ref), sd = await PDFDocument.load(by, { updateMetadata: false }), sp = sd.getPage(0), g = geo(sp), before = c.largestObjectNumber; let v;
    if (sp.node.Contents()) { const e = await doc.embedPage(sp, { left: g.b[0], bottom: g.b[1], right: g.b[2], top: g.b[3] }, [1, 0, 0, 1, 0, 0]); await e.embed(); v = { r: e.ref, g }; for (let i = before + 1; i <= c.largestObjectNumber; i++) { const q = PDFRef.of(i); if (c.lookup(q)) O.push(q); } if (!O.includes(e.ref)) O.push(e.ref); } else v = { r: null, g };
    xos.set(k, v); if (!fname.has(k)) { fname.set(k, 'c' + fname.size); files.set(fname.get(k), by); } return v; };
  const J = [], hq = stream(enc('q\n'));
  for (const [i, p] of pages.entries()) {
    const pg = kept.get(p), n = pg.node, g = geo(pg), iv = inv(g.t), used = { gs: new Map(), xo: new Map() }, items = [];
    const cx = new Ctx({ gs: (a, m) => { const [k, r] = gs(a, m); used.gs.set(k, r); return k; }, xo: r => { let k = 'X' + used.xo.size; for (const [a, b] of used.xo) if (b === r) k = a; used.xo.set(k, r); return k; } });
    cx.beginPath(); cx.rect(0, 0, p.w + p.m, p.h); cx.clip(); if (p.m) cx.out.push(`q .89 .902 .914 RG .7 w ${f2(p.w)} 0 m ${f2(p.w)} ${f2(p.h)} l S Q`);
    for (const it of p.items) { let d = it, s = it;
      if (it.t === 'img') { d = { ...it, src: await imgXo(it.ref) }; s = { ...it, ref: fname.get(it.ref) }; }
      else if (it.t === 'clip') { const v = await cutXo(it.ref), C = it.crop, kx = it.w / C.w, ky = it.h / C.h; s = { ...it, ref: { f: fname.get(it.ref.f + '|' + it.ref.n), n: 1 } };
        d = { ...it, src: { draw(z, x, y, w, h) { if (!v.r) return z.out.push(`q 1 1 1 rg ${[x, y, w, h].map(f2).join(' ')} re f Q`); const T = v.g.t, m = [T[0]*kx, T[1]*ky, T[2]*kx, T[3]*ky, (T[4] - C.x)*kx + x, (T[5] - C.y)*ky + y]; const R = [x, y, w, h].map(f2).join(' ') + ' re'; z.out.push(`q 1 1 1 rg ${R} f ${R} W n ${m.map(u => u.toFixed(5)).join(' ')} cm /${z.res.xo(v.r)} Do Q`); } } }; }
      else if (it.pts) s = { ...it, pts: it.pts.map(q => q.length > 2 ? [+q[0].toFixed(2), +q[1].toFixed(2), +q[2].toFixed(3)] : [+q[0].toFixed(2), +q[1].toFixed(2)]) };
      paint(cx, { ...d, path: null }); items.push(s); }
    const raw = k => { const v = n.get(N.of(k)); const a = v instanceof PDFRef ? c.lookup(v) : v; return a instanceof PDFArray ? a.asArray().map(x => c.lookup(x).asNumber()) : null; }, bx = p.m ? [raw('MediaBox') || (b => [b.x, b.y, b.x + b.width, b.y + b.height])(pg.getMediaBox()), raw('CropBox')] : null;
    if (p.m) { const q = [[0, 0], [p.w + p.m, p.h]].map(z => ap(iv, z)), B = [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]; n.set(N.of('MediaBox'), c.obj(B)); n.set(N.of('CropBox'), c.obj(B)); }
    if (p.items.length || p.m) { const body = await zip(enc(cx.out.join('\n'))), nm = N.of('CNInk' + i), form = stream(body, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, p.w + p.m, p.h], Matrix: iv, Filter: 'FlateDecode', Resources: { ExtGState: Object.fromEntries(used.gs), XObject: Object.fromEntries(used.xo) } });
      let R = n.lookup(N.of('Resources')); if (!R) { R = n.Resources()?.clone(c) || c.obj({}); n.set(N.of('Resources'), R); } let X = R.lookup(N.of('XObject')); if (!(X instanceof PDFDict)) { X = c.obj({}); R.set(N.of('XObject'), X); } X.set(nm, form);
      const ct = n.get(N.of('Contents')), a = ct instanceof PDFRef ? c.lookup(ct) : ct, old = a instanceof PDFArray ? a.asArray() : ct ? [ct] : []; n.set(N.of('Contents'), c.obj([hq, ...old, stream(enc(`\nQ\nq /CNInk${i} Do Q\n`))])); }
    J.push({ id: p.id, w: p.w, h: p.h, m: p.m, src: p.src ? 1 : 0, ...(raster && p.src ? { rn: p.src.n } : {}), ...(bx ? { bx } : {}), items });
  }
  if (!o.plain) { const F = {}; if (raster) files.set('src', new Uint8Array(await srcBlob.arrayBuffer())); for (const [k, v] of files) F[k] = stream(v);
    const j = { v: 1, id: note.id, rv: o.rv, name: note.name, cls: note.cls, side: note.side || null, at: note.at, cur: note.cur, raster: !!raster, pages: J }, jz = await zip(enc(JSON.stringify(j)));
    const js = stream(jz, { Filter: 'FlateDecode' }); doc.catalog.set(N.of('CNNote'), c.register(c.obj({ V: 1, J: js, F, O }))); }
  doc.catalog.set(N.of('PageMode'), N.of('UseNone')); doc.setTitle(note.name); return { bytes: await doc.save({ objectsPerTick: Infinity, addDefaultPage: false, updateFieldAppearances: false }), at: note.at };
}

// ---- PDF → 筆記。不是這個程式做的就回傳 null ----
async function read(buf) { let doc; try { doc = await PDFDocument.load(buf, { updateMetadata: false }); } catch { return null; } if (!doc.catalog.get(N.of('CNNote'))) return null; const r = clean(doc); if (!r) return null;
  const base = r.j.raster ? r.files.src : r.j.pages.some(p => p.src) ? await doc.save({ objectsPerTick: Infinity, addDefaultPage: false, updateFieldAppearances: false }) : null; delete r.files.src; return { j: r.j, files: r.files, base }; }

let opened; onmessage = async e => { const { n, op, a } = e.data; try { opened = opened || Store.open(); await opened; const r = op === 'build' ? await build(...a) : await read(...a), tr = []; if (r) { if (r.bytes) tr.push(r.bytes.buffer); if (r.base) tr.push(r.base.buffer); } postMessage({ n, r }, tr); } catch (x) { postMessage({ n, err: String(x && x.stack || x) }); } };
