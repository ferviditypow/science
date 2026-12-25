// 筆跡與圖形辨識：純函式，不碰畫面。座標單位是頁面的點（A4 = 595×842）。
var mkPath = () => new Path2D();
const Ink = (() => {
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const segD = (p, a, b) => { const l = (b[0]-a[0])**2 + (b[1]-a[1])**2; const t = l ? Math.max(0, Math.min(1, ((p[0]-a[0])*(b[0]-a[0]) + (p[1]-a[1])*(b[1]-a[1])) / l)) : 0; return D(p, [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])]); };

  // 書寫中逐點加入：先去抖，再算粗細。有筆壓（S Pen，pr 是 0～1）就看輕重；沒有（教室螢幕、滑鼠）就看速度，v 的單位是螢幕 px/ms
  function add(st, x, y, v, pr) {
    const p = st.pts, l = p[p.length - 1], vy = (st.vary ?? 50) / 50, hard = pr == null ? 0 : st.w * Math.max(.3, 1 + vy * (1.1 * Math.sqrt(pr) - .65));   // 粗細變化：0～100
    if (!l) { p.push([x, y, hard || st.w]); return; }
    const f = 1 / (1 + (st.stab ?? 30) * .0204);
    const nx = l[0] + (x - l[0]) * f, ny = l[1] + (y - l[1]) * f;
    if (Math.hypot(nx - l[0], ny - l[1]) < st.min) return;
    const goal = hard || st.w * (1 + .14 * vy - .42 * vy * Math.min(1, v / 2.2));
    p.push([nx, ny, l[2] + (goal - l[2]) * (hard ? .35 : .22)]);
  }
  // 補到真正的落點，頭尾自然變細。回傳新的一筆，不動原本的點：書寫中每一格都用它畫，所以提筆那一刻不會再變樣
  function finish(st, q) {
    const p = st.pts.map(a => [...a]), l = p[p.length - 1];
    if (D(l, q) > st.min * .5) p.push([q[0], q[1], l[2]]);
    const n = Math.min(5, p.length >> 2), tp = (st.tip ?? 50) / 100, a = 1 - tp, b = 1 - tp * .56;   // 收尖：0＝圓頭，100＝很尖
    for (let i = 0; i < n; i++) { p[p.length - 1 - i][2] *= a + (1 - a) * i / n; p[i][2] *= b + (1 - b) * i / n; }
    return { ...st, path: null, pts: p };
  }
  // 變寬度筆畫 → 一個填滿的外框
  function outline(st) {
    const p = st.pts, n = p.length, P = mkPath();
    const dot = q => { P.moveTo(q[0] + q[2]/2, q[1]); P.arc(q[0], q[1], q[2]/2, 0, 2*Math.PI, true); };
    dot(n === 1 ? [p[0][0], p[0][1], st.w * 1.25] : p[0]); if (n === 1) return P;
    dot(p[n-1]);
    // 急轉彎處切成兩段，轉角才會飽滿又不會鼓一顆
    let from = 0; for (let i = 1; i < n; i++) { let cut = i === n-1; if (!cut) { const u = [p[i][0]-p[i-1][0], p[i][1]-p[i-1][1]], w = [p[i+1][0]-p[i][0], p[i+1][1]-p[i][1]]; if (u[0]*w[0]+u[1]*w[1] < .5*Math.hypot(...u)*Math.hypot(...w)) { cut = true; dot(p[i]); } } if (cut) { piece(P, p.slice(from, i+1)); from = i; } }
    return P;
  }
  function piece(P, p) {
    const n = p.length, L = [], R = [];
    for (let i = 0; i < n; i++) { const a = p[Math.max(0, i-1)], b = p[Math.min(n-1, i+1)], c = p[i], dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx, dy) || 1, h = c[2]/2;
      L.push([c[0] - dy/d*h, c[1] + dx/d*h]); R.push([c[0] + dy/d*h, c[1] - dx/d*h]); }
    const side = A => { for (let i = 1; i < A.length-1; i++) P.quadraticCurveTo(A[i][0], A[i][1], (A[i][0]+A[i+1][0])/2, (A[i][1]+A[i+1][1])/2); P.lineTo(...A[A.length-1]); };
    P.moveTo(...L[0]); side(L); R.reverse(); P.lineTo(...R[0]); side(R); P.closePath();
  }
  function rdp(p, e) { if (p.length < 3) return p; let m = 0, k = 0; for (let i = 1; i < p.length-1; i++) { const d = segD(p[i], p[0], p[p.length-1]); if (d > m) { m = d; k = i; } }
    return m > e ? rdp(p.slice(0, k+1), e).slice(0, -1).concat(rdp(p.slice(k), e)) : [p[0], p[p.length-1]]; }

  // 接近水平／垂直就擺正。起點不動，長度也不變。
  function level(a, b, deg = 4) { const dx = b[0]-a[0], dy = b[1]-a[1], t = Math.tan(deg*Math.PI/180);
    if (Math.abs(dy) < Math.abs(dx)*t) return [b[0], a[1]]; if (Math.abs(dx) < Math.abs(dy)*t) return [a[0], b[1]]; return b; }
  const near = (q, list, r) => { let best = null, m = r; for (const v of list) { const d = D(q, v); if (d < m) { m = d; best = v; } } return best; };

  // 停住時辨識。raw = 原始座標，start = 落筆點，end = 停筆點，snaps = 其他線的端點，r = 吸附距離
  function recognise(raw, start, end, snaps, r) {
    const n = raw.length; if (n < 2) return null;
    let len = 0; for (let i = 1; i < n; i++) len += D(raw[i-1], raw[i]);
    const chord = D(start, end); if (len < r) return null;
    let dev = 0; for (const q of raw) dev = Math.max(dev, segD(q, start, end));
    if (chord > .85*len || dev < chord*.07) return line(start, end, snaps, r);
    if (chord > .25*len) return null;                       // 沒有封閉，也不像直線：保留手寫
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for (const q of raw) { x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]); }
    const cx=(x0+x1)/2, cy=(y0+y1)/2, rx=(x1-x0)/2, ry=(y1-y0)/2, diag=Math.hypot(rx,ry)*2;
    let err=0; for (const q of raw) err += Math.abs(Math.hypot((q[0]-cx)/(rx||1),(q[1]-cy)/(ry||1))-1); err/=n;
    let k=0,m=0; raw.forEach((q,i)=>{const d=D(q,raw[0]); if(d>m){m=d;k=i;}});
    let v = rdp(raw.slice(0,k+1), diag*.07).slice(0,-1).concat(rdp(raw.slice(k), diag*.07));
    if (D(v[0], v[v.length-1]) < diag*.2) v.pop();
    for (let ch=true; ch && v.length>3;) { ch=false; for (let i=0;i<v.length;i++) { const a=v[(i+v.length-1)%v.length], b=v[i], c=v[(i+1)%v.length];
      const co=((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/(D(a,b)*D(b,c)||1); if (co < -.88 || D(a,b) < diag*.09) { v.splice(i,1); ch=true; break; } } }
    if (err < .075 && v.length > 3) { const c = Math.abs(rx-ry) < .12*Math.max(rx,ry) ? (rx+ry)/2 : 0; return { k:'ell', pts:[[cx-(c||rx),cy-(c||ry)],[cx+(c||rx),cy+(c||ry)]] }; }
    if (v.length < 3 || v.length > 6) return null;
    v = v.map(q => [q[0], q[1]]);
    for (let i=0;i<v.length;i++) { const a=v[i], b=v[(i+1)%v.length], dx=Math.abs(a[0]-b[0]), dy=Math.abs(a[1]-b[1]);
      if (dy < dx*.12) a[1]=b[1]=(a[1]+b[1])/2; else if (dx < dy*.12) a[0]=b[0]=(a[0]+b[0])/2; }
    return { k:'poly', pts:v };
  }
  function line(start, end, snaps, r) { const a = near(start, snaps, r) || start, s = near(end, snaps, r); return { k:'line', pts:[a.slice(0,2), (s || level(a, end)).slice(0,2)] }; }
  return { D, segD, add, finish, outline, recognise, line, near };
})();
if (typeof module !== 'undefined') module.exports = Ink;
