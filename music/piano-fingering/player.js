{
  const $ = id => document.getElementById(id), S = SONGS[0], D = Engine.build(S), { isBlack } = Engine;
  const QUESTIONS = [
    [36, '第 2 頁第 2 行第 1 小節第 3 拍，左手「5」前面被立可白塗掉後沒有補字。照第 1 頁同樣的音型補成 1。'],
    [59, '第 2 頁第 8 行第 1 小節，左手「6 3 6」的 3 還留著低音點。尾奏其他小節都已經改高，所以這個 3 也當成中音。']
  ];
  const FN = ['', '拇指', '食指', '中指', '無名指', '小指'];
  const LO = 28, HI = 91, VIEW = 4;                                // 整個鍵盤 E1–G6，畫面只放大顯示用得到的一段；往上看得到 4 拍
  const COL = { L: ['#b4dcf7', '#6db4e6'], R: ['#ffd34d', '#eda21f'] }, SOIL = '#12343a';

  // ── 狀態 ──
  let pos = 2, playing = false, opt = { speed: 60, hand: 'LR', names: 'num', view: 'hand', loop: false };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('piano-fingering') || '{}')); } catch (e) { }
  const secs = [];
  { let from = 0;
    for (const [bar, name] of S.sections) {
      const i = D.bars.findIndex((b, k) => k >= from && b.bar === bar);
      secs.push({ name, t: D.bars[i].t }); from = i + 1;
    }
    secs.forEach((s, i) => { s.end = i + 1 < secs.length ? secs[i + 1].t : D.total; }); }
  const secAt = t => Math.max(0, secs.findLastIndex(s => s.t <= t + 1e-6));

  // ── 音名 ──
  const NUM = ['1', '#1', '2', 'b3', '3', '4', '#4', '5', '#5', '6', 'b7', '7'];
  const ABC = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const base = n => {
    const c = n.p % 12;
    if (c === 8 && n.flat) return opt.names === 'num' ? '♭6' : 'A♭';
    return opt.names === 'num' ? NUM[c].replace('#', '♯').replace('b', '♭') : ABC[c];
  };
  const spoken = n => {
    const o = Math.floor(n.p / 12) - 5;
    if (opt.names === 'abc') return base(n) + (o + 4);
    return (o > 1 ? '倍高音 ' : o === 1 ? '高音 ' : o === 0 ? '中音 ' : o === -1 ? '低音 ' : o === -2 ? '倍低音 ' : '最低音 ') + base(n);
  };

  // ── 白話提示：從現在的手型到下一個音，手要做什麼 ──
  const MARK = '#ff7d66';
  const fingers = e => e.f.map(([q, f]) => `${FN[f]}按${spoken(e.notes.find(n => n.p === q))}`).join('、');
  const wide = e => Math.abs(e.place.home[4] - e.place.home[0]);   // 這個位置手張多開（幾個白鍵）
  const mate = h => h === 'L' ? '右手' : '左手';
  // 拇指要讓另一隻手的時候，在原本的提示後面補一句
  const advice = (a, b, h) => tell(a, b) + (b.give ? `；${mate(h)}要按同一個鍵時，拇指先放開` : b.tuck && !a.tuck ? `，拇指先縮到食指旁邊，讓${mate(h)}彈` : '');
  function tell(a, b) {
    const m = b.mv, way = m.right ? '往右' : '往左', n = Math.max(1, Math.round(m.far));
    if (m.type === 'under') return `拇指從${FN[m.from]}下面穿過去，${way}按${spoken(b.notes[0])}`;
    if (m.type === 'over') return `${FN[m.to]}從拇指上面跨過去，${way}按${spoken(b.notes[0])}`;
    if (m.type === 'again') return '手不用移，同樣的鍵再按一次';
    const octave = b.ps[b.ps.length - 1] - b.ps[0] >= 12 ? '（撐不到就只按高的那個音）' : '';
    if (m.type === 'swing') return `手腕${way}擺，${fingers(b)}`;
    if (m.type === 'shift') return `整隻手${way}移 ${n} 個鍵${wide(b) > 5 ? '並張開' : ''}，${fingers(b)}${octave}`;
    if (m.type === 'settle') return `手大致留在原地，手指重新放好，${fingers(b)}${octave}`;
    const f = b.f.length === 1 && b.f[0][1], far = wide(b) >= 7 && (f === 1 || f === 5);
    return far ? `手保持張開不用移，${fingers(b)}（撐不到就放開${f === 5 ? '拇指' : '小指'}）` : `手不用移，${fingers(b)}`;
  }
  const ready = e => '先把手放好：' + [...e.place.of].sort((a, b) => a[1] - b[1]).map(([q, f]) => `${FN[f]}${spoken({ p: q })}`).join('、');

  // ── 聲音 ──
  let ac = null, bus, wave, live = [];
  // 聲音開不起來也不能擋住播放
  function audio() { try { wake(); } catch (e) { } }
  function wake() {
    if (ac && ac.state === 'closed') ac = null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC(); bus = ac.createDynamicsCompressor(); bus.connect(ac.destination);
      const im = new Float32Array([0, 1, .45, .28, .14, .1, .05, .04, .02]);
      wave = ac.createPeriodicWave(new Float32Array(im.length), im);
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  }
  function sound(n, when, sec) {
    if (!ac || !opt.hand.includes(n.h)) return;
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    const hz = 440 * 2 ** ((n.p - 69) / 12), t = Math.max(ac.currentTime, when) + n.roll * 0.035;
    const v = n.h === 'R' ? 0.2 : 0.15, ring = 3.2 * 2 ** ((60 - n.p) / 24), end = t + Math.max(sec, 0.25);
    o.setPeriodicWave(wave); o.frequency.value = hz;
    f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(9000, hz * 7), t); f.frequency.exponentialRampToValueAtTime(Math.max(300, hz * 1.6), t + ring);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.setTargetAtTime(0, t + 0.006, ring / 3.2);
    g.gain.setTargetAtTime(0, end, 0.16);
    o.connect(f).connect(g).connect(bus); o.start(t); o.stop(end + 1.1);
    const x = { o, g }; live.push(x); o.onended = () => { live = live.filter(y => y !== x); };
  }
  function hush() {
    if (ac) for (const { o, g } of live) { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ac.currentTime, 0.04); try { o.stop(ac.currentTime + 0.3); } catch (e) { } }
  }

  // ── 播放 ──
  let drag = null, demo = null;                                                 // 示範一個動作：慢速走到 demo 這一拍就停
  const bps = () => S.bpm * (demo === null ? opt.speed : 30) / 100 / 60;
  let last = 0, sched = 0, frame = 0;
  function play(on) {
    if (on === playing) return;
    if (on) { audio(); if (pos >= D.total - 0.01) pos = 0; sched = pos - 1e-4; last = performance.now(); drag = null; }
    else { hush(); demo = null; }
    playing = on; $('play').setAttribute('aria-label', on ? '暫停' : '播放'); $('icon').setAttribute('d', on ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M7 3v18l14-9z');
    cancelAnimationFrame(frame); if (on) frame = requestAnimationFrame(tick);   // 先排下一格，畫面出錯也不會卡住
    draw();
  }
  function tick(now) {
    if (!playing) return;
    frame = requestAnimationFrame(tick);
    // 瀏覽器給的時間可能比按下去的時間還早，不能讓位置倒退到開頭之前
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000)), prev = pos;
    last = now; pos += dt * bps(); blow(dt, prev);
    if (demo !== null && pos >= demo) { pos = demo; play(false); return; }
    const s = secs[secAt(prev)];
    if (opt.loop && pos >= s.end) { pos = s.t; sched = pos - 1e-4; }
    else if (pos >= D.total) { pos = D.total; play(false); return; }
    const to = Math.min(pos + 0.12 * bps(), opt.loop ? s.end : D.total);
    if (ac) for (const n of D.notes) if (n.t > sched && n.t <= to) sound(n, ac.currentTime + (n.t - pos) / bps(), n.dur / bps());
    if (to > sched) sched = to;
    draw();
  }
  function show(h, e) {
    const l = D.hands[h], a = l[l.indexOf(e) - 1];
    play(false); if (!opt.hand.includes(h)) { opt.hand = 'LR'; save(); layout(); sync(); }
    seek(Math.max(0, a.t - 0.5)); demo = e.t + Math.min(0.45, e.notes[0].dur * 0.8); scrollTo({ top: 0 }); play(true);
  }
  function seek(t) { seeds = []; pos = Math.max(0, Math.min(D.total, t)); sched = pos - 1e-4; hush(); draw(); }
  function step(d) {
    play(false); audio();
    const on = D.onsets.filter(t => D.notes.some(n => n.t === t && opt.hand.includes(n.h)));
    const t = d > 0 ? on.find(x => x > pos + 1e-3) : on.findLast(x => x < pos - 1e-3);
    if (t === undefined) return;
    seek(t);
    if (ac) for (const n of D.notes) if (n.t === t) sound(n, ac.currentTime, Math.max(0.6, n.dur / bps()));
  }

  // ── 蒲公英種子：按下琴鍵時飄起來 ──
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seeds = [];
  function seed(g, x, y, s, a, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.globalAlpha = a; g.strokeStyle = g.fillStyle = '#fffdf0'; g.lineWidth = Math.max(0.6, s * 0.07); g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, s * 1.5); g.lineTo(0, 0);
    for (let i = -4; i <= 4; i++) { const q = i * 0.29; g.moveTo(0, 0); g.lineTo(Math.sin(q) * s, -Math.cos(q) * s); }
    g.stroke(); g.beginPath(); g.ellipse(0, s * 1.6, s * 0.1, s * 0.26, 0, 0, 7); g.fill(); g.restore();
  }
  function blow(dt, prev) {
    if (calm) return;
    for (const n of D.notes) if (n.t > prev && n.t <= pos && opt.hand.includes(n.h) && seeds.length < 70)
      seeds.push({ x: mid(n.p), y: ky - 8, vx: 8 + Math.random() * 26, vy: -(34 + Math.random() * 40), s: 5 + Math.random() * 5, a: 0, life: 0, max: 4 + Math.random() * 3, r: Math.random() * 6 });
    for (const q of seeds) { q.life += dt; q.x += (q.vx + Math.sin(q.life * 1.6 + q.r) * 16) * dt; q.y += q.vy * dt; q.a = Math.min(1, q.life * 4) * Math.max(0, 1 - q.life / q.max) * 0.85; }
    seeds = seeds.filter(q => q.life < q.max && q.y > -20);
  }

  // ── 畫面 ──
  const cv = $('cv'), cx = cv.getContext('2d');
  let W = 0, H = 0, w, kh, hh, ky, ox = 0, K = 4, w0, kh0, hh0, keys = {}, tour = [], tourOf = '';
  const kb = document.createElement('canvas');

  // ── 鏡頭：琴鍵放大，只顯示這一段用得到的範圍 ──
  // 先算好整首要停在哪幾個位置：看得到所有要彈的鍵、盡量放大，而且盡量少移動
  function route() {
    const who = opt.hand; if (tourOf === who) return; tourOf = who;
    const least = who === 'LR' ? 24 : 18, T = Math.ceil(D.total) + 1, E = Engine.wx(LO) - 0.5, full = Engine.wx(HI) + 0.5 - E, need = [];
    for (let k = 0; k < T; k++) {
      let a = 99, b = 0; const see = (x, y) => { a = Math.min(a, x - 0.5 - E); b = Math.max(b, y + 0.5 - E); };
      for (const n of D.notes) if (who.includes(n.h) && n.t < k + VIEW && n.t + n.dur > k) see(Engine.wx(n.p), Engine.wx(n.p));
      for (const h of who) D.hands[h].forEach((e, i, l) => { if ((i ? e.t : 0) < k + 1.01 && (l[i + 1] ? l[i + 1].t : D.total + 2) > k) see(Math.min(...e.pose), Math.max(...e.pose)); });
      need.push([a, b]);
    }
    const S = []; for (let c = least; c <= full; c++) for (let l = 0; l + c <= full; l++) S.push([l, c]);
    let cost = S.map(() => 0); const from = [];
    for (const [a, b] of need) {
      const top = cost.indexOf(Math.min(...cost)), back = [];
      cost = S.map(([l, c], i) => {
        const hop = cost[top] + 30 < cost[i]; back.push(hop ? top : i);
        return l > a + 0.35 || l + c < b - 0.35 ? 1e9 : (hop ? cost[top] + 30 : cost[i]) + c - least + (l + c / 2 - (a + b) / 2) ** 2 * 0.002;
      });
      from.push(back);
    }
    tour = []; let i = cost.indexOf(Math.min(...cost));
    for (let k = T - 1; k >= 0; k--) { tour[k] = S[i]; i = from[k][i]; }
  }
  // 位置只由時間決定，換位置時用一拍平順地移過去
  function aim(t) {
    const k = Math.max(0, Math.min(tour.length - 1, Math.floor(t))), B = tour[k], A = tour[k - 1] || B, u = Math.max(0, Math.min(1, t - k)), s = A === B ? 1 : u * u * (3 - 2 * u);
    const l = A[0] + (B[0] - A[0]) * s, c = A[1] + (B[1] - A[1]) * s;
    w = W / c; ox = l * w; kh = K * w; hh = H - ky - kh;
    const id = [w, kh, ox, cv.width].join(); if (kb.of !== id) {
      kb.of = id; let i = 0; for (let p = LO; p <= HI; p++) keys[p] = isBlack(p) ? { x: i * w - w * 0.3, w: w * 0.6, b: 1 } : { x: i++ * w, w, b: 0 };
      const dpr = cv.width / W; kb.width = cv.width; kb.height = Math.ceil((H - ky + 6) * dpr); const g = kb.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, -ox * dpr, (6 - ky) * dpr);
      for (const b of [0, 1]) for (let p = LO; p <= HI; p++) if (keys[p].b === b && seen(keys[p])) key(g, p, null);
    }
    return s < 1 ? (B[0] - A[0]) * 2 + B[1] - A[1] : 0;             // 正在移動時：正的是往右
  }
  const seen = k => k.x + k.w > ox - 1 && k.x < ox + W + 1;
  function layout() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    route();
    w0 = W / Math.min(...tour.map(x => x[1])); kh0 = Math.max(74, Math.min(H * (hands() ? 0.34 : 0.36), w0 * 6)); K = kh0 / w0;
    hh0 = (hands() ? Math.min(w0 * 5.2, H * 0.2) : Math.max(24, Math.min(36, H * 0.07))); ky = Math.round(H - kh0 - hh0); kb.of = ''; aim(pos);
    shown = ''; paint(dpr); draw();
  }
  const mid = p => keys[p].x + keys[p].w / 2;
  const box = (x, y, a, b, r) => { cx.beginPath(); cx.roundRect(x, y, a, b, Math.max(0, Math.min(r, a / 2, b / 2))); };
  const text = (s, x, y, size, color, weight = 700) => { cx.font = `${weight} ${size}px Nunito,"Noto Sans TC","Microsoft JhengHei",sans-serif`; cx.fillStyle = color; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(s, x, y); };

  // 不會動的背景先畫好：黃昏的天空、草地、蒲公英、鍵盤
  const bg = document.createElement('canvas');
  function paint(dpr) {
    bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const sky = g.createLinearGradient(0, 0, 0, ky);
    [[0, '#0b2830'], [0.45, '#164750'], [0.8, '#34756f'], [1, '#6ba184']].forEach(([o, c]) => sky.addColorStop(o, c));
    g.fillStyle = sky; g.fillRect(0, 0, W, ky);
    for (const [base, amp, c] of [[0.2, 0.05, '#2b6664'], [0.12, 0.045, '#1f5557'], [0.05, 0.03, '#17464a']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, ky);
      const f = rnd() * 6; for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, ky * (1 - base - amp * Math.sin(x / W * 5 + f)));
      g.lineTo(W, ky); g.fill();
    }
    g.lineCap = 'round';
    for (let i = 0; i < W / 7; i++) { const x = rnd() * W, y = 8 + rnd() * ky * 0.07; g.strokeStyle = rnd() > 0.5 ? '#123c41' : '#1b5055'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, ky); g.quadraticCurveTo(x, ky - y * 0.6, x + (rnd() - 0.3) * 12, ky - y); g.stroke(); }
    for (let i = 0, n = Math.max(4, Math.round(W / 150)); i < n; i++) {
      const x = (i + 0.2 + rnd() * 0.6) * W / n, y = ky * (0.14 + rnd() * 0.24), R = Math.min(30, ky * 0.06) * (0.7 + rnd() * 0.6), tx = x + 10 + rnd() * 16;
      g.strokeStyle = '#123c41'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, ky); g.quadraticCurveTo(x, ky - y * 0.6, tx, ky - y); g.stroke();
      g.strokeStyle = 'rgba(255,253,240,.34)'; g.lineWidth = 0.8;
      for (let k = 0; k < 34; k++) {
        const a = k / 34 * 6.283 + rnd() * 0.1, d = R * (0.86 + rnd() * 0.14), ex = tx + Math.cos(a) * d, ey = ky - y + Math.sin(a) * d;
        g.beginPath(); g.moveTo(tx, ky - y); g.lineTo(ex, ey); for (const b of [-0.5, 0.5]) { g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a + b) * R * 0.2, ey + Math.sin(a + b) * R * 0.2); } g.stroke();
      }
      g.fillStyle = '#123c41'; g.beginPath(); g.arc(tx, ky - y, R * 0.13, 0, 7); g.fill();
    }
    for (let i = 0; i < W / 60; i++) seed(g, rnd() * W, ky * (0.12 + rnd() * 0.6), 4 + rnd() * 5, 0.1 + rnd() * 0.22, 0.2 + rnd() * 0.7);
    g.fillStyle = '#0b2830'; g.fillRect(0, ky, W, H - ky);
  }
  function key(g, p, col) {
    const k = keys[p], y = ky + (col ? 2 : 0), h = kh * (k.b ? 0.6 : 1), x = k.x + (k.b ? 0 : 0.6), kw = k.w - (k.b ? 0 : 1.2);
    const f = g.createLinearGradient(0, y, 0, y + h);
    if (col) { f.addColorStop(0, col[0]); f.addColorStop(1, col[1]); }
    else if (k.b) { f.addColorStop(0, '#0d1f24'); f.addColorStop(0.86, '#24393e'); f.addColorStop(0.9, '#101f23'); f.addColorStop(1, '#081417'); }
    else { f.addColorStop(0, '#cfd2c0'); f.addColorStop(0.1, '#f5f4e6'); f.addColorStop(0.93, '#fdfcf2'); f.addColorStop(1, '#d5d7c4'); }
    g.fillStyle = f; g.beginPath(); g.roundRect(x, y - 4, kw, h + 4, [0, 0, Math.min(5, w / 5), Math.min(5, w / 5)]); g.fill();
  }

  // 一隻手畫成五個圓點，用一條淡淡的弧線連起來：看得出手張多開、有沒有移
  // 圓點高低照手自然放著的樣子排成弧形，黑鍵上的點往上移
  const DOT = { R: '#ffc93c', L: '#86c5f0' }, BAND = { R: '#e08a00', L: '#1f7fc4' }, TIP = [0.86, 0.745, 0.7, 0.735, 0.81], TIPB = 0.48;
  // 手指停在哪個鍵上由 engine 決定：同一個位置裡完全不動
  const PX = x => (x - Engine.wx(LO) + 0.5) * w;
  // 這個時間點的手型：開始彈以前先讓開，或是中途把拇指讓給另一隻手
  function now(h, e, t) {
    const wait = D.hands[h].wait, [x, k] = wait && e === D.hands[h][0] && t < e.t ? [wait, (e.t - t) / 0.3] : e.give ? [e.give.pose, (t - e.give.t + 0.25) / 0.2] : [e.pose, 0], m = Math.max(0, Math.min(1, k));
    return m ? { ...e, pose: e.pose.map((v, j) => v + (x[j] - v) * m), aside: { ...e, pose: x, k: m } } : e;
  }
  function pose(h, e) {
    const dark = new Set([...e.place.of].filter(([q, f]) => isBlack(q) && Math.abs(e.pose[f - 1] - Engine.wx(q)) < 0.1).map(x => x[1]));
    return e.pose.map((x, j) => ({ x: PX(x), y: ky + kh * (dark.has(j + 1) ? TIPB : TIP[j]) }));
  }
  // 「手」的畫法：hand3d.js 把 3D 手擺好，這裡貼到鍵盤上。瀏覽器不能畫 3D 時改用圓點
  const HAND_FILE = { paper: 'hand-paper.js', glove: 'hand-glove.js' }, MAT = { glass: { glass: 1 }, white: { gloss: 1 }, paper: { flat: 1 } }, made = {};
  const make = v => made[v] = makeHand((window.HAND_MODELS || {})[v] || HAND_MODEL, MAT[v]);
  let Hand3D = make('hand');
  const hands = () => opt.view !== 'dot' && Hand3D.ready();
  // 換手的樣子：模型檔選到才下載，載好以前先維持原本的手
  async function wear(v) {
    try {
      if (v !== 'dot' && !made[v]) {
        if (HAND_FILE[v]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = HAND_FILE[v]; s.onload = ok; s.onerror = no; document.head.append(s); });
        if (v === 'glove') { const im = new Image(); im.src = HAND_MODELS.glove.tex; await im.decode(); MAT.glove = { tex: im }; }
        make(v);
      }
    } catch { return; }                                            // 下載失敗就維持原本的手
    if (want !== v) return;                                        // 等下載時又選了別款
    if (v !== 'dot') { Hand3D = made[v]; solved.clear(); }
    opt.view = v; save(); layout(); sync();
  }
  let want = 'hand';
  const SKINS = { white: { R: ['#ffffff', '#f6ecdc', '#a38a66'], L: ['#ffffff', '#e9f0f6', '#6f8ba3'] }, glove: { R: ['#ffe9a8', '#ffd257', '#b98a2a'], L: ['#d5efff', '#8fd0ff', '#3f7fb0'] } };
  const SKIN = { R: ['#fff0c2', '#f7c95c', '#c07f1f'], L: ['#e6f5ff', '#9ccdf0', '#457fae'] }, solved = new Map();
  function grip(h, e) {
    const s = h === 'R' ? -1 : 1, dark = [1, 2, 3, 4, 5].map(f => [...e.place.of].some(([q, g]) => g === f && isBlack(q) && Math.abs(e.pose[f - 1] - Engine.wx(q)) < 0.1)), id = h + e.pose + dark + K.toFixed(2);
    if (!solved.has(id)) solved.set(id, Hand3D.solve(e.pose.map(x => s * (x - Engine.wx(LO) + 0.5)), dark, K));
    return solved.get(id);
  }
  const dim = () => opt.view === 'glass' || opt.view === 'glove';   // 底色深的手，字要用淺色或加圓底
  // 手固定用最大的尺寸畫好，鏡頭拉遠時只縮放圖片，不用每格重畫
  function stamp(h, q) {
    const zoom = w / w0;
    const s = h === 'R' ? -1 : 1, dpr = cv.width / W, memo = stamp[h] || (stamp[h] = { o: document.createElement('canvas') });
    const id = [q.x, q.y, q.yaw, q.up, ...q.tips.flatMap(t => [t.x, t.y, t.z])].map(v => v.toFixed(3)).join() + [cv.width, w0, kh0, hh0, opt.view];
    if (memo.id !== id) {
      const xs = [...q.tips.map(t => t.x * s), q.x * s], x0 = Math.floor(Math.min(...xs)) - 3, x1 = Math.ceil(Math.max(...xs)) + 3, box = { x0, x1, y0: -hh0 / w0, y1: kh0 / w0 }, img = Hand3D.render(q, h === 'R', box, w0 * dpr, (SKINS[opt.view] || SKIN)[h]);
      if (!img) return;
      const o = memo.o, g = o.getContext('2d'); o.width = img.width; o.height = img.height;
      g.shadowColor = 'rgba(10,22,30,.42)'; g.shadowBlur = w0 * 0.32 * dpr; g.shadowOffsetX = w0 * 0.1 * dpr; g.shadowOffsetY = w0 * 0.2 * dpr; g.drawImage(img, 0, 0); g.shadowColor = 'transparent';
      // 手腕往下淡出
      const end = Math.min(o.height, (kh0 + ((opt.view === 'paper' ? 3.9 : 4.6) - q.y) * w0) * dpr), f = g.createLinearGradient(0, end - w0 * 1.5 * dpr, 0, end); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(0, 0, o.width, o.height);
      Object.assign(memo, { id, x: x0, w: x1 - x0 });
    }
    cx.drawImage(memo.o, memo.x * w, ky, memo.w * w, (kh0 + hh0) * zoom);
  }
  function drawHand(h, t) {
    const list = D.hands[h];
    let i = list.findLastIndex(e => e.t <= t + 1e-6); if (i < 0) i = 0;
    const e = now(h, list[i], t), n = list[i + 1];
    const ease = x => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
    const mix = (A, B, k) => A.map((q, j) => ({ x: q.x + (B[j].x - q.x) * k, y: q.y + (B[j].y - q.y) * k }));
    const crossing = x => x && x.mv && (x.mv.type === 'under' || x.mv.type === 'over');
    // 交叉的瞬間：原本的手指還按著，只有要過去的那根手指先到位
    const reach = (a, b) => {
      const A = pose(h, a), B = pose(h, b), g = b.mv.to;
      return A.map((q, j) => j + 1 === g ? B[j] : b.mv.type === 'over' && j ? { ...q, x: B[j].x } : q);
    };
    let P = pose(h, e), cross = 0;
    if (crossing(e) && t < e.t + 0.4) { const k = ease((t - e.t) / 0.4); P = mix(reach(list[i - 1], e), P, k); cross = e.mv.to; }
    if (n && t > e.t) {
      const go = crossing(n) ? Math.min(n.t - e.t, 0.6) : Math.min((n.t - e.t) * 0.55, 0.45), k = ease((t - (n.t - go)) / go);
      if (k) { P = mix(P, crossing(n) ? reach(e, n) : pose(h, n), k); if (crossing(n)) cross = n.mv.to; }
    }
    const solid = hands(); let name = null;
    if (solid) {
      let q = e.aside ? Hand3D.mix(grip(h, list[i]), grip(h, e.aside), e.aside.k, 0) : grip(h, e); const side = h === 'R' ? -1 : 1, go = n && Math.min((n.t - e.t) * 0.55, 0.45), k = n && t > e.t ? ease((t - (n.t - go)) / go) : 0;
      if (k && e.pose.some((x, j) => Math.abs(x - n.pose[j]) > 0.01)) q = Hand3D.mix(q, grip(h, n), k, n.mv.type === 'stay' ? 0 : 1);
      cx.save(); cx.globalAlpha = opt.hand.includes(h) ? 1 : 0.28; stamp(h, q); cx.restore();
      name = { x: (q.x + Math.sin(q.yaw) * 1.9) * w * side, y: ky + kh - (q.y - 1.9) * w };   // 手背中央
      P = q.tips.map(a => ({ x: a.x * w * (h === 'R' ? -1 : 1), y: ky + kh - a.y * w }));
    }
    const down = new Set(D.notes.filter(m => m.h === h && m.t <= t + 1e-6 && t < m.t + m.dur - 0.04 && Math.abs(P[m.f - 1].x - mid(m.p)) < w * 0.4).map(m => m.f));   // 手已經離開的鍵不再標成按著
    const live = opt.hand.includes(h) ? 1 : 0.28, r = Math.max(5.4, Math.min(w * 0.4, kh * 0.1));
    cx.save(); cx.lineCap = cx.lineJoin = 'round';
    // 弧線：穿過五個點的平滑曲線
    cx.beginPath(); cx.moveTo(P[0].x, P[0].y);
    for (let j = 0; j < 4; j++) { const a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(4, j + 2)]; cx.bezierCurveTo(b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6, c.x - (d.x - b.x) / 6, c.y - (d.y - b.y) / 6, c.x, c.y); }
    cx.strokeStyle = BAND[h]; cx.globalAlpha = live * 0.3; cx.lineWidth = r * 1.1; if (!solid) cx.stroke();
    const dot = (j, on) => {
      const q = P[j], R = on ? r * 1.32 : r, hot = cross === j + 1;
      if (solid && !on && !hot && w > 18 && !dim()) return text(j + 1, q.x, q.y + 1, w * 0.46, SOIL, 900);   // 號碼直接寫在指尖
      if (on) { const f = cx.createRadialGradient(q.x, q.y, R * 0.6, q.x, q.y, R * 2.1); f.addColorStop(0, DOT[h] + 'e6'); f.addColorStop(1, DOT[h] + '00'); cx.fillStyle = f; cx.beginPath(); cx.arc(q.x, q.y, R * 2.1, 0, 7); cx.fill(); }
      cx.beginPath(); cx.arc(q.x, q.y, R, 0, 7); cx.fillStyle = hot ? MARK : on ? '#fffdf0' : DOT[h]; cx.fill();
      cx.lineWidth = on ? Math.max(1.6, r * 0.2) : Math.max(1, r * 0.13); cx.strokeStyle = on ? SOIL : '#fffdf0'; cx.stroke();
      text(j + 1, q.x, q.y + R * 0.07, R * 1.3, SOIL, 900);
    };
    // 正在按的手指最後才畫，兩手碰在同一個鍵時才不會被蓋住
    const dots = on => { cx.globalAlpha = live; [0, 1, 2, 3, 4].filter(j => down.has(j + 1) === on).sort((a, b) => (a + 1 === cross) - (b + 1 === cross)).forEach(j => dot(j, on)); cx.globalAlpha = 1; };
    dots(false); cx.globalAlpha = live;
    if (!name || name.y < H - 10) text(h === 'L' ? '左手' : '右手', name ? name.x : (P[0].x + P[4].x) / 2, name ? name.y : ky + kh + hh / 2, Math.max(solid ? 9 : 12, Math.min(17, w * 0.5)), solid && !dim() ? SOIL : solid ? '#fffdf0' : DOT[h]);
    cx.restore();
    return () => dots(true);
  }

  // 簡譜的高低音點：高音點在上面，低音點在下面
  function dots8(p, x, y, fs, color) {
    const o = Math.floor(p / 12) - 5; if (opt.names !== 'num' || !o) return;
    const R = Math.max(1.3, fs * 0.09); cx.fillStyle = color;
    for (let d = 0; d < Math.abs(o); d++) { cx.beginPath(); cx.arc(x + (d - (Math.abs(o) - 1) / 2) * R * 2.8, y + (o > 0 ? -0.66 : 0.6) * fs, R, 0, 7); cx.fill(); }
  }
  // 落下的音符：白色圓圈裡是手指，旁邊的大字是音名
  function sizes(n, hgt) {
    let R = Math.max(7, Math.min(13, w * 0.3)), fs = Math.max(12, Math.min(24, w * 0.5)); const s = base(n), o = opt.names === 'num' ? Math.floor(n.p / 12) - 5 : 0, up = o > 0 ? fs * 0.16 : 0, dn = o < 0 ? fs * 0.2 : 0;
    const tall = hgt > R * 2 + fs + up + dn + 3; if (!tall) { R = Math.min(R, Math.max(6.5, hgt / 2)); fs = Math.min(fs, hgt + 2); }
    cx.font = `900 ${fs}px Nunito,"Noto Sans TC",sans-serif`; const sw = cx.measureText(s).width;
    return { R, fs, s, up, dn, tall, sw, full: sw + R * 2 + 3 };
  }
  function label(n, x, nw, y1, hgt, color) {
    if (hgt < 9) return;
    const { R, fs, s, up, dn, tall, sw, full } = sizes(n, hgt), side = (tall ? sw : full) / 2 + 4;
    x = Math.max(ox + Math.min(side, nw / 2 + 1), Math.min(ox + W - side, x));
    if (!tall) x = Math.max(ox + side, x);
    const plate = (px, py, pw, ph) => { box(px, py, pw, ph, 5); cx.fillStyle = color; cx.fill(); };
    let fx = x, fy = y1 - R - 2, tx = x, ty = fy - R - dn - fs * 0.45;
    if (!tall) { fy = ty = y1 - hgt / 2; fx = x - full / 2 + R; tx = x + full / 2 - sw / 2; if (full + 6 > nw) plate(x - full / 2 - 3, y1 - hgt, full + 6, hgt); if (hgt > fs * 1.2) ty += (up - dn) / 2; }
    else if (sw + 4 > nw) plate(x - sw / 2 - 3, ty - fs * 0.55 - up, sw + 6, fs * 1.1 + up + dn);
    text(s, tx, ty + fs * 0.05, fs, SOIL, 900); dots8(n.p, tx, ty, fs, SOIL);
    cx.beginPath(); cx.arc(fx, fy, R, 0, 7); cx.fillStyle = '#fffdf0'; cx.fill(); cx.lineWidth = Math.min(1.5, R * 0.13); cx.strokeStyle = SOIL; cx.stroke();
    text(n.f, fx, fy + R * 0.07, R * 1.35, SOIL, 900);
  }
  function draw() {
    if (!W) return;
    const pan = aim(pos), beat = ky / VIEW, Y = t => ky - (t - pos) * beat;
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(bg, 0, 0); cx.drawImage(kb, 0, Math.round((ky - 6) * cv.width / W)); cx.restore();
    for (const b of D.bars) { const y = Y(b.t); if (y > 0 && y < ky) { cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(0, y, W, 1); text(b.bar || '', 16, y - 10, 12, '#d5e5da'); } }
    for (const c of D.chords) { const y = Y(c.t); if (y > 0 && y < ky) { const s = c.c.replace('#', '♯').replace(/([A-G])b/g, '$1♭'); cx.font = '700 14px Nunito,"Noto Sans TC",sans-serif'; text(s, 32 + cx.measureText(s).width / 2, y - 10, 14, '#f7f6e9'); } }
    cx.save(); cx.translate(-ox, 0);                                // 以下的位置都是琴鍵上的位置
    for (let p = LO; p <= HI; p++) if (p % 12 === 0 || p % 12 === 5) { cx.fillStyle = `rgba(255,255,255,${p % 12 ? 0.045 : 0.11})`; cx.fillRect(keys[p].x, 0, 1, ky - 4); }
    for (const q of seeds) seed(cx, q.x, q.y, q.s, q.a, 0.25 + Math.sin(q.life + q.r) * 0.3);
    const down = {};
    for (const n of D.notes) {
      const end = n.t + n.dur;
      if (end < pos + 0.03 || n.t > pos + VIEW) continue;
      const act = opt.hand.includes(n.h), k = keys[n.p];
      if (n.t <= pos + 1e-6 && pos < end - 0.04) down[n.p] = COL[n.h];
      const y1 = Math.min(ky, Y(n.t)), y0 = Math.max(-20, Y(end) + 2), hgt = Math.max(3, y1 - y0);
      cx.globalAlpha = act ? 1 : 0.22;
      const on = down[n.p] && n.t <= pos + 1e-6, c = COL[n.h][k.b];
      if (on && act) { const m = k.x + k.w / 2, R = w * 2.6, f = cx.createRadialGradient(m, ky, 0, m, ky, R); f.addColorStop(0, COL[n.h][0] + 'cc'); f.addColorStop(1, COL[n.h][0] + '00'); cx.fillStyle = f; cx.fillRect(m - R, ky - R, R * 2, R); }
      cx.fillStyle = 'rgba(8,30,36,.35)'; box(k.x + 2, y0 + 3, k.w - 2, hgt, 7); cx.fill();
      cx.fillStyle = on ? '#fffbe0' : c; box(k.x + 1, y0, k.w - 2, hgt, 7); cx.fill();
      if (on) { cx.fillStyle = c; cx.globalAlpha *= 0.55; cx.fill(); cx.globalAlpha = act ? 1 : 0.22; }
      if (n.q) { cx.setLineDash([4, 3]); cx.lineWidth = 2; cx.strokeStyle = '#fffdf0'; cx.stroke(); cx.setLineDash([]); text('?', k.x + k.w + 8, y1 - 12, 16, '#fffdf0', 900); }
      if (act || (k.x >= ox && k.x + k.w <= ox + W)) label(n, k.x + k.w / 2, k.w - 2, y1, hgt, c);
      cx.globalAlpha = 1;
    }
    // 交叉與移位標記
    for (const h of ['L', 'R']) if (opt.hand.includes(h)) D.hands[h].forEach((e, i, list) => {
      if (!e.mv || e.t < pos - 0.05 || e.t > pos + VIEW) return;
      const type = e.mv.type, x = type === 'under' || type === 'over';
      if (!x && type !== 'shift') return;
      const q = h === 'R' ? Math.max(...e.ps) : Math.min(...e.ps), k = keys[q], y = Math.min(ky - 14, Y(e.t) - 12);
      if (x) {
        const a = list[i - 1], x0 = mid(a.ps[0]), x1 = mid(e.ps[0]), y0 = Y(a.t) - 14, y1 = Y(e.t);
        const top = Math.max(-20, Y(e.t + e.notes[0].dur) + 2);
        cx.lineWidth = 3; cx.strokeStyle = MARK; box(k.x + 1, top, k.w - 2, Math.min(ky, y1) - top, 7); cx.stroke();
        cx.beginPath(); cx.moveTo(x0, Math.min(ky, y0)); cx.quadraticCurveTo(x0, y1 - 14, x1, y1 - 14); cx.setLineDash([5, 4]); cx.stroke(); cx.setLineDash([]);
      }
      const s = type === 'under' ? '拇指穿過' : type === 'over' ? '跨過拇指' : e.mv.right ? '移 →' : '← 移';
      const m = e.notes.find(a => a.p === q) || e.notes[0], z = sizes(m, m.dur * beat - 2), half = Math.max(k.w, z.tall ? z.sw + 6 : z.full + 6) / 2, tw = x ? 66 : 34, far = half + tw / 2 + 4, c = mid(q);
      let tx = h === 'R' ? c + far : c - far; if (tx + tw / 2 > ox + W || tx - tw / 2 < ox) tx = h === 'R' ? mid(Math.min(...e.ps)) - far : mid(Math.max(...e.ps)) + far;   // 畫面邊緣放不下就換到另一邊
      box(tx - tw / 2, y - 10, tw, 20, 5); cx.fillStyle = x ? MARK : 'rgba(11,40,48,.82)'; cx.fill();
      text(s, tx, y + 1, 13, x ? SOIL : '#f7f6e9');
    });
    // 兩手要按同一個鍵的音
    for (const x of D.shares) { const y = Y(x.t); if (y > 0 && y < ky + 4) { const k = keys[x.p], s = (x.h === 'L' ? '左手' : '右手') + '先放開', tx = x.h === 'L' ? k.x + k.w + 46 : k.x - 46; box(tx - 41, y - 44, 82, 20, 5); cx.fillStyle = MARK; cx.fill(); text(s, tx, y - 33, 13, SOIL); } }
    // 音符從上緣淡出來
    const veil = cx.createLinearGradient(0, 0, 0, 30); veil.addColorStop(0, 'rgba(11,40,48,.9)'); veil.addColorStop(1, 'rgba(11,40,48,0)');
    cx.fillStyle = veil; cx.fillRect(ox, 0, W, 30);
    // 按下去的鍵；旁邊的黑鍵要重畫，才不會被白鍵蓋住
    const hit = Object.keys(down).map(Number);
    for (const p of hit) if (!keys[p].b) { cx.fillStyle = '#0b2830'; cx.fillRect(keys[p].x, ky, w, kh); key(cx, p, [down[p][0], down[p][1]]); }
    for (const p of new Set(hit.flatMap(p => [p - 1, p, p + 1]))) if (keys[p] && keys[p].b) key(cx, p, down[p] ? [down[p][1], down[p][0]] : null);
    cx.fillStyle = MARK; cx.fillRect(ox, ky - 2, W, 3);
    [drawHand('L', pos), drawHand('R', pos)].forEach(f => f());
    // 鍵名寫在白鍵上端、兩個黑鍵中間，才不會被手遮住
    if (w > 11) for (let p = LO; p <= HI; p++) if (!keys[p].b && seen(keys[p])) {
      const l = isBlack(p - 1) && p > LO ? 0.3 : 0, q = isBlack(p + 1) && p < HI ? 0.3 : 0, fs = Math.max(9, Math.min(20, w * 0.46)), x = mid(p) + (l - q) * w / 2, y = ky + 7 + fs * 0.85, c = p === 60 ? '#c23a22' : SOIL;
      text(base({ p }), x, y, fs, c, p % 12 ? 700 : 900); dots8(p, x, y, fs * 1.05, SOIL);
    }
    cx.restore();
    if (Math.abs(pan) > 0.01) { const a = pan > 0, s = a ? '畫面往右 →' : '← 畫面往左', x = a ? W - 52 : 52; box(x - 46, ky + kh / 2 - 12, 92, 24, 12); cx.fillStyle = 'rgba(11,40,48,.86)'; cx.fill(); text(s, x, ky + kh / 2 + 1, 13, '#f7f6e9'); }
    info();
  }
  let shown = '';
  // 句子太長就把字縮小一點，不要切掉
  function fit(p) {
    p.style.fontSize = ''; const box = p.parentElement, over = () => p.scrollWidth > p.clientWidth + 1 || (p.nextElementSibling ? p.scrollHeight > p.clientHeight + 1 : box.scrollHeight > box.clientHeight + 1);
    for (let s = parseFloat(getComputedStyle(p).fontSize); s > 9 && over();) p.style.fontSize = (s -= 0.5) + 'px';
  }
  function info() {
    const b = D.bars.findLast(x => x.t <= pos + 1e-6) || D.bars[0], s = secAt(pos), c = D.chords.findLast(x => x.t <= pos + 1e-6 && x.t >= b.t);
    const say = h => {
      const now = D.notes.filter(n => n.h === h && n.t <= pos + 1e-6 && pos < n.t + n.dur - 0.04).map(n => `${FN[n.f]}(${n.f})按${spoken(n)}`).join('、') || '休息';
      const l = D.hands[h], i = l.findIndex(e => e.t > pos + 1e-6);
      return [now, i < 0 ? '彈完了' : i ? advice(l[i - 1], l[i], h) : ready(l[0]), i > 0 && /under|over/.test(l[i].mv.type)];
    };
    const L = say('L'), R = say('R'), key = [b.t, s, c && c.c, L, R].join('|');
    secs.forEach((x, i) => { x.i.style.width = 100 * Math.max(0, Math.min(1, (pos - x.t) / (x.end - x.t))) + '%'; });
    if (key === shown) return; shown = key;
    $('now').textContent = `${secs[s].name}，第 ${b.bar} 小節`.replace('第 0 小節', '弱起');
    $('chord').textContent = c ? c.c.replace('#', '♯').replace(/([A-G])b/g, '$1♭') : '';
    for (const [id, name, v] of [['pl', '左手', L], ['pr', '右手', R]]) {
      const [now, next] = $(id).children;
      now.textContent = `${name}現在：${v[0]}`; next.textContent = `接下來：${v[1]}`; next.className = v[2] ? 'x' : ''; fit(now); fit(next);
    }
    secs.forEach((x, i) => x.b.setAttribute('aria-current', i === s));
  }

  // ── 操作 ──
  $('title').textContent = S.title;
  secs.forEach(s => { s.b = document.createElement('button'); s.b.textContent = s.name; s.b.style.flex = `${s.end - s.t} 1 0`; s.i = document.createElement('i'); const tr = document.createElement('s'); tr.append(s.i); s.b.append(tr); s.b.onclick = () => seek(s.t); $('secs').append(s.b); });
  for (const [bar, q] of QUESTIONS) {
    const li = document.createElement('li'), bt = document.createElement('button'), sp = document.createElement('span');
    bt.textContent = `第 ${bar} 小節`; sp.textContent = q; li.append(bt, sp); $('qs').append(li);
    bt.onclick = () => { play(false); seek(D.bars.find(b => b.bar === bar).t); scrollTo({ top: 0 }); };
  }
  // 小圖：八個白鍵，實心是按下去的手指，空心是原本的位置
  const DY = [0, 80, 68, 62, 67, 76];                               // 圖解裡每根手指的高度，跟鍵盤上的弧形一樣
  const pic = (dots, arrow, hand = 'R') => {
    const at = ([f, k]) => [k * 30 + 15, DY[f]], join = l => { const q = l.map(at).sort((a, b) => a[0] - b[0]); return q.length < 2 ? '' : 'M' + q[0] + q.slice(1).map((c, i) => { const a = q[Math.max(0, i - 1)], b = q[i], d = q[Math.min(q.length - 1, i + 2)]; return `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (d[0] - b[0]) / 6} ${c[1] - (d[1] - b[1]) / 6} ${c}`; }).join(''); };
    return `<svg viewBox="0 -14 240 142" aria-hidden="true"><defs><marker id="ar" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d9472e"/></marker></defs>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 30 + 1}" y="8" width="28" height="96" rx="4" fill="#fffef6" stroke="#c9cdb9" stroke-width="1.5"/>`).join('')}<path d="${join(dots.filter(d => d[2]))}" fill="none" stroke="${BAND[hand]}" stroke-opacity=".3" stroke-width="13" stroke-linecap="round"/>${dots.map(d => { const [x, y] = at(d); return `<circle cx="${x}" cy="${y}" r="11.5" fill="${d[2] ? DOT[hand] : '#fffef6'}" stroke="${d[2] ? '#fffdf0' : BAND[hand]}" stroke-width="1.5" ${d[2] ? '' : 'stroke-dasharray="3 3"'}/><text x="${x}" y="${y + 5.3}" text-anchor="middle" font-size="15" font-weight="900" font-family="Nunito,sans-serif" fill="#12343a">${d[0]}</text>`; }).join('')}${arrow ? `<path d="${arrow}" fill="none" stroke="#d9472e" stroke-width="4" marker-end="url(#ar)"/>` : ''}</svg>`;
  };
  const PIC = {
    stay: pic([[1, 1, 1], [2, 2, 1], [3, 3, 1], [4, 4, 1], [5, 5, 1]]),
    open: pic([[1, 0, 1], [2, 2, 1], [3, 4, 1], [4, 5, 1], [5, 7, 1]]),
    swing: pic([[5, 0], [2, 3, 1], [1, 7, 1]], 'M20 52C70 6 160 6 218 56', 'L'),
    shift: pic([[1, 0], [2, 1], [3, 2], [1, 4, 1], [2, 5, 1], [3, 6, 1]], 'M45 34H190'),
    under: pic([[1, 1], [2, 2, 1], [3, 3, 1], [1, 4, 1]], 'M45 98C62 126 116 126 131 100'),
    over: pic([[3, 5], [1, 3, 1], [3, 2, 1]], 'M165 42C160 -8 82 -8 76 40')
  };
  // 動作說明，每種附這首歌裡的第一個例子
  {
    const all = ['R', 'L'].flatMap(h => D.hands[h].filter(e => e.mv).map(e => ({ h, e })));
    const n = all.filter(x => /under|over/.test(x.e.mv.type)).length;
    $('count').textContent = n ? `這首歌只有 ${n} 個地方要交叉，其他時候手指都照順序排好就行。` : '這首歌完全不用交叉手指。';
    const kind = e => e.mv.type === 'stay' && wide(e) >= 7 ? 'open' : e.mv.type;
    for (const [type, name, words] of [
      ['stay', '手不用移', '每根手指先停在自己要管的鍵上，輪到哪根就按哪根，整隻手不動。'],
      ['open', '手張開不動', '從拇指到小指跨八個鍵，手先張開放好再彈。撐不到的話，彈完一邊就放開，整隻手跟著往另一邊移，踩著延音踏板聲音就不會斷。'],
      ['swing', '手腕擺過去', '左手常用。最低音和最高音離太遠，手撐不住，所以按完低音就放開小指，手腕帶著手往另一邊擺。'],
      ['shift', '整隻手移位', '手抬起來，整隻搬到新的位置再放下，手指沒有交叉。音符旁會寫「移」和方向。'],
      ['under', '拇指穿過', '別的手指還按著，拇指從手掌下面鑽過去按下一個鍵，然後整隻手再跟過去。'],
      ['over', '跨過拇指', '拇指還按著，食指、中指或無名指從拇指上面越過去。']]) {
      const li = document.createElement('li'), bt = document.createElement('button'), h3 = document.createElement('h3'), pp = document.createElement('p');
      const x = all.find(y => kind(y.e) === type && y.e.t > 1 && y.e.f.length === 1);
      h3.textContent = name; pp.textContent = words; bt.textContent = x ? '看示範' : '這首沒有用到'; bt.disabled = !x;
      if (x) bt.onclick = () => show(x.h, x.e);
      li.innerHTML = PIC[type]; li.append(h3, pp, bt); $('ms').append(li);
    }
  }
  const save = () => { try { localStorage.setItem('piano-fingering', JSON.stringify(opt)); } catch (e) { } };
  const sync = () => { $('speed').value = opt.speed; $('sv').textContent = opt.speed + '%'; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', opt[b.dataset.k] === b.dataset.v)); $('loop').checked = opt.loop; shown = ''; draw(); };
  $('speed').oninput = e => { opt.speed = +e.target.value; save(); hush(); sync(); };
  document.querySelectorAll('.seg button').forEach(b => { b.onclick = () => { if (b.dataset.k === 'view') { wear(want = b.dataset.v); return; } opt[b.dataset.k] = b.dataset.v; save(); if (b.dataset.k === 'hand') { hush(); layout(); } sync(); }; });
  $('loop').onchange = e => { opt.loop = e.target.checked; save(); };
  const early = $('play').dataset.early; delete $('play').dataset.early;   // 還在載入時就按了播放
  $('play').onclick = () => play(!playing);
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  // 全螢幕；瀏覽器不給就改成頁面內放大
  const app = $('app');
  const isFull = () => !!document.fullscreenElement || document.body.classList.contains('big');
  const mark = () => {
    const on = isFull();
    $('ficon').setAttribute('d', on ? 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
    $('full').setAttribute('aria-label', on ? '離開全螢幕' : '全螢幕'); $('full').title = (on ? '離開全螢幕' : '全螢幕') + '（F）';
  };
  async function full() {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => { });
    else if (document.body.classList.contains('big')) document.body.classList.remove('big');
    else try { await app.requestFullscreen(); } catch (e) { document.body.classList.add('big'); scrollTo({ top: 0 }); }
    mark();
  }
  $('full').onclick = full; document.addEventListener('fullscreenchange', mark);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); full(); return; }
    if (e.target.type === 'range') return;
    if (e.key === ' ' ) { e.preventDefault(); if (e.target.blur) e.target.blur(); play(!playing); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  });
  cv.onpointerdown = e => { play(false); drag = { y: e.clientY, p: pos }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (drag && !e.buttons) drag = null; if (drag) seek(drag.p + (e.clientY - drag.y) / (ky / VIEW)); };
  cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = () => { drag = null; };
  // 切回這一頁時，把被系統暫停的聲音叫醒
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (!document.hidden && playing) audio(); });
  window.claude?.hot?.snapshot(() => ({ pos }));
  if (!['hand', 'dot'].includes(opt.view)) { want = opt.view; opt.view = 'hand'; wear(want); }
  const start = d => { if (d && typeof d.pos === 'number') pos = Math.min(D.total, d.pos); sync(); new ResizeObserver(layout).observe(cv); layout(); if (early) play(true); document.fonts?.load('900 16px Nunito').then(() => draw()).catch(() => { }); };
  if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}
