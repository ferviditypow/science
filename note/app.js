// 寫字的畫面。對外只有 Ed（最下面）
const Ed = (() => {
const $ = id => document.getElementById(id), stage = $('stage'), base = $('base'), live = $('live');
const bx = base.getContext('2d'), lx = live.getContext('2d');
const RED = '#d11a14', BLUE = '#1238e0', BLACK = '#16181b';

// ---- 狀態。頁面與物件都不就地修改，所以復原只要存參照 ----
const nid = () => crypto.randomUUID().slice(0, 13);
const starter = () => [{ id: nid(), w: 595, h: 842, m: 0, bg: null, items: [] }];
let pages = starter(), cur = 0, undo = [], redo = [];
const MM = 72 / 25.4;
const S = { tool: 'pen', pen: 0, pens: [{ c: RED, w: .6 * MM }, { c: BLUE, w: .6 * MM }, { c: BLACK, w: .6 * MM }], hl: { c: '#ffe14d', w: 14 }, shp: { c: RED, w: .6 * MM }, at: null, fill: .25, shape: 'tri', stay: 800, las: 'line', er: 'whole', erw: 26, erHl: false, straight: false, feel: false, recent: [], recentHl: [], tip: 50, vary: 50, stab: 30 };
const NIB = [.3, .4, .6, .9, 1.4], NP = 8, INK8 = [RED, BLUE, BLACK, '#2f8f46', '#e8590c', '#6b3fd4', '#c2318f', '#3f9be0', '#0b7a75', '#d99a00'];
// 淺到在白底上看不清楚的顏色：預覽改放在深色底上
const pale = c => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(c.slice(i, i+2), 16) / 255) ** 2.2); return .2126*r + .7152*g + .0722*b > .55; };
try { const o = JSON.parse(localStorage.getItem('note-pens') || 'null'); if (o) for (const k of ['pens', 'hl', 'fill', 'stay', 'tip', 'vary', 'stab', 'las', 'er', 'erw', 'erHl', 'straight', 'feel', 'recent', 'recentHl', 'shp', 'at', 'ord', 't', 'spen', 'fw']) if (k in o) S[k] = o[k];
  if (o && !o.shp) { const i = o.pen || 0, p = S.pens[i] || S.pens[0]; S.shp = { ...p }; if (pale(p.c)) S.pens[i] = { ...p, c: INK8[i] }; } } catch {}      // 以前圖形和筆共用顏色：拆開，被圖形改成白色的筆還原
for (const c of INK8) if (S.pens.length < NP && !S.pens.some(p => p.c === c)) S.pens.push({ c, w: S.pens[0].w });
const KEYS = ['pens', 'hl', 'fill', 'stay', 'tip', 'vary', 'stab', 'las', 'er', 'erw', 'erHl', 'straight', 'recent', 'recentHl', 'shp', 'ord'];
let lastS = ''; const saveS = () => { const k = JSON.stringify(KEYS.map(x => S[x])); if (k !== lastS) { if (lastS) S.t = Date.now(); lastS = k; Cloud.savePrefs(); } try { localStorage.setItem('note-pens', JSON.stringify(S)); } catch {} };
const V = { s: 1, x: 0, y: 0 }; let sel = [], W = 0, H = 0, dpr = 1;
const P = () => pages[cur], pw = () => P().w + P().m;
const commit = (np, c = cur) => { undo.push([pages, cur]); if (undo.length > 200) undo.shift(); redo = []; pages = np; cur = c; dirty(); bg(); ui(); };
const setItems = it => commit(pages.map((p, i) => i === cur ? { ...p, items: it } : p));
// ---- 連續頁面：V 是「目前這頁」的位置，其他頁用 rel() 算相對位置 ----
const GAP = 16, SBW = 20;
const rel = (i, c = cur) => { let y = 0; for (let k = Math.min(i, c); k < Math.max(i, c); k++) y += pages[k].h + GAP; return [(pages[c].w - pages[i].w) / 2, i < c ? -y : y]; };
const pageAt = sy => { let best = 0, d = 1e9; for (let i = 0; i < pages.length; i++) { const y = V.y + rel(i)[1] * V.s, h = pages[i].h * V.s, e = sy < y ? y - sy : sy > y + h ? sy - y - h : 0; if (e < d) { d = e; best = i; } } return best; };
function rebase(n) { if (n === cur) return; const [x, y] = rel(n); V.x += x * V.s; V.y += y * V.s; laser = laser.map(l => l.map(q => [q[0] - x, q[1] - y])); cur = n; }
function clamp() { const n = pages.length, t = V.y + rel(0)[1] * V.s, b = V.y + (rel(n-1)[1] + pages[n-1].h) * V.s; let L = 1e9, R = -1e9; for (let i = 0; i < n; i++) { const x = rel(i)[0]; L = Math.min(L, x); R = Math.max(R, x + pages[i].w + pages[i].m); } L *= V.s; R *= V.s;
  if (b - t <= H - 24) V.y += (H - (b - t)) / 2 - t; else if (t > 12) V.y += 12 - t; else if (b < H - 12) V.y += H - 12 - b;
  if (R - L <= W - 24) V.x = (W - (R - L)) / 2 - L; else if (V.x + L > 12) V.x = 12 - L; else if (V.x + R < W - 12) V.x = W - 12 - R; }
function settle() { clamp(); if (!sel.length && !act && !pinch) { const n = pageAt(H / 2); if (n !== cur) { rebase(n); ui(); } } bg(); }
const focus = () => { sel = []; rebase(pageAt(H / 2)); };
let gl = 0; function glide(vx, vy) { cancelAnimationFrame(gl); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; let t = performance.now(); const f = n => { const d = Math.min(40, n - t); t = n; motion(); V.x += vx * d; V.y += vy * d; const k = Math.exp(-d / 260); vx *= k; vy *= k; settle(); if (Math.hypot(vx, vy) > .03) gl = requestAnimationFrame(f); }; if (Math.hypot(vx, vy) > .15) gl = requestAnimationFrame(f); }
const toPage = (x, y) => [(x - V.x) / V.s, (y - V.y) / V.s];
let tipT; const tip = (t, ms = 2600) => { $('tip').textContent = t; $('tip').style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => $('tip').style.opacity = 0, ms); };

// ---- 向量來源：PDF 的一頁或一塊。閒著的時候才照目前倍率重畫，所以放大不糊、捲動和寫字時也不會被它卡住 ----
const BIG = 3600;
class Vec {
  constructor(page, crop) { this.p = page; this.c = crop; this.low = null; this.full = null; this.hi = null; this.n = 0; wake(); }
  drop() { if (this.full && !this.low) this.low = this.small(this.full); this.full = this.hi = null; }
  small(b) { const s = Math.min(b.s, 1100 / Math.max(b.r.w, b.r.h)); if (s >= b.s) return b; const cv = document.createElement('canvas'); cv.width = Math.round(b.r.w * s); cv.height = Math.round(b.r.h * s); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b.cv, 0, 0, cv.width, cv.height); return { cv, r: b.r, s }; }
  cap(s) { return Math.min(s, BIG / Math.max(this.c.w, this.c.h)); }
  async make(r, s) {
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(r.w * s)); cv.height = Math.max(1, Math.round(r.h * s));
    const t = this.p.render({ canvasContext: cv.getContext('2d'), viewport: this.p.getViewport({ scale: s, offsetX: -r.x * s, offsetY: -r.y * s }) });
    t.onContinue = go => { const f = () => !working() || blankSeen() ? go() : setTimeout(f, 60); f(); };       // 手在螢幕上就先停，等放開再接著畫
    await t.promise; return { cv, r, s };
  }
  // 還缺什麼就回傳一件要做的事；vis 是看得到的範圍（來源座標），s 是需要的倍率
  job(s, vis) {
    const c = this.c, f = this.cap(s);
    if (!this.full || Math.abs(this.full.s / f - 1) > .01) return async () => { const q = await this.make(c, f); this.full = q; if (!this.low) this.low = this.small(q); this.hi = null; this.n++; };
    if (!vis || s <= f * 1.05) return null;
    const x = Math.floor(Math.max(c.x, vis.x) * s) / s, y = Math.floor(Math.max(c.y, vis.y) * s) / s, r = { x, y, w: Math.min(c.x + c.w, vis.x + vis.w) - x, h: Math.min(c.y + c.h, vis.y + vis.h) - y };
    if (r.w <= 1 || r.h <= 1) return null; s = Math.min(s, 5000 / Math.max(r.w, r.h));
    const h = this.hi; if (h && Math.abs(h.s / s - 1) < .01 && h.r.x <= r.x + .5 && h.r.y <= r.y + .5 && h.r.x + h.r.w >= r.x + r.w - .5 && h.r.y + h.r.h >= r.y + r.h - .5) return null;
    return async () => { this.hi = await this.make(r, s); this.n++; };
  }
  draw(g, x, y, w, h, crisp) { const c = this.c, k = w / c.w, kk = h / c.h; for (const b of [this.full || this.low, crisp && this.hi]) if (b) g.drawImage(b.cv, x + (b.r.x - c.x) * k, y + (b.r.y - c.y) * kk, b.cv.width / b.s * k, b.cv.height / b.s * kk); }
}
// 背景工作：一次一件，手離開螢幕才做。先做看得到的，再做前後頁，最後每頁留一張小圖，捲多快都不會空白
const blankSeen = () => pages.some((p, i) => { const y = V.y + rel(i)[1] * V.s; return y < H && y + p.h * V.s > 0 && p.src && !p.bg.low && !p.bg.full; });
const softSeen = () => pages.some((p, i) => { const y = V.y + rel(i)[1] * V.s; return y < H && y + p.h * V.s > 0 && p.src && p.bg.full && Math.abs(p.bg.full.s / p.bg.cap(V.s * dpr) - 1) > .01; });
const working = () => pts.size > 0 || moving || (performance.now() - lastUp < 250 && !softSeen());
let jobT = 0, jobOn = false, lastUp = -1e9;
function wake(ms = 60) { clearTimeout(jobT); jobT = setTimeout(pump, ms); }
function nextJob() {
  const s = V.s * dpr, a = toPage(0, 0), vis = [], side = [], rest = [], c0 = pageAt(H / 2);
  pages.forEach((p, i) => { const [x, y] = rel(i), v = { x: a[0] - x, y: a[1] - y, w: W / V.s, h: H / V.s }, on = v.y < p.h && v.y + v.h > 0; (on ? vis : Math.abs(i - c0) <= 2 ? side : rest).push([p, v]); });
  for (const [l, on] of [[vis, 1], [side, 0]]) for (const [p, v] of l) {
    const j = (p.src && p.bg.job(s, on && v)) || clips(p).reduce((r, it) => { if (r) return r; const c = it.src.c, k = it.w / c.w; return it.src.job(s * k, on && { x: c.x + (v.x - it.x) / k, y: c.y + (v.y - it.y) / k, w: v.w / k, h: v.h / k }); }, null);
    if (j) return [j, on]; if (!on && !cacheOk(p)) return [async () => { cache(p); }, 0]; }
  for (const [p] of rest) { PC.delete(p.id); for (const b of [p.src && p.bg, ...clips(p).map(i => i.src)]) if (b) b.drop(); }
  for (const [p] of rest.slice(0, 80)) if (p.src && !p.bg.low) return [async () => { const b = p.bg; b.low = await b.make(b.c, 1100 / Math.max(b.c.w, b.c.h)); b.n++; }, 0];
  return null;
}
async function pump() {
  if (jobOn || !W) return; if (working() && !blankSeen()) return wake(120);
  const j = nextJob(); if (!j) return; jobOn = true; let ok = true;
  try { await j[0](); } catch { ok = false; } jobOn = false; if (j[1]) bg(); wake(ok ? 8 : 1500);
}

