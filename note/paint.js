// 畫筆跡、螢光筆、圖形、圖片。畫面和存成 PDF 用同一份程式，所以兩邊長得一樣。
// g 是畫布，或 pdfw.js 裡模仿畫布的物件；mkPath 由使用的一方決定要產生哪一種路徑
const pathOf = it => { if (it.path) return it.path; const p = mkPath(), q = it.pts;
  if (it.k === 'ell') p.ellipse((q[0][0]+q[1][0])/2, (q[0][1]+q[1][1])/2, Math.abs(q[1][0]-q[0][0])/2, Math.abs(q[1][1]-q[0][1])/2, 0, 0, 7);
  else if (it.k === 'axes') { const [a, b, c, d] = box(it); p.moveTo(a, b); p.lineTo(a, d); p.lineTo(c, d); }
  else { q.forEach((a, i) => i ? p.lineTo(a[0], a[1]) : p.moveTo(a[0], a[1])); if (it.k === 'poly') p.closePath(); }
  return it.path = p; };
function paint(g, it, crisp) {
  if (it.t === 'ink') { g.fillStyle = it.c; g.fill(it.path || (it.path = Ink.outline(it))); }
  else if (it.t === 'hl') { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = it.o ?? .45; g.strokeStyle = it.c; g.lineWidth = it.w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(pathOf(it)); g.restore(); }
  else if (it.t === 'shp') { const p = pathOf(it); g.save(); g.strokeStyle = g.fillStyle = it.c;
    if (it.f && (it.k === 'poly' || it.k === 'ell')) { if (it.f === 'h') { const [a, b, c, d] = box(it), e = it.hs || 8; g.save(); g.clip(p); g.lineWidth = Math.max(.6, it.w * .55); g.beginPath(); for (let x = a - (d - b); x < c; x += e) { g.moveTo(x, d); g.lineTo(x + d - b, b); } g.stroke(); g.restore(); } else { g.globalAlpha = it.f; g.fill(p); g.globalAlpha = 1; } }
    g.lineWidth = it.w; g.lineCap = 'round'; g.lineJoin = it.k === 'ell' ? 'round' : 'miter'; g.miterLimit = 4; if (it.d) g.setLineDash([it.w * 1.6 + 3.5, it.w * 2 + 3.5]);
    const heads = it.a ? [[it.pts[0], it.pts[1]]] : it.k === 'axes' ? (([a, b, c, d]) => [[[a, d], [a, b]], [[a, d], [c, d]]])(box(it)) : null;
    if (!heads) g.stroke(p); else for (const [a, b] of heads) { const l = Ink.D(a, b) || 1, z = Math.min(l * .6, 5.5 + it.w * 2.6), ux = (b[0]-a[0])/l, uy = (b[1]-a[1])/l, m = [b[0]-ux*z*.8, b[1]-uy*z*.8]; g.beginPath(); g.moveTo(...a); g.lineTo(...m); g.stroke(); g.beginPath(); g.moveTo(...b); g.lineTo(b[0]-ux*z-uy*z*.38, b[1]-uy*z+ux*z*.38); g.lineTo(...m); g.lineTo(b[0]-ux*z+uy*z*.38, b[1]-uy*z-ux*z*.38); g.closePath(); g.fill(); }
    g.restore(); }
  else if (it.t === 'img') { g.imageSmoothingQuality = 'high'; g.drawImage(it.src, it.x, it.y, it.w, it.h); }
  else if (it.t === 'clip') it.src.draw(g, it.x, it.y, it.w, it.h, crisp);
}
const shapeOf = (k, s, q, sn = [], r = 0) => { const x = q[0], y = q[1]; return k === 'line' ? Ink.line(s, q, sn, r) : k === 'dash' ? { ...Ink.line(s, q, sn, r), d: 1 } : k === 'arrow' ? { ...Ink.line(s, q, sn, r), a: 1 } : k === 'ell' || k === 'axes' ? { k, pts: [s, q] } : { k: 'poly', pts: k === 'rect' ? [s, [x, s[1]], q, [s[0], y]] : k === 'rtri' ? [s, [s[0], y], q] : [[(s[0]+x)/2, s[1]], [x, y], [s[0], y]] }; };
const box = it => { if (it.t === 'img' || it.t === 'clip') return [it.x, it.y, it.x + it.w, it.y + it.h]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of it.pts) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
