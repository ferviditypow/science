// 樂譜文字 → 事件、左右手指法、按住多久、白話說明。瀏覽器與 Node 都能用。
{
  const OPEN = [0, 64, 59, 55, 50, 45, 40];
  const FN = { T: '拇指', 1: '食指', 2: '中指', 3: '無名指', 4: '小指' }, RN = { p: '拇指', i: '食指', m: '中指', a: '無名指' };
  const chordsOf = b => SONG.chords[b] || SONG.chords[SONG.same[b]] || [];

  function parseBar(b) {
    const over = Object.fromEntries((SONG.fingers[b] || '').split(' ').filter(Boolean).map(x => x.split('=')));
    return SONG.bars[b].split(', ').map(txt => {
      const [head, body] = txt.split('|'), [, slot, flag] = /^([\d.]+)(\D*)$/.exec(head);
      const e = { bar: b, slot: +slot, golpe: flag.includes('*'), strum: flag.includes('S'), arp: flag.includes('A'), tie: flag.includes('T'), notes: [], x: [] };
      for (const w of body.split(' ')) {
        const [, s, f, k] = /^(\d):(\d+|x)(.*)$/.exec(w);
        if (f === 'x') { e.x.push(+s); continue; }
        const n = { s: +s, f: +f, tech: (/[hps/\\]/.exec(k) || [''])[0], mark: (/[cam]/.exec(k) || [''])[0] };
        if (n.f) n.lf = over[`${e.slot}/${n.s}:${n.f}`] || (n.s === 6 && n.f === 1 ? 'T' : n.f < 3 ? String(n.f) : n.f === 3 ? (n.s >= 3 ? '3' : '4') : '4');
        e.notes.push(n);
      }
      right(e);
      return e;
    });
  }
  // 右手：拇指管 4、5、6 弦，食指 3 弦、中指 2 弦、無名指 1 弦；和弦往下擠時順移
  function right(e) {
    const l = e.notes.filter(n => !'hps'.includes(n.tech) || !n.tech).sort((a, b) => b.s - a.s);
    if (e.strum || e.arp) { l.forEach(n => { n.rf = 'p'; }); return; }
    let rest = l;
    if (!e.x.length && l.length && l[0].s >= 4) { l[0].rf = 'p'; rest = l.slice(1); }
    const low = rest.some(n => n.s >= 4);
    for (const n of rest) n.rf = low ? { 4: 'i', 3: 'm', 2: 'a', 1: 'a' }[n.s] : { 3: 'i', 2: 'm', 1: 'a' }[n.s];
  }

  function build() {
    const ev = [], bars = [];
    let k = 0;
    for (const [a, z] of SONG.order) for (let b = a; b <= z; b++, k++) {
      bars.push({ bar: b, t: k * 4 });
      for (const e of parseBar(b)) {
        const [cb, cs] = SONG.capo2;
        ev.push({ ...e, k, t: k * 4 + e.slot / 4, capo: b > cb || (b === cb && e.slot >= cs) ? 2 : 1 });
      }
    }
    const total = k * 4, chords = bars.flatMap(({ bar, t }) => chordsOf(bar).map(([s, name]) => ({ t: t + s / 4, name })));
    chords.forEach((c, i) => { c.end = i + 1 < chords.length ? chords[i + 1].t : total; });
    const chordAt = t => chords.findLast(c => c.t <= t + 1e-6) || chords[0];
    ev.forEach((e, i) => { e.i = i; e.name = chordAt(e.t).name; for (const n of e.notes) { n.p = OPEN[n.s] + n.f + e.capo; n.e = e; } });
    // 一根弦響到同一根弦再被動到為止
    const last = {};
    for (let i = ev.length - 1; i >= 0; i--) {
      const e = ev[i];
      for (const n of e.notes) n.end = Math.min(last[n.s] ?? total, e.t + 4);
      for (const n of e.notes) last[n.s] = e.t;
      for (const s of e.x) last[s] = e.t;
    }
    // 左手按住的區間：同一個和弦裡，能先放好的手指就先放好，並留到要換位置為止
    const holds = [];
    for (const c of chords) {
      const es = ev.filter(e => e.t >= c.t - 1e-6 && e.t < c.end - 1e-6), seen = {}, on = {}, struck = {};
      for (const e of es) {
        for (const n of e.notes) {
          const key = n.lf, cur = on[key];
          n.kept = !!(cur && cur.f === n.f && cur.at.some(a => a.s === n.s));
          if (!n.lf) { for (const f in on) if (on[f] && on[f].at.some(a => a.s === n.s)) { on[f].b = e.t; on[f] = null; } }
          else if (cur && cur.f === n.f) {
            if (!cur.at.some(a => a.s === n.s)) cur.at.push({ s: n.s, a: seen[n.s] === undefined ? c.t : e.t });
          } else {
            if (cur) cur.b = e.t;
            let a = cur || seen[n.s] !== undefined ? e.t : c.t;
            if (n.tech === '/' || n.tech === '\\' || n.tech === 's') a = e.t;
            if (n.tech === 'p' && struck[n.s] !== undefined && !(cur && cur.last >= struck[n.s])) { a = struck[n.s]; if (cur) cur.b = a; }   // 勾弦：低音那根手指要先按好
            const h = { lf: key, f: n.f, a, b: c.end, at: [{ s: n.s, a }], pluck: e.t };
            holds.push(h); on[key] = h;
          }
        }
        for (const n of e.notes) for (const f in on) {       // 同一根弦要彈比較低的格，高格的手指要先離開
          const h = on[f]; if (h && h.f > n.f && f !== n.lf && h.at.some(a => a.s === n.s && a.a <= e.t)) { h.b = e.t; on[f] = null; }
        }
        for (const n of e.notes) if (n.lf) for (const f in on) if (f !== n.lf && on[f] && on[f].a < e.t && Math.abs(on[f].f - n.f) > 4) { on[f].b = e.t; on[f] = null; }   // 跨太遠：手整個移過去，原本的手指放開
        for (const n of e.notes) { seen[n.s] = n.f; struck[n.s] = e.t; if (n.lf && on[n.lf]) on[n.lf].last = e.t; }
        if (e.x.length === 6) for (const f in on) if (on[f]) { on[f].b = e.t; on[f] = null; }
      }
    }
    for (const e of ev) for (const n of e.notes) if (n.tech === 'p') e.pull = holds.find(h => Math.abs(h.b - e.t) < 1e-6 && h.lf !== n.lf && h.at.some(a => a.s === n.s))?.lf;   // 勾弦時是哪根手指離開
    ev.forEach((e, i) => {
      const before = i ? ev[i - 1].t : -1, was = holds.filter(h => h.a <= before + 1e-6 && h.b > before + 1e-6);
      e.now = holds.filter(h => h.a <= e.t + 1e-6 && h.b > e.t + 1e-6).map(h => {
        const ss = h.at.filter(a => a.a <= e.t + 1e-6).map(a => a.s), old = was.filter(o => o.lf === h.lf && o.f === h.f && (o === h || Math.abs(o.b - h.a) < 1e-6)).flatMap(o => o.at.filter(a => a.a <= before + 1e-6).map(a => a.s)), n = e.notes.find(x => x.lf === h.lf && x.f === h.f);
        return { h, ss, fresh: ss.some(x => !old.includes(x)) || !!(n && n.tech && n.tech !== 'p') };
      });
    });
    return { ev, bars, chords, holds, total, chordAt };
  }

  // ── 白話 ──
  const COUNT = ['', ' e', ' &', ' a'];
  const when = s => s % 1 ? `4（三連音第 ${s < 14 ? 2 : 3} 個）` : Math.floor(s / 4) + 1 + COUNT[s % 4];
  const at = n => `${n.s} 弦${n.f ? ` ${n.f} 格` : '空弦'}`;
  const spot = (h, ss) => ss.length > 1 ? `${[...ss].sort().join('、')} 弦 ${h.f} 格` : `${ss[0]} 弦 ${h.f} 格`;
  // e.now：這一下手指在哪裡（build 從按住的區間算出來，跟動畫裡的手是同一份資料）
  function leftText(e, brief) {
    const out = [], ahead = [], stay = [];
    for (const { h, ss, fresh } of e.now) {
      const w = FN[h.lf], n = e.notes.find(x => x.lf === h.lf && x.f === h.f), p = spot(h, ss);
      if (!fresh) { stay.push(`${w} ${p}`); continue; }
      if (n && n.tech === 'h') out.push(`${w}用力敲上 ${p}（搥弦）`);
      else if (n && n.tech === 's') out.push(`${w}壓住不放，滑到 ${p}`);
      else if (n && n.tech === '/') out.push(`${w}從低 1、2 格滑進 ${p}`);
      else if (n && n.tech === '\\') out.push(`${w}從高 1、2 格滑下到 ${p}`);
      else (n ? out : ahead).push(h.lf === 'T' ? `拇指從琴頸上方扣住 ${p}` : ss.length > 1 ? `${w}平放，一次按住 ${p}` : `${w}按 ${p}`);
    }
    const p = e.notes.find(n => n.tech === 'p');
    if (p) out.unshift(`${FN[e.pull] || '小指'}往下勾離弦，讓 ${p.s} 弦${p.f ? ` ${p.f} 格` : '空弦'}響（勾弦）`);
    if (ahead.length && !(brief && out.length)) out.push(`先按好：${ahead.join('、')}`);
    if (!out.length) return stay.length ? brief ? '按著不動' : `按著不動：${stay.join('、')}` : e.notes.length ? '不用按，彈空弦' : '不用按';
    return out.join('；') + (stay.length && !brief ? '（其他手指不動）' : '');
  }
  function rightText(e) {
    if (e.x.length === 6) return '手掌輕拍在全部的弦上，讓聲音停住';
    if (e.strum) return `拇指從 ${Math.max(...e.notes.map(n => n.s))} 弦往下刷到 ${Math.min(...e.notes.map(n => n.s))} 弦`;
    if (e.arp) return '拇指從 5 弦慢慢往下滾到 2 弦，讓音一個接一個出來';
    const l = e.notes.filter(n => n.rf).sort((a, b) => b.s - a.s), out = [];
    if (e.golpe) out.push('掌根敲面板');
    if (e.x.length) out.push(e.x[0] === 3 ? '食指輕點 3 弦悶住' : `拇指側邊拍 ${e.x[0]} 弦`);
    if (l.length) out.push(l.map(n => `${RN[n.rf]}撥 ${n.s} 弦`).join('、'));
    if (!out.length) return '右手不撥，靠左手出聲';
    return (out.length > 1 || l.length > 1 ? '同時：' : '') + out.join('＋');
  }
  // ── 技巧統計 ──
  const has = (e, k) => e.notes.some(n => n.tech === k);
  const TECH = {
    pinch: e => !e.x.length && !e.strum && !e.arp && e.notes.some(n => n.rf === 'p') && e.notes.filter(n => n.rf).length > 1,
    slap: e => e.x.length > 0 && e.x.length < 6 && e.x[0] !== 3, golpe: e => e.golpe, combo: e => e.x.length === 1 && e.notes.some(n => n.rf),
    h: e => has(e, 'h'), p: e => has(e, 'p'), slide: e => has(e, '/') || has(e, '\\'), shift: e => has(e, 's'),
    thumb: e => e.notes.some(n => n.lf === 'T'), strum: e => e.strum, arp: e => e.arp, mute: e => e.x.length === 6 || e.x[0] === 3,
    barre: e => { const g = {}; return e.notes.some(n => n.lf && ((g[n.lf + n.f] = (g[n.lf + n.f] || 0) + 1) > 1)); },
    tie: e => e.tie, triplet: e => e.slot % 1 > 0, high: e => e.notes.some(n => n.f >= 5)
  };
  globalThis.Guitar = { build, parseBar, chordsOf, leftText, rightText, when, at, TECH, FN, RN, OPEN };
}