// ---- 畫 ----
const boxes = l => l.map(box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
let bgT = 0, act = null, laser = [], laserUp = 0, pinch = null;
let hide = null, moving = false, moveT = 0;
const motion = (ms = 160) => { moving = true; clearTimeout(moveT); moveT = setTimeout(() => { moving = false; bg(); wake(); }, ms); };
function bg() { if (!bgT) bgT = requestAnimationFrame(drawBase); }
const PC = new Map(), CL = new WeakMap(), clips = p => { let c = CL.get(p); if (!c) CL.set(p, c = p.items.filter(i => i.t === 'clip')); return c; };
const sig = p => clips(p).reduce((a, i) => a + i.src.n, p.src ? p.bg.n : 0), hid = p => hide && p === P() ? hide : null;
const capOf = p => Math.min(V.s * dpr, BIG / Math.max(p.w + p.m, p.h));
const cacheOk = p => { const c = PC.get(p.id); return c && c.p === p && c.s === capOf(p) && c.sig === sig(p) && c.hide === hid(p); };
function onPage(g, p, crisp) {               // 座標已經換成頁面座標
  g.fillStyle = '#fff'; g.fillRect(0, 0, p.w + p.m + 1, p.h + 1);
  if (p.src) p.bg.draw(g, 0, 0, p.w, p.h, crisp);
  if (p.m) { g.strokeStyle = '#e3e6e9'; g.lineWidth = 1 / V.s; g.beginPath(); g.moveTo(p.w, 0); g.lineTo(p.w, p.h); g.stroke(); }
  const h = hid(p); for (const it of p.items) if (!h || !h.has(it)) paint(g, it, crisp);
}
function cache(p) {
  if (cacheOk(p)) return PC.get(p.id); const o = PC.get(p.id), s = capOf(p); if (moving && o && o.p === p && o.hide === hid(p) && !(o.bare && o.sig !== sig(p))) return o;     // 移動中先沿用
  const cv = o ? o.cv : document.createElement('canvas'), w = Math.ceil((p.w + p.m) * s - .01), h = Math.ceil(p.h * s - .01); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); onPage(g, p); const c = { cv, p, s, sig: sig(p), hide: hid(p), bare: !!p.src && !p.bg.full && !p.bg.low }; PC.set(p.id, c); return c;
}
// 頁面左上角一律對齊螢幕像素：字才不會一下清楚一下糊，寫的時候和寫完也才完全重合
const org = (i = cur) => { const [x, y] = i === cur ? [0, 0] : rel(i); return [Math.round((V.x + x * V.s) * dpr), Math.round((V.y + y * V.s) * dpr)]; };
let SH = null; function shadow(g, x, y, w, h) {
  const m = Math.round(34 * dpr), n = m * 2; if (!SH || SH.m !== m) { const c = document.createElement('canvas'); c.width = c.height = n * 2 + 2; const k = c.getContext('2d'); k.shadowColor = '#1a243326'; k.shadowBlur = 22 * dpr; k.shadowOffsetY = 5 * dpr; k.fillStyle = '#fff'; k.fillRect(m, m, n + 2, n + 2); SH = { c, m }; }
  if (w < n || h < n) return; const X = [x - m, x + m, x + w - m], Y = [y - m, y + m, y + h - m], S0 = [0, n, n + 2], D0 = [n, 2, n];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) g.drawImage(SH.c, S0[i], S0[j], D0[i], D0[j], X[i], Y[j], i === 1 ? w - n : n, j === 1 ? h - n : n);
}
const eachSeen = f => pages.forEach((p, i) => { const [x, y] = org(i), w = Math.round((p.w + p.m) * V.s * dpr), h = Math.round(p.h * V.s * dpr); if (y < H * dpr && y + h > 0) f(p, x, y, w, h, i); });
function drawBase() {
  if (bgT) cancelAnimationFrame(bgT); bgT = 0; const g = bx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * dpr, H * dpr); const s = V.s * dpr;
  eachSeen((p, x, y, w, h) => { shadow(g, x, y, w, h); const c = moving || capOf(p) === s ? cache(p) : null;
    if (c && c.s === s) g.drawImage(c.cv, x, y); else if (c) g.drawImage(c.cv, x, y, w, h);
    else { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.setTransform(s, 0, 0, s, x, y); onPage(g, p, true); g.restore(); } });
  if (!moving) wake(softSeen() ? 0 : 60); bars(); drawLive();
}
// 寫完一筆：只把這一筆補上去，不重畫整個畫面
function stamp(it) {
  const p = P(), c = PC.get(p.id), ok = c && cacheOk(p), np = { ...p, items: [...p.items, it] };
  undo.push([pages, cur]); if (undo.length > 200) undo.shift(); redo = []; pages = pages.map((x, i) => i === cur ? np : x);
  if (ok) { paint(c.cv.getContext('2d'), it); c.p = np; }
  if (bgT || moving || (!ok && capOf(p) === V.s * dpr)) drawBase(); else { const g = bx, s = V.s * dpr, [x, y] = org(); g.save(); g.setTransform(s, 0, 0, s, x, y); g.beginPath(); g.rect(0, 0, p.w + p.m, p.h); g.clip(); paint(g, it); g.restore(); drawLive(); }
  dirty(); $('un').disabled = false; $('re').disabled = true;
}
const span = () => { const n = pages.length, t = rel(0)[1] * V.s, h = (rel(n-1)[1] + pages[n-1].h) * V.s - t; return { top: V.y + t, h: h + 24 }; };
let barK = ''; function bars() { const b = $('sb'), d = span(), th = Math.max(64, H * Math.min(1, H / d.h)), k = d.h > H ? (12 - d.top) / (d.h - H) : 0; b.style.display = d.h > H + 2 ? 'block' : 'none'; b.firstChild.style.height = th + 'px'; b.firstChild.style.transform = `translateY(${Math.max(0, Math.min(1, k)) * (H - th)}px)`; const n = pageAt(H/2), kk = `${n+1} / ${pages.length}`; if (kk !== barK) { const big = kk.length > barK.length; barK = kk; $('pg').textContent = kk; $('prev').disabled = !n; $('next').disabled = n === pages.length-1; if (big) fitHead(); } }
function fitHead() { const h = document.querySelector('header'); $('pg').style.minWidth = Math.max(58, String(pages.length).length * 18 + 24) + 'px'; for (let l = 0; l < 4; l++) { h.dataset.l = l; if (h.scrollWidth <= h.clientWidth) break; } }
new ResizeObserver(() => fitHead()).observe(document.querySelector('header'));

let liveT = 0;
function liveSoon() { if (!liveT) liveT = requestAnimationFrame(() => { liveT = 0; drawLive(); }); }
function drawLive() {
  const g = lx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const [ox, oy] = org(); g.setTransform(V.s * dpr, 0, 0, V.s * dpr, ox, oy); g.save();
  if (act && act.item) { const p = P(); g.save(); g.beginPath(); g.rect(0, 0, p.w + p.m, p.h); g.clip(); paint(g, act.item.t === 'ink' ? Ink.finish(act.item, act.raw[act.raw.length-1]) : act.item); g.restore(); } if (act && act.moved) for (const it of act.moved) paint(g, it);
  if (laser.length) {                       // 白色線心＋紅色外圈，停筆後全部一起淡出
    const t = laserUp ? performance.now() - laserUp : 0, a = Math.max(0, Math.min(1, 1 - (t - S.stay * .3) / (S.stay * .7)));
    if (laserUp && a <= 0) laser = []; else { g.lineCap = g.lineJoin = 'round'; g.globalAlpha = a;
      const line = new Path2D(); for (const l of laser) { line.moveTo(...l[0]); if (l.length === 1) line.lineTo(l[0][0] + .01, l[0][1]); for (let i = 1; i < l.length - 1; i++) line.quadraticCurveTo(l[i][0], l[i][1], (l[i][0]+l[i+1][0])/2, (l[i][1]+l[i+1][1])/2); if (l.length > 1) line.lineTo(...l[l.length-1]); }
      const dot = S.las === 'dot' ? 2 : 1; g.strokeStyle = '#ff141430'; g.lineWidth = 15 * dot / V.s; g.stroke(line); g.strokeStyle = '#ff1414'; g.lineWidth = 8 * dot / V.s; g.stroke(line); g.strokeStyle = '#fff'; g.lineWidth = 3 * dot / V.s; g.stroke(line); g.globalAlpha = 1; if (laserUp) liveSoon(); } }
  g.restore(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (act && act.er) { g.beginPath(); g.arc(act.last[0], act.last[1], S.erw / 2, 0, 7); g.fillStyle = '#ffffffb0'; g.fill(); g.strokeStyle = '#5a6470'; g.lineWidth = 1.2; g.stroke(); }
  const list = act && act.moved ? act.moved : sel;
  if (act && act.rect && S.tool === 'sel') { g.strokeStyle = '#2b5bd7'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); act.raw.forEach((q, i) => { const c = scr(...q); i ? g.lineTo(...c) : g.moveTo(...c); }); g.stroke(); g.setLineDash([]); }
  else if (act && act.rect) { const r = act.rect; g.strokeStyle = '#2b5bd7'; g.setLineDash([6, 4]); g.lineWidth = 1.5; g.strokeRect(r[0], r[1], r[2]-r[0], r[3]-r[1]); g.setLineDash([]); }
  if (list.length && S.tool === 'sel') { g.strokeStyle = '#2b5bd7'; g.lineWidth = 1.5; const b = boxes(list), a = scr(b[0], b[1]), c = scr(b[2], b[3]); if (!verts(list)) g.strokeRect(a[0], a[1], c[0]-a[0], c[1]-a[1]); for (const h of handles(list)) { g.beginPath(); g.arc(h.x, h.y, 8, 0, 7); g.fillStyle = '#fff'; g.shadowColor = '#0005'; g.shadowBlur = 6 * dpr; g.shadowOffsetY = 1; g.fill(); g.shadowColor = '#0000'; g.lineWidth = 2; g.stroke(); } }
}
const scr = (x, y) => [x * V.s + V.x, y * V.s + V.y];
const verts = l => l.length === 1 && l[0].t === 'shp' && l[0].k !== 'ell' && l[0].k !== 'axes';
const handles = l => verts(l) ? l[0].pts.map((q, i) => { const s = scr(...q); return { x: s[0], y: s[1], v: i }; })
  : [[0,1],[2,1],[2,3],[0,3]].map(([i, j]) => { const b = boxes(l), s = scr(b[i], b[j]); return { x: s[0], y: s[1], o: [b[2-i], b[4-j]] }; });

