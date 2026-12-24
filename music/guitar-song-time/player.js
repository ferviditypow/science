{
  const $ = id => document.getElementById(id), D = Guitar.build(), { FN } = Guitar;
  const LC = { T: '#f3ead8', 1: '#ff8a65', 2: '#ffd54a', 3: '#6fd0e8', 4: '#a5e06e' };   // 左手手指顏色
  const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const opt = { speed: 50, loop: 'off', hits: true, click: false, front: false, hand: true, three: false, cam: { az: -14, el: 12, zoom: 1, roll: false } };
  try { Object.assign(opt, JSON.parse(localStorage.getItem('guitar-song-time') || '{}')); } catch (e) { }
  if (opt.v !== 2) { opt.v = 2; opt.front = false; }                // 平面版預設改成自己低頭看，舊的紀錄只覆蓋這一次
  // 一打開就是 3D、整把琴的角度，不沿用上次轉到一半的角度
  const HOME = { az: 14, el: 36, zoom: 4.15, roll: true, at: 'home' }; opt.three = true; opt.cam = { ...HOME };
  const save = () => { try { localStorage.setItem('guitar-song-time', JSON.stringify(opt)); } catch (e) { } };
  let pos = 4, playing = false, watch = null;

  // 同一格同時有兩根以上的手指：編號小的靠琴頭、大的靠琴身
  for (const h of D.holds) { const g = [...new Set(D.holds.filter(o => o.f === h.f && o.a < h.b && o.b > h.a).map(o => o.lf))].sort((a, b) => (a === 'T' ? 0 : a) - (b === 'T' ? 0 : b)); h.d = g.length > 1 ? (g.indexOf(h.lf) / (g.length - 1) - 0.5) * 0.36 - 0.06 : 0; }

  // ── 段落 ──
  const secs = []; let from = 0;
  for (const [b, name] of SONG.sections) { const i = D.bars.findIndex((x, k) => k >= from && x.bar === b); secs.push({ name, t: D.bars[i].t }); from = i + 1; }
  secs.forEach((s, i) => { s.end = secs[i + 1]?.t ?? D.total; });
  const secAt = t => Math.max(0, secs.findLastIndex(s => s.t <= t + 1e-6)), barAt = t => D.bars[Math.min(D.bars.length - 1, Math.floor(t / 4 + 1e-6))];
  const evAt = t => { let i = D.ev.findLastIndex(e => e.t <= t + 1e-4); return i; };

  // ── 聲音：撥弦模型（Karplus–Strong） ──
  let ac = null, bus, bufs = {}, strings = {}, noise;
  function audio() {
    if (ac && ac.state === 'closed') ac = null;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); bus = ac.createGain();
      const low = ac.createBiquadFilter(), mid = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor(), wet = ac.createGain(), room = ac.createConvolver();
      low.type = 'peaking'; low.frequency.value = 110; low.gain.value = 4; low.Q.value = 1.2;
      mid.type = 'peaking'; mid.frequency.value = 230; mid.gain.value = 3; mid.Q.value = 1;
      const n = ac.sampleRate * 1.3 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
      room.buffer = ir; wet.gain.value = 0.09;
      bus.connect(low).connect(mid).connect(comp).connect(ac.destination); mid.connect(room).connect(wet).connect(comp);
      noise = ac.createBuffer(1, ac.sampleRate * 0.3 | 0, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => { });
  }
  // 音色先趁空檔算好，第一次按播放才不會卡住
  const SR = 44100, todo = [...new Set(D.ev.flatMap(e => e.notes.map(n => n.p)))];
  const prep = () => { const p = todo.shift(); if (p === undefined) return; try { pluck(p); } catch (e) { return; } setTimeout(prep, 30); };
  setTimeout(prep, 600);
  function pluck(p) {
    if (bufs[p]) return bufs[p];
    const sr = SR, hz = 440 * 2 ** ((p - 69) / 12), D0 = sr / hz - 0.5, N = Math.floor(D0), fr = D0 - N, len = sr * 3 | 0;
    const b = new AudioBuffer({ length: len, sampleRate: sr }), y = b.getChannelData(0), ex = new Float32Array(N + 2), g = 0.001 ** (1 / (hz * (4.6 - (p - 40) * 0.05)));
    let lp = 0, m = 0; for (let i = 0; i < ex.length; i++) { lp += 0.42 * (Math.random() * 2 - 1 - lp); ex[i] = lp; m += lp; } m /= ex.length;
    const pk = Math.max(1, Math.round(N * 0.18)), at = i => i < 0 ? 0 : y[i];
    let mx = 0;
    for (let i = 0; i < len; i++) {
      const a = at(i - N) * (1 - fr) + at(i - N - 1) * fr, c = at(i - N - 1) * (1 - fr) + at(i - N - 2) * fr;
      y[i] = (i <= N ? ex[i] - m - (i >= pk ? (ex[i - pk] - m) * 0.8 : 0) : 0) + g * 0.5 * (a + c);
      mx = Math.max(mx, Math.abs(y[i]));
    }
    for (let i = 0; i < len; i++) y[i] *= 0.9 / mx * Math.min(1, (len - i) / (sr * 0.2));
    return bufs[p] = b;
  }
  const stopS = (s, t) => { const x = strings[s]; if (x) { x.g.gain.setTargetAtTime(0, t, 0.018); try { x.o.stop(t + 0.15); } catch (e) { } strings[s] = null; } };
  function hit(t, type, f, q, v, dec) {
    const o = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    o.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
    o.connect(b).connect(g).connect(bus); o.start(t); o.stop(t + 0.3);
  }
  function soundEv(e, when) {
    if (!ac) return;
    const t = Math.max(ac.currentTime, when);
    for (const s of e.x) stopS(s, t);
    if (opt.hits) {
      if (e.x.length === 1 && e.x[0] !== 3) { hit(t, 'bandpass', 1900, 0.9, 0.5, 0.05); hit(t, 'lowpass', 260, 1, 0.5, 0.08); }
      if (e.x.length === 6) hit(t, 'bandpass', 900, 0.7, 0.5, 0.08);
      if (e.golpe) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(72, t + 0.09); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.22); }
    }
    [...e.notes].sort((a, b) => b.s - a.s).forEach((n, i) => {
      const at = t + (e.arp ? i * 0.16 : e.strum ? i * 0.022 : i * 0.004), o = ac.createBufferSource(), g = ac.createGain();
      const soft = n.tech && 'hps'.includes(n.tech), top = n === e.notes[0];
      stopS(n.s, at); o.buffer = pluck(n.p); g.gain.value = (soft ? 0.3 : top ? 0.62 : 0.42);
      if (n.tech === '/' || n.tech === 's') { o.playbackRate.setValueAtTime(2 ** (-(n.tech === 's' ? 1 : 2) / 12), at); o.playbackRate.exponentialRampToValueAtTime(1, at + 0.08); }
      if (n.tech === '\\') { o.playbackRate.setValueAtTime(2 ** (2 / 12), at); o.playbackRate.exponentialRampToValueAtTime(1, at + 0.08); }
      o.connect(g).connect(bus); o.start(at); strings[n.s] = { o, g };
    });
  }
  const tick1 = (t, one) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = one ? 1650 : 1100; g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.06); };
  const hush = () => { if (ac) for (let s = 1; s < 7; s++) stopS(s, ac.currentTime); };

  // ── 播放 ──
  const bps = () => SONG.bpm * opt.speed / 6000;
  const range = () => { if (opt.loop === 'bar') { const b = barAt(loopAt); return [b.t, b.t + 4]; } if (opt.loop === 'sec') { const s = secs[secAt(loopAt)]; return [s.t, s.end]; } return [0, D.total]; };
  let last = 0, sched = 0, beatS = 0, loopAt = pos, raf = 0, began = 0;
  function play(on) {
    if (on === playing) return;
    cancelAnimationFrame(raf); playing = on; $('play').textContent = on ? '暫停' : '播放';   // 先換按鈕的字，馬上看得到有按到
    if (!on) { hush(); draw(); return; }
    try { audio(); } catch (e) { ac = null; }                        // 聲音開不了，畫面照樣要能播
    const [a, z] = range(), first = D.ev[0].t, end = D.ev.at(-1).t;
    if (pos >= D.total - 0.01 || opt.loop === 'off' && pos > end + 0.05) pos = 0;   // 最後一個音已經彈過了：從頭開始
    if (pos < first - 0.5 && !(opt.loop !== 'off' && z <= first)) pos = first - 0.5;   // 開頭三拍沒有音，不要讓人以為沒反應
    loopAt = Math.min(pos, D.total - 0.01); sched = pos - 1e-4; beatS = Math.ceil(pos - 1e-4) - 1; last = began = performance.now(); raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!playing) return;
    raf = requestAnimationFrame(frame);                              // 先排下一次，這一次畫錯也不會整個停住
    if (ac && ac.state !== 'running' && now - began < 400) { last = now; return; }   // 聲音還在啟動，等它一下，第一個音才不會漏掉
    pos += Math.max(0, Math.min(0.25, (now - last) / 1000)) * bps(); last = Math.max(last, now);   // 手機給的時間可能比按下去還早，不能倒退
    const [a, z] = range();
    if (pos >= z) { if (opt.loop === 'off') { pos = D.total; play(false); return; } pos = a + (pos - z); sched = a - 1e-4; beatS = a - 1; }
    const to = Math.min(z - 1e-6, pos + 0.13 * bps());
    if (ac && ac.state !== 'running') { if (ac.state !== 'closed') ac.resume().catch(() => { }); }
    else if (ac) {
      for (const e of D.ev) if (e.t > sched && e.t <= to) soundEv(e, ac.currentTime + (e.t - pos) / bps());
      if (opt.click) while (beatS + 1 <= to) { beatS++; tick1(ac.currentTime + Math.max(0, beatS - pos) / bps(), beatS % 4 === 0); }
    }
    if (to > sched) sched = to;
    draw();
  }
  function seek(t) { pos = Math.max(0, Math.min(D.total, t || 0)); loopAt = Math.min(pos, D.total - 0.01); sched = pos - 1e-4; beatS = Math.ceil(pos - 1e-4) - 1; hush(); draw(); }
  function step(d) {
    play(false); audio();
    const e = d > 0 ? D.ev.find(x => x.t > pos + 1e-3) : D.ev.findLast(x => x.t < pos - 1e-3); if (!e) return;
    seek(e.t); soundEv(e, ac ? ac.currentTime : 0);
  }
  // 點譜跳過去：播放中就從那個音接著播，暫停時停在那個音並彈給你聽
  function hop(e) { if (!e) return; audio(); seek(e.t); if (!playing) soundEv(e, ac ? ac.currentTime : 0); }
  // 全譜上的小節會彈兩次時：跳到和目前同一輪的那次；已經停在那個音，再點一次就換另一輪
  function hopScore(bar, slot) {
    const l = D.ev.filter(e => e.bar === bar), near = Math.min(...l.map(e => Math.abs(e.slot - slot))), c = l.filter(e => Math.abs(e.slot - slot) === near); if (!c.length) return;
    const here = c.findIndex(e => Math.abs(e.t - pos) < 0.02), second = D.bars.find((x, i) => i && x.bar < D.bars[i - 1].bar)?.t ?? 1e9;
    hop(here >= 0 && !playing ? c[(here + 1) % c.length] : c.length > 1 && pos >= second ? c[1] : c[0]);
  }
  const jump = (t, how = {}) => { play(false); Object.assign(opt, how); save(); sync(); seek(t); $('app').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); play(true); };

  // ── 畫面 ──
  const cv = $('cv'), cx = cv.getContext('2d'); let W = 0, H = 0, bg = null, cam = 0, B = {}, tabCache = {};
  const nf = () => W > 820 ? 7 : 5;
  function layout() {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; if (!W || !H) return;
    cv.width = W * k; cv.height = H * k; cx.setTransform(k, 0, 0, k, 0, 0);
    // 先保證六線譜放得下（全高 14.4 個弦距，含符桿、橫槓、拍子），剩下的才給指板
    const tab = Math.max(14.4 * 9, Math.min(14.4 * 20, H * 0.24)), bh = Math.max(120, Math.min(H - tab, W * (opt.three ? 0.95 : opt.hand ? 0.8 : 0.55))), g = Math.min(84, opt.hand ? bh / 9.9 : (bh - 46) / 5.9);
    B = { h: bh, g, y0: opt.hand ? bh - 7.07 * g : 32 + (bh - 46 - 5 * g) / 2, nx: W > 600 ? 92 : 62, hx: W * (W > 820 ? 0.78 : 0.74), k };
    B.tg = Math.min(26, (H - bh) / 14.4); B.ty = bh + 3.9 * B.tg + Math.max(0, (H - bh - 14.4 * B.tg) / 2); B.px = Math.max(64, W * 0.2); B.bw = Math.max(110, W / 9, B.tg * 7); tabCache = {};
    $('orb').style.height = bh + 'px';
    readTheme(); paintBg(); plan = null; fitSay(); draw();
  }
  // 手打開時上方多留一點空間給手背
  const sy = s => B.y0 + (s - 1) * B.g;
  const P = f => (1 - 2 ** (-f / 26));
  const fx = f => B.nx + (P(f) - P(cam)) / (P(cam + nf()) - P(cam)) * (B.hx - B.nx);
  const dotX = (f, d = 0) => f ? fx(f - 1) * (0.36 - d) + fx(f) * (0.64 + d) : B.nx - 16;   // d：同一格有兩根手指時左右錯開
  // 從對面看：整塊指板（連同手）轉 180 度，不能用鏡射，鏡射會把左手變成右手。字再轉回來
  let turned = false;
  const txt = (s, x, y, z, c, w = 700, al = 'center') => { cx.font = `${w} ${z}px ${FONT}`; cx.fillStyle = c; cx.textAlign = al; cx.textBaseline = 'middle'; if (turned) { cx.save(); cx.translate(x, y); cx.rotate(Math.PI); cx.fillText(s, 0, 0); cx.restore(); } else cx.fillText(s, x, y); };
  const ring = (x, y, r, fill, stroke, lw = 2) => { cx.beginPath(); cx.arc(x, y, r, 0, 7); if (fill) { cx.fillStyle = fill; cx.fill(); } if (stroke) { cx.strokeStyle = stroke; cx.lineWidth = lw; cx.stroke(); } };
  function paintBg() {                                  // 背景只畫一次
    bg = document.createElement('canvas'); bg.width = W * B.k; bg.height = B.h * B.k; const c = bg.getContext('2d'); c.scale(B.k, B.k);
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    // 琴頸後面是深色背景，右邊是 L.Luthier 的琴身：高音側缺角、低音側兩塊音孔、指板末端斜切（寬度壓縮過）
    let g = c.createLinearGradient(0, 0, 0, B.h); g.addColorStop(0, '#143735'); g.addColorStop(1, '#2f6d67'); c.fillStyle = g; c.fillRect(0, 0, W, B.h);
    const t = B.y0 - B.g * 0.62, b = B.y0 + 5.62 * B.g, m = B.y0 + 2.5 * B.g, E = W - B.hx, X = v => B.hx + E * v, u = B.g; B.cx = X(0.62);
    const body = new Path2D(); body.moveTo(W + 9, B.h + 9); body.lineTo(X(-0.02), B.h + 9); body.quadraticCurveTo(X(-0.17), b + u * 0.5, X(-0.18), b - u); body.lineTo(X(-0.14), t + u * 0.4); body.bezierCurveTo(X(-0.02), t - u * 0.1, X(0.12), t - u * 0.5, X(0.2), t - u * 1.5); body.bezierCurveTo(X(0.27), t - u * 2.5, X(0.3), t - u * 3.4, X(0.55), t - u * 3.6); body.bezierCurveTo(X(0.75), t - u * 3.7, X(0.9), t - u * 3.4, W + 9, t - u * 3.2); body.closePath();
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 16; c.fillStyle = '#e3b878'; c.fill(body); c.restore();
    c.save(); c.clip(body); g = c.createLinearGradient(0, 0, 0, B.h); g.addColorStop(0, '#d9a765'); g.addColorStop(0.5, '#ecc68a'); g.addColorStop(1, '#dcae6d'); c.fillStyle = g; c.fillRect(0, 0, W, B.h);
    c.lineWidth = 1; for (let y = 0; y < B.h; y += 2.2 + rnd() * 3) { c.strokeStyle = `rgba(130,74,24,${0.06 + rnd() * 0.13})`; c.beginPath(); c.moveTo(X(-0.2), y); c.lineTo(W, y + rnd() * 3 - 1.5); c.stroke(); }
    c.strokeStyle = '#f3dfb6'; c.lineWidth = 11; c.stroke(body); c.strokeStyle = '#4a1f12'; c.lineWidth = 8; c.stroke(body);
    // 音孔：下緣斜斜貼著 6 弦，中間留一條木條
    c.lineJoin = 'round'; for (const q of [[[0.1, 0.62], [0.5, -0.02], [0.5, 4], [0.1, 4]], [[0.58, -0.12], [0.76, -0.2], [0.88, 0.3], [0.92, 4], [0.58, 4]]]) { const p = new Path2D(); q.forEach(([x, y], k) => p[k ? 'lineTo' : 'moveTo'](X(x), B.y0 + 5 * u + 14 + (y + 0.12) * u)); p.closePath(); c.strokeStyle = '#a8743c'; c.lineWidth = 13; c.stroke(p); c.strokeStyle = c.fillStyle = '#1a0d09'; c.lineWidth = 9; c.stroke(p); c.fill(p); }
    c.restore();
    const fb = new Path2D(); fb.moveTo(0, t); fb.lineTo(X(0.36), t); fb.lineTo(X(0.36), m - 2); fb.lineTo(X(0.3), m + u * 0.35); fb.lineTo(X(0.04), b); fb.lineTo(0, b); fb.closePath(); B.fb = fb;
    c.save(); c.shadowColor = 'rgba(20,8,2,.55)'; c.shadowBlur = 9; c.shadowOffsetY = 4 * B.k; c.fillStyle = '#1d1c22'; c.fill(fb); c.restore();
    c.save(); c.clip(fb); g = c.createLinearGradient(0, t, 0, b); g.addColorStop(0, '#2b2a33'); g.addColorStop(0.5, '#1f1e25'); g.addColorStop(1, '#17161b'); c.fillStyle = g; c.fillRect(0, t, W, b - t);
    for (let i = 0; i < 90; i++) { const y = t + rnd() * (b - t), x = rnd() * W; c.strokeStyle = rnd() > 0.5 ? 'rgba(0,0,0,.35)' : 'rgba(150,140,165,.1)'; c.lineWidth = 0.6 + rnd() * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40 + rnd() * W * 0.3, y + rnd() * 3 - 1.5); c.stroke(); }
    // 看得到的最後一格之後，琴格越來越密
    for (let k = 0, x = X(0.1); x < X(0.35); x += E * 0.075 * 0.93 ** k++) { c.fillStyle = '#cfc7b4'; c.fillRect(x, t, 2.6, b - t); }
    c.restore();
  }
  // 畫布不認得 light-dark()，先讓瀏覽器把主題色算成實際顏色
  const probe = document.createElement('i'); probe.hidden = true; document.body.append(probe);
  let theme = [];
  const readTheme = () => { theme = ['--ink', '--tab', '--bg', '--acc', '--dim'].map(v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; }); };
  function camGoal(pos) {
    let hi = 0, lo = 99; for (const h of D.holds) if (h.a < pos + 1.2 && h.b > pos) { hi = Math.max(hi, h.f); lo = Math.min(lo, h.f); }
    const want = hi > nf() ? Math.max(0, Math.min(lo - 1, hi - nf())) : 0, on = D.holds.filter(h => h.a <= pos + 1e-4 && h.b > pos + 1e-4).map(h => h.f); if (!on.length) return want;
    return Math.max(0, Math.min(Math.min(...on) - 1, Math.max(want, Math.max(...on) > nf() ? Math.max(...on) - nf() + 1 : 0)));   // 正在按的格一定要看得到
  }
  // ── 半透明的左手 ──
  const HAND = makeFretHand(HAND_MODEL), LEAD = 0.3, J = { T: 0, 1: 1, 2: 2, 3: 3, 4: 4 }, tracks = [0, 1, 2, 3, 4].map(j => D.holds.filter(h => J[h.lf] === j).sort((a, b) => a.a - b.a));
  for (const h of D.holds) { h.tech = D.ev.find(e => Math.abs(e.t - h.a) < 1e-6 && e.notes.some(n => n.lf === h.lf && n.f === h.f))?.notes.find(n => n.lf === h.lf && n.f === h.f).tech || ''; h.pull = D.ev.some(e => Math.abs(e.t - h.b) < 1e-6 && e.notes.some(n => n.tech === 'p' && n.lf !== h.lf && h.at.some(a => a.s === n.s))); }
  let plan = null, layer = null;
  const mm = () => Math.min(B.g / 9, (B.hx - B.nx) / nf() / 23), ease = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
  // 手的幾何（公釐）：平面版跟著畫面的格寬，3D 版用真的吉他比例
  const S3 = makeScene(HAND_MODEL), gx = (f, d = 0) => opt.three ? (f ? S3.fret(f - 1) * (0.36 - d) + S3.fret(f) * (0.64 + d) : -12) : dotX(f, d) / mm(), gs = () => opt.three ? S3.SP : B.g / mm();
  if (!S3.ready()) opt.three = false;                              // 開不了 3D 的瀏覽器用平面版
  // 按住某一格時指尖的位置（公釐）；封閉時指尖放在最粗的那條弦，手指放平
  const press = (h, t, f = h.f) => { const s = Math.max(...h.at.filter(a => a.a <= t + 1e-4).map(a => a.s), h.at[0].s), many = h.at.filter(a => a.a <= t + 1e-4).length > 1; let to = s, k = 0; for (const a of h.at) if (a.a > t + 1e-4 && a.a - t < 0.2 && a.s > to) { to = a.s; k = ease(1 - (a.a - t) / 0.2); } return { j: J[h.lf], x: gx(f, h.d), y: (lerp(s, to, k) - 1) * gs() + (many ? 3 : 0), z: (many ? 5 : 6) + (opt.three ? 2 : 0), flat: many }; };
  // 手掌位置：能用同一個位置彈完的音就不移動，按不到才換位
  function makePlan() {
    const keep = cam, times = [...new Set(D.holds.flatMap(h => [h.a, ...h.at.map(a => a.a)]))].sort((a, b) => a - b), edge = -0.62 * gs(), out = []; let g = null;
    for (const t of times) {
      const live = D.holds.filter(h => h.a <= t + 1e-4 && h.b > t + 1e-4); if (!live.length) continue;
      cam = opt.three ? 0 : Math.max(0, camGoal(t));
      const T = live.map(h => press(h, t)), all = g && g.cam === cam ? [...g.T, ...T.filter(a => !g.T.some(b => a.j === b.j && Math.abs(a.x - b.x) < 0.5 && a.y === b.y))] : null;
      if (all) { if (all.length === g.T.length) continue; const q = HAND.solve(all, edge, g.q); if (q.worst <= Math.max(0.1, g.q.worst + 0.02, HAND.solve(T, edge, null).worst + 0.02)) { g.T = all; g.q = q; continue; } }
      const q = HAND.solve(T, edge, g && g.cam === cam ? g.q : null); out.push(g = { t, cam, T, q });
    }
    for (const g of out) { cam = g.cam; g.f = Math.round(cam) + 2; g.dx = g.q.x - gx(g.f); }
    cam = keep; return out;
  }
  const palmAt = g => ({ ...g.q, x: gx(g.f) + g.dx });
  function handState() {
    plan ||= makePlan();
    const i = Math.max(0, plan.findLastIndex(g => g.t <= pos + 1e-4)), g = plan[i], n = plan[i + 1]; let q = palmAt(g);
    if (n && n.t - pos < LEAD * 1.4) { const w = Math.min(LEAD * 1.4, n.t - g.t), k = ease(Math.max(0, 1 - (n.t - pos) / w)), z = palmAt(n); q = Object.fromEntries(['x', 'y', 'z', 'yaw', 'pitch'].map(v => [v, lerp(q[v], z[v], k)])); q.z += Math.sin(k * Math.PI) * 3; }
    const tips = [], loose = [];
    for (let j = 0; j < 5; j++) {
      const tr = tracks[j], a = tr.findLastIndex(h => h.a <= pos + 1e-4), nx = tr[a + 1], next = a >= 0 && nx && !tr[a].pull && nx.a - tr[a].b < Math.min(LEAD, (nx.a - Math.max(tr[a].a, tr[a].pluck)) * 0.5), cur = a >= 0 && (tr[a].b > pos + 1e-4 || next) ? tr[a] : null, past = a >= 0 && !cur ? tr[a] : null;   // next：空檔很短，直接移到下一個位置
      let on = null, k = 0;                                        // on：指板上的點，k：貼著弦的程度（1 = 按緊）
      const at = h => { const p = press(h, pos); if ('/\\s'.includes(h.tech) && h.tech) { const d = 0.16, u = Math.max(0, Math.min(1, (pos - h.a) / d)); if (u < 1 && playing) { const from = h.tech === '\\' ? h.f + 2 : h.f - (h.tech === '/' && h.f > 2 ? 2 : 1); p.x = lerp(gx(from, h.d), p.x, ease(u)); } } return p; };
      const land = nx ? Math.min(nx.tech === 'h' ? 0.13 : LEAD, cur ? (nx.a - Math.max(cur.a, cur.pluck)) * 0.5 : 9) : 0, soon = nx && nx.a - pos < land ? 1 - (nx.a - pos) / land : 0;
      if (cur) {
        on = at(cur); k = 1;
        if (nx && soon > 0 && (next || nx.a - cur.b < land)) {
          const z = press(nx, nx.a, nx.tech === '/' && nx.f > 2 ? nx.f - 2 : nx.tech === '/' || nx.tech === 's' ? nx.f - 1 : nx.tech === '\\' ? nx.f + 2 : nx.f), same = Math.abs(z.x - on.x) < 0.5 && Math.abs(z.y - on.y) < 0.5;
          if (!same && nx.tech !== 's') { const e = ease(soon); on = { ...on, x: lerp(on.x, z.x, e), y: lerp(on.y, z.y, e), z: lerp(on.z, z.z, e) + Math.sin(e * Math.PI) * 9 }; }
        }
        const go = Math.min(0.22, (cur.b - Math.max(cur.a, cur.pluck)) * 0.35);
        if (!cur.pull && !next && !(nx && nx.a - cur.b < land) && cur.b - pos < go) k = ease(Math.max(0, (cur.b - pos) / go));   // 用不到了：換音前先離開
      } else {
        const out = past && past.pull && playing ? Math.max(0, 1 - (pos - past.b) / 0.22) : 0;
        if (soon > 0) { on = press(nx, nx.a, nx.tech === '/' ? nx.f - (nx.f > 2 ? 2 : 1) : nx.tech === '\\' ? nx.f + 2 : nx.f); k = ease(soon); }
        else if (out > 0) { on = press(past, past.b); on.y -= Math.sin(out * Math.PI) * 9; k = ease(out); }
      }
      tips[j] = on; loose[j] = k;
    }
    // 沒在按的手指：停在自己指根前方、弦的上方，跟旁邊的手指保持距離
    const rest = [];
    for (let j = 1; j < 5; j++) { const r = HAND.root(q, j); rest[j] = { x: r[0] + Math.sin(q.yaw) * 30 + [0, -3, 0, 2, 5][j], y: Math.max(r[1] + 28, Math.min(r[1] + HAND.full[j] * 0.6, [0, 1.6, 2.2, 2, 1.3][j] * gs())), z: 20 }; }
    const fin = [];
    for (let j = 1; j < 5; j++) fin[j] = tips[j] && loose[j] === 1 ? tips[j] : null;
    for (let j = 1; j < 5; j++) if (!fin[j]) {
      const z = { ...rest[j] }; let right = 0, left = 0;
      for (let o = 1; o < 5; o++) if (tips[o]) { const d = tips[o].x + 17 * (j - o) - z.x; if (j > o) right = Math.max(right, d * loose[o]); else left = Math.max(left, -d * loose[o]); }
      z.x += right && left ? (right - left) / 2 : right - left;
      const k = loose[j], p = tips[j]; fin[j] = p ? { x: lerp(z.x, p.x, k), y: lerp(z.y, p.y, k), z: lerp(z.z, p.z, k) } : z;
    }
    // 拇指：平常從琴頸後面往上伸，指尖露在 6 弦那側外面（影片裡也是這樣），F 才彎過來扣 6 弦
    const w5 = 5 * gs(), k = tips[0] ? loose[0] : 0, base = HAND.root(q, 1), T0 = { x: base[0] + 10, y: w5 + 7.5, z: -13 }, T1 = { x: base[0] + 4, y: w5 + 12, z: 8 }, T2 = tips[0] ? { x: tips[0].x, y: w5 - 3, z: 8 } : T1;
    if (opt.three) { Object.assign(T0, { x: base[0] + 12, y: w5 * 0.5, z: S3.BACK - 8 }); Object.assign(T1, { y: w5 + 24, z: -22 }); }   // 3D：拇指貼在琴頸背面中間
    const bz = v => (1 - k) * (1 - k) * T0[v] + 2 * k * (1 - k) * T1[v] + k * k * T2[v], an = lerp(0.1, 2.5, k), thumb = { x: bz('x'), y: bz('y'), z: bz('z'), dir: [Math.cos(an), Math.sin(an)], k };
    return { q, tips: fin, thumb };
  }
  function drawHand() {
    if (!opt.hand || !HAND.ready()) return;
    const st = handState(), s = mm() * B.k, w = Math.round(W * B.k), h = Math.round(B.h * B.k), e = B.g / mm();
    const im = HAND.render(HAND.pose(st.q, st.tips, st.thumb), { w, h, s, ox: 0, oy: sy(1) * B.k, neck: [-0.62 * e, 5.62 * e, -3] }); if (!im) return;
    // 上緣淡出，避免手背像被切掉
    layer ||= document.createElement('canvas'); if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h; } const c = layer.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'destination-out'; const gr = c.createLinearGradient(0, 0, 0, h * 0.12); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    cx.save(); cx.shadowColor = 'rgba(10,4,0,.45)'; cx.shadowBlur = 10 * B.k; cx.shadowOffsetY = 4 * B.k; cx.drawImage(layer, 0, 0, w / B.k, h / B.k); cx.restore();
  }
  function hits(i) {
    const hitAt = {}; for (let j = i; j >= 0 && pos - D.ev[j].t < 3; j--) { for (const n of D.ev[j].notes) hitAt[n.s] ??= { t: D.ev[j].t, n }; for (const s of D.ev[j].x) hitAt[s] ??= { t: D.ev[j].t, x: 1 }; }
    return hitAt;
  }
  function drawFlat(i, e, cap, hitAt) {
    const goal = Math.max(camGoal(pos), 0); cam = playing && !still ? cam + (goal - cam) * 0.12 : goal; if (Math.abs(cam - goal) < 0.01) cam = goal;
    cx.save(); turned = opt.front; if (turned) { cx.translate(W, B.h); cx.rotate(Math.PI); } cx.drawImage(bg, 0, 0, W, B.h);
    const t0 = B.y0 - B.g * 0.62, b0 = B.y0 + 5.62 * B.g, N = nf(), r = Math.min(B.g * 0.46, 19);
    // 琴格與記號
    cx.save(); cx.beginPath(); cx.rect(0, 0, B.hx + 6, B.h); cx.clip();
    for (let f = 1; f < 18; f++) { const x = fx(f); if (x < B.nx - 1 || x > B.hx + 5) continue; const g = cx.createLinearGradient(x - 2, 0, x + 3, 0); g.addColorStop(0, '#8b8578'); g.addColorStop(0.4, '#f5efdd'); g.addColorStop(1, '#6d665a'); cx.fillStyle = g; cx.fillRect(x - 2, t0, 4.5, b0 - t0); }
    if (cam < 0.4) { const x = fx(0) - 11; cx.fillStyle = '#6b3322'; cx.beginPath(); cx.roundRect(x - 5, t0 - 9, 15, b0 - t0 + 18, 6); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.22)'; cx.fillRect(x - 2, t0 - 5, 2.5, b0 - t0 + 10); }
    cx.restore();
    // 最近一次撥到的時間 → 弦振動
    for (let s = 1; s <= 6; s++) {
      const y = sy(s), h = hitAt[s], age = h ? pos - h.t : 9, amp = h && !h.x && playing && !still ? Math.max(0, 1 - age / 2.2) * 3.4 : 0, x0 = h && h.n ? (h.n.f ? fx(h.n.f) : fx(0)) : 0;
      const wound = s >= 3; cx.lineWidth = [0, 1.5, 1.9, 2.3, 2.9, 3.5, 4.2][s] * Math.min(1, B.g / 30);
      cx.strokeStyle = 'rgba(20,8,3,.45)'; cx.beginPath(); cx.moveTo(0, y + 3); cx.lineTo(W, y + 3); cx.stroke();
      cx.strokeStyle = wound ? '#d9b26a' : '#ece9e0'; cx.beginPath(); cx.moveTo(0, y);
      if (amp > 0.15) { cx.lineTo(Math.max(0, x0), y); const m = Math.max(0, x0); for (let x = m; x <= W; x += 9) cx.lineTo(x, y + Math.sin((x - m) / (W * 1.06 - m) * Math.PI) * amp * Math.sin(pos * 95 / bps() * 0.6 + s)); } else cx.lineTo(W, y);
      cx.stroke();
    }
    for (let s = 1; s <= 6; s++) txt(s, 13, sy(s), 14, '#fff6e0', 800);
    drawHand();
    for (let f = 1; f <= cam + N + 0.5; f++) { const x = dotX(f); if (x > B.nx + 6 && x < B.hx) txt(f, x, t0 - 13, 14, '#fff6e0', 800); }
    // 左手：即將要按的位置（虛線）與現在按住的
    const soon = D.holds.filter(h => h.a > pos + 1e-4 && h.a <= pos + 1), now = D.holds.filter(h => h.a <= pos + 1e-4 && h.b > pos + 1e-4);
    cx.save(); cx.beginPath(); cx.rect(B.nx - 34, 0, B.hx - B.nx + 40, B.h); cx.clip();
    for (const h of soon) if (!now.some(n => n.lf === h.lf && n.f === h.f && n.at[0].s === h.at[0].s)) { cx.setLineDash([5, 4]); for (const a of h.at) ring(dotX(h.f, h.d), sy(a.s), r * 0.86, 'rgba(20,8,3,.4)', LC[h.lf], 2.5); cx.setLineDash([]); txt(h.lf, dotX(h.f, h.d), sy(h.at[0].s), r * 0.95, LC[h.lf], 800); }
    for (const h of now) {
      const at = h.at.filter(a => a.a <= pos + 1e-4), x = dotX(h.f, h.d), ys = at.map(a => sy(a.s)); if (!at.length) continue;
      if (at.length > 1) { cx.fillStyle = LC[h.lf]; cx.globalAlpha = 0.55; cx.beginPath(); cx.roundRect(x - r * 0.62, Math.min(...ys) - r * 0.7, r * 1.24, Math.max(...ys) - Math.min(...ys) + r * 1.4, r); cx.fill(); cx.globalAlpha = 1; }
      for (const a of at) {
        const k = hitAt[a.s], ringing = k && k.n && k.n.lf === h.lf && k.n.f === h.f && pos - k.t < 2, pop = ringing && !still ? Math.max(0, 1 - (pos - k.t) * 5) : 0;
        if (ringing) ring(x, sy(a.s), r * (1.28 + pop * 0.5), `rgba(255,246,224,${0.3 + pop * 0.4})`);
        ring(x, sy(a.s) + 2, r, 'rgba(15,5,2,.5)'); ring(x, sy(a.s), r, LC[h.lf], '#2a120a', 1.5); txt(h.lf, x, sy(a.s) + 1, r * 1.15, '#2a120a', 900);
      }
    }
    cx.restore();
    for (let s = 1; s <= 6; s++) { const k = hitAt[s]; if (k && k.n && !k.n.f && pos - k.t < 1.2 && pos < k.n.end) ring(B.nx - (cam < 0.4 ? 27 : 16), sy(s), r * 0.6, 'rgba(20,8,3,.6)', '#fff6e0', 3); }
    // 右手：音孔上的撥弦手指
    if (e) {
      const age = pos - e.t, a = Math.max(0.0, 1 - age / 0.9), x = Math.min(B.cx, W - r * 1.4 - 4);
      if (a > 0.02) {
        cx.globalAlpha = Math.min(1, a * 1.6);
        e.notes.filter(n => n.rf && !e.strum && !e.arp).forEach(n => { cx.fillStyle = '#fff6e0'; cx.beginPath(); cx.roundRect(x - r, sy(n.s) - r * 0.82, r * 2, r * 1.64, r * 0.6); cx.fill(); txt(n.rf, x, sy(n.s), r * 1.2, '#2a120a', 900); });
        if (opt.hits) for (const s of e.x) { cx.strokeStyle = '#ff5a3c'; cx.lineWidth = 5; cx.beginPath(); for (const q of [-1, 1]) { cx.moveTo(x - r * 0.62, sy(s) - r * 0.62 * q); cx.lineTo(x + r * 0.62, sy(s) + r * 0.62 * q); } cx.stroke(); }
        if (e.strum || e.arp) { const ss = e.notes.map(n => n.s), A = sy(Math.max(...ss)), Z = sy(Math.min(...ss)), d = Math.sign(Z - A) || 1; cx.strokeStyle = '#fff6e0'; cx.lineWidth = 6; cx.beginPath(); cx.moveTo(x, A - d * 8); cx.lineTo(x, Z + d * 8); cx.moveTo(x - 10, Z - d * 6); cx.lineTo(x, Z + d * 9); cx.lineTo(x + 10, Z - d * 6); cx.stroke(); }
        if (e.golpe && opt.hits) { const gy = B.h - 24, gx = Math.min(W - 40, B.hx + 46); ring(gx, gy, 17 + (1 - a) * 14, null, '#8a2f1d', 4 * a + 0.5); ring(gx, gy, 16, '#8a2f1d'); txt('敲', gx, gy, 16, '#fff6e0', 900); }
        cx.globalAlpha = 1;
      }
    }
    cx.restore(); turned = false;
    const capo = W > 600 ? `移調夾 ${cap} 格` : `夾 ${cap}`;
    if (opt.front) txt(W > 600 ? `從對面看，跟影片一樣　${capo}` : `從對面看　${capo}`, W - B.hx + (W - B.hx) * 0.2 + 12, 14, 14, '#fff6e0', 800, 'left');
    else { txt(W > 600 ? `你低頭看自己的左手　${capo}` : `低頭看　${capo}`, 8, 14, 14, '#fff6e0', 800, 'left'); }
  }
  // ── 3D 立體 ──
  const VIEWS = { home: HOME, front: { az: -14, el: 12, zoom: 1, roll: false }, own: { az: 0, el: 52, zoom: 1.12, roll: true }, side: { az: 62, el: 22, zoom: 1.1, roll: false }, back: { az: 180, el: -18, zoom: 1, roll: false }, port: { az: 22, el: 42, zoom: 1.75, roll: false, at: 'port' }, all: { az: -12, el: 12, zoom: 4, roll: false } };
  let aimX = null, swing = null;
  // 從這一點到眼睛的路上有沒有琴頸擋著
  const seen = (p, eye) => { const o = [-p[0], p[1], p[2]], d = eye.map((v, i) => v - o[i]); let a = 0.001, z = 1; for (const [i, lo, hi] of [[1, S3.E0, S3.E1], [2, S3.BACK, -2.6]]) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo || o[i] > hi) return true; continue; } const u = (lo - o[i]) / d[i], v = (hi - o[i]) / d[i]; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); } return a >= z; };
  function draw3(i, e, cap, hitAt) {
    const st = handState(), c = opt.cam, w = Math.round(W * B.k), h = Math.round(B.h * B.k), far = c.zoom > 3, port = c.at === 'port', gX = port ? 425 : far ? 335 : st.q.x + 4;
    aimX = aimX === null || !playing || port ? gX : lerp(aimX, gX, 0.08);
    const cam3 = S3.camera({ ...c, dist: Math.max(212, (far ? 500 : 290) / (W / B.h)) * c.zoom, at: [aimX, S3.MID + (port ? 95 : far ? (c.at === 'home' ? 24 : 0) : -15), port ? -40 : -9] }, w, h), pose = HAND.pose(st.q, st.tips, st.thumb), glow = {};
    for (let s = 1; s <= 6; s++) { const k = hitAt[s]; if (k && k.n && pos < k.n.end) glow[s] = Math.max(0, 0.75 - (pos - k.t) * 0.6); }
    const g = cx.createLinearGradient(0, 0, 0, B.h); g.addColorStop(0, '#2f6d67'); g.addColorStop(1, '#143735'); cx.fillStyle = g; cx.fillRect(0, 0, W, B.h);
    const tipAt = j => { const p = pose[HAND.chain[j][3]].p; return [-p[0], p[1], p[2]]; }, im = S3.render(cam3, w, h, cap, opt.hand ? pose : null, opt.hand ? [0, 1, 2, 3, 4].map(tipAt) : null, glow);
    if (!im) { txt('這個瀏覽器開不了 3D，請改用平面', W / 2, B.h / 2, 18, '#fff6e0'); return; }
    cx.save(); cx.beginPath(); cx.rect(0, 0, W, B.h); cx.clip(); cx.drawImage(im, 0, 0, W, B.h);
    const at = p => { const q = cam3.project(p); return { x: q.x / B.k, y: q.y / B.k, s: q.s / B.k, ok: seen(p, cam3.eye) }; }, unitPx = at([aimX, S3.MID, 0]).s;
    if (unitPx > 1.3) {
      let lx = null; for (let f = 1; f <= 12; f++) { const q = at([(S3.fret(f - 1) + S3.fret(f)) / 2, S3.E0 - 7, -3]); if (q.ok && !(lx && Math.hypot(q.x - lx.x, q.y - lx.y) < 19) && (lx = q)) txt(f, q.x, q.y, 14, '#fff6e0', 800); }
      if (cam3.eye[2] > 40) for (let s = 1; s <= 6; s++) { const q = at([-20, (s - 1) * S3.SP, 3]); txt(s, q.x, q.y, 13, '#fff6e0', 800); }
      const r = Math.max(9, Math.min(17, unitPx * 3.9)), soon = D.holds.filter(h => h.a > pos + 1e-4 && h.a <= pos + 1), now = D.holds.filter(h => h.a <= pos + 1e-4 && h.b > pos + 1e-4);
      for (const h of soon) if (!now.some(n => n.lf === h.lf && n.f === h.f && n.at[0].s === h.at[0].s)) for (const a of h.at) { const q = at([gx(h.f, h.d), (a.s - 1) * S3.SP, 1]); if (!q.ok) continue; cx.setLineDash([5, 4]); ring(q.x, q.y, r * 0.86, 'rgba(20,8,3,.4)', LC[h.lf], 2.5); cx.setLineDash([]); txt(h.lf, q.x, q.y, r * 0.95, LC[h.lf], 800); }
      for (const h of now) { const l = h.at.filter(a => a.a <= pos + 1e-4); for (const a of l) { const q = at([gx(h.f, h.d), (a.s - 1) * S3.SP, opt.hand ? 11 : 1]); if (!q.ok) continue; const k = hitAt[a.s]; if (k && k.n && k.n.lf === h.lf && k.n.f === h.f && pos - k.t < 2) ring(q.x, q.y, r * 1.3, 'rgba(255,246,224,.35)'); ring(q.x, q.y, r, LC[h.lf], '#2a120a', 1.5); txt(h.lf, q.x, q.y + 1, r * 1.15, '#2a120a', 900); } }
      for (let s = 1; s <= 6; s++) { const k = hitAt[s]; if (k && k.n && !k.n.f && pos - k.t < 1.2 && pos < k.n.end) { const q = at([-32, (s - 1) * S3.SP, 1]); if (q.ok) ring(q.x, q.y, r * 0.6, 'rgba(20,8,3,.6)', '#fff6e0', 3); } }
    }
    if (e && pos - e.t < 0.8 && Math.abs(at([S3.HOLE, 0, 4]).y - at([S3.HOLE, S3.SP, 4]).y) > 15) for (const n of e.notes) if (n.rf) { const q = at([S3.HOLE, (n.s - 1) * S3.SP, 4]); if (q.ok && q.x > 0 && q.x < W) { ring(q.x, q.y, 10, '#fff6e0'); txt(n.rf, q.x, q.y, 13, '#2a120a', 900); } }
    cx.restore(); txt(W > 600 ? `移調夾 ${cap} 格` : `夾 ${cap}`, 12, 18, 14, '#fff6e0', 700, 'left');
  }
  function lookFrom(v) { const a = { ...opt.cam }, z = { ...v }; opt.cam = z; save(); swing = null; if (still || playing || a.roll !== z.roll) { draw(); return; } const t0 = performance.now(), me = swing = {}; z.az = a.az + ((z.az - a.az + 540) % 360 - 180); const go = t => { if (swing !== me) return; const k = ease(Math.min(1, Math.max(0, (t - t0) / 420))); opt.cam = { ...z, az: lerp(a.az, z.az, k), el: lerp(a.el, z.el, k), zoom: lerp(a.zoom, z.zoom, k) }; draw(); if (k < 1) requestAnimationFrame(go); else save(); }; requestAnimationFrame(go); }
  let over = null;                                                // 滑鼠在譜上指到的音
  function draw() {
    if (!W || !bg) return;
    const i = evAt(pos), e = D.ev[i], cap = e ? e.capo : 1, hitAt = hits(i);
    cx.clearRect(0, 0, W, H); if (opt.three) draw3(i, e, cap, hitAt); else drawFlat(i, e, cap, hitAt);
    // ── 捲動的六線譜（和下面的全譜同一套畫法） ──
    const [ink, dim, paper, acc, soft] = theme, X = t => B.px + (t - pos) * B.bw, sp = B.tg, pad = Math.min(1.05 * sp, B.bw * 0.21);
    cx.save(); cx.beginPath(); cx.rect(0, B.h, W, H - B.h); cx.clip();
    if (over) { cx.fillStyle = acc; cx.globalAlpha = 0.09; cx.fillRect(X(over.t) - 0.75 * sp, B.ty - 1.5 * sp, 1.5 * sp, 10.6 * sp); }
    cx.fillStyle = acc; cx.globalAlpha = 0.15; cx.fillRect(B.px - 0.75 * sp, B.ty - 1.5 * sp, 1.5 * sp, 10.6 * sp); cx.globalAlpha = 1;
    const color = k => k === 'ink' ? ink : k === 'line' ? dim : k === 'acc' ? acc : k === 'dim' ? soft : k === 'dark' ? '#2a120a' : k === 'hot' ? '#fff6e0' : LC[k.slice(1)];
    for (const [j, b] of D.bars.entries()) {
      const x = X(b.t); if (x > W + 60 || x + 4 * B.bw < -60) continue;
      const hot = e && e.k === j && pos - e.t < 0.24 ? e.slot : undefined, here = pos >= b.t && pos < b.t + 4 ? Math.floor(pos - b.t + 1e-6) : -1, key = `${b.bar}|${hot}|${here}`;
      const prims = tabCache[key] ||= Tab.bar(b.bar, sp, q => q / 4 * B.bw, -pad, 4 * B.bw - pad, B.ty, { hot, beat: here, num: 0 });
      Tab.paint(cx, prims, x, color);
    }
    cx.restore();
    // 文字
    if (e !== shown || !i) say(e, D.ev[i + 1]);
    const b = barAt(pos), si = secAt(pos); const lab = `第 ${b.bar} 小節${passes(b.bar).length > 1 ? `（第 ${passes(b.bar).indexOf(b) + 1} 次）` : ''}，第 ${Math.min(4, Math.floor(pos % 4) + 1)} 拍`; if ($('now').textContent !== lab) $('now').textContent = lab;
    const ch = D.chordAt(pos).name; if ($('chord').textContent !== ch) $('chord').textContent = ch;
    watch?.(b.bar, pos - b.t);
    [...$('secs').children].forEach((x, j) => { const cur = String(j === si); if (x.getAttribute('aria-current') !== cur) { x.setAttribute('aria-current', cur); } x.lastChild.style.width = `${j < si ? 100 : j > si ? 0 : (pos - secs[j].t) / (secs[j].end - secs[j].t) * 100}%`; });
  }
  const passes = b => D.bars.filter(x => x.bar === b);
  let shown = null, sayW = 0;
  // 說明區固定成最長那句的高度，譜和指板才不會跟著文字跳動
  function fitSay() {
    const el = $('say'), w = el.clientWidth; if (w === sayW || !w) return; sayW = w; el.style.height = 'auto'; let h = 0; const done = new Set();
    D.ev.forEach((e, i) => { const n = D.ev[i + 1], key = [e, n].map(v => v && Guitar.leftText(v) + Guitar.rightText(v)).join(); if (done.has(key)) return; done.add(key); say(e, n); h = Math.max(h, el.offsetHeight); });
    el.style.height = h + 'px'; shown = null;
  }
  function say(e, n) {
    shown = e;
    const put = (k, v) => { $(k + 'L').textContent = v ? Guitar.leftText(v, k === 'b') : '準備好，等第 4 拍開始'; $(k + 'R').textContent = v ? Guitar.rightText(v) : '手指放在弦上'; };
    put('a', e); if (n) put('b', n); else { $('bL').textContent = '讓聲音自然消失'; $('bR').textContent = '結束'; }
  }

  // ── 控制 ──
  function sync() { $('speed').value = opt.speed; $('sv').textContent = `${opt.speed}%・${Math.round(SONG.bpm * opt.speed / 100)} 拍`; $('loop').value = opt.loop; $('hits').checked = opt.hits; $('click').checked = opt.click; $('view').value = opt.front ? '1' : '0'; $('hand').checked = opt.hand; $('three').textContent = opt.three ? '看平面' : '看 3D'; $('orb').hidden = !opt.three; $('view').hidden = opt.three; }
  $('secs').innerHTML = secs.map(s => `<button type="button">${s.name}<i></i></button>`).join('');
  [...$('secs').children].forEach((b, i) => { b.onclick = () => seek(secs[i].t); });
  $('play').onclick = () => play(!playing); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  $('speed').oninput = ev => { opt.speed = +ev.target.value; save(); sync(); };
  $('loop').onchange = ev => { opt.loop = ev.target.value; loopAt = pos; save(); };
  $('view').onchange = ev => { opt.front = ev.target.value === '1'; save(); layout(); };
  for (const k of ['hits', 'click', 'hand']) $(k).onchange = ev => { opt[k] = ev.target.checked; beatS = Math.ceil(pos) - 1; save(); if (k === 'hand') layout(); else draw(); };
  // 全螢幕：先試瀏覽器的，被擋就改成填滿整個頁面
  const app = $('app'), isFull = () => !!document.fullscreenElement || app.classList.contains('fill');
  const fullSync = () => { $('full').textContent = isFull() ? '離開全螢幕' : '全螢幕'; document.documentElement.classList.toggle('nos', app.classList.contains('fill')); layout(); };
  $('full').onclick = async () => {
    if (document.fullscreenElement) { await document.exitFullscreen().catch(() => { }); return; }
    if (app.classList.contains('fill')) { app.classList.remove('fill'); fullSync(); return; }
    try { await app.requestFullscreen(); } catch (e) { app.classList.add('fill'); fullSync(); }
  };
  document.addEventListener('fullscreenchange', fullSync);
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && app.classList.contains('fill')) { app.classList.remove('fill'); fullSync(); return; }
    if (/INPUT|SELECT|TEXTAREA|BUTTON|SUMMARY|A/.test(ev.target.tagName) && !(ev.target.type === 'checkbox' && ev.key.startsWith('Arrow'))) return;
    if (ev.key === ' ') { ev.preventDefault(); play(!playing); } if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); } if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); }
  });
  let drag = null;
  const onTab = ev => { const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; if (y < B.h) return null; const t = pos + (x - B.px) / B.bw, e = D.ev.reduce((a, c) => Math.abs(c.t - t) < Math.abs(a.t - t) ? c : a); return Math.abs(e.t - t) * B.bw < 70 ? e : null; };
  cv.onpointerdown = ev => { drag = { x: ev.clientX, p: pos, m: 0, e: onTab(ev) }; cv.setPointerCapture(ev.pointerId); };
  cv.onpointermove = ev => {
    if (!drag) { const o = ev.pointerType === 'mouse' ? onTab(ev) : null; cv.style.cursor = o ? 'pointer' : 'grab'; if (o !== over) { over = o; if (!playing) draw(); } return; }
    const d = ev.clientX - drag.x; if (Math.abs(d) > 6 || drag.m) { if (!drag.m) { play(false); over = null; } drag.m = 1; seek(drag.p - d / B.bw); }
  };
  cv.onpointerup = () => { const d = drag; drag = null; if (d && !d.m && d.e) { over = null; hop(d.e); } }; cv.onpointercancel = () => { drag = null; }; cv.onpointerleave = () => { if (over) { over = null; if (!playing) draw(); } };
  // 3D：一指或滑鼠拖曳旋轉，兩指或滾輪縮放
  const orb = $('orb'), pts = new Map(); let pinch = 0;
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, zoom = k => { const z = Math.max(0.45, Math.min(7, opt.cam.zoom * k)), ok = z !== opt.cam.zoom; opt.cam.zoom = z; if (!playing) draw(); return ok; };
  orb.onpointerdown = ev => { if (ev.target !== orb) return; swing = null; pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); orb.setPointerCapture(ev.pointerId); if (pts.size === 2) pinch = spread(); };
  orb.onpointermove = ev => {
    const p = pts.get(ev.pointerId); if (!p) return; const dx = ev.clientX - p.x, dy = ev.clientY - p.y; p.x = ev.clientX; p.y = ev.clientY;
    if (pts.size === 2) { const d = spread(); if (pinch > 0 && d > 0) zoom(pinch / d); pinch = d; return; }
    const k = opt.cam.roll ? -1 : 1; opt.cam.az = (opt.cam.az - dx * 0.4 * k) % 360; opt.cam.el = Math.max(-85, Math.min(85, opt.cam.el + dy * 0.35 * k)); if (!playing) draw();
  };
  orb.onpointerup = orb.onpointercancel = ev => { pts.delete(ev.pointerId); save(); };
  orb.addEventListener('wheel', ev => { if (zoom(Math.exp(ev.deltaY * 0.0012))) ev.preventDefault(); }, { passive: false });
  $('eyes').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.v) lookFrom(VIEWS[b.dataset.v]); else { zoom(b.dataset.z === '+' ? 0.8 : 1.25); save(); } };
  $('three').onclick = () => { opt.three = !opt.three; aimX = null; save(); sync(); layout(); };
  const ro = new ResizeObserver(layout); ro.observe(cv);
  document.fonts?.ready.then(() => { sayW = 0; layout(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readTheme(); draw(); }); const mo = new MutationObserver(() => { readTheme(); draw(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sync(); globalThis.Player = { D, jump, hopScore, opt, S3, set watch(f) { watch = f; draw(); }, LC, barTime: b => D.bars.find(x => x.bar === b).t, seek, get pos() { return pos; }, get hand() { return { plan, state: handState(), mm: mm(), press, HAND, cam, B }; }, get full() { return isFull(); } };
}
