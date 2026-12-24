// 3D 立體視角：琴頸、琴格、弦、移調夾、琴身和半透明的左手，可以從任何角度看。
// 座標和 hand.js 骨架相同（公釐）：X = −x（往琴頭）、y 從 1 弦往 6 弦、z 朝觀眾，弦在 z = 0。整個場景沒有鏡射，左手永遠是左手。
globalThis.makeScene = M => {
  const SP = 7.7, L = 613.5, W5 = 5 * SP, E0 = -0.62 * SP, E1 = 5.62 * SP, MID = 2.5 * SP, BACK = -25;
  const fret = k => L * (1 - 2 ** (-k / 12));                      // 從移調夾算起第 k 格的琴格，照真的吉他比例
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
 const C = { board: [.085, .08, .1, .35], neck: [.42, .22, .12, .5], top: [1.06, .81, .51, .26], rim: [.8, .58, .34, .3], side: [.27, .15, .1, .9], back: [.27, .14, .085, .9], inner: [.12, .06, .035, .8], bind: [.17, .07, .04, 0], line: [.9, .82, .66, 0], ebony: [.05, .05, .065, .2], head: [.2, .105, .08, .8], cover: [.45, .3, .2, .4], metal: [.86, .84, .78, 0], gold: [.83, .76, .56, 0], bone: [.96, .92, .82, 0], capo: [.36, .17, .11, .3], black: [.08, .08, .09, 0], wound: [.82, .64, .34, 0], plain: [.92, .91, .88, 0], cream: [.97, .9, .75, 0] };
  // 外觀參考 L.Luthier：正面從照片攤平量出來，側音孔看開箱影片。單位公釐，x 從上弦枕量、y 從中線往 6 弦
  const SHAPE = {
    body: [[366, 20], [370, 52], [388, 103], [415, 136], [453, 151], [492, 144], [530, 131], [575, 146], [630, 191], [700, 208], [770, 195], [823, 150], [853, 80], [863, 0], [853, -80], [823, -150], [770, -195], [700, -208], [635, -192], [580, -148], [540, -129], [500, -135], [458, -139], [430, -124], [420, -92], [406, -56], [386, -33], [368, -24]],
    holes: [[[481, 38], [480, 72], [478, 99], [468, 107], [445, 107], [420, 94], [404, 71], [399, 55], [407, 47], [440, 37], [470, 29]], [[492, 30], [492, 60], [493, 94], [500, 95], [514, 80], [525, 58], [527, 40], [520, 26], [508, 21], [497, 23]]],
    bridge: [[[642, 90], [655, 88], [677, 66], [691, 30], [692, 0], [688, -24], [645, -46]], [[688, -29], [645, -51], [646, -90], [655, -88], [675, -62]]]
  };
  const smooth = (p, n = 8, closed = true) => { const o = [], N = p.length, at = i => closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]; for (let i = 0; i < (closed ? N : N - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } if (!closed) o.push(p[N - 1]); return o; };
  const round = (p, r = 3) => p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], to = q => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(r / l, .45); return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k]; }, A = to(a), Z = to(c); return [0, .25, .5, .75, 1].map(t => [0, 1].map(q => (1 - t) ** 2 * A[q] + 2 * t * (1 - t) * b[q] + t * t * Z[q])); });
  const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  // 有洞的多邊形切成三角形（耳切法）
  function tris(pts, holes = []) {
    let P = area(pts) < 0 ? [...pts].reverse() : [...pts]; const c3 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const hit = (a, b, c, d) => c3(a, b, c) * c3(a, b, d) < 0 && c3(c, d, a) * c3(c, d, b) < 0;
    holes.forEach((h, n) => { h = area(h) > 0 ? [...h].reverse() : h; const walls = [P, h, ...holes.slice(n + 1)], c = []; P.forEach((p, i) => h.forEach((q, j) => c.push([Math.hypot(p[0] - q[0], p[1] - q[1]), i, j]))); c.sort((a, b) => a[0] - b[0]);
      const [, i, j] = c.find(([, i, j]) => !walls.some(w => w.some((a, k) => hit(P[i], h[j], a, w[(k + 1) % w.length])))); P = [...P.slice(0, i + 1), ...h.slice(j), ...h.slice(0, j + 1), ...P.slice(i)]; });
    const out = []; let guard = 0;
    while (P.length > 3 && guard < P.length) { let ok = false; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length]; if (c3(a, b, c) <= 1e-9) { if (Math.abs(c3(a, b, c)) <= 1e-9) { P.splice(i, 1); ok = true; break; } continue; } if (P.some(p => p !== a && p !== b && p !== c && c3(a, b, p) > 1e-9 && c3(b, c, p) > 1e-9 && c3(c, a, p) > 1e-9)) continue; out.push([a, b, c]); P.splice(i, 1); ok = true; break; } if (!ok) guard = 1e9; }
    if (P.length === 3) out.push(P); return out;
  }


  // ── 形狀 ──
  function maker() {
    const v = [], quad = (a, b, c, d, n, col) => { for (const [p, m] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { const q = Array.isArray(n[0]) ? n[m] : n; v.push(-p[0], p[1], p[2], -q[0], q[1], q[2], ...col); } };
    return {
      v, quad,
      box(x0, x1, y0, y1, z0, z1, c) { quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c); quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], c); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], c); quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], c); quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], c); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], c); },
      tube(a, b, r, c, n = 10) { const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), w = cross(d, u), at = i => { const t = i / n * 2 * Math.PI; return u.map((q, k) => q * Math.cos(t) + w[k] * Math.sin(t)); }; for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1), o = (e, m) => e.map((s, k) => s + m[k] * r); quad(o(a, p), o(b, p), o(b, q), o(a, q), [p, p, q, q], c); quad(b, b, o(b, p), o(b, q), d, c); quad(a, a, o(a, p), o(a, q), d.map(s => -s), c); } },
      // 中心可見整個輪廓的平板
      slab(pts, z0, z1, cTop, cSide) { const m = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], n = unit([q[1] - p[1], p[0] - q[0], 0]); const o = dot(n, [p[0] - m[0], p[1] - m[1], 0]) < 0 ? n.map(s => -s) : n; quad([...m, z1], [...m, z1], [...p, z1], [...q, z1], [0, 0, 1], cTop); quad([...m, z0], [...m, z0], [...p, z0], [...q, z0], [0, 0, -1], cSide); quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], o, cSide); }); },
      plate(pts, holes, z, c) { for (const [a, b, d] of tris(pts, holes)) quad([...a, z], [...b, z], [...d, z], [...d, z], [0, 0, z > -50 ? 1 : -1], c); },
      wall(pts, z0, z1, c) { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], o = pts[(i + pts.length - 1) % pts.length], w = pts[(i + 2) % pts.length], n = unit([q[1] - o[1], o[0] - q[0], 0]), m = unit([w[1] - p[1], p[0] - w[0], 0]); quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], [n, m, m, n], c); }); },
      band(pts, d0, d1, z, c) { const s = area(pts) > 0 ? 1 : -1, off = d => pts.map((p, i) => { const o = pts[(i + pts.length - 1) % pts.length], q = pts[(i + 1) % pts.length], n = unit([q[1] - o[1], o[0] - q[0], 0]); return [p[0] - n[0] * d * s, p[1] - n[1] * d * s, z]; }), A = off(d0), Z = off(d1); A.forEach((a, i) => { const k = (i + 1) % A.length; quad(a, A[k], Z[k], Z[i], [0, 0, z > -50 ? 1 : -1], c); }); },
      line(pts, w, z, c) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], n = unit([b[1] - a[1], a[0] - b[0], 0]).map(v => v * w / 2), d = unit([b[0] - a[0], b[1] - a[1], 0]).map(v => v * w / 3), p = (e, k, g) => [e[0] + n[0] * k + d[0] * g, e[1] + n[1] * k + d[1] * g, z]; quad(p(a, 1, -1), p(b, 1, 1), p(b, -1, 1), p(a, -1, -1), [0, 0, 1], c); } },
      ball(o, R, c) { const at = (u, v) => [Math.cos(u) * Math.cos(v), Math.sin(u) * Math.cos(v), Math.sin(v)], N = 12; for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const u = i / N * 2 * Math.PI, U = (i + 1) / N * 2 * Math.PI, v = (j / 6 - .5) * Math.PI, V = ((j + 1) / 6 - .5) * Math.PI, n = [at(u, v), at(U, v), at(U, V), at(u, V)], p = n.map(q => q.map((w, k) => o[k] + w * R[k])); quad(...p, n, c); } },
      ring(x, y, z, r0, r1, c) { for (let i = 0; i < 64; i++) { const a = i / 32 * Math.PI, b = (i + 1) / 32 * Math.PI, p = (t, r) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; quad(p(a, r0), p(a, r1), p(b, r1), p(b, r0), [0, 0, 1], c); } }
    };
  }
  const HOLE = L * .76;
  function build(cap) {
    const g = maker(), nut = fret(-cap), joint = fret(14 - cap), T = -8, K = (L - nut) / 650, X = v => nut + v * K, at2 = p => [X(p[0]), MID + p[1]], cutY = x => Math.min(E1, E1 - (x - X(378)) / (X(446) - X(378)) * (E1 - MID - 3));
    // 指板：接近黑色、沒有圓點，末端在低音弦那側斜切
    const fb = [[nut, E0], [X(457.5), E0], [X(457.5), MID + 1], [X(446), MID + 3], [X(378), E1], [nut, E1]]; g.plate(fb, [], -2.5, C.board); g.wall(fb, T, -2.5, C.board);
    const n = 20, back = i => { const t = Math.PI * i / n; return [0, MID - Math.cos(t) * (E1 - E0) / 2, -7.5 + Math.sin(t) * (BACK + 7.5)]; }, bn = i => { const t = Math.PI * i / n; return [0, -Math.cos(t) / 24, -Math.sin(t) / 17.5].map(v => v * 20); };
    for (let i = 0; i < n; i++) { const a = back(i), b = back(i + 1); g.quad([nut - 4, a[1], a[2]], [joint + 12, a[1], a[2]], [joint + 12, b[1], b[2]], [nut - 4, b[1], b[2]], [unit(bn(i)), unit(bn(i)), unit(bn(i + 1)), unit(bn(i + 1))], C.neck); }
    for (let k = 1 - cap; k <= 21 - cap; k++) g.tube([fret(k), E0 + .4, -2.4], [fret(k), Math.min(E1, cutY(fret(k))) - .4, -2.4], 1.15, C.metal, 8);
    // 上弦枕、琴頭、弦鈕
    g.box(nut - 5, nut, E0, E1, -8, .6, C.bone);
    const H = p => [nut - p[0], MID + p[1]], hd = [[3, -24], [14, -25], [40, -28.5], [110, -31], [160, -33], [168, 9], [157, 33], [110, 31], [40, 28.5], [14, 25], [3, 24]].map(H);
    g.plate(hd, [], T, C.head); g.wall(hd, -10.5, T, C.head); g.wall(hd, -22, -10.5, C.neck); for (const t of tris(hd)) g.quad([...t[0], -22], [...t[1], -22], [...t[2], -22], [...t[2], -22], [0, 0, -1], C.neck);
    const cv = [[6, -12], [33, -7], [33, 7], [6, 12]].map(H); g.plate(cv, [], T + 1.4, C.cover); g.wall(cv, T, T + 1.4, C.cover); g.ring(nut - 27, MID, T + 1.6, 0, 1.6, C.black);
    const pegs = [[1, 133], [2, 89], [3, 45], [4, 45], [5, 89], [6, 133]];
    for (const [s, d] of pegs) { const x = nut - d, side = s < 4 ? -1 : 1, y = MID + side * 17.5; g.tube([x, y, T], [x, y, T + 1.6], 5.2, C.gold, 14); g.tube([x, y, T], [x, y, 3.5], 3, C.gold, 12); g.box(x - 7, x + 7, y - 9, y + 9, -28, -22, C.gold); g.tube([x, y, -25], [x, MID + side * 41, -25], 1.9, C.gold, 8); g.ball([x, MID + side * 46, -25], [6.2, 8, 3.6], C.gold); }
    // 琴踵：琴頸接到琴身的地方慢慢變深
    const heel = u => { const x = joint - 46 + 52 * u, z = BACK - 76 * u ** 2.4, w = 24 * (1 - .42 * u); return Array.from({ length: 13 }, (_, i) => { const t = Math.PI * i / 12; return [x, MID - Math.cos(t) * w, -8 + Math.sin(t) ** .7 * (z + 8)]; }); };
    for (let k = 0; k < 14; k++) { const a = heel(k / 14), b = heel((k + 1) / 14); for (let i = 0; i < 12; i++) { const n = unit(cross(sub(b[i], a[i]), sub(a[i + 1], a[i]))); g.quad(a[i], b[i], b[i + 1], a[i + 1], n, C.neck); } }
    // 琴身：高音弦側缺角，面板真的挖兩個洞，看得到裡面
    const Z = -108, out = smooth(SHAPE.body, 8).map(at2), holes = SHAPE.holes.map(h => smooth(h, 4).map(at2)), mid = [X(620), MID];
    g.plate(out, holes, T, C.top); for (const h of holes) g.wall(h, T - 3.2, T, C.rim);
    g.band(out, 0, 2.3, T + .15, C.bind); g.band(out, 2.3, 3.1, T + .15, C.line); g.plate(out, [], Z, C.back); g.band(out, 0, 2.3, Z - .15, C.bind); g.band(out, 2.3, 3, Z - .15, C.line);
    const inn = out.map(p => p.map((v, k) => v + (mid[k] - v) * .012)); g.plate(inn, [], Z + 2, C.inner);
    // 側板與側音孔：在 6 弦側的肩膀，靠面板那邊直、靠背板那邊彎，往腰身收尖
    const dist = [0]; for (let i = 1; i < out.length; i++) dist.push(dist[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    const P0 = 66 * K, P1 = 186 * K, port = d => { const u = (d - P0) / (P1 - P0); if (u <= 0 || u >= 1) return null; const cap = v => Math.sqrt(1 - (1 - Math.min(1, u / v)) ** 2); return [-36 - 17 * (1 - cap(.1)) - 4 * u, -36 - 17 - 24 * cap(.15) * (1 - Math.max(0, (u - .26) / .74) ** 1.6) + 13 * Math.max(0, (u - .26) / .74) ** 1.6]; };
    const skin = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length], m = dist[i] > 60 && dist[i] < 190 ? 24 : 1; for (let k = 0; k < m; k++) skin.push({ p: a.map((v, q) => v + (b[q] - v) * k / m), d: dist[i] + Math.hypot(b[0] - a[0], b[1] - a[1]) * k / m }); }
    skin.forEach((a, i) => { const b = skin[(i + 1) % skin.length], o = skin[(i + skin.length - 23) % skin.length].p, w = skin[(i + 24) % skin.length].p, e = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) < 1 ? unit([w[1] - o[1], o[0] - w[0], 0]) : unit([b.p[1] - a.p[1], a.p[0] - b.p[0], 0]), h = port(a.d), j = port(b.d), side = (z0, z1, y0, y1, c, q = 0) => g.quad([...a.p.map((v, k) => v + (mid[k] - v) * q), z0], [...b.p.map((v, k) => v + (mid[k] - v) * q), y0], [...b.p.map((v, k) => v + (mid[k] - v) * q), y1], [...a.p.map((v, k) => v + (mid[k] - v) * q), z1], e, c);
      side(T - 2.4, T, T - 2.4, T, C.bind); side(Z, Z + 2.4, Z, Z + 2.4, C.bind);
      if (h || j) { const A = h || [j[0], j[0]], B = j || [h[0], h[0]]; for (const [c, q] of [[C.side, 0], [C.inner, .012]]) { side(A[0], T - 2.4, B[0], T - 2.4, c, q); side(Z + 2.4, A[1], Z + 2.4, B[1], c, q); } const I = p => p.map((v, k) => v - e[k] * 3 * Math.sign(area(out))); if (h && j) for (const k of [0, 1]) g.quad([...a.p, A[k]], [...b.p, B[k]], [...I(b.p), B[k]], [...I(a.p), A[k]], [0, 0, k ? 1 : -1], C.line); }
      else { side(Z + 2.4, T - 2.4, Z + 2.4, T - 2.4, C.side); side(Z + 2.4, T - 2.4, Z + 2.4, T - 2.4, C.inner, .012); } });
    // 琴橋：黑色長翼形，高音那端有一條斜縫；淺色下弦枕和弦釘
    for (const b of SHAPE.bridge) { const q = round(b.map(at2), 7); g.plate(q, [], T + 6.5, C.ebony); g.wall(q, T, T + 6.5, C.ebony); }
    g.box(L - 1.6, L + 1.6, MID - 36, MID + 36, T + 6, -.5, C.bone); for (let s = 0; s < 6; s++) { g.ring(L + 17, s * SP, T + 6.7, 0, 2.6, C.black); g.ball([L + 17, s * SP, T + 7], [1.7, 1.7, 1.4], C.bone); }
    // 移調夾：上面一條橡膠桿、背後一條夾臂
    g.tube([-6, E0 - 4, 3.6], [-6, E1 + 4, 3.6], 4.6, C.capo, 14); g.box(-11, -1, E1 + 2, E1 + 8, BACK - 7, 6, C.black); g.box(-11, -1, E0 + 4, E1 + 8, BACK - 9, BACK - 1, C.black); g.tube([-6, E1 + 5, BACK - 5], [-6, E1 + 22, BACK - 5], 3, C.metal, 12);
    const strings = []; for (let s = 1; s <= 6; s++) { const h = maker(), y = (s - 1) * SP, r = [0, .32, .42, .55, .7, .88, 1.08][s] * 1.15, [, d] = pegs[s - 1], c = s > 2 ? C.wound : C.plain; h.tube([nut - 2, y, 0], [L, y, 0], r, c, 8); h.tube([nut - 2, y, 0], [nut - d, MID + (s < 4 ? -1 : 1) * 17.5, -2], r, c, 6); h.tube([L, y, 0], [L + 16, y, T + 7], r, c, 6); strings.push(h.v); }
    return { body: g.v, strings };
  }

  // ── WebGL ──
  const canvas = document.createElement('canvas'); let gl, P1, P2, hand, solid = {};
  // 手機切到別的 App 再回來，3D 可能被系統收走：還給我們時整個重建
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { gl = undefined; solid = {}; });
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, N = M.joints.length, bind = M.joints.map(j => j.slice(0, 3).map(v => v * 1000));
  function program(vs, fs, attrs) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); return { p, u: new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(p, k) }) };
  }
  const buf = (data, type = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  function init() {
    if (gl !== undefined) return gl;
    gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }) || null; if (!gl) return null;
    P1 = program(`attribute vec3 pos,nor;attribute vec4 col;uniform mat4 VP;varying vec3 n,p;varying vec4 c;void main(){n=nor;p=pos;c=col;gl_Position=VP*vec4(pos,1.);}`,
      `precision highp float;varying vec3 n,p;varying vec4 c;uniform vec3 eye,lamp;uniform vec3 tip[5];uniform float glow;
      float h(float x){return fract(sin(x*12.9898)*43758.5453);}float ns(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){vec3 m=normalize(n),v=normalize(eye-p);if(dot(m,v)<0.)m=-m;vec3 l=normalize(lamp);float d=max(0.,dot(m,l)),f=max(0.,dot(m,v));
      float g=ns(p.y*1.1+ns(p.x*.02)*4.)*.6+ns(p.y*3.7+p.x*.015+p.z)*.4;vec3 b=c.rgb*mix(1.,.78+.4*g,c.a);
      b*=.48+.46*d+.2*f;b+=vec3(.5)*pow(max(0.,dot(reflect(-l,m),v)),38.)*(c.a>.0?.22:.7);
      if(p.z<0.&&p.z>-3.)for(int i=0;i<5;i++){vec2 q=p.xy-tip[i].xy;b*=1.-.5*exp(-dot(q,q)/70.)*exp(-max(0.,tip[i].z)/9.);}
      b=mix(b,vec3(1.,.84,.45)*1.05,glow);gl_FragColor=vec4(b,1.);}`, ['pos', 'nor', 'col']);
    P2 = program(`attribute vec3 pos,nor;attribute vec4 jnt,wgt;uniform vec4 B[${N * 3}];uniform mat4 VP;uniform float size;varying vec3 n,p;
      vec3 go(float j,vec4 v){int i=int(j+.5)*3;return vec3(dot(B[i],v),dot(B[i+1],v),dot(B[i+2],v));}
      void main(){vec4 v=vec4(pos*size,1.),m=vec4(nor,0.);vec4 w=wgt/dot(wgt,vec4(1.));p=go(jnt.x,v)*w.x+go(jnt.y,v)*w.y+go(jnt.z,v)*w.z+go(jnt.w,v)*w.w;n=go(jnt.x,m)*w.x+go(jnt.y,m)*w.y+go(jnt.z,m)*w.z+go(jnt.w,m)*w.w;gl_Position=VP*vec4(p,1.);}`,
      `precision highp float;varying vec3 n,p;uniform vec3 eye,lamp,wrist;
      void main(){vec3 m=normalize(n),v=normalize(eye-p);float e=clamp(dot(m,v),0.,1.),d=dot(m,normalize(lamp))*.5+.5;vec3 c=mix(vec3(.92,.98,1.),mix(vec3(.4,.6,.74),vec3(.66,.86,.96),d),smoothstep(0.,.75,e));c+=vec3(.3)*pow(max(0.,dot(reflect(-normalize(lamp),m),v)),24.);
      float a=mix(.95,.5,smoothstep(.1,.85,e));gl_FragColor=vec4(min(c,1.)*a,a);}`, ['pos', 'nor', 'jnt', 'wgt']);
    const f = (T, k) => buf(Float32Array.from(new T(bytes(M[k])))), ix = new Uint16Array(bytes(M.idx));
    hand = { b: [[f(Int16Array, 'pos'), 3], [f(Int8Array, 'nor'), 3], [f(Uint8Array, 'jnt'), 4], [f(Uint8Array, 'wgt'), 4]], ix: buf(ix, gl.ELEMENT_ARRAY_BUFFER), n: ix.length };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return gl;
  }
  // 相機：繞著 at 轉。az 左右、el 上下（度），roll 為真時畫面轉半圈（自己低頭看）
  function camera(c, w, h) {
    const a = c.az * Math.PI / 180, e = c.el * Math.PI / 180, f = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], k = c.roll ? -1 : 1;
    const right = [Math.cos(a), 0, -Math.sin(a)].map(v => v * k), up = cross(f, right), at = [-c.at[0], c.at[1], c.at[2]], eye = at.map((v, i) => v + f[i] * c.dist), t = 1 / Math.tan(16 * Math.PI / 180), n = 20, z = 4000, q = (n + z) / (n - z), r = 2 * n * z / (n - z), as = w / h;
    const R = [right, up, f], V = R.map(b => [...b, -dot(b, eye)]), VP = [V[0].map(v => v * t / as), V[1].map(v => v * t), V[2].map((v, i) => v * q + (i === 3 ? r : 0)), V[2].map(v => -v)];
    return { eye, VP, lamp: right.map((v, i) => -v * .35 + up[i] * .75 + f[i] * .7), project: p => { const v = [-p[0], p[1], p[2], 1], o = VP.map(b => b.reduce((s, x, i) => s + x * v[i], 0)); return { x: (o[0] / o[3] * .5 + .5) * w, y: (.5 - o[1] / o[3] * .5) * h, s: h * t / 2 / o[3] }; } };
  }
  function render(cam, w, h, cap, bones, tips, glow) {
    if (!init()) return null; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    solid[cap] ||= (s => ({ body: [buf(new Float32Array(s.body)), s.body.length / 10], str: s.strings.map(v => [buf(new Float32Array(v)), v.length / 10]) }))(build(cap));
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const mat = new Float32Array(16); cam.VP.forEach((r, i) => r.forEach((v, j) => { mat[j * 4 + i] = v; }));
    gl.useProgram(P1.p); gl.uniformMatrix4fv(P1.u.VP, false, mat); gl.uniform3fv(P1.u.eye, cam.eye); gl.uniform3fv(P1.u.lamp, cam.lamp); gl.uniform3fv(P1.u['tip[0]'], (tips || Array(5).fill([0, 0, 99])).flatMap(t => [-t[0], t[1], t[2]])); gl.disableVertexAttribArray(3);
    const solidDraw = ([b, n], g) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3, 0], [3, 12], [4, 24]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 40, o); }); gl.uniform1f(P1.u.glow, g); gl.drawArrays(gl.TRIANGLES, 0, n); };
    solidDraw(solid[cap].body, 0); solid[cap].str.forEach((s, i) => solidDraw(s, glow[i + 1] || 0));
    if (bones) {
      const B = new Float32Array(N * 12); bones.forEach(({ R, p }, i) => { for (let r = 0; r < 3; r++) B.set([R[0][r], R[1][r], R[2][r], p[r] - (R[0][r] * bind[i][0] + R[1][r] * bind[i][1] + R[2][r] * bind[i][2])], i * 12 + r * 4); });
      gl.useProgram(P2.p); gl.uniformMatrix4fv(P2.u.VP, false, mat); gl.uniform3fv(P2.u.eye, cam.eye); gl.uniform3fv(P2.u.lamp, cam.lamp); gl.uniform4fv(P2.u['B[0]'], B); gl.uniform1f(P2.u.size, M.scale * 1000);
      hand.b.forEach(([b, s], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, hand.ix);
      gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, hand.n, gl.UNSIGNED_SHORT, 0); gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.drawElements(gl.TRIANGLES, hand.n, gl.UNSIGNED_SHORT, 0);
    }
    return canvas;
  }
  return { SHAPE, smooth, SP, W5, E0, E1, MID, BACK, HOLE, fret, camera, render, ready: () => !!init() };
};