// ---- 物件的移動與縮放 ----
const move = (it, dx, dy) => it.pts ? { ...it, path: null, pts: it.pts.map(q => [q[0]+dx, q[1]+dy, q[2]]) } : { ...it, x: it.x+dx, y: it.y+dy };
const scale = (it, o, k) => it.pts ? { ...it, path: null, w: it.t === 'ink' ? it.w * k : it.w, pts: it.pts.map(q => [o[0]+(q[0]-o[0])*k, o[1]+(q[1]-o[1])*k, q[2]*k]) } : { ...it, x: o[0]+(it.x-o[0])*k, y: o[1]+(it.y-o[1])*k, w: it.w*k, h: it.h*k };
const inPoly = (p, v) => { let c = false; for (let i = 0, j = v.length-1; i < v.length; j = i++) if ((v[i][1] > p[1]) !== (v[j][1] > p[1]) && p[0] < (v[j][0]-v[i][0])*(p[1]-v[i][1])/(v[j][1]-v[i][1]) + v[i][0]) c = !c; return c; };
function hit(it, p, r) {
  const b = box(it); if (p[0] < b[0]-r || p[0] > b[2]+r || p[1] < b[1]-r || p[1] > b[3]+r) return false; if (!it.pts) return true;
  if (it.k === 'ell') { const rx = (b[2]-b[0])/2||1, ry = (b[3]-b[1])/2||1, d = Math.hypot((p[0]-(b[0]+b[2])/2)/rx, (p[1]-(b[1]+b[3])/2)/ry); return Math.abs(d-1)*Math.min(rx, ry) < r + it.w/2 || (it.f && d < 1); }
  if (it.k === 'axes') return Ink.segD(p, [b[0], b[1]], [b[0], b[3]]) < r + it.w || Ink.segD(p, [b[0], b[3]], [b[2], b[3]]) < r + it.w;
  if (it.k === 'poly' && it.f && inPoly(p, it.pts)) return true;
  const q = it.pts, n = q.length; if (n === 1) return Ink.D(p, q[0]) < r + it.w; for (let i = 1; i < n + (it.k === 'poly' ? 1 : 0); i++) if (Ink.segD(p, q[i-1], q[i % n]) < r + it.w/2) return true; return false;
}
const snapsOf = () => P().items.flatMap(i => i.t === 'shp' && i.k !== 'ell' && i.k !== 'axes' ? i.pts : []);

// ---- 觸控：一點＝寫字，兩點＝移動縮放 ----
const pts = new Map(); let holdT = 0;
const HOLD = 450, STILL = 7;
const at = e => { const r = live.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
// S Pen 和手指分工。瀏覽器會說每一點是「pen」還是「touch」：教室的紅外線螢幕只有 touch，所以照舊（一點寫、兩點捲）；
// 這台裝置只要出現過 pen，就改成筆寫字、手指捲動縮放、手掌不理。S.spen、S.fw 只記在這台，不會同步到別台
const NIBS = { id: null, in: false, t: -1e9 }, finger = new Set();
const penNear = () => NIBS.id !== null || performance.now() - NIBS.t < (NIBS.in ? 1500 : 250), palm = e => Math.max(e.width || 0, e.height || 0) > 60;
function penMode() { $('row').dataset.pen = S.spen ? 1 : ''; $('row').style.setProperty('--b', Math.max(25, Math.min(S.spen ? 38 : 30, (H - 44) / 9)) + 'px'); }
const undoPan = g => { if (g.mode !== 'zoom' && Math.hypot(...g.sum) < 60) Object.assign(V, g.v); };
function dropFingers() {                     // 筆落下了：先碰到的手掌、手指全部不算，被手掌推動的畫面放回去
  if (!finger.size) return; const g = pinch; if (g) { pinch = null; cancelAnimationFrame(pinchT); if (g.obj) { act = null; hide = null; } undoPan(g); vl = []; moving = false; clearTimeout(moveT); drawBase(); } else if (act) cancel();
  for (const k of finger) pts.delete(k); finger.clear();
}
function startPinch(e) {
  const l = [...pts.values()], a = l[0], b = l[1] || a, m = [(a[0]+b[0])/2, (a[1]+b[1])/2], c = toPage(...m), b0 = l[1] && sel.length && S.tool === 'sel' ? boxes(sel) : null;
  pinch = { h: new Map([...pts].map(([k, q]) => [k, [[e.timeStamp, q]]])), gap: 12, set: '', raw: [0, 0], fx: oneEuro(), fy: oneEuro(), sum: [0, 0], mode: '', d: Ink.D(a, b) || 1, m, v: { ...V }, obj: b0 && c[0] > b0[0] && c[0] < b0[2] && c[1] > b0[1] && c[1] < b0[3] ? sel : null };
  moving = true; clearTimeout(moveT); vl = []; cancelAnimationFrame(pinchT); pinchT = requestAnimationFrame(pinchFrame);
}
let pinchT = 0; live.addEventListener('contextmenu', e => e.preventDefault()); $('row').addEventListener('contextmenu', e => e.preventDefault());
live.addEventListener('pointerleave', e => { if (e.pointerType === 'pen') NIBS.in = false; });
live.addEventListener('pointerdown', e => {
  if (e.button > 0) return; e.preventDefault(); const pen = e.pointerType === 'pen', touch = e.pointerType === 'touch';
  if (pen) { NIBS.t = performance.now(); NIBS.in = true; dropFingers(); NIBS.id = e.pointerId; if (!S.spen) { S.spen = 1; saveS(); tip('有觸控筆：筆用來寫字，手指用來捲動和縮放', 5000); } }
  else if (touch && S.spen && (penNear() || palm(e))) return;                                        // 手掌
  cancelAnimationFrame(gl); closePop(); const p = at(e);
  if (touch) finger.add(e.pointerId);
  if (touch && S.spen && !S.fw) { pts.set(e.pointerId, p); try { live.setPointerCapture(e.pointerId); } catch {} if (pinch && (pinch.mode || pts.size !== 2)) pinch.h.set(e.pointerId, [[e.timeStamp, p]]); else startPinch(e); return; }
  if (act && act.t0 && performance.now() - act.t0 > 250 && act.far > 12 && pts.size === 1) return;   // 已經在寫：忽略袖子或其他手指
  pts.set(e.pointerId, p); try { live.setPointerCapture(e.pointerId); } catch {}
  if (pinch) { pinch.h.set(e.pointerId, [[e.timeStamp, p]]); return; }                               // 紅外線偶爾掉一指再回來：接著捲
  if (pts.size === 2) { cancel(); startPinch(e); return; }
  if (pts.size === 1) begin(p, e);
});
live.addEventListener('pointermove', e => {
  if (e.pointerType === 'pen') { NIBS.t = performance.now(); NIBS.in = true; }
  if (!pts.has(e.pointerId)) return; const p = at(e); pts.set(e.pointerId, p);
  if (pinch) { const h = pinch.h.get(e.pointerId); if (h) { const l = h[h.length-1]; if (e.timeStamp > l[0]) { pinch.gap += (Math.min(50, e.timeStamp - l[0]) - pinch.gap) * .15; h.push([e.timeStamp, p]); if (h.length > 12) h.shift(); } else l[1] = p; } return; }
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const c of evs.length ? evs : [e]) step(at(c), c.timeStamp || e.timeStamp, force(c)); liveSoon();
});
// 濾掉手抖和螢幕雜訊：慢的時候穩，快的時候不拖
const oneEuro = (min = 2.6, beta = .024) => { let x = null, v = 0; return (z, dt) => { if (x === null) { x = z; return z; } const a = c => 1 / (1 + 1 / (6.2832 * c * dt)); v += ((z - x) / dt - v) * a(3); x += (z - x) * a(min + beta * Math.abs(v)); return x; }; };
const when = (h, t) => { let i = h.length - 1; while (i > 0 && h[i-1][0] >= t) i--; if (!i || t >= h[i][0]) return h[t >= h[i][0] ? i : 0][1]; const [a, p] = h[i-1], [b, q] = h[i], k = (t - a) / (b - a); return [p[0] + (q[0]-p[0])*k, p[1] + (q[1]-p[1])*k]; };
function pinchFrame(now) {
  const g = pinch; if (!g) return; pinchT = requestAnimationFrame(pinchFrame); const dt = Math.min(.05, Math.max(.004, (now - (g.t || now - 16)) / 1000)); g.t = now;
  const ids = [...pts.keys()].filter(k => g.h.has(k)); if (!ids.length) return; const T = now - Math.min(24, Math.max(6, g.gap * 1.1)), q = ids.map(k => when(g.h.get(k), T)), two = q.length > 1;
  const m = two ? [(q[0][0]+q[1][0])/2, (q[0][1]+q[1][1])/2] : q[0], d = two ? Ink.D(q[0], q[1]) || 1 : 0, set = ids.join();
  if (g.obj) { if (!two) return; const k = d / g.d, o = toPage(...g.m), n = toPage(...m); act = { moved: g.obj.map(i => move(scale(i, o, k), n[0]-o[0], n[1]-o[1])) }; if (!hide) hide = new Set(g.obj); bg(); return; }
  if (set !== g.set) { g.set = set; g.ref = g.m0 = m; g.d0 = d; g.fs = oneEuro(6, .06); g.q = []; if (g.mode === 'zoom') g.mode = 'xy'; }      // 手指數變了：從這裡重新起算，不跳
  g.raw[0] += m[0] - g.ref[0]; g.raw[1] += m[1] - g.ref[1]; g.ref = m; const [rx, ry] = g.raw;
  if (two) { const e = g.fs(d, dt); g.q.push([now, e, m]); while (g.q.length > 2 && now - g.q[0][0] > 150) g.q.shift();
    const o = g.mode ? g.q[0] : [0, g.d0, g.m0], far = Math.abs(e - o[1]), go = Ink.D(m, o[2]);
    if (g.mode !== 'zoom' && far > (g.mode ? 20 : 14) && far > go * (g.mode ? .9 : .55)) { g.lx = rx - g.sum[0]; g.mode = 'zoom'; g.fd = oneEuro(5, .05); g.last = g.fd(o[1], dt); g.z = { s: V.s, m, t: now }; }
    else if (g.mode === 'zoom' && Math.abs(V.s / g.z.s - 1) < .05 && now - g.z.t > 200 && Ink.D(m, g.z.m) > 70) g.mode = 'xy'; }              // 其實是在捲動：退回捲動
  if (!g.mode && Math.hypot(rx, ry) > 26) g.mode = Math.abs(rx) < Math.abs(ry) * .5 ? 'y' : 'xy';     // 上下捲就鎖住左右
  if (g.mode === 'y' && Math.abs(rx) > 110) { g.mode = 'xy'; g.lx = rx - g.sum[0]; }
  const fy = g.fy(ry, dt), fx = g.mode === 'y' ? g.sum[0] : g.fx(rx - (g.lx || 0), dt), dx = fx - g.sum[0], dy = fy - g.sum[1]; g.sum = [fx, fy];
  if (Math.abs(dx) + Math.abs(dy) < .02 && g.mode !== 'zoom') { vel([fx, fy], now); return; } V.x += dx; V.y += dy;
  if (g.mode === 'zoom' && two) { const e = g.fd(d, dt) - g.last, f = g.last + Math.sign(e) * Math.max(0, Math.abs(e) - 1.2), s = Math.max(.15, Math.min(14, V.s * f / g.last)), r = s / V.s; g.last = f; V.x = m[0] - (m[0]-V.x)*r; V.y = m[1] - (m[1]-V.y)*r; V.s = s; }
  clamp(); vel([fx, fy], now); drawBase();
}
let pinchEnd = -1e9, vl = []; const vel = (m, t) => { vl.push([t, m]); if (vl.length > 14) vl.shift(); }, fling = t => { const o = vl.find(x => t - x[0] < 100), l = vl[vl.length-1]; vl = []; if (o && l && l[0] > o[0]) glide((l[1][0]-o[1][0])/(l[0]-o[0]), (l[1][1]-o[1][1])/(l[0]-o[0])); };
const up = e => { finger.delete(e.pointerId); if (e.pointerId === NIBS.id) { NIBS.id = null; NIBS.t = performance.now(); if ($('row').dataset.pen !== '1') setTimeout(penMode, 0); } if (!pts.delete(e.pointerId)) return; lastUp = performance.now(); if (pinch) { if (pts.size === 0) { const g = pinch, mv = !g.obj; if (act && act.moved) { hide = null; apply(g.obj, act.moved); } pinch = null; pinchEnd = performance.now(); act = null; hide = null; const off = e.type === 'pointercancel'; if (off) undoPan(g); motion(g.mode === 'zoom' ? 50 : 160); settle(); if (mv && !off && g.mode !== 'zoom') fling(e.timeStamp); vl = []; } return; } if (e.type === 'pointercancel') cancel(); else end(at(e), e.timeStamp); };
live.addEventListener('pointerup', up); live.addEventListener('pointercancel', up);
stage.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) zoomAt(at(e), Math.exp(-e.deltaY * .0025)); else { V.x -= e.shiftKey ? e.deltaY : e.deltaX; V.y -= e.shiftKey ? 0 : e.deltaY * (e.deltaMode ? 32 : 1); cancelAnimationFrame(gl); motion(); settle(); } }, { passive: false });
const zoomAt = (m, k) => { const s = Math.max(.15, Math.min(14, V.s * k)), r = s / V.s; V.x = m[0] - (m[0]-V.x)*r; V.y = m[1] - (m[1]-V.y)*r; V.s = s; settle(); };
const apply = (old, now) => { const m = new Map(old.map((o, i) => [o, now[i]])); sel = now; setItems(P().items.map(i => m.get(i) || i)); };
function cancel() { clearTimeout(holdT); live.style.mixBlendMode = ''; if (act && act.las) { laser.pop(); laserUp = performance.now(); } act = null; hide = null; bg(); }

