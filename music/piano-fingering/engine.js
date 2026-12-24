// 把樂譜資料變成「哪個音、哪隻手、哪根手指」。瀏覽器與 Node 都能用。
(function (root) {
  const isBlack = p => [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);

  const LEN = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 }, STEP = [0, 0, 2, 4, 5, 7, 9, 11];

  // 讀一小節一隻手的簡譜文字，回傳 [{t, dur, notes:[{p, q, dur}], roll, tie}]
  function parse(text, beats, where) {
    const out = [];
    let t = 0, len = 1, oct = 0;
    for (const w of text.trim().split(/\s+/)) {
      if (w === '[8va') { oct = 12; continue; }
      if (w === '8va]') { oct = 0; continue; }
      if (/^[whqes]\.?$/.test(w)) { len = LEN[w[0]] * (w[1] ? 1.5 : 1); continue; }
      const e = { t, dur: len, notes: [], roll: w[0] === '^', tie: false };
      for (const x of w.replace('^', '').split('/')) {
        if (x === '0') continue;
        if (x === '~') { e.tie = true; continue; }
        const m = /^([#b]?)([1-7])([',]*)(\(8\))?(\?)?(?:=([whqes]))?$/.exec(x);
        if (!m) throw new Error(where + ' 看不懂 ' + x);
        let p = 60 + STEP[m[2]] + (m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0) + oct;
        for (const c of m[3]) p += c === "'" ? 12 : -12;
        const n = { p, q: !!m[5], dur: m[6] ? LEN[m[6]] : len, flat: m[1] === 'b' };
        e.notes.push(n);
        if (m[4]) e.notes.push({ ...n, p: p - 12 });
      }
      e.notes.sort((a, b) => a.p - b.p);
      out.push(e);
      t += len;
    }
    if (Math.abs(t - beats) > 1e-6) throw new Error(where + ' 拍數是 ' + t);
    return out;
  }

  // 兩指之間（小指號→大指號）的半音距離：[勉強最小, 舒服最小, 舒服最大, 勉強最大]
  const SPAN = {
    12: [-4, 1, 5, 9], 13: [-3, 3, 7, 11], 14: [-2, 5, 9, 12], 15: [0, 7, 10, 13],
    23: [1, 1, 3, 5], 24: [1, 3, 5, 7], 25: [2, 5, 8, 10],
    34: [1, 1, 2, 4], 35: [1, 3, 5, 7], 45: [1, 1, 3, 5]
  };
  // 白鍵座標：相鄰白鍵差 1，黑鍵在中間
  const WX = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6];
  const wx = p => Math.floor(p / 12) * 7 + WX[p % 12];

  function stretch(f, g, d) {                                      // f < g，d 是往小指方向的半音數
    const [, b, c] = SPAN[f * 10 + g];
    return d < b ? (b - d) * 0.8 : d > c ? (d - c) * 0.8 : 0;
  }

  // 一個「位置」：手放好之後，每根手指固定管一個鍵。列出這組鍵所有放得下的指法。
  // 同時按的音不能超過八度左右；先後彈的音最多到 19 個半音，靠手腕擺過去。
  function places(keys, chords, s) {
    const q = keys.map(p => p * s).sort((a, b) => a - b), n = q.length, out = [];
    (function rec(i, from, fs) {
      if (i < n) { for (let f = from; f <= 5; f++) { fs.push(f); rec(i + 1, f + 1, fs); fs.pop(); } return; }
      let c = 0;
      const of = new Map(q.map((v, k) => [v * s, fs[k]]));
      for (let a = 0; a < n; a++) {
        if (isBlack(q[a] * s)) c += fs[a] === 1 ? 2 : fs[a] === 5 ? 1 : 0;
        for (let b = a + 1; b < n; b++) {
          const d = q[b] - q[a], max = fs[a] === 1 && fs[b] === 5 ? 19 : SPAN[fs[a] * 10 + fs[b]][3];
          if (d > max || Math.abs(wx(q[b] * s) - wx(q[a] * s)) < (fs[b] - fs[a]) * 0.75) return;
          if (b === a + 1) c += stretch(fs[a], fs[b], d) * 0.6;
        }
      }
      const span = q[n - 1] - q[0];
      if (span > 9) c += Math.min(span - 9, 4) * 0.3 + Math.max(0, span - 13) * 0.12;
      for (const ch of chords) for (const p of ch) for (const r of ch) if ((r - p) * s > 0) {
        const d = (r - p) * s, e = SPAN[of.get(p) * 10 + of.get(r)];
        if (d > e[3]) return;
        c += stretch(of.get(p), of.get(r), d) * 0.25;
      }
      // 五根手指各自停在哪裡（往小指方向的白鍵座標）
      const home = [], at = new Map(fs.map((f, k) => [f, wx(q[k] * s) * s]));
      for (let f = 1; f <= 5; f++) {
        const lo = fs.filter(g => g <= f).pop(), hi = fs.find(g => g >= f);
        home.push(lo && hi ? (lo === hi ? at.get(lo) : at.get(lo) + (at.get(hi) - at.get(lo)) * (f - lo) / (hi - lo)) : at.get(lo || hi) + (f - (lo || hi)));
      }
      out.push({ of, home, span, c, mid: home.reduce((x, y) => x + y) / 5 });
    })(0, 1, []);
    return out;
  }

  const crossing = (f, g, d) => d > 0 && d <= 5 && g === 1 && f > 1 && f < 5 ? 'under' : d < 0 && d >= -5 && f === 1 && g > 1 && g < 5 ? 'over' : '';

  // 換位置的代價：越趕、移越遠越貴
  function moveCost(A, a, B, b, s) {
    const gap = B.t - A.t, rush = gap <= 0.26 ? 1.7 : gap < 0.9 ? 1 : gap < 1.9 ? 0.6 : 0.35;
    const near = x => Math.abs(B.t / x - Math.round(B.t / x)) < 0.01;
    let c = 5 + Math.abs(a.mid - b.mid) * 0.35 + (near(2) ? 0 : near(1) ? 1.2 : near(0.5) ? 2.4 : 3.5), same = 0;   // 盡量在換和弦的地方移手
    for (const p of A.ps) for (const r of B.ps) {
      const f = a.of.get(p), g = b.of.get(r), d = (r - p) * s;
      if (f === g && d) same = 1.5;
      if (p === r && f !== g) c += 1.5;
    }
    if (A.ps.length === 1 && B.ps.length === 1) {
      const f = a.of.get(A.ps[0]), g = b.of.get(B.ps[0]), d = (B.ps[0] - A.ps[0]) * s;
      if (crossing(f, g, d)) c += f === 2 || g === 2 ? 4 : 1.5;
      else if ((g - f) * d < 0) c += 4;
    }
    return (c + same) * rush;
  }

  // 整首歌切成一段一段的位置，換位置的次數和伸展加起來最少
  // 兩隻手靠太近的代價。crowd[k]：第 k 個音到下一個音之間，另一隻手離這隻手最近的手指位置（往小指方向的座標）
  const ROOM = 1;                                                 // 兩手最靠近的手指至少隔一個白鍵
  function crowding(o, e, near, s) {
    if (near === undefined || near === -Infinity) return 0;
    const f = e.ps.map(p => [p, o.of.get(p)]), inner = (o.home[4] - o.home[0] > REACH ? Math.min(...pose({ f, place: o }, s).map(x => x * s)) : o.home[0]);
    const over = ROOM - (inner - near); return over > 0.05 ? 2.5 + Math.min(over, 3) * 2.5 : 0;
  }
  function finger(list, hand, crowd = []) {
    const s = hand === 'L' ? -1 : 1, N = list.length, end = Array.from({ length: N + 1 }, () => []);
    if (!N) return [];
    const held = i => i > 0 && (list[i - 1].notes || []).some(n => list[i - 1].t + n.dur > list[i].t + 0.02);
    end[0] = [{ cost: 0 }];
    for (let i = 0; i < N; i++) {
      if (held(i)) continue;
      const from = end[i].sort((a, b) => a.cost - b.cost).slice(0, 14);
      if (!from.length) continue;
      const keys = new Set(), chords = new Map();
      let opts = [], sig = '';
      for (let j = i; j < N; j++) {
        list[j].ps.forEach(p => keys.add(p));
        if (keys.size > 5) break;
        if (list[j].ps.length > 1) chords.set(list[j].ps.join(), list[j].ps);
        const now = keys.size + '/' + chords.size;
        if (now !== sig) {
          sig = now;
          opts = places([...keys], [...chords.values()], s);
          for (const o of opts) {
            o.best = Infinity;
            o.jam = 0; for (let k = i; k < j; k++) o.jam += crowding(o, list[k], crowd[k], s);
            for (const p of from) { const c = p.cost + (p.o ? moveCost(list[i - 1], p.o, list[i], o, s) : 0); if (c < o.best) { o.best = c; o.prev = p; } }
          }
        }
        if (!opts.length) break;
        for (const o of opts) o.jam += crowding(o, list[j], crowd[j], s);
        if (j + 1 < N && held(j + 1)) continue;
        for (const o of opts) end[j + 1].push({ cost: o.best + o.c + o.jam, o, i, j, prev: o.prev });
      }
    }
    const res = [];
    for (let x = end[N].reduce((a, b) => a.cost <= b.cost ? a : b); x.o; x = x.prev)
      for (let k = x.i; k <= x.j; k++) res[k] = { f: list[k].ps.map(p => [p, x.o.of.get(p)]), place: x.o };
    return res;
  }

  // 五根手指此刻的白鍵座標。位置超過八度時手撐不住，離得太遠的手指先靠過來，這就是「擺」。
  const REACH = 7;
  function pose(e, s) {
    const h = e.place.home;
    if (h[4] - h[0] <= REACH + 0.01) return h.map(x => x * s);
    const on = e.f.map(([, f]) => h[f - 1]), lo = Math.max(...on) - REACH, hi = Math.min(...on) + REACH;
    const q = h.map(x => Math.min(hi, Math.max(lo, x)));
    if (![...e.place.of.values()].includes(5)) q[4] = Math.max(q[4], q[3] + 0.7);   // 沒用到小指時，放在無名指外側
    // 整隻手最多張開八度：先收沒在按的小指，再收沒在按的拇指
    const far = Math.max(...on), near = Math.min(...on), last = Math.max(...e.f.map(x => x[1])), first = Math.min(...e.f.map(x => x[1]));
    if (last < 5) q[4] = Math.max(Math.min(q[4], q[0] + REACH), far + 0.7 * (5 - last));
    if (first > 1) q[0] = Math.min(Math.max(q[0], q[4] - REACH), near - 0.7 * (first - 1));
    const fixed = [0, 4, ...e.f.map(([, f]) => f - 1)];             // 按著的手指和手的兩端不動，其他手指別疊在一起
    return q.map((x, j) => {
      if (fixed.includes(j)) return x * s;
      const a = Math.max(...fixed.filter(i => i < j).map(i => q[i] + 0.7 * (j - i)));
      const b = Math.min(...fixed.filter(i => i > j).map(i => q[i] - 0.7 * (i - j)));
      return (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, x))) * s;
    });
  }

  // 從上一個音到這個音，手要做什麼。判斷用的就是畫面上手的位置，所以文字和畫面一定一致。
  //   again 同樣的鍵、stay 手不動、swing 手往旁邊擺、
  //   shift 整隻手移、settle 手差不多在原地但手指重放、under 拇指穿過、over 跨過拇指
  function motion(A, B, hand) {
    const s = hand === 'L' ? -1 : 1, d = avg(B.pose) - avg(A.pose), m = { right: d > 0, far: Math.abs(d) };
    if (A.place === B.place) {
      if (A.ps.join() === B.ps.join()) return { ...m, type: 'again' };
      return { ...m, type: A.pose.every((x, i) => Math.abs(x - B.pose[i]) < 0.01) ? 'stay' : 'swing' };
    }
    if (A.pose.every((x, i) => Math.abs(x - B.pose[i]) < 0.01)) return { ...m, type: A.ps.join() === B.ps.join() ? 'again' : 'stay' };
    if (A.ps.length === 1 && B.ps.length === 1) {
      const f = A.f[0][1], g = B.f[0][1], c = B.t - A.t <= 1.5 && crossing(f, g, (B.ps[0] - A.ps[0]) * s);
      if (c) return { ...m, type: c, from: f, to: g, right: B.ps[0] > A.ps[0] };
    }
    return { ...m, type: m.far < 0.75 ? 'settle' : 'shift' };
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;

  // 重排以後兩手還是碰在一起的地方，由拇指讓開。
  //   e.give  兩手要按同一個鍵：先按的那隻手在 t 時放開拇指，pose 是讓開後的位置
  //   e.tuck  拇指這時沒在彈，先縮到食指旁邊；hands[h].wait 是開始彈之前的位置
  function yieldKeys(notes, hands, total) {
    const shares = [], other = h => h === 'L' ? 'R' : 'L', until = (l, i) => l[i + 1] ? l[i + 1].t : total;
    const tuck = (e, h) => { const q = e.pose.slice(); q[0] = q[1] + (h === 'L' ? 0.7 : -0.7); return q; };
    for (const n of notes) for (const m of notes) if (m.p === n.p && m.h !== n.h && m.t > n.t + 0.01 && m.t < n.t + n.dur - 0.01) {
      const e = hands[n.h].find(x => x.t === n.t); n.dur = m.t - n.t; shares.push({ t: m.t, p: m.p, h: n.h, bar: m.bar });
      if (n.f === 1) e.give = { t: m.t, p: m.p, pose: tuck(e, n.h) };
    }
    const base = { L: hands.L.map(e => e.pose), R: hands.R.map(e => e.pose) };
    const hit = (h, x, a, b) => hands[other(h)].some((q, i) => q.t < b - 0.01 && until(hands[other(h)], i) > a + 0.01 && (q.t > a - 0.01 || !q.give) && (h === 'L' ? base.R[i][0] - x : x - base.L[i][0]) < 0.9);
    for (const h of ['L', 'R']) {
      const l = hands[h]; if (!l.length) continue;
      if (l[0].t > 0 && hit(h, base[h][0][0], 0, l[0].t)) l.wait = tuck(l[0], h);
      l.forEach((e, i) => { if (!e.give && !e.f.some(x => x[1] === 1) && hit(h, base[h][i][0], e.t, until(l, i))) { e.tuck = true; e.pose = tuck(e, h); } });
    }
    return shares;
  }

  function build(song) {
    const bars = [], hands = { L: [], R: [] }, chords = [], notes = [];
    let base = 0;
    for (const [a, b] of song.order) for (let bar = a; bar <= b; bar++) {
      const [ch, r, l] = song.bars[bar];
      bars.push({ bar, t: base });
      const names = ch.split(' ').filter(Boolean);
      names.forEach((c, i) => c !== '.' && chords.push({ t: base + i * song.beats / names.length, c }));
      for (const [h, text] of [['R', r], ['L', l]]) for (const e of parse(text, song.beats, bar + h)) {
        const list = hands[h];
        if (e.tie && list.length) {                              // 延續：把上一個和弦的最高音（或全部）拉長
          const prev = list[list.length - 1];
          const keep = e.notes.length ? prev.notes.slice(-1) : prev.notes;
          keep.forEach(n => { n.dur = base + e.t + e.dur - prev.t; });
        }
        if (e.notes.length) list.push({ t: base + e.t, bar, roll: e.roll, notes: e.notes, ps: e.notes.map(n => n.p) });
      }
      base += song.beats;
    }
    // 先各自排一次，再輪流看著另一隻手重排，讓兩手不要擠在一起
    const plan = { L: finger(hands.L, 'L'), R: finger(hands.R, 'R') };
    const crowd = h => {
      const o = h === 'L' ? 'R' : 'L', s = h === 'L' ? -1 : 1, xs = hands[o].map((e, i) => Math.max(...pose({ f: plan[o][i].f, place: plan[o][i].place }, -s).map(x => x * s)));
      return hands[h].map((e, k) => { const end = hands[h][k + 1] ? hands[h][k + 1].t : base; let m = -Infinity; hands[o].forEach((q, i) => { const stop = hands[o][i + 1] ? hands[o][i + 1].t : base; if (q.t < end - 0.01 && stop > e.t + 0.01) m = Math.max(m, xs[i]); }); return m; });
    };
    for (const h of ['R', 'L', 'R', 'L']) plan[h] = finger(hands[h], h, crowd(h));
    for (const h of ['L', 'R']) {
      const fs = plan[h];
      hands[h].forEach((e, i) => {
        const map = new Map(fs[i].f);
        e.f = fs[i].f; e.place = fs[i].place; e.pose = pose(e, h === 'L' ? -1 : 1);
        for (const n of e.notes) {
          n.f = map.get(n.p);
          notes.push({ t: e.t, dur: n.dur, p: n.p, f: n.f, q: n.q, flat: n.flat, h, bar: e.bar, roll: e.roll ? e.ps.indexOf(n.p) : 0 });
        }
      });
    }
    for (const h of ['L', 'R']) hands[h].forEach((e, i) => {
      if (!i) return;                                              // 第一個音之前沒有動作
      e.mv = motion(hands[h][i - 1], e, h);
      for (const n of notes) if (n.h === h && n.t === e.t) n.mv = e.mv;
    });
    notes.sort((a, b) => a.t - b.t || a.p - b.p);
    const shares = yieldKeys(notes, hands, base);
    return { notes, hands, shares, bars, chords, total: base, onsets: [...new Set(notes.map(n => n.t))].sort((a, b) => a - b) };
  }
  root.Engine = { build, finger, isBlack, wx };
})(typeof window === 'undefined' ? globalThis : window);
