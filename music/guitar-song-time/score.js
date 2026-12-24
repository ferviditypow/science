// 六線譜的畫法：網頁全譜、單一小節、動畫裡捲動的譜、列印版都用這一套。
// 先算出一串圖形，再畫成 SVG 或畫到 canvas。sp 是兩條弦的距離，所有尺寸都跟著它。
{
  const NUM = '"Comic Sans MS","Comic Neue","Noto Sans TC",cursive', SER = '"Times New Roman",Times,serif', TC = '"Noto Sans TC","Microsoft JhengHei",sans-serif';
  const PHANTOM = { 23: [8, 14], 24: [8] };          // 延續音：有符桿、沒有新的音
  const DOUBLE = new Set([1, 9, 14, 24, 32, 40]), NAMES = {}; for (const [b, n] of SONG.sections) NAMES[b] ||= n.replace(/ \d$/, '');
  const cache = {}, evOf = b => cache[b] ||= Guitar.parseBar(b);
  const slotsOf = b => b === 1 ? [0, 4, 8, 12, 14] : [...new Set([...evOf(b).map(e => e.slot), ...(PHANTOM[b] || [])])].sort((x, y) => x - y);
  const QR = [['M', -.28, -1.5], ['L', .38, -.62], ['C', .1, -.3, .05, -.05, .45, .55], ['C', 0, .35, -.35, .55, .08, 1.15], ['C', -.55, .75, -.5, .15, .05, .2], ['L', -.42, -.38], ['C', -.05, -.75, 0, -1.05, -.28, -1.5]];

  // 一小節的圖形。X(slot) 給水平位置，x0、x1 是左右小節線，y1 是 1 弦的高度
  function bar(b, sp, X, x0, x1, y1, o = {}) {
    const P = [], ev = evOf(b), y = s => y1 + (s - 1) * sp, half = n => String(n).length > 1 ? .82 * sp : .5 * sp;
    const L = (a, c, d, e, w, k = 'ink') => P.push({ k, d: [['M', a, c], ['L', d, e]], w: w * sp });
    const T = (x, yy, s, z, f = TC, a = 'middle', k = 'ink', st = '') => P.push({ k, t: s, x, y: yy, z: z * sp, f, a, st });
    const gaps = [[], [], [], [], [], [], []];
    for (const e of ev) { for (const n of e.notes) gaps[n.s].push([X(e.slot) - half(n.f), X(e.slot) + half(n.f)]); for (const s of e.x) gaps[s].push([X(e.slot) - .5 * sp, X(e.slot) + .5 * sp]); }
    for (let s = 1; s <= 6; s++) { let a = x0; for (const [l, r] of gaps[s]) { if (l > a) L(a, y(s), l, y(s), .045, 'line'); a = r; } L(a, y(s), x1, y(s), .045, 'line'); }
    // 小節線
    const V = (x, w) => L(x, y(1) - .02 * sp, x, y(6) + .02 * sp, w);
    const dots = x => { for (const s of [2.5, 4.5]) P.push({ k: 'ink', c: [x, y(s), .13 * sp] }); };
    if (o.first) V(x0, .08);
    if (b === 6) { V(x0 + .16 * sp, .4); V(x0 + .55 * sp, .08); dots(x0 + .85 * sp); }
    if (b === 23) { V(x1 - .18 * sp, .4); V(x1 - .55 * sp, .08); dots(x1 - .85 * sp); }
    else if (b === 45) { V(x1 - .18 * sp, .4); V(x1 - .6 * sp, .1); }
    else { V(x1, .13); if (DOUBLE.has(b)) V(x1 - .35 * sp, .13); }
    T(x0 + (o.num ?? 0) * sp, y(1) - .5 * sp, b, .85, SER, o.first ? 'start' : 'middle');
    if (o.names !== false && NAMES[b]) T(X(slotsOf(b)[0]) - .4 * sp, y(1) - 2.3 * sp, NAMES[b], 1.2, TC, 'start');
    if (b === 1) T(x0 + .2 * sp, y(1) - 1.5 * sp, 'Capo fret 1', 1, NUM, 'start');
    if (b === 32) T(X(9), y(1) - 1.6 * sp, 'Capo 1 to 2', 1, 'Arial,sans-serif', 'start');
    if (SONG.unsure[b]) T(X(8), y(1) - 1.6 * sp, '？這拍節奏為推測', .85, TC, 'middle', 'acc');
    if (b === 23 || b === 24) { const v = y(1) - 2.7 * sp; L(x0 + .5 * sp, v, x1 - .7 * sp, v, .1); L(x0 + .5 * sp, v, x0 + .5 * sp, v + 1.1 * sp, .1); if (b === 23) L(x1 - .7 * sp, v, x1 - .7 * sp, v + 1.1 * sp, .1); T(x0 + .85 * sp, v + 1.05 * sp, b === 23 ? '1.' : '2.', 1.05, SER, 'start'); }
    if (b === 1) for (const s of [0, 4, 8]) P.push({ k: 'ink', fill: 1, d: QR.map(q => [q[0], ...q.slice(1).map((v, i) => i % 2 ? y(3.4) + v * sp : X(s) + v * sp)]) });
    // 音、記號、符桿
    const bot = y(6) + 2.45 * sp;
    for (const e of ev) {
      const x = X(e.slot), all = [...e.notes.map(n => n.s), ...e.x].sort((a, c) => a - c);
      if (o.hot === e.slot) for (const n of e.notes) P.push({ k: n.lf ? 'f' + n.lf : 'hot', c: [x, y(n.s), .62 * sp] });
      for (const n of e.notes) T(x, y(n.s) + .43 * sp, n.f, 1.2, NUM, 'middle', o.hot === e.slot ? 'dark' : n.mark ? 'acc' : 'ink', 'bold');
      for (const s of e.x) { const q = .33 * sp; L(x - q, y(s) - q, x + q, y(s) + q, .17); L(x - q, y(s) + q, x + q, y(s) - q, .17); }
      if (b !== 45) all.forEach((s, i) => { const to = i + 1 < all.length ? y(all[i + 1]) - .52 * sp : bot, a = y(s) + .56 * sp; if (to - a > .1 * sp) L(x, a, x, to, .11); });
      for (const n of e.notes) {
        if (n.tech === '/') L(x - 1.3 * sp, y(n.s) + .36 * sp, x - .56 * sp, y(n.s) - .36 * sp, .12);
        if (n.tech === '\\') L(x - 1.3 * sp, y(n.s) - .36 * sp, x - .56 * sp, y(n.s) + .36 * sp, .12);
        if (!'hps'.includes(n.tech) || !n.tech) continue;
        const p = X(ev[ev.indexOf(e) - 1].slot);
        if (n.tech === 's') {
          L(p + .46 * sp, y(n.s) + .3 * sp, x - .46 * sp, y(n.s) - .3 * sp, .11); arc(p + .1 * sp, x - .1 * sp, y(n.s) + .62 * sp, .62);
          T((p + x) / 2, y(1) - .75 * sp, 'sl.', .95, SER, 'middle', 'ink', 'italic');
        } else { const yy = y(n.s) - .56 * sp; arc(p, x, yy, -.7); T((p + x) / 2, Math.min(yy - .78 * sp, y(1) - .85 * sp), n.tech === 'h' ? 'H' : 'P', .85, SER); }
      }
      if (e.tie) for (const n of e.notes.slice(0, 1)) arc(x + .35 * sp, x + 1.15 * sp, y(n.s) - .55 * sp, -.4);
      if (e.strum || e.arp) {
        const a = y(Math.min(...all)) - .7 * sp, z = y(Math.max(...all)) + .5 * sp, q = x - .95 * sp;
        if (e.arp) { const d = [['M', q, z]]; let v = z, k = 1; while (v > a + .8 * sp) { d.push(['C', q + k * .3 * sp, v - .15 * sp, q + k * .3 * sp, v - .4 * sp, q, v - .55 * sp]); v -= .55 * sp; k = -k; } P.push({ k: 'ink', d, w: .14 * sp }); } else L(q, z, q, a, .11);
        P.push({ k: 'ink', fill: 1, d: [['M', q, a - .25 * sp], ['L', q - .26 * sp, a + .6 * sp], ['L', q + .26 * sp, a + .6 * sp], ['L', q, a - .25 * sp]] });
      }
      if (e.golpe) for (let i = 0; i < 3; i++) { const g = Math.PI * i / 3 + Math.PI / 2, r = .42 * sp, yy = bot + (o.beats === false ? .95 : 2.05) * sp; L(x - Math.cos(g) * r, yy - Math.sin(g) * r, x + Math.cos(g) * r, yy + Math.sin(g) * r, .11, 'acc'); }
    }
    function arc(a, c, yy, h) { const m = (c - a) * .25; P.push({ k: 'ink', fill: 1, d: [['M', a, yy], ['C', a + m, yy + h * sp, c - m, yy + h * sp, c, yy], ['C', c - m, yy + (h - Math.sign(h) * .13) * sp, a + m, yy + (h - Math.sign(h) * .13) * sp, a, yy]] }); }
    // 符槓、附點、三連音、休止符
    const slots = slotsOf(b), beam = (a, c, k) => P.push({ k: 'ink', d: [['M', a - .055 * sp, bot - .19 * sp - k * .52 * sp], ['L', c + .055 * sp, bot - .19 * sp - k * .52 * sp]], w: .38 * sp });
    for (const s of PHANTOM[b] || []) L(X(s), y(6) + .75 * sp, X(s), bot, .11);
    if (b !== 45) for (let k = b === 1 ? 3 : 0; k < 4; k++) {
      const g = slots.filter(s => Math.floor(s / 4) === k); if (!g.length) continue;
      const d = g.map((s, i) => (g[i + 1] ?? k * 4 + 4) - s), tri = g.some(s => s % 1);
      if (g.length > 1) beam(X(g[0]), X(g[g.length - 1]), 0);
      g.forEach((s, i) => {
        const x = X(s);
        if (d[i] === 3) { if (b === 32) rest16(X(s) + (X(g[i + 1]) - X(s)) * .52); else P.push({ k: 'ink', c: [x + .45 * sp, bot - .72 * sp, .14 * sp] }); }
        if (d[i] !== 1 || tri) return;
        if (d[i + 1] === 1 && i + 1 < g.length) beam(x, X(g[i + 1]), 1); else if (d[i - 1] !== 1) { i ? beam(x - .6 * sp, x, 1) : beam(x, x + .6 * sp, 1); }
      });
      if (tri) T(X(k * 4 + 4 / 3), bot + .95 * sp, '3', .95, SER, 'middle', 'ink', 'italic');
    }
    function rest16(x) { const c = y(3.3); L(x + .42 * sp, c - .75 * sp, x - .02 * sp, c + 1.25 * sp, .1); for (const [q, v] of [[0, -.55], [-.17, .2]]) { P.push({ k: 'ink', c: [x + (q - .32) * sp, c + v * sp, .17 * sp] }); P.push({ k: 'ink', d: [['M', x + (q - .32) * sp, c + (v + .14) * sp], ['C', x + (q + .1) * sp, c + (v + .2) * sp, x + (q + .25) * sp, c + (v + .05) * sp, x + (q + .36) * sp, c + (v - .12) * sp]], w: .1 * sp }); } }
    // 拍子 1 2 3 4
    if (o.beats !== false) for (let k = 0; k < 4; k++) if (slots.includes(k * 4)) { if (!(b === 28 && k === 3 && 0)) T(X(k * 4) - (b === 28 && k === 3 ? .0 : 0), bot + 1.15 * sp, k + 1, .9, TC, 'middle', o.beat === k ? 'acc' : 'dim', 'bold'); }
    return P;
  }

  // 一整行：照原譜的間距（時值越長越寬，但不是等比例），每行填滿寬度
  function system(bars, W, sp, o = {}) {
    const top = 3.7 * sp, H = top + 5 * sp + 2.45 * sp + (o.beats === false ? 1.6 : 2.75) * sp, P = [], pre = 2.6 * sp + (bars[0] === 1 ? 1.9 * sp : 0);
    const info = bars.map(b => { const s = slotsOf(b), u = s.map((v, i) => Math.sqrt((s[i + 1] ?? 16) - v)); return { b, s, u, sum: Math.max(5, u.reduce((a, c) => a + c, 0)), pad: (b === 6 ? 2.2 : /[\/]/.test(SONG.bars[b].split(',')[0]) ? 1.7 : 1.3) * sp }; });
    const unit = (W - 2 - pre - info.reduce((a, i) => a + i.pad, 0)) / info.reduce((a, i) => a + i.sum, 0), hit = [];
    let x = 1;
    info.forEach((f, i) => {
      const x0 = x; let q = x + f.pad + (i ? 0 : pre); const at = {}; f.s.forEach((s, j) => { at[s] = q; q += f.u[j] * unit; });
      const x1 = x0 + (i ? 0 : pre) + f.pad + f.sum * unit, X = s => { if (at[s] !== undefined) return at[s]; const a = f.s.filter(v => v < s).pop() ?? 0, c = f.s.find(v => v > s) ?? 16, xa = at[a], xc = at[c] ?? x1; return xa + (xc - xa) * (s - a) / (c - a); };
      P.push(...bar(f.b, sp, X, x0, x1, top, { ...o, first: i === 0, num: i === 0 ? 1.6 : 0 })); hit.push([f.b, x0, x1, f.s.filter(v => evOf(f.b).some(e => e.slot === v)).map(v => [v, at[v]])]); x = x1;
    });
    'TAB'.split('').forEach((c, i) => P.push({ k: 'ink', t: c, x: 1 + 1.35 * sp, y: top + (1.62 + i * 1.55) * sp, z: 1.75 * sp, f: 'Arial,sans-serif', a: 'middle', st: 'bold' }));
    if (bars[0] === 1) for (const v of [2.35, 4.75]) P.push({ k: 'ink', t: '4', x: 1 + 3.3 * sp, y: top + v * sp, z: 3.1 * sp, f: SER, a: 'middle', st: 'bold' });
    return { P, H, hit };
  }

  const n1 = v => +v.toFixed(1), n2 = v => +v.toFixed(2);
  const svg = p => p.t !== undefined ? `<text class="s-${p.k}" x="${n1(p.x)}" y="${n1(p.y)}" font-size="${n1(p.z)}" text-anchor="${p.a}" style='font-family:${p.f}${p.st === 'bold' ? ';font-weight:700' : p.st ? ';font-style:italic' : ''}'>${p.t}</text>`
    : p.c ? `<circle class="s-${p.k}" cx="${n1(p.c[0])}" cy="${n1(p.c[1])}" r="${n2(p.c[2])}"/>`
      : `<path class="${p.fill ? 's' : 'l'}-${p.k}" d="${p.d.map(q => q[0] + q.slice(1).map(n1).join(' ')).join('')}"${p.fill ? '' : ` stroke-width="${n2(p.w)}"`}/>`;
  const drawSystem = (bars, W, sp, o = {}) => {
    const { P, H, hit } = system(bars, W, sp, o);
    // 每個音一塊可以點的區域；鍵盤用每小節的第一塊
    const links = o.link ? hit.map(([b, a, c, l]) => l.map(([v, x], i) => { const q = i ? (l[i - 1][1] + x) / 2 : a, z = i + 1 < l.length ? (x + l[i + 1][1]) / 2 : c; return `<rect class="hit" data-score="${b}" data-slot="${v}"${i ? '' : ` tabindex="0" role="button" aria-label="跳到第 ${b} 小節"`} x="${n1(q)}" y="0" width="${n1(z - q)}" height="${n1(H)}"/>`; }).join('')).join('') : '';
    return `<svg class="tab" viewBox="0 0 ${n1(W)} ${n1(H)}" ${o.link ? 'role="group"' : 'role="img"'} aria-label="第 ${bars.join('、')} 小節六線譜">${links}${P.map(svg).join('')}</svg>`;
  };
  function paint(cx, P, dx, color) {
    for (const p of P) {
      const c = color(p.k);
      if (p.t !== undefined) { cx.font = `${p.st} ${p.z}px ${p.f}`; cx.textAlign = p.a === 'middle' ? 'center' : p.a; cx.textBaseline = 'alphabetic'; cx.fillStyle = c; cx.fillText(p.t, p.x + dx, p.y); continue; }
      cx.beginPath();
      if (p.c) { cx.arc(p.c[0] + dx, p.c[1], p.c[2], 0, 7); cx.fillStyle = c; cx.fill(); continue; }
      for (const q of p.d) q[0] === 'M' ? cx.moveTo(q[1] + dx, q[2]) : q[0] === 'L' ? cx.lineTo(q[1] + dx, q[2]) : cx.bezierCurveTo(q[1] + dx, q[2], q[3] + dx, q[4], q[5] + dx, q[6]);
      if (p.fill) { cx.fillStyle = c; cx.fill(); } else { cx.strokeStyle = c; cx.lineWidth = Math.max(p.w, .8); cx.stroke(); }
    }
  }
  globalThis.Tab = { bar, drawSystem, paint };
}