const force = e => e.pointerType === 'pen' && e.pressure > 0 && e.pressure < 1 && e.pressure !== .5 ? e.pressure : null;      // 沒有筆壓的筆一律回報 0.5
function begin(p, e) {
  const keep = S.tool === 'sel' && sel.length && (handles(sel).some(h => Math.hypot(h.x-p[0], h.y-p[1]) < 28) || (b => { const q = toPage(...p); return q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3]; })(boxes(sel)));
  if (!keep && S.tool !== 'hand') { const n = pageAt(p[1]); if (n !== cur) { sel = []; rebase(n); ui(); } }    // 寫在哪一頁就算哪一頁
  const q = toPage(...p), t = e.timeStamp; act = { t0: performance.now(), echo: performance.now() - pinchEnd < 150, p0: p, last: p, lt: t, far: 0, raw: [q], start: q, trail: [[t, p]], pr: force(e) };
  const T = S.tool;
  if (T === 'pen') { const n = S.pens[S.pen]; act.item = { t: 'ink', c: n.c, w: n.w, min: .8 / V.s, tip: S.tip, vary: S.vary, stab: S.stab, pts: [] }; Ink.add(act.item, ...q, 0, act.pr); arm(p); }
  else if (T === 'hl') { act.item = { t: 'hl', c: S.hl.c, w: S.hl.w, o: S.hl.o ?? .45, pts: [q] }; live.style.mixBlendMode = 'multiply'; arm(p); }
  else if (T === 'shp') act.item = { t: 'shp', k: 'line', c: S.shp.c, w: S.shp.w, f: S.fill, pts: [q, q] };
  else if (T === 'las') { act.las = 1; laser.push([q]); laserUp = 0; }
  else if (T === 'er') { act.er = P().items; wipe(q); }
  else if (T === 'hand') act.v = { ...V };
  else if (T === 'sel') {
    const h = sel.length && handles(sel).find(h => Math.hypot(h.x-p[0], h.y-p[1]) < 28);
    if (h) act.h = h; else { const r = 10 / V.s, inside = sel.length && !verts(sel) && (b => q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3])(boxes(sel)), it = inside ? null : [...P().items].reverse().find(i => hit(i, q, r)); if (!inside) sel = it ? (sel.includes(it) ? sel : [it]) : []; if (!sel.length) act.rect = [...p, ...p]; }
    act.from = sel; showSel();
  }
  liveSoon();
}
const penLook = () => ({ c: S.pens[S.pen].c, w: S.pens[S.pen].w, f: S.fill });
function arm(p) { act.anchor = p; act.slow = 0; clearTimeout(holdT); holdT = setTimeout(snap, HOLD); }
function snap() {                            // 停住了：辨識成直線或圖形
  const a = act; if (!a || a.done || a.far < 14) return; if (a.far < 70 && !a.slow) { a.slow = 1; holdT = setTimeout(snap, HOLD); return; }     // 寫小字時的停頓不算
  const endP = toPage(...a.last), r = 14 / V.s;
  let g = Ink.recognise(a.raw, a.start, endP, snapsOf(), r); if (!g) return; if (a.item.t === 'hl' && g.k !== 'line') return;
  a.done = g; a.item = a.item.t === 'hl' ? { ...a.item, path: null, pts: g.pts } : { t: 'shp', k: g.k, ...penLook(), pts: g.pts }; a.snapAt = a.last; drawLive();
}
function step(p, t, pr) {
  const a = act; if (!a) return; const q = toPage(...p), T = S.tool; a.far = Math.max(a.far, Ink.D(p, a.p0)); a.trail.push([t, p]); if (a.trail.length > 60) a.trail.shift();
  if (a.done) { if (a.done.k === 'line' && Ink.D(p, a.snapAt) > 12) { if (!a.free) { a.free = t; a.kept = a.item; } setLine(q); } a.last = p; return; }
  if (T === 'pen') { const dt = Math.max(1, t - a.lt); if (pr != null) a.pr = pr; Ink.add(a.item, ...q, Ink.D(p, a.last) / dt, a.pr); }
  else if (T === 'hl' && S.straight) { a.item.pts = Ink.line(a.start, q, [], 0).pts; a.item.path = null; }
  else if (T === 'hl') { if (Ink.D(q, a.raw[a.raw.length-1]) > 1 / V.s) { a.item.pts.push(q); a.item.path = null; } }
  else if (T === 'shp') a.item = { ...a.item, path: null, ...shapeOf(S.shape, a.start, q, snapsOf(), 14 / V.s) };
  else if (a.las) { const l = laser[laser.length-1]; if (S.las === 'dot') laser = [[q]]; else if (Ink.D(q, l[l.length-1]) > 1 / V.s) l.push(q); }
  else if (a.er) { a.last = p; wipe(q); }
  else if (T === 'hand') { V.x = a.v.x + p[0] - a.p0[0]; V.y = a.v.y + p[1] - a.p0[1]; clamp(); vel(p, t); motion(); bg(); }
  else if (a.rect) { a.rect[2] = p[0]; a.rect[3] = p[1]; }
  else if (T === 'sel' && a.far > 4) { hide = hide || new Set(a.from);
    if (a.h && a.h.v !== undefined) { const it = a.from[0], n = Ink.near(q, snapsOf().filter(v => !it.pts.includes(v)), 14 / V.s) || q; a.moved = [{ ...it, path: null, pts: it.pts.map((v, i) => i === a.h.v ? [n[0], n[1]] : v) }]; }
    else if (a.h) { const o = a.h.o, c = toPage(a.h.x, a.h.y), k = Math.max(.05, ((q[0]-o[0])*(c[0]-o[0]) + (q[1]-o[1])*(c[1]-o[1])) / (Ink.D(c, o)**2 || 1)); a.moved = a.from.map(i => scale(i, o, k)); }
    else a.moved = a.from.map(i => move(i, q[0]-a.start[0], q[1]-a.start[1])); if (a.moved.length) bg(); }
  a.raw.push(q); a.last = p; a.lt = t; if (a.anchor && Ink.D(p, a.anchor) > STILL) arm(p);
}
function drop(old, now) {                   // 拖到別頁就放到那一頁
  const b = boxes(now), n = verts(now) ? cur : pageAt(scr(0, (b[1]+b[3])/2)[1]); if (n === cur) return apply(old, now); const [x, y] = rel(n), c = cur; sel = now.map(i => move(i, -x, -y));
  const np = pages.map((p, i) => i === c ? { ...p, items: p.items.filter(k => !old.includes(k)) } : i === n ? { ...p, items: [...p.items, ...sel] } : p), keep = sel, from = cur; rebase(n); undo.push([pages, from]); redo = []; pages = np; sel = keep; dirty(); ui(); bg(); }
function setLine(q) { const g = Ink.line(act.start, q, snapsOf(), 14 / V.s); act.item = { ...act.item, path: null, pts: g.pts }; }
function wipe(q) {
  const r = S.erw / 2 / V.s, out = []; let ch = false;
  for (const i of P().items) { if (!i.pts || (S.erHl && i.t !== 'hl') || !hit({ ...i, f: 0 }, q, r)) { out.push(i); continue; } ch = true; if (S.er === 'whole' || i.t === 'shp') continue;
    let p = i.pts; if (i.t === 'hl' && p.length === 2) { const n = Math.ceil(Ink.D(p[0], p[1]) / 3); p = Array.from({ length: n + 1 }, (_, k) => [p[0][0] + (p[1][0]-p[0][0])*k/n, p[0][1] + (p[1][1]-p[0][1])*k/n]); }
    let run = []; const push = () => { if (run.length > 1) out.push({ ...i, path: null, pts: run }); run = []; };          // 擦到的地方斷開，其餘留著
    p.forEach((v, k) => { if (Ink.D(v, q) < r + i.w / 2) push(); else { if (run.length && Ink.segD(q, p[k-1], v) < r) push(); run.push(v); } }); push(); }
  if (ch) { pages = pages.map((p, i) => i === cur ? { ...p, items: out } : p); bg(); }
}
function end(p, t) {
  clearTimeout(holdT); const a = act; if (!a) return; const T = S.tool; act = null; hide = null; live.style.mixBlendMode = ''; if (a.echo && a.far < 10) { cancel(); return; }
  if (a.done) { if (a.free && t - a.free < 220) a.item = a.kept; else if (a.free) { const old = [...a.trail].reverse().find(x => t - x[0] >= 80); act = a; setLine(toPage(...(old || a.trail[0])[1])); act = null; } setItems([...P().items, a.item]); }   // 抬筆瞬間的晃動不算
  else if (T === 'pen') stamp(Ink.finish(a.item, a.raw[a.raw.length-1]));
  else if (T === 'hl') stamp(a.item);
  else if (T === 'shp') { if (a.far > 8) setItems([...P().items, a.item]); }
  else if (a.las) laserUp = performance.now();
  else if (a.er) { if (a.er !== P().items) { const now = pages; pages = now.map((x, i) => i === cur ? { ...x, items: a.er } : x); commit(now); } }
  else if (T === 'hand') { settle(); fling(t); }
  else if (T === 'sel') { if (a.moved && a.moved.length) drop(a.from, a.moved); else if (a.rect && a.far > 8) sel = P().items.filter(i => { const b = box(i), l = i.pts && i.k !== 'ell' && i.k !== 'axes' ? i.pts : [[(b[0]+b[2])/2, (b[1]+b[3])/2]]; return l.filter(q => inPoly(q, a.raw)).length >= l.length * .6; }); showSel(); }
  bg();
}

// ---- 工具圖：拿在手上的東西畫成實物，動作用線條 ----
const G = (x, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${x}</svg>`, R45 = x => `<g transform="translate(-1.6 1.6) rotate(42 12 12)" stroke="none">${x}</g>`;
const shine = (x, y, w, h) => `<rect x="${x + w*.16}" y="${y+.8}" width="${w*.17}" height="${h-1.6}" rx=".6" fill="#fff" opacity=".5"/><path d="M${x+w*.72} ${y}h${w*.28}v${h}h-${w*.28}z" fill="#000" opacity=".16"/>`;
const I = {
  pen: c => R45(`<rect x="8.3" y="-5.5" width="7.4" height="10.7" rx="2.6" fill="${c}"${pale(c) ? ' stroke="#8f9aa7" stroke-width=".9"' : ''}/>${shine(8.3, -4.6, 7.4, 9.8)}<rect x="8" y="4.9" width="8" height="1.5" rx=".5" fill="#d9b362"/><path d="M8.8 6.4h6.4l-.7 3.7h-5z" fill="#30353b"/><path d="M9.2 10.1c-1.5 3.2-.6 6.3 2.8 13.1 3.4-6.8 4.3-9.9 2.8-13.1z" fill="url(#nib)" stroke="#8d6a25" stroke-width=".55"/><circle cx="12" cy="14.3" r=".95" fill="#5b4415"/><path d="M12 14.5v7.5" stroke="#5b4415" stroke-width=".7"/>`),
  hl: c => R45(`<rect x="7.4" y="-5" width="9.2" height="14" rx="2.2" fill="#f4f5f6"/><rect x="7.4" y="-5" width="9.2" height="6" rx="2.2" fill="${c}"/>${shine(7.4, -4, 9.2, 13)}<path d="M8.7 9h6.6l-.8 4.6h-5z" fill="#3a4047"/><path d="M9.7 13.6h4.6v3.2l-4.6 3.3z" fill="${c}"/><rect x="7.4" y="-5" width="9.2" height="14" rx="2.2" fill="none" stroke="#0003" stroke-width=".5"/>`),
  er: () => R45(`<path d="M7 9.5h10v8.7a3 3 0 01-3 3h-4a3 3 0 01-3-3z" fill="#f6b7b4"/><path d="M14.2 9.5H17v8.7a3 3 0 01-2.8 3z" fill="#d98e8b"/><rect x="6.5" y="-3.5" width="11" height="14" rx="1.5" fill="#4b79c9"/><path d="M6.5 1h11M6.5 6h11" stroke="#fff" stroke-width="1.5" opacity=".85"/>${shine(6.5, -3.5, 11, 14)}`),
  las: () => R45(`<rect x="8.7" y="-3" width="6.6" height="18" rx="2.2" fill="#3a4047"/>${shine(8.7, -2.6, 6.6, 17)}<rect x="10.3" y="2.5" width="3.4" height="4" rx="1.5" fill="#e5383b"/><path d="M9.6 15h4.8l-.7 2.6h-3.4z" fill="#c4c9ce"/><circle cx="12" cy="20.5" r="3.6" fill="#ff2d2d" opacity=".22"/><circle cx="12" cy="20.5" r="1.7" fill="#ff2d2d"/><circle cx="12" cy="20.5" r=".7" fill="#fff"/>`),
  sel: () => '<path d="M7.2 16.6C3.4 15.7 2.6 11 6.2 9.7 6.1 4.7 13.8 3.3 15.6 7.5c4.6-.6 6.6 6 2.2 8.3-2.7 1.4-7 1.5-10.6.8z" stroke-dasharray="2.5 2.7"/><path d="M8 17c-.6 1.7.6 2.6 1.6 3.6"/>',
  shp: () => `<path d="M8.6 3.7l5.2 8.8H3.4z"/><circle cx="15.6" cy="15.4" r="5.1" fill="${S.shp.c}"/>`,
  hand: () => '<path d="M12 3.5v17M8.8 6.7L12 3.5l3.2 3.2M8.8 17.3l3.2 3.2 3.2-3.2"/>',
  un: () => '<path d="M8 5.5L4.5 9 8 12.5M5 9h9.3a5 5 0 010 10H11"/>', re: () => '<path d="M16 5.5L19.5 9 16 12.5M19 9H9.7a5 5 0 000 10H13"/>',
  grip: () => '<g fill="currentColor" stroke="none">' + [8, 12, 16].map(x => `<circle cx="${x}" cy="10.3" r="1.15"/><circle cx="${x}" cy="14" r="1.15"/>`).join('') + '</g>',
  dup: () => '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.5a1 1 0 00-1-1h-8a2 2 0 00-2 2v8a1 1 0 001 1"/>', del: () => '<path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>',
  pick: () => '<path d="M12 5v14M5 12h14"/>', back: () => '<path d="M14.5 6l-6 6 6 6"/>' };
const svg = (k, c) => G(I[k](c)), T = (id, name) => `<button id="t-${id}" data-t="${id}" data-o="${id}" aria-label="${name}" title="${name}"${id === 'hl' || id === 'er' || id === 'las' ? ' class="obj"' : ''}>${svg(id, S.hl.c)}</button>`;
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><linearGradient id="nib" x1="0" x2="1"><stop stop-color="#fdf0c4"/><stop offset=".45" stop-color="#e9c46a"/><stop offset="1" stop-color="#b98a33"/></linearGradient></svg>');
$('pens').innerHTML = `<button id="grip" aria-label="拖動這一列筆，點一下收起或展開" title="拖動；點一下收起或展開">${svg('grip')}</button>` + S.pens.map((p, i) => `<button class="obj" id="pen${i}" data-p="${i}" aria-label="第 ${i+1} 支鋼筆" title="鋼筆；再點一下換顏色和粗細"></button>`).join('');
const TOOLS = { hl: '螢光筆', er: '橡皮擦', sel: '套索', un: '復原', re: '重做', las: '雷射筆', shp: '圖形', hand: '拖動頁面' };
const ords = () => [...new Set([...(S.ord || []).filter(k => TOOLS[k]), ...Object.keys(TOOLS)])], order = () => { for (const k of ords()) $('bar').append($('bar').querySelector(`[data-o=${k}]`)); };
$('bar').innerHTML = ords().map(k => k === 'un' || k === 're' ? `<button id="${k}" data-o="${k}" aria-label="${TOOLS[k]}" title="${TOOLS[k]}">${svg(k)}</button>` : T(k, TOOLS[k])).join('');
function ui() {
  S.pens.forEach((p, i) => { const b = $('pen'+i), k = p.c; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = svg('pen', k); } b.setAttribute('aria-pressed', S.tool === 'pen' && S.pen === i); b.classList.toggle('cur', S.pen === i); });
  if ($('t-hl').dataset.k !== S.hl.c) { $('t-hl').dataset.k = S.hl.c; $('t-hl').innerHTML = svg('hl', S.hl.c); } if ($('t-shp').dataset.k !== S.shp.c) { $('t-shp').dataset.k = S.shp.c; $('t-shp').innerHTML = svg('shp'); } document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', S.tool === b.dataset.t)); $('un').disabled = !undo.length; $('re').disabled = !redo.length;
  $('marg').setAttribute('aria-pressed', !!P().m); showSel();
}
function setTool(t) { S.tool = t; if (t !== 'sel') sel = []; ui(); drawLive(); }
const PANEL = ['hl', 'er', 'las'];
// 按住往上或往下拖就能換順序；點一下還是選工具
function sortable(bar, done) {
  let d = null, skip = false; const kids = () => [...bar.children].filter(b => b.id !== 'grip');
  bar.addEventListener('pointerdown', e => { skip = false; const b = kids().find(k => { const r = k.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; }); d = b && !e.target.closest('#grip') ? { b, y: e.clientY, on: 0 } : null; });
  bar.addEventListener('pointermove', e => { if (!d || !e.buttons && e.pointerType === 'mouse') return; let dy = e.clientY - d.y; if (!d.on) { if (Math.abs(dy) < 14) return; d.on = 1; closePop(); bar.setPointerCapture(e.pointerId); d.b.classList.add('drag'); }
    for (;;) { const up = dy < 0, o = up ? d.b.previousElementSibling : d.b.nextElementSibling; if (!o || o.id === 'grip') { dy = Math.max(-10, Math.min(10, dy)); break; } const h = o.offsetHeight, m = d.b.offsetHeight; if (Math.abs(dy) < h * .55) break;
      up ? o.before(d.b) : o.after(d.b); const k = up ? -h : h; d.y += k; dy -= k; o.animate([{ transform: `translateY(${up ? -m : m}px)` }, { transform: 'none' }], { duration: 150, easing: 'ease-out' }); }
    d.b.style.transform = `translateY(${dy}px)`; });
  const stop = () => { if (d && d.on) { skip = true; d.b.style.transform = ''; d.b.classList.remove('drag'); done(kids()); } d = null; };
  bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);
  bar.addEventListener('click', e => { if (skip) { e.stopImmediatePropagation(); skip = false; } }, true);
}
sortable($('bar'), k => { S.ord = k.map(b => b.dataset.o); saveS(); });
sortable($('pens'), k => { const c = S.pens[S.pen]; S.pens = k.map(b => S.pens[+b.dataset.p]); S.pen = S.pens.indexOf(c); k.forEach((b, i) => { b.id = 'pen' + i; b.dataset.p = i; b.setAttribute('aria-label', `第 ${i+1} 支鋼筆`); }); saveS(); ui(); });
for (const id of ['pens', 'bar']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.id === 'grip') return; const t = b.dataset.t, p = b.dataset.p;
  if (p) { const same = S.tool === 'pen' && S.pen === +p, open = popFor; S.pen = +p; setTool('pen'); same && !open ? openPop(b, 'pen') : closePop(); }
  else if (t) { const same = S.tool === t, open = popFor; setTool(t); (t === 'shp' && !(same && open)) || (same && !open && PANEL.includes(t)) ? openPop(b, t) : closePop(); }
  else if (b.id === 'un') back(undo, redo); else back(redo, undo); });
function back(a, b) { if (!a.length) return; b.push([pages, cur]); const [np, nc] = a.pop(); sel = []; act = null; rebase(Math.min(cur, np.length-1, pages.length-1)); pages = np; rebase(nc); const y = V.y; if (y > H*.8 || y + P().h*V.s < H*.2) go(nc); dirty(); settle(); ui(); }
{ let g = null; const grip = $('grip'), bar = $('pens');
  grip.addEventListener('pointerdown', e => { grip.setPointerCapture(e.pointerId); g = { x: e.clientX - bar.offsetLeft, y: e.clientY - bar.offsetTop, x0: e.clientX, y0: e.clientY, m: 0 }; closePop(); });
  grip.addEventListener('pointermove', e => { if (!g) return; if (Math.hypot(e.clientX-g.x0, e.clientY-g.y0) > 6) g.m = 1; if (g.m) place(e.clientX-g.x, e.clientY-g.y); });
  grip.addEventListener('pointerup', () => { if (g && !g.m) toggle(); else if (g) { S.at = [bar.offsetLeft / Math.max(1, W - bar.offsetWidth), bar.offsetTop / Math.max(1, H - bar.offsetHeight)]; saveS(); } g = null; }); grip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') toggle(); });
  const toggle = () => { bar.classList.toggle('min'); place(bar.offsetLeft, bar.offsetTop); }; }
function place(x, y) { const b = $('pens'); b.style.right = 'auto'; const X = W - b.offsetWidth, Y = H - b.offsetHeight, near = (v, m) => v < 10 ? 0 : v > m - 10 ? Math.max(0, m) : v; b.style.left = near(x, X) + 'px'; b.style.top = near(y, Y) + 'px'; }     // 靠近邊緣就貼齊

// ---- 設定面板 ----
const INKS = [['#16181b','墨黑'],['#5a6470','石墨'],['#d11a14','朱紅'],['#e8590c','橘'],['#d99a00','芥黃'],['#2f8f46','草綠'],['#0b7a75','青綠'],['#1238e0','寶藍'],['#3f9be0','天藍'],['#6b3fd4','紫'],['#c2318f','桃紅'],['#ffffff','白']];
const GLOW = [['#ffe14d','黃'],['#b9ee5c','萊姆'],['#7fe3f2','水藍'],['#ffb0d0','粉紅'],['#ffc27a','杏橘']];
const SHAPES = [['line','直線'],['dash','虛線'],['arrow','箭頭'],['axes','座標軸'],['tri','三角形'],['rtri','直角三角形'],['rect','方形'],['ell','圓']];
let popFor = null, picking = false; const closePop = () => { $('pop').classList.remove('on'); popFor = null; picking = false; };
const obj = () => popFor && popFor[1] === 'hl' ? S.hl : popFor && popFor[1] === 'shp' ? S.shp : S.pens[S.pen];
const rk = () => popFor && popFor[1] === 'hl' ? 'recentHl' : 'recent';
const colors = (list, c) => { const mine = S[rk()].filter(x => !list.some(y => y[0] === x)), all = [...list.map(x => x[0]), ...mine], own = !all.includes(c) ? [c] : []; return `<div class="cols">${[...list, ...[...mine, ...own].slice(-6).map(x => [x, '自訂'])].map(([x, n]) => `<button class="sw${pale(x) ? ' lt' : ''}" data-c="${x}" style="--c:${x}" aria-label="${n}" title="${n}" aria-pressed="${x === c}"></button>`).join('')}<button class="sw add" data-go="pick" aria-label="調色盤" title="調色盤"></button></div>`; };
const range = (k, min, max, v, cls = '') => `<div class="rg ${cls}"><input type="range" data-s="${k}" min="${min}" max="${max}" step="${max > 20 ? 1 : .05}" value="${v}" style="--c:${obj().c}" aria-label="${{ w: '粗細', erw: '大小', tip: '筆尖收尖', vary: '粗細變化', stab: '筆畫穩定', op: '透明度' }[k]}"></div>`;
const seg = (k, val, list) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${n}</button>`).join('')}</div>`;
const tog = (k, n) => `<label class="tog"><span>${n}</span><input type="checkbox" data-b="${k}" ${S[k] ? 'checked' : ''}><i></i></label>`;
const lab = (n, id = '', v = '') => `<div class="lab"><span>${n}</span><output id="v-${id}">${v}</output></div>`;
const mini = (sh, o, f, w = 44, h = 36) => { const c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const g = c.getContext('2d'); g.scale(3, 3); const m = 7, box = sh === 'ell' || sh === 'rect' ? [[w/2-12, h/2-11], [w/2+12, h/2+11]] : [[m, m], [w-m, h-m]]; const s = shapeOf(sh, sh === 'line' || sh === 'dash' || sh === 'arrow' ? [m, h-m-1] : box[0], sh === 'line' || sh === 'dash' || sh === 'arrow' ? [w-m, m+1] : box[1]); paint(g, { t: 'shp', c: o.c, w: 1.7, f, hs: 5, ...s }); return `<img src="${c.toDataURL()}" width="${w}" height="${h}" alt="">`; };
function openPop(b, t) {
  popFor = [b, t]; const o = obj(), p = $('pop'); let h = '';
  if (picking) h = `<div class="hd"><button class="ic" data-go="back" aria-label="返回">${svg('back')}</button><h2>調色盤</h2><span class="chip" id="hx"></span></div><div id="sv" role="slider" tabindex="0" aria-label="深淺與鮮豔"><i></i></div><div id="hue" role="slider" tabindex="0" aria-label="色相"><i></i></div><button class="pri" data-go="use">使用這個顏色</button>`;
  else if (t === 'pen') h = `<div class="hd"><h2>鋼筆</h2><output id="v-w"></output></div><canvas id="pv" width="1040" height="288"></canvas><div class="nibs">${NIB.map(m => `<button data-w="${m}" aria-label="${m} 公釐" title="${m} 公釐">${G(`<path d="M5 15.5c3-8 6-8 8.5-3.5s5 3 7.5-3.5" stroke="${o.c}" stroke-width="${m * 2.5}"/>`, '0 0 26 24')}</button>`).join('')}</div>${range('w', .5, 7, o.w, 'wedge')}${colors(INKS, o.c)}<details ${S.feel ? 'open' : ''}><summary>手感</summary>${[['tip', '筆尖', '圓', '尖'], ['vary', S.spen ? '輕重粗細' : '快慢粗細', '一致', '明顯'], ['stab', '穩定', '跟手', '平滑']].map(([k, n, a, z]) => `<div class="fl"><span>${n}</span><small>${a}</small>${range(k, 0, 100, S[k])}<small>${z}</small></div>`).join('')}</details>${S.spen ? tog('fw', '手指也能寫字') : ''}`;
  else if (t === 'hl') h = `<div class="hd"><h2>螢光筆</h2></div><canvas id="pv" width="1040" height="220"></canvas>${range('w', 6, 30, o.w, 'wedge')}<div class="fl"><span>透明度</span><small>淡</small>${range('op', 10, 100, Math.round((o.o ?? .45) * 100), 'fade')}<small>濃</small></div>${colors(GLOW, o.c)}${tog('straight', '一律畫成直線')}`;
  else if (t === 'er') h = `<div class="hd"><h2>橡皮擦</h2></div>${seg('er', S.er, [['whole', '整筆擦掉'], ['part', '擦到哪算哪']])}${lab('大小')}${range('erw', 12, 80, S.erw, 'wedge')}${tog('erHl', '只擦螢光筆')}<button class="txt" data-go="clear">${svg('del')}清空這一頁</button>`;
  else if (t === 'las') h = `<div class="hd"><h2>雷射筆</h2></div>${seg('las', S.las, [['line', '線條'], ['dot', '圓點']])}${lab('停筆後消失')}${seg('stay', S.stay, [[800, '0.8 秒'], [2000, '2 秒'], [4000, '4 秒']])}`;
  else h = `<div class="hd"><h2>圖形</h2></div><div class="shs">${SHAPES.map(([k, n]) => `<button data-k="shape" data-v="${k}" aria-pressed="${S.shape === k}" aria-label="${n}" title="${n}">${mini(k, o, 0)}</button>`).join('')}</div>${lab('填滿', '', '手畫停住的圖形也會套用')}<div class="fills">${[[0, '空心'], [.25, '淡色'], ['h', '斜線'], [1, '實心']].map(([f, n]) => `<button data-k="fill" data-v="${f}" aria-pressed="${String(S.fill) === String(f)}">${mini('rect', o, f)}<span>${n}</span></button>`).join('')}</div>${range('w', .5, 7, o.w, 'wedge')}${colors(INKS, o.c)}`;
  p.innerHTML = h; p.classList.toggle('pale', (t === 'pen' || t === 'shp') && !picking && pale(o.c)); p.classList.add('on'); preview(); if (picking) paintPick();
  const st = stage.getBoundingClientRect(), at0 = e => { const r = e.getBoundingClientRect(); return { l: r.left - st.left, r: r.right - st.left, t: r.top - st.top, b: r.bottom - st.top }; }, A = at0(b.parentElement), O = b.parentElement.id === 'bar' ? at0($('pens')) : null, B = at0(b), mid = (B.t + B.b) / 2, pw0 = p.offsetWidth, ph0 = p.offsetHeight, top = Math.max(8, Math.min(H - ph0 - 8, mid - 60));
  let x = A.l - pw0 - 10; if (O && x < O.r && x + pw0 > O.l && top < O.b && top + ph0 > O.t && O.l - pw0 - 10 > 4) x = O.l - pw0 - 10;
  const flip = x < 4 && !O; if (flip) x = A.r + 10; x = Math.max(4, Math.min(W - pw0 - 4, x)); p.classList.toggle('flip', flip); p.style.left = x + 'px'; p.style.top = top + 'px'; p.style.setProperty('--ay', Math.max(24, Math.min(p.offsetHeight - 24, mid - top)) + 'px');
}
$('pop').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !popFor) return; const o = obj(), d = b.dataset;
  if (d.go === 'pick') { picking = true; hsv = toHsv(o.c); } else if (d.go === 'back') picking = false;
  else if (d.go === 'use') { o.c = toHex(hsv); const base = popFor[1] === 'hl' ? GLOW : INKS; const k = rk(); if (!S[k].includes(o.c) && !base.some(x => x[0] === o.c)) S[k] = [...S[k], o.c].slice(-6); picking = false; }
  else if (d.go === 'clear') { if (P().items.length) { setItems([]); tip('清空了，按復原可以救回來'); } closePop(); return; }
  else if (d.c) o.c = d.c; else if (d.w) o.w = d.w * MM; else if (d.k) S[d.k] = isNaN(+d.v) ? d.v : +d.v; else return;
  openPop(...popFor); ui(); });
$('pop').addEventListener('input', e => { const k = e.target.dataset.s, b = e.target.dataset.b; if (b) S[b] = e.target.checked; else if (k === 'w') obj().w = +e.target.value; else if (k === 'op') S.hl.o = e.target.value / 100; else if (k) S[k] = +e.target.value; preview(); });
$('pop').addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') { S.feel = e.target.open; saveS(); const p = $('pop'); p.style.top = Math.max(8, Math.min(H - p.offsetHeight - 8, p.offsetTop)) + 'px'; } }, true);
function preview() {                         // 用真正的筆跡程式畫，看到的就是寫出來的
  saveS(); const c = $('pv'); const dotc = popFor[1] !== 'hl' && pale(obj().c) ? '#66717f' : obj().c; document.querySelectorAll('#pop input[type=range]').forEach(i => { i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min)); i.style.setProperty('--c', dotc); if (i.dataset.s === 'op') { i.style.setProperty('--a', i.value + '%'); i.parentNode.style.setProperty('--c', obj().c); } });
  if (!c) return; const n = obj(), g = c.getContext('2d'); g.setTransform(4, 0, 0, 4, 0, 0); g.clearRect(0, 0, 260, 80);
  if (popFor[1] === 'hl') { g.fillStyle = '#17191c'; g.font = '500 15px "Noto Sans TC","Microsoft JhengHei",sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('講義上的字看得清楚嗎', 130, 28.5); paint(g, { t: 'hl', c: n.c, w: n.w, o: n.o, pts: [[44, 28], [216, 28]] }); return; }
  const st = { w: n.w * 1.5, min: .5, tip: S.tip, vary: S.vary, stab: S.stab, pts: [] }; let x, y; for (let i = 0; i <= 160; i++) { const k = i / 160; x = 30 + k * 200 + Math.sin(k * 12.6) * 9; y = 36 - Math.sin(k * 6.283 + .4) * 17 * (1 - k * .35); Ink.add(st, x, y, 1.1 - 1.1 * Math.cos(k * 18.8)); } g.fillStyle = n.c; g.fill(Ink.outline(Ink.finish(st, [x, y])));
  $('v-w').textContent = (n.w / MM).toFixed(2) + ' 公釐'; document.querySelectorAll('.nibs button').forEach(b => b.setAttribute('aria-pressed', Math.abs(b.dataset.w * MM - n.w) < .04));
}
// 調色盤
let hsv = [0, 1, 1];
const toHex = ([h, s, v]) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
const toHsv = x => { const [r, g, b] = [1, 3, 5].map(i => parseInt(x.slice(i, i+2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); let h = d ? v === r ? (g-b)/d % 6 : v === g ? (b-r)/d + 2 : (r-g)/d + 4 : 0; return [(h*60 + 360) % 360, v ? d/v : 0, v]; };
function paintPick() { const c = toHex(hsv), s = $('sv'), h = $('hue'); s.style.setProperty('--h', `hsl(${hsv[0]} 100% 50%)`); s.firstChild.style.cssText = `left:${hsv[1]*100}%;top:${(1-hsv[2])*100}%;background:${c}`; h.firstChild.style.cssText = `left:${hsv[0]/3.6}%;background:hsl(${hsv[0]} 100% 50%)`; $('hx').style.background = c; }
{ let on = null; const set = e => { const r = on.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX-r.left)/r.width)), y = Math.max(0, Math.min(1, (e.clientY-r.top)/r.height)); if (on.id === 'sv') { hsv[1] = x; hsv[2] = 1-y; } else hsv[0] = Math.min(359.9, x*360); paintPick(); };
  $('pop').addEventListener('pointerdown', e => { on = e.target.closest('#sv,#hue'); if (on) { on.setPointerCapture(e.pointerId); set(e); } }); $('pop').addEventListener('pointermove', e => { if (on) set(e); }); for (const t of ['pointerup', 'pointercancel']) $('pop').addEventListener(t, () => on = null);
  $('pop').addEventListener('keydown', e => { const t = e.target.id, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d || (t !== 'sv' && t !== 'hue')) return; e.preventDefault(); e.stopPropagation(); if (t === 'hue') hsv[0] = (hsv[0] + d[0]*5 + 360) % 360; else { hsv[1] = Math.max(0, Math.min(1, hsv[1] + d[0]*.04)); hsv[2] = Math.max(0, Math.min(1, hsv[2] + d[1]*.04)); } paintPick(); }); }

// ---- 圈選後的小工具列 ----
function showSel() { const d = $('sel'); if (S.tool !== 'sel' || !sel.length || act && act.moved) { d.classList.remove('on'); return; }
  const shp = sel.some(i => i.t === 'shp' && (i.k === 'poly' || i.k === 'ell')), c = S.pens[S.pen], see = pale(c.c) ? { c: '#66717f' } : c; d.innerHTML = (shp ? [[0, '空心'], [.25, '淡色'], ['h', '斜線'], [1, '實心']].map(([f, n]) => `<button data-f="${f}" aria-label="${n}" title="${n}">${mini('rect', see, f, 34, 34)}</button>`).join('') + '<hr>' : '') + (sel.some(i => i.c) ? `<button data-a="col" aria-label="換成目前筆色" title="換成目前筆色"><span class="chip" style="background:${c.c}${pale(c.c) ? ';box-shadow:inset 0 0 0 1.5px #a3adb9' : ''}"></span></button>` : '') + `<button data-a="dup" aria-label="複製" title="複製">${svg('dup')}</button><button data-a="del" aria-label="刪除" title="刪除">${svg('del')}</button>`;
  d.classList.add('on'); const b = boxes(sel), a = scr(b[0], b[1]), z = scr(b[2], b[3]); let y = a[1] - d.offsetHeight - 20; if (y < 4) y = z[1] + 20; d.style.left = Math.max(4, Math.min(W - d.offsetWidth - 4, (a[0]+z[0])/2 - d.offsetWidth/2)) + 'px'; d.style.top = Math.max(4, Math.min(H - d.offsetHeight - 4, y)) + 'px'; }
$('sel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = sel, f = b.dataset.f;
  if (f) apply(s, s.map(i => i.t === 'shp' ? { ...i, f: f === 'h' ? f : +f } : i)); else if (b.dataset.a === 'col') apply(s, s.map(i => i.c ? { ...i, path: null, c: S.pens[S.pen].c } : i));
  else if (b.dataset.a === 'del') { sel = []; setItems(P().items.filter(i => !s.includes(i))); } else { sel = s.map(i => move(i, 16, 16)); setItems([...P().items, ...sel]); } showSel(); });

// ---- 頁面 ----
function fit() { const p = P(); V.s = Math.min((W - 24) / pw(), (H - 24) / p.h); V.x = (W - pw()*V.s)/2; V.y = (H - p.h*V.s)/2; clamp(); bg(); showSel(); }
function wide(cap) { const p = P(), c = (H/2 - V.y) / (p.h * V.s); V.s = (W - 24 - SBW*2) / pw(); if (cap) V.s = Math.min(V.s, (H - 24) / p.h * 1.5); V.y = cap ? 12 : H/2 - c * p.h * V.s; clamp(); bg(); showSel(); }
const go = n => { if (n < 0 || n >= pages.length) return; cancelAnimationFrame(gl); sel = []; rebase(n); V.y = 12; clamp(); ui(); bg(); };
$('prev').onclick = () => { focus(); go(cur-1); }; $('next').onclick = () => { focus(); go(cur+1); }; $('fit').onclick = () => { focus(); fit(); }; $('wide').onclick = () => { focus(); wide(); };
{ let g = null; const b = $('sb'); const to = y => { const th = b.firstChild.offsetHeight, d = span(), k = Math.max(0, Math.min(1, (y - g) / (H - th))); V.y += 12 - k * (d.h - H) - d.top; motion(); settle(); };
  b.addEventListener('pointerdown', e => { cancelAnimationFrame(gl); b.setPointerCapture(e.pointerId); const y = at(e)[1], t = b.firstChild.getBoundingClientRect(), r = y - (t.top - stage.getBoundingClientRect().top); g = r > 0 && r < t.height ? r : t.height/2; to(y); });
  b.addEventListener('pointermove', e => { if (g !== null) to(at(e)[1]); }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => g = null); }
$('addp').onclick = () => { focus(); const p = P(), c0 = cur; commit([...pages.slice(0, cur+1), { id: nid(), w: p.w, h: p.h, m: 0, bg: null, items: [] }, ...pages.slice(cur+1)], cur); go(c0+1); };
$('marg').onclick = () => { focus(); commit(pages.map((p, i) => i === cur ? { ...p, m: p.m ? 0 : Math.round(p.w * .55) } : p)); if (P().m && pw()*V.s > W - 24) wide(); else { clamp(); bg(); } };
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => tip('這裡不能全螢幕'));

// ---- 自動存檔 ----
let note = null, saved = new Map(), saveT = 0, isDirty = false, busy = null, thW = 0; const docs = new Map();
let dirtyAt = 0; function dirty() { if (!isDirty) dirtyAt = Date.now(); isDirty = true; later(); }
// 一筆寫完馬上存；手還在螢幕上就等一下，但最多等 1.5 秒
function later() { clearTimeout(saveT); if (note) saveT = setTimeout(() => pts.size && Date.now() - dirtyAt < 1500 ? later() : flush(), 30); }
const ser = p => ({ id: p.id, w: p.w, h: p.h, m: p.m, src: p.src || null, items: p.items.map(({ path, src, ...o }) => o) });
function thumb(p) { try { const k = 360 / p.w, c = document.createElement('canvas'); c.width = 360; c.height = Math.min(520, Math.round(p.h * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 360, 520); g.scale(k, k); if (p.src) { const v = p.vec && p.vec(); if (!v || !(v.low || v.full)) return null; v.draw(g, 0, 0, p.w, p.h); } p.items.forEach(i => paint(g, i)); return c.toDataURL('image/jpeg', .82); } catch { return null; } }
async function mark(id) { if (!note || note.id !== id) return; if (working() || busy || isDirty) { thW = setTimeout(mark, 1500, id); return; } const t = thumb(pages[0]); if (t && t !== note.thumb) { note.thumb = t; await Store.patch(id, { thumb: t }); } }
async function flush() {
  clearTimeout(saveT); if (busy) await busy; if (!isDirty || !note) return; if (!Store.ok) { state('dead'); return; }
  isDirty = false; const ps = pages, id = note.id, now = new Set(ps.map(p => p.id)), put = ps.filter(p => saved.get(p.id) !== p).map(p => [p.id, ser(p)]), del = [...saved.keys()].filter(k => !now.has(k));
  clearTimeout(thW); thW = setTimeout(mark, 2500, id); note.at = Date.now();
  busy = Store.save(id, { at: note.at, order: ps.map(p => p.id), n: ps.length, cur: pageAt(H / 2) }, put, del).then(() => { if (note && note.id === id) saved = new Map(ps.map(p => [p.id, p])); state('saved'); Cloud.touch(id); }, () => { isDirty = true; state('dead'); tip('剛剛沒存到，這台電腦的空間可能不夠', 6000); }).finally(() => { busy = null; }); await busy;
}
document.addEventListener('visibilitychange', async () => { if (!document.hidden || !note) return; const id = note.id; await flush(); Cloud.now(id); }); addEventListener('pagehide', flush);
function show(n, ps, at = 0) { cancelAnimationFrame(gl); PC.clear(); note = n; saved = new Map(); undo = []; redo = []; sel = []; laser = []; act = null; hide = null; pages = ps; cur = 0; $('nm').textContent = n.name; $('kl').textContent = n.cls || ''; fitHead(); ui(); V.s = 1; wide(1); if (at) go(Math.min(at, ps.length - 1)); }
const docOf = async f => { if (!docs.has(f)) docs.set(f, await openPdf(await Store.getFile(f))); return docs.get(f); };
async function openNote(id) {
  await flush(); const { note: n, pages: raw } = await Store.load(id), ps = []; if (note && note.id !== id) for (const [k, d] of docs) { docs.delete(k); if (!C || C.d !== d) d.destroy(); }
  for (const p of raw) { const items = []; for (const i of p.items) { try { if (i.t === 'img') items.push({ ...i, src: await createImageBitmap(await Store.getFile(i.ref)) }); else if (i.t === 'clip') items.push({ ...i, src: new Vec(await (await docOf(i.ref.f)).getPage(i.ref.n), i.crop) }); else items.push(i); } catch {} }
    const o = { id: p.id, w: p.w, h: p.h, m: p.m, items }; if (p.src) { o.src = p.src; o.pg = await (await docOf(p.src.f)).getPage(p.src.n); lazy(o); } else o.bg = null; ps.push(o); }
  isDirty = false; show(n, ps, n.cur); saved = new Map(ps.map(p => [p.id, p])); state('saved');
}
// 停在首頁時，這份筆記先收好
async function close() { if (!note) return; const id = note.id, n = note; cancelAnimationFrame(gl); if (undo.length) { clearTimeout(thW); const t = thumb(pages[0]); await flush(); if (t) await Store.patch(id, { thumb: t }); } else { await flush(); const c = pageAt(H / 2); if (c !== n.cur) await Store.patch(id, { cur: c }); } closePop(); sel = []; showSel(); Cloud.now(id); }
function lazy(o) { let v = null; o.vec = () => v || { free() {} }; Object.defineProperty(o, 'bg', { enumerable: true, configurable: true, get() { return v || (v = new Vec(o.pg, { x: 0, y: 0, w: o.w, h: o.h })); } }); }

// ---- 圖片：貼上／拖入／選檔，還有直接從 PDF 擷取 ----
const put = it => { sel = [it]; laser = []; S.tool = 'sel'; setItems([...P().items, it]); ui(); };
const center = (w, h) => { focus(); const c = toPage(W/2, H/2); return { x: Math.max(0, Math.min(pw()-w, c[0]-w/2)), y: Math.max(0, Math.min(P().h-h, c[1]-h/2)), w, h }; };
// 圖一律轉成 PNG 或轉正的 JPEG，存進 PDF 才不會歪
async function norm(f) { const u = new Uint8Array(await f.slice(0, 65536).arrayBuffer()), jpg = u[0] === 0xff && u[1] === 0xd8; let turn = false; if (jpg) for (let i = 2; i < u.length - 30 && u[i] === 0xff;) { const l = u[i+2] * 256 + u[i+3]; if (u[i+1] === 0xe1 && u[i+4] === 0x45) { turn = true; break; } i += 2 + l; } if ((jpg && !turn) || f.type === 'image/png') return f;
  const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); return new Promise(r => c.toBlob(r, jpg ? 'image/jpeg' : 'image/png', .93)); }
async function addImage(f0) { if (!note) return; try { const f = await norm(f0), b = await createImageBitmap(f), w = Math.min(b.width / V.s / dpr, pw()*.6), h = w*b.height/b.width; $('pd').close(); const c = center(w, h), ref = note.id + '/' + nid(); if (Store.ok) await Store.file(ref, f); put({ t: 'img', src: b, ref, ...c }); tip('拖四個角縮放，拖中間移動，兩指也可以'); } catch { tip('這個圖片讀不到'); } }
addEventListener('paste', e => { if (Home.on || document.querySelector('dialog[open]:not(#pd)')) return; const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); addImage(f); } });
$('paste').onclick = () => $('pd').showModal(); $('pc').onclick = () => $('pd').close(); $('pf').onclick = () => $('fimg').click();
$('fimg').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) addImage(f); };
stage.addEventListener('dragover', e => e.preventDefault()); stage.addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) addImage(f); });
let C = null;   // 擷取來源：記住上次的檔案和頁碼
$('clip').onclick = () => C ? ($('cd').showModal(), clipPage()) : $('fclip').click(); $('cf').onclick = () => $('fclip').click(); $('cc').onclick = () => $('cd').close();
$('fclip').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { C = { d: await openPdf(f), n: 1, file: f, keys: {} }; if (!$('cd').open) $('cd').showModal(); clipPage(); } catch { tip('這份 PDF 打不開'); } };
async function clipPage() { const p = await C.d.getPage(C.n), v = p.getViewport({ scale: 1 }), w = Math.max(280, $('cw').clientWidth - 24), s = w / v.width; C.p = p; C.s = s; C.r = null; $('co').disabled = true; $('cr').style.display = 'none'; $('cn').textContent = `${C.n} / ${C.d.numPages}`;
  const c = $('ccv'); c.width = v.width*s*dpr; c.height = v.height*s*dpr; $('cb').style.width = w + 'px'; if (C.t) C.t.cancel(); C.t = p.render({ canvasContext: c.getContext('2d'), viewport: p.getViewport({ scale: s*dpr }) }); C.t.promise.catch(() => {}); }
$('cp').onclick = () => { if (C.n > 1) { C.n--; clipPage(); } }; $('cx').onclick = () => { if (C.n < C.d.numPages) { C.n++; clipPage(); } };
{ let a = null; const b = $('cb'), rel = e => { const r = b.getBoundingClientRect(); return [Math.max(0, Math.min(r.width, e.clientX-r.left)), Math.max(0, Math.min(r.height, e.clientY-r.top))]; };
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); a = rel(e); }); b.addEventListener('pointermove', e => { if (!a) return; const q = rel(e), x = Math.min(a[0], q[0]), y = Math.min(a[1], q[1]), w = Math.abs(a[0]-q[0]), h = Math.abs(a[1]-q[1]); $('cr').style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; C.r = w > 12 && h > 12 ? { x: x/C.s, y: y/C.s, w: w/C.s, h: h/C.s } : null; $('co').disabled = !C.r; }); b.addEventListener('pointerup', () => a = null); }
$('co').onclick = async () => { let f = C.keys[note.id]; if (!f) { f = C.keys[note.id] = note.id + '/' + nid(); docs.set(f, C.d); if (Store.ok) await Store.file(f, C.file); }
  const r = C.r, k = Math.min(1.3, pw()*.8/r.w); $('cd').close(); put({ t: 'clip', src: new Vec(C.p, r), crop: r, ref: { f, n: C.n }, ...center(r.w*k, r.h*k) }); tip('拖四個角縮放，放大也不會糊'); };

addEventListener('keydown', e => { if (Home.on || e.target.matches('input') || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? back(redo, undo) : back(undo, redo); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); back(redo, undo); }
  else if (k === 'pagedown' || k === 'arrowright') go(cur+1); else if (k === 'pageup' || k === 'arrowleft') go(cur-1); else if (k === 'arrowdown' || k === 'arrowup') { V.y += k === 'arrowdown' ? -90 : 90; settle(); } else if ((k === 'delete' || k === 'backspace') && sel.length) $('sel').querySelector('[data-a=del]').click(); });
let first = true; const ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const ox = W, oy = H; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [base, live]) { c.width = W*dpr; c.height = H*dpr; } penMode(); closePop(); if (first || Math.abs(ox-W) > 40) { if (first) { first = false; V.s = 1; wide(1); } else { const k = ox ? W/ox : 1; V.s *= k; V.y = H/2 - (oy/2 - V.y)*k; clamp(); bg(); } } else { clamp(); bg(); } if (S.at) place(S.at[0] * (W - $('pens').offsetWidth), S.at[1] * (H - $('pens').offsetHeight)); });
ro.observe(stage); ui();
let subs = []; const state = t => subs.forEach(f => f(t));
return { open: openNote, close, flush, tip, svg, working, thumb, on: f => subs.push(f), rename(n) { if (note && note.id === n.id) { Object.assign(note, n); $('nm').textContent = n.name; $('kl').textContent = n.cls || ''; fitHead(); } }, drop() { note = null; isDirty = false; clearTimeout(saveT); },
  prefs(o) { if (o) { for (const k of KEYS) if (k in o) S[k] = o[k]; S.t = o.t; lastS = JSON.stringify(KEYS.map(x => S[x])); try { localStorage.setItem('note-pens', JSON.stringify(S)); } catch {} order(); ui(); } return { t: S.t || 0, ...Object.fromEntries(KEYS.map(k => [k, S[k]])) }; },
  get note() { return note; }, get pages() { return pages; }, get cur() { return cur; }, V, S, get laser() { return laser.length; }, get sel() { return sel; }, get dirty() { return isDirty; } };
})();
