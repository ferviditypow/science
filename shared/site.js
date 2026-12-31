// 自然科模擬動畫：全站共用小工具（在 <head> 的 ui.css 後面載入 <script src="../shared/site.js"></script>）
// 1. 手機（寬度 ≤ 600px）時，頁首的說明文字只顯示兩行，點「展開說明」才看全文。
// 2. 單元導覽列：<script src="../shared/site.js" data-nav="waves"></script> 會在頁首下方加「波動」導覽列。
//    （光學頁用 shared/optics.js，另有國中／高中切換。）
(function () {
  const me = document.currentScript;
  const GROUPS = {
    waves: {
      label: '波動',
      pages: [
        ['wavetype', '橫波與縱波', '國二'],
        ['wave', '水波', '國二'],
        ['wavetank', '水波槽實驗', '高一'],
        ['sound', '聲音', '國二'],
        ['doppler', '都卜勒效應', '延伸'],
        ['interference', '繞射與干涉', '高一'],
      ],
    },
  };
  const embedded = window.top !== window;

  const css = `
@media (max-width:600px){
  header>p.sitefold{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  header>p.sitefold.open{display:block}
}
header .foldbtn{display:none}
header .eyebrow b{color:var(--ink)}
@media (max-width:600px){header .eyebrow{white-space:nowrap;overflow-x:auto;scrollbar-width:none;max-width:calc(100vw - 32px)}}
@media (max-width:600px){header>p.sitefold:not(.open){display:none}header{gap:4px}}
@media (max-width:600px){header .foldbtn{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--muted);font-size:.85rem;cursor:pointer;margin-top:2px}}
.grpnav{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:8px 10px}
.grpnav .units{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.grpnav a.u{display:inline-flex;align-items:baseline;gap:5px;min-height:36px;padding:6px 12px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);text-decoration:none;font-weight:500;font-size:.92rem;line-height:1.3}
.grpnav a.u:hover,.grpnav a.u:focus-visible{border-color:var(--accent)}
.grpnav a.u .no{font-family:var(--f-mono,monospace);color:var(--muted);font-size:.8rem}
.grpnav a.u small{color:var(--muted);font-size:.72rem}
.grpnav a.u[aria-current="page"]{background:var(--ink);border-color:var(--ink);color:var(--panel)}
.grpnav a.u[aria-current="page"] .no,.grpnav a.u[aria-current="page"] small{color:inherit;opacity:.75}
@media (max-width:700px){.grpnav{gap:6px 10px}.grpnav>.tlabel{display:none}.grpnav .units{flex-wrap:nowrap;overflow-x:auto;max-width:100%;padding-bottom:4px;scrollbar-width:thin}.grpnav a.u{white-space:nowrap;min-height:34px;padding:5px 11px}}

  /* ---- 手寫批註與雷射筆（右側直立工具列） ---- */
  #inkCv{position:fixed;inset:0;width:100vw;height:100vh;z-index:55;pointer-events:none;touch-action:pinch-zoom;display:none}
  #inkCv.live{display:block}                      /* 沒有字也沒在寫的時候整張拿掉，不然 4K 螢幕每一幀都要合成一張全螢幕貼圖 */
  html[data-ink="1"] #inkCv{pointer-events:auto;cursor:crosshair}
  #inkGo{position:fixed;right:6px;top:50%;transform:translateY(-50%);z-index:60;width:34px;height:44px;padding:0;
    border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);font-size:16px;line-height:1;
    box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer;opacity:.72}
  #inkGo:hover{opacity:1}
  html[data-ink="1"] #inkGo{display:none}
  #inkBar{position:fixed;right:6px;top:50%;transform:translateY(-50%);z-index:70;display:none;
    flex-direction:column;gap:3px;align-items:center;padding:5px 4px;border-radius:14px;
    border:1px solid var(--line);background:var(--panel);box-shadow:0 6px 22px rgba(0,0,0,.2);
    max-height:94vh;overflow-y:auto}
  html[data-ink="1"] #inkBar{display:flex}
  #inkBar button{width:34px;height:31px;min-height:0;padding:0;border-radius:9px;border:1px solid var(--line);
    background:var(--panel);color:var(--ink);font:600 12px/1 var(--f-body);cursor:pointer;flex:none}
  #inkBar button[aria-pressed="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
  #inkBar .sw{width:24px;height:24px;border-radius:50%!important;border:1.5px solid var(--line);margin:1px 0}
  #inkBar .sw[aria-pressed="true"]{box-shadow:0 0 0 2.5px var(--panel),0 0 0 5px var(--ink);margin:4px 0}
  #inkBar .sep{width:22px;height:1px;background:var(--line);margin:2px 0;flex:none}
  #inkBar .more{display:none;flex-direction:column;gap:3px;align-items:center}
  #inkBar.open .more{display:flex}
  @media print{#inkGo,#inkBar,#inkCv{display:none!important}}
  .touchbtn{position:fixed;right:10px;bottom:10px;z-index:60;padding:8px 12px;min-height:40px;
    border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);
    font-size:.84rem;font-weight:500;box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer;opacity:.9}
  .touchbtn[aria-pressed="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
  .touchbtn:hover{opacity:1}
  @media print{.touchbtn{display:none}}

  .fsbox{position:relative}
  .fsbtn{position:absolute;top:6px;right:6px;z-index:6;width:34px;height:34px;padding:0;border-radius:9px;
    border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font-size:16px;line-height:1;cursor:pointer;opacity:.85}
  .btn.rotbtn.in{position:static!important;box-shadow:none}
.rotbtn{position:absolute;top:6px;right:46px;z-index:6;height:34px;padding:0 10px;border-radius:9px;display:inline-flex;align-items:center;gap:4px;
    border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font-size:13px;font-weight:600;line-height:1;cursor:pointer;opacity:.85;white-space:nowrap}
  .rotbtn span{font-size:12px}
  .rotbtn.home{right:136px}.rotbtn.home[hidden]{display:none}
  .rotbtn:hover,.rotbtn:focus-visible{opacity:1;border-color:var(--accent)}
  @media (max-width:700px){.rotbtn{padding:0 8px;font-size:12px}.rotbtn.home{right:124px}}
  .fsbtn:hover,.fsbtn:focus-visible{opacity:1;border-color:var(--accent);color:var(--ink)}
  :fullscreen{overflow:auto;scrollbar-gutter:stable}   /* 捲軸固定留位置：不然捲軸一出現就改變寬度→畫布高度→捲軸又消失，畫面會一直晃 */
  .wrap:fullscreen{max-width:none;width:100vw;height:100vh;margin:0;padding:10px 18px 18px;background:var(--bg)}
  .wrap:fullscreen header,.wrap:fullscreen .notes,.wrap:fullscreen .optnav,.wrap:fullscreen #qpanel,.wrap:fullscreen .foldbtn{display:none!important}
  .wrap:fullscreen svg#scene{max-height:58vh}
  :fullscreen #rig{max-height:78vh}
  .panel:fullscreen,.cbox:fullscreen{background:var(--panel);border-radius:0;max-width:none;width:100vw;height:100vh;padding:8px 14px 14px}
  .pm:fullscreen{background:var(--bg);max-width:none;width:100vw;height:100vh;padding:8px 14px 14px}
  .pm:fullscreen .panel.box,.pm:fullscreen .hint,.pm:fullscreen .grid2.even>.panel.box{display:none!important}
  .pm:fullscreen .panel{margin-bottom:8px}
  /* 實驗台（section.bench）整組全螢幕：控制列、畫布、狀態列都在，上課不用再跳出來調 */
  div.pane:fullscreen,section.bench:fullscreen{background:var(--bg);border:0;border-radius:0;max-width:none;width:100vw;height:100vh;padding:8px 14px 14px}
  section.bench:fullscreen .panel,div.pane:fullscreen .panel{margin-bottom:8px}
  section.bench:fullscreen .notes{display:none!important}
  /* 全螢幕時字小、圖大：工具列和說明壓扁，空間讓給畫面 */
  @media (min-width:701px){
    section.bench:fullscreen .toolbar{padding:5px 10px;gap:5px 9px}
    section.bench:fullscreen .panel:has(>.toolbar+.toolbar):not(:has(>:not(.toolbar))){display:flex;flex-wrap:wrap;align-items:flex-start}
    section.bench:fullscreen .panel:has(>.toolbar+.toolbar):not(:has(>:not(.toolbar)))>.toolbar{border-top:0}
    section.bench:fullscreen .panel:has(>.toolbar+.toolbar):not(:has(>:not(.toolbar)))>.toolbar:has(.slider){flex:1 1 auto}
    section.bench:fullscreen .toolbar .btn,section.bench:fullscreen .toolbar .seg button,section.bench:fullscreen .toolbar .tog{min-height:35px;font-size:.88rem}
    section.bench:fullscreen .verdict{font-size:1rem;line-height:1.45;padding-top:6px;padding-bottom:6px;margin-bottom:4px}
  }
  section.bench:fullscreen iframe{height:calc(100vh - 24px)!important}
  :fullscreen .fsAway{display:none!important}
  .hasMore:fullscreen .verdict{padding-left:215px}   /* 左下角的「其他圖表與設定」不要蓋到字 */
  @media (max-width:700px){.hasMore:fullscreen .verdict{padding-left:14px;padding-bottom:58px}}
  .sideStack{grid-template-columns:minmax(0,1fr)!important}
  .sideStack>.stackMain{order:-1}
  .pm:fullscreen .grid2:has(> .panel.box),:fullscreen .grid2:has(> .fsAway){grid-template-columns:1fr!important}
  .fsMoreBtn{position:fixed;left:10px;bottom:10px;z-index:60;padding:8px 14px;min-height:40px;display:none;
    border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);
    font:600 .9rem/1 var(--f-body);box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer}
  .fsMoreBtn[aria-pressed="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
  .fsDrawer{position:fixed;left:10px;bottom:62px;width:max-content;max-width:min(620px,calc(100vw - 20px));max-height:min(70vh,calc(100vh - 80px));overflow:auto;z-index:59;
    background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.22);padding:40px 10px 10px;display:flex;flex-direction:column;gap:8px}
  .fsDrawer .fsDrawerX{position:absolute;top:6px;right:8px;min-height:30px;padding:2px 10px;font-size:.85rem}
  .fsDrawer>*{flex:none;max-width:100%;margin:0!important}
  .fsDrawer .panel{border:0;box-shadow:none;padding:0}
  .fsDrawer [class*=grid],.fsDrawer .cards{grid-template-columns:1fr!important;display:grid}
  @media print{.fsMoreBtn,.fsDrawer{display:none!important}}
  .stepbar{position:fixed;right:10px;bottom:58px;z-index:60;display:flex;gap:6px;align-items:center}
  .stepbar button{padding:8px 12px;min-height:40px;border:1px solid var(--line);border-radius:999px;
    background:var(--panel);color:var(--ink);font-size:.84rem;font-weight:500;box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer;opacity:.62}
  .stepbar button[aria-pressed="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
  .stepbar button:hover{opacity:1}
  .fszoom{transform-origin:0 0}
  html[data-fslive="1"] .fszoom{will-change:transform}
  :fullscreen .fszoom canvas,:fullscreen .fszoom svg{touch-action:none!important}
  html[data-fsz="1"] .fszoom{cursor:grab}
  html[data-fsz="1"] .fszoom :not(canvas):not(iframe){touch-action:none}
  html[data-fslive="1"] #inkCv{will-change:transform}
  .fsz11{position:fixed;right:152px;bottom:106px;z-index:61;padding:8px 12px;min-height:40px;display:none;
    border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);
    font:500 .84rem/1 var(--f-body);box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer}
  html[data-fsz="1"] .fsz11{display:block}
  .fsfix{position:fixed;right:10px;bottom:106px;z-index:60;padding:8px 12px;min-height:40px;
    border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);
    font:500 .84rem/1 var(--f-body);box-shadow:0 2px 10px rgba(0,0,0,.14);cursor:pointer;opacity:.78}
  .fsfix:hover{opacity:1}
  @media print{.stepbar,.rotbtn,.fsbtn,.fsfix,.fabtog{display:none}}
  .fabtog{display:none}
  @media (max-width:700px){
    .fabtog{display:block;position:fixed;right:8px;bottom:10px;z-index:61;width:42px;height:42px;padding:0;border-radius:50%;
      border:1px solid var(--line);background:var(--panel);color:var(--ink);font-size:20px;line-height:1;
      box-shadow:0 2px 10px rgba(0,0,0,.16);cursor:pointer;opacity:.86}
    .fabtog[aria-expanded="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink);opacity:1}
    html:not([data-fab="1"]) .fsfix,html:not([data-fab="1"]) .stepbar,html:not([data-fab="1"]) .touchbtn{display:none!important}
    .touchbtn{bottom:60px}.stepbar{bottom:108px}.fsfix{bottom:156px}
  }
`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function fold() {
    if (embedded) return;
    const ps = [...document.querySelectorAll('header > p')].filter(p => !p.matches('.formula,.rotate-hint,.hint-inline') && p.textContent.trim().length > 40);
    ps.forEach(p => {
      if (p.classList.contains('sitefold')) return;
      p.classList.add('sitefold');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'foldbtn'; b.textContent = '說明 ▾';
      b.addEventListener('click', () => { const o = p.classList.toggle('open'); b.textContent = o ? '收起 ▴' : '說明 ▾'; });
      p.insertAdjacentElement('afterend', b);
      // 文字本來就不超過兩行時不顯示按鈕
      
    });
  }

  function nav() {
    const g = me && GROUPS[me.dataset.nav];
    if (!g || embedded || document.querySelector('.grpnav')) return;
    const segs = location.pathname.split('/').filter(Boolean);
    let cur = '';
    for (let i = segs.length - 1; i >= 0; i--) if (g.pages.some(p => p[0] === segs[i])) { cur = segs[i]; break; }
    const el = document.createElement('nav');
    el.className = 'panel grpnav';
    el.setAttribute('aria-label', g.label + '單元');
    el.innerHTML = `<span class="tlabel">${g.label}</span><span class="units">${g.pages.map((p, i) =>
      `<a class="u" href="../${p[0]}/"${p[0] === cur ? ' aria-current="page"' : ''}><span class="no">${i + 1}</span>${p[1]}<small>${p[2]}</small></a>`).join('')}</span>`;
    const h = document.querySelector('header');
    if (h) h.insertAdjacentElement('afterend', el); else document.body.insertAdjacentElement('afterbegin', el);
    requestAnimationFrame(() => { const c = el.querySelector('a.u[aria-current]'); if (c) { const u = el.querySelector('.units'); u.scrollLeft = c.offsetLeft - u.offsetLeft - 12; } });
  }

  /* 「下一步：……」的字每一步都不一樣長，按鈕寬度跟著變，旁邊的按鈕就會跑位、上課容易按錯（12/27）。
     所以寬度固定：字太長就縮小一點；同一條工具列裡會換字的按鈕（一直跑／停）只會撐寬、不會縮回去。 */
  function steadyBtns() {
    const g = document.createElement('canvas').getContext('2d'), L = new Map();
    const fit = b => {
      b.style.fontSize = ''; const c = getComputedStyle(b), f = parseFloat(c.fontSize), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      g.font = `${c.fontWeight} ${f}px ${c.fontFamily}`;
      const room = 15 * rem - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 4, w = g.measureText(b.textContent.trim()).width;
      if (w > room) b.style.fontSize = Math.max(f * .7, f * room / w).toFixed(2) + 'px';
    };
    const isNx = b => /Nx$/.test(b.id), on = b => { b.classList.add('nxfix'); fit(b); };
    const seen = b => {
      const t = b.textContent; if (L.get(b) === t) return; const first = !L.has(b); L.set(b, t);
      if (isNx(b)) { if (b.classList.contains('nxfix')) fit(b); else on(b); }     /* 一開始就固定寬度：等到第一次換字才固定，按下去那一刻旁邊的按鈕會跳開 */
      else if (!first && b.offsetWidth) b.style.minWidth = Math.max(parseFloat(b.style.minWidth) || 0, b._w || 0, b.getBoundingClientRect().width) + 'px';
      if (!isNx(b) && b.offsetWidth) b._w = b.getBoundingClientRect().width;
    };
    const mo = new MutationObserver(R => { const S = new Set(); R.forEach(r => { const e = r.target.nodeType === 1 ? r.target : r.target.parentElement, b = e && e.closest('button.btn'); if (b) S.add(b); }); S.forEach(seen); });
    document.querySelectorAll('.toolbar').forEach(t => { t.querySelectorAll('button.btn').forEach(seen); mo.observe(t, { childList: true, characterData: true, subtree: true }); });
    const all = () => document.querySelectorAll('.nxfix').forEach(fit);
    addEventListener('fullscreenchange', () => setTimeout(all, 60)); document.fonts && document.fonts.ready.then(all);
  }

  /* 頁首小字：首頁 › 年級 主題：同主題的其他頁（資料來自 shared/map.js，只有這一份） */
  function crumbs() {
    const eb = document.querySelector('header .eyebrow'); if (!eb || embedded || !me) return;
    const id = location.pathname.split('/').filter(Boolean).slice(0, location.pathname.endsWith('/') ? undefined : -1).pop();
    const go = () => {
      const M = window.SITEMAP; if (!M || !M.PAGES[id]) return;
      const tps = []; M.TOPICS.forEach(g => g[2].forEach(u => { if (u[1].includes(id)) tps.push([g, u]); })); if (!tps.length) return;
      /* 同一頁可以放在兩科（例如三種光譜：高1 物理、高2 化學），兩科都列出來 */
      const two = tps.length > 1, gr = s => M.GRADES.filter(g => g[2].some(u => u[1].includes(id) && (!two || u[0].startsWith(s) || !/^(物理|化學|地科|生物)/.test(u[0])))).map(g => g[0]).join('、') + (two ? ' ' + s : ''), bar = document.querySelector('.grpnav,.optnav');
      const nm = p => M.PAGES[p][1].split('：')[0];
      eb.innerHTML = '<a href="../">自然科模擬動畫</a> · ' + tps.map(tp => `${gr(tp[0][0])} ${tp[1][0]}` + (bar || tp[1][1].length < 2 ? '' : '：' + tp[1][1].map(p => p === id ? `<b>${nm(p)}</b>` : `<a href="../${p}/">${nm(p)}</a>`).join(' · '))).join(' ｜ ');
    };
    if (window.SITEMAP) return go();
    const sc = document.createElement('script'); sc.src = new URL('map.js', me.src).href; sc.onload = go; document.head.appendChild(sc);
  }

  // 觸控模式：單指拖曳畫面 ←→ 單指捲動頁面（雙指縮放整頁兩種模式都可以）
  function touchMode() {
    if (embedded || !navigator.maxTouchPoints) return;
    if (document.querySelector('.touchbtn')) return;
    const KEY = 'sci-touch';
    const set = m => { document.documentElement.dataset.touch = m;
      b.textContent = m === 'scroll' ? '↕ 單指捲動頁面' : '✋ 單指操作畫面';
      b.setAttribute('aria-pressed', String(m === 'scroll'));
      try { localStorage.setItem(KEY, m); } catch (e) {} };
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'touchbtn'; b.title = '切換：單指在畫面上拖曳，或單指捲動頁面。兩種模式都可以用兩指縮放整個頁面。';
    b.addEventListener('click', () => set(document.documentElement.dataset.touch === 'scroll' ? 'drag' : 'scroll'));
    document.body.appendChild(b);
    let m = 'drag'; try { m = localStorage.getItem(KEY) || 'drag'; } catch (e) {}
    set(m);
  }

  // 兩指縮放頁面後，重新通知各頁重畫（畫布要用新的解析度，否則放大後會糊）
  function zoomRedraw() {
    if (!window.visualViewport) return;
    let t = 0, last = visualViewport.scale;
    visualViewport.addEventListener('resize', () => {
      if (Math.abs(visualViewport.scale - last) < 0.02) return;
      last = visualViewport.scale;
      clearTimeout(t);
      t = setTimeout(() => window.dispatchEvent(new Event('resize')), 180);
    });
  }


  // ---- 全螢幕：每個畫布右上角一顆 ⛶，把整個實驗台放大到全螢幕 ----
  /* 全螢幕版面：各頁照平常算出畫布高度 h，再交給 FSK(cv,h)。
     全螢幕時回傳 h×倍率，倍率由 fsSolve() 量出來：內容比螢幕矮就放大、比螢幕高就縮小，
     讓「工具列＋畫布＋說明」剛好填滿一個螢幕，不留白也不用捲。 */
  const FS = { k: 1, t: 0 };
  /* ---- 3D 清晰度（全站共用；vendor/three 每次畫之前會呼叫 __glPace）----
     原則：停著的畫面一定用最清楚的解析度。一直在動、電腦又真的跟不上時才降一級，夠快會自己調回來，
     而且有下限（不會低於螢幕的約 0.8 倍）。shared/anatomy.js 的 Stage 有自己的一套（cv._aq），規則相同。 */
  window.__glCap = 9e6;
  const GLV = [1, .88, .76, .66];
  window.__glMin = d => d <= 1 ? .9 * d : Math.max(1, d * .72);
  window.__glPace = function (ren, cv) {
    if (cv._aq || !cv.isConnected || ren.getRenderTarget()) return;
    const t = performance.now(), p = ren._pc || (ren._pc = { l: 0, L: [], w: 0, h: 0, t: 0, u: -1e9 }), d = t - p.t;
    if (d < 3) return;
    p.t = t;
    if (d > 250) { p.L = []; p.w = t + 1200; }
    else if (t > p.w) {
      p.L.push(d);
      if (p.L.length >= 24) {
        const m = p.L.sort((a, b) => a - b)[12]; p.L = [];
        if (m > 40 && p.l < GLV.length - 1) { if (t - p.u < 9000) p.h = t + 90000; p.l++; p.w = t + 500; }
        else if (m < 20 && p.l > 0 && t > p.h) { p.l--; p.u = t; p.h = t + 7000; p.w = t + 500; }
      }
    }
    const d0 = ren.__d0 || 1, q = d > 250 ? 1 : Math.max(GLV[p.l], Math.min(1, window.__glMin(Math.min(2, devicePixelRatio || 1)) / d0));
    if (Math.abs(q - (ren.__q || 1)) > .01) { ren.__q = q; ren.setPixelRatio(d0); }
    clearTimeout(p.r);
    if (q < .99) p.r = setTimeout(() => dispatchEvent(new Event('resize')), 280);     // 停下來了，用最清楚的再畫一次
  };

  /* ---- 3D 旋轉：預設只能水平轉（繞直立軸），按右上角的按鈕改成自由轉。全站共用，會記住 ----
     各種轉法都看 window.__rotLock：em3d.js 的 freeCtl、OrbitControls、structure／orbital／hybrid 自己的。
     新的 3D 畫布呼叫 __rotReg(canvas)，右上角就會有切換鈕。 */
  window.__rotLock = true;
  try { window.__rotLock = localStorage.getItem('sci-rot') !== 'free'; } catch (e) {}
  const rotSync = () => document.querySelectorAll('.rotbtn').forEach(b => {
    if (b.classList.contains('home')) { const bx = b._box || b.closest('.cbox') || b.parentElement; b.hidden = !(bx && [...bx.querySelectorAll('canvas')].some(c => c._rotReset)); return; }
    const k = window.__rotLock; b.innerHTML = k ? '<span>🔒</span>水平轉' : '<span>🔓</span>自由轉';
    b.setAttribute('aria-pressed', String(k)); b.title = k ? '現在只會水平轉。按一下改成可以往任何方向轉' : '現在可以往任何方向轉。按一下固定成水平轉';
  });
  window.__rotReg = function (cv) {
    if (!cv || cv._rot) return; cv._rot = true;
    const put = () => {
      const box = cv.closest('.cbox') || cv.parentElement; if (!box) return;
      const st3 = box.closest('.stage3') || box;             // 四季、宇宙、電磁波：控制列在畫面上方（.ov.top），按鈕放進那一排
      if (st3.querySelector('.rotbtn')) return;
      box.classList.add('fsbox');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'rotbtn';
      b.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation(); window.__rotLock = !window.__rotLock;
        try { localStorage.setItem('sci-rot', window.__rotLock ? 'h' : 'free'); } catch (e2) {}
        rotSync(); dispatchEvent(new CustomEvent('rotlock'));
      });
      const slot = st3.querySelector('.ov.top');     // 四季、宇宙：畫面上緣本來就有一排按鈕，放進那一排，不要疊在上面
      if (slot) { b.className = 'btn rotbtn in'; slot.insertBefore(b, slot.querySelector('#fs,#fs2') || null); } else box.appendChild(b);
      /* 回正：轉亂了，一按回到一開始的角度。各種轉法在自己的畫布上放 cv._rotReset */
      if (slot && slot.querySelector('#resetAll')) { rotSync(); return; }   // 那一排本來就有「回復預設」，不用再多一顆
      const h = document.createElement('button'); h.type = 'button'; h.className = slot ? 'btn rotbtn in home' : 'rotbtn home'; h.textContent = '⟲ 回正'; h.title = '回到一開始的角度'; h.hidden = true; h._box = box;
      h.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); box.querySelectorAll('canvas').forEach(c => c._rotReset && c._rotReset()); });
      b.parentElement.insertBefore(h, b);
      rotSync(); setTimeout(rotSync, 800); box.addEventListener('pointerdown', rotSync, { capture: true, once: true });
    };
    put();
  };
  window.FSK = function (cv, h) {
    cv._usesFit = true; cv._fsk = true;
    const fe = document.fullscreenElement;
    if (!fe || fe === cv || !fe.contains(cv)) { cv._fk = -1; return h; }
    cv._fk = FS.k;                     // 記下這張圖是用哪個倍率畫的，fsSolve 才知道它重畫了沒
    return Math.max(120, Math.round(h * FS.k));
  };
  /* 整台沒有圖（題目、算式、表格、文字卡片）：全螢幕時把整塊內容等比例放大到剛好填滿（最多 2 倍），教室後面才看得到字。
     放大後一行排得下的字變少，高度不是照比例變，所以用二分法直接找「放得下的最大倍率」，一次算完、不會來回跳 */
  function fsText(fe, wrap) {
    const off = () => { if (wrap.style.zoom) { wrap.style.zoom = ''; wrap._tz = null; } };
    if (innerWidth < 900 || innerHeight < 560 || fe.querySelector('.fsDrawer') || wrap.querySelector('[data-fsnozoom]')) return off();
    const big = c => { const r = c.getBoundingClientRect(); return r.width >= 180 && r.height >= 100; };
    if ([...wrap.querySelectorAll('canvas,svg,img,iframe,video')].some(big)) return off();
    const cs = getComputedStyle(fe), avail = fe.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 14;
    const H = () => wrap.getBoundingClientRect().height, z0 = parseFloat(wrap.style.zoom) || 1, h0 = H(), m = wrap._tz;
    if (h0 < 40) return;
    if (m && m.z === z0 && Math.abs(m.h - h0) < 1.5 && m.a === avail) return;      // 內容和螢幕都沒變，不用重算
    const fit = z => { wrap.style.zoom = z === 1 ? '' : z.toFixed(3); return H() <= avail; };
    let z = 1;
    if (fit(1)) { if (fit(2)) z = 2; else { let lo = 1, hi = 2; for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; if (fit(mid)) lo = mid; else hi = mid; } z = lo; } }
    z = +z.toFixed(3); fit(z);
    wrap._tz = { z, h: H(), a: avail };
  }
  function fsSolve(pass) {
    const fe = document.fullscreenElement;
    if (!fe) { if (FS.k !== 1) { FS.k = 1; FS.prev = 0; dispatchEvent(new Event('resize')); } return; }
    const wrap = fe.querySelector(':scope > .fszoom'); if (!wrap) return;
    if (window.__fsZoom && window.__fsZoom.s !== 1) return;          // 使用者正在放大看，不要動版面
    const cvs = [...wrap.querySelectorAll('canvas')].filter(c => c._fsk && c.clientHeight > 0 && c.getClientRects().length);
    if (!cvs.length) return fsText(fe, wrap);
    /* 電腦忙的時候，改了倍率圖卻還沒重畫；這時量到的是舊高度，會越算越錯，最後停在太小的尺寸。先等它重畫 */
    if (!pass && cvs.some(c => c._fk != null && Math.abs(c._fk - FS.k) > 1e-6)) return 'wait';
    // 並排的畫布算同一列，取最高的那一張
    const rs = cvs.map(c => c.getBoundingClientRect()).sort((a, b) => a.top - b.top);
    let R = 0, top = -1e9, bot = -1e9;
    rs.forEach(r => { if (r.top >= bot - 4) { R += bot - top > 0 && top > -1e8 ? bot - top : 0; top = r.top; bot = r.bottom; } else bot = Math.max(bot, r.bottom); });
    R += bot - top;
    if (R < 60) return;
    const cs = getComputedStyle(fe);
    const avail = fe.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 10;   // 留一點餘裕，不要剛好卡在會出現捲軸的邊緣
    const key = innerWidth + 'x' + innerHeight, wh = wrap.offsetHeight, set = cvs.map(c => c.id).join() + key;
    /* 旁邊那一欄（例如表格）比圖還高時，圖縮小也不會讓整頁變矮，一直縮只會越來越小。
       偵測到「圖縮了、整頁高度卻沒變」就改成：讓圖的底邊剛好到螢幕底部 */
    const last = fe._fsLast;
    if (last && last.id === FS.id && last.set === set && R < last.R - 4 && last.wh - wh < (last.R - R) * .15) fe._fsSide = set;
    fe._fsLast = { id: FS.id, set, R, wh };
    const spare = fe._fsSide === set ? fe.getBoundingClientRect().top + fe.clientHeight - parseFloat(cs.paddingBottom) - 22 - bot : avail - wh;
    /* 手機直拿：控制列本來就比較高，硬要塞進一頁會把圖縮到看不見。圖至少留半個螢幕高，放不下的往下捲 */
    /* 圖表和數字都畫在畫布裡的頁面（cv._keep）：縮小會擠在一起，所以維持原本大小、往下捲 */
    const ph = innerWidth < 700 && innerHeight > innerWidth, lo = cvs.some(c => c._keep) && (ph || innerHeight < 520) ? 1 : ph ? Math.min(1, Math.max(.42, FS.k * innerHeight * .5 / R)) : .42;
    const k = Math.min(4.4, Math.max(lo, FS.k * (R + spare) / R));   // 上限 4.4：平常只有 260 高的寬扁圖（energy#ke）在 1080 的螢幕也要能填滿
    /* 只有差得夠多才調整；而且如果這次要調回上上次的值（來回擺盪），就停在比較小的那個 */
    if (Math.abs(k - FS.k) > .02) {
      if (FS.prev && Math.abs(k - FS.prev) < .02) { FS.k = Math.min(k, FS.k); FS.prev = 0; fe._fsk0 = [key, FS.k]; dispatchEvent(new Event('resize')); return; }
      FS.prev = FS.k; FS.k = k; fe._fsk0 = [key, k]; dispatchEvent(new Event('resize')); return true; }
    fe._fsk0 = [key, FS.k];
  }
  /* 一格畫面算一次，算到不再變為止（通常 2～3 格、約 0.05 秒）；
     後面兩次是保險：有些頁面的內容會晚一點才變高，已經對了就什麼都不做 */
  function fsSettle() {
    const raw = window.__rafRaw || requestAnimationFrame, id = FS.id = (FS.id || 0) + 1;
    const go = max => {
      let n = 0, t0 = performance.now();
      const step = () => {
        if (id !== FS.id) return;
        const r = fsSolve(performance.now() - t0 > 2500);     // 最多等 2.5 秒（慢的電腦畫大型 3D 一格要一秒多），有些圖不會重畫
        if (r === 'wait') raw(step); else if (r && ++n < max) { t0 = performance.now(); raw(step); }
      };
      raw(step);
    };
    go(6);
    clearTimeout(FS.t); clearTimeout(FS.t2);
    FS.t = setTimeout(() => go(3), 260);
    FS.t2 = setTimeout(() => go(3), 620);
  }
  window.__fsSolve = fsSettle;
  // 全螢幕裡切換實驗台、勾選項目都可能改變內容高度，重新算一次
  ['click', 'change'].forEach(t => addEventListener(t, () => { if (document.fullscreenElement) window.__fsSolve(); }, true));
  window.FSH = function (cv, maxH) {       // 舊介面，保留給還沒改的頁面
    cv._usesFit = true;
    const fe = document.fullscreenElement;
    if (!fe || !fe.contains(cv)) { cv._fsTop = null; return maxH; }
    if (cv._fsTop == null) cv._fsTop = cv.getBoundingClientRect().top;
    return Math.max(maxH, Math.floor(innerHeight - cv._fsTop - 14));
  };
  /* 按 ⛶ 時要全螢幕哪一塊：.pm ＞ 整個實驗台 section.bench ＞ 畫布所在的面板。
     頁面可以在面板加 data-fspanel，表示「只要這塊」（自己處理全螢幕版面的頁面用） */
  function fsTarget(cv) {
    const own = cv.closest('[data-fspanel]'), pm = cv.closest('.pm');
    if (pm) return pm;
    const b = !own && cv.closest('section.bench');
    if (b) {   // 只有實驗台的「主圖」才整台全螢幕；旁邊的小圖只放大那一塊（其他東西在抽屜裡）
      const big = el => [...el.querySelectorAll('canvas,svg')].some(c => c.getBoundingClientRect().width > 120 && !c.closest('button,.seg,.chip'));
      const main = [...b.children].find(el => !el.hidden && big(el));
      if (!main || main.contains(cv)) return b;
    }
    return own || cv.closest('.panel') || (cv.closest('.wrap > .stage') && document.querySelector('.wrap > .controls') ? cv.closest('.wrap') : null);
  }
  function fsBtns() {
    if (embedded || !document.fullscreenEnabled) return;
    const add = () => {
      document.querySelectorAll('canvas,svg').forEach(cv => {
        if (cv.id === 'inkCv' || cv.dataset.nofs || cv.closest('button,.chip,.seg')) return;   // 手寫層不是內容，不要幫它加全螢幕鈕也不要把它的父層變成 .fsbox
        const box = cv.closest('.cbox') || cv.parentElement;
        if (!box || box.querySelector(':scope > .fsbtn')) return;
        if (cv.clientWidth && cv.clientWidth < 180) return;
        box.classList.add('fsbox');
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'fsbtn'; b.textContent = '⛶';
        b.title = '全螢幕（再按一次或 Esc 離開）';
        b.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          if (document.fullscreenElement) document.exitFullscreen();
          else { window.__fsCv = cv; const panel = fsTarget(cv) || box; panel.requestFullscreen && panel.requestFullscreen().catch(() => {}); }
        });
        box.appendChild(b);
      });
    };
    add();
    let t = 0;
    addEventListener('click', () => { clearTimeout(t); t = setTimeout(add, 300); }, true);
    // 固定在右下角的一顆：對「現在畫面上最大的那張圖」所在的面板全螢幕
    const fx = document.createElement('button');
    fx.className = 'fsfix'; fx.type = 'button'; fx.textContent = '⛶ 全螢幕';
    fx.title = '把目前這個實驗台放到最大';
    document.body.appendChild(fx);
    const biggest = () => { let best = null, ba = 0;
      document.querySelectorAll('canvas,svg').forEach(el => {
        if (el.id === 'inkCv') return;
        const r = el.getBoundingClientRect();
        if (r.width < 180 || r.bottom < 0 || r.top > innerHeight) return;
        const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
        const a = r.width * Math.max(0, vis); if (a > ba) { ba = a; best = el; } });
      window.__fsBig = best;
      if (!best) {   // 這一台沒有畫布（週期表、卡片、內嵌頁…）：放大指定的那一塊，沒有指定就整台
        const see = e => e.getClientRects().length && !e.closest('[hidden]');
        const fr = [...document.querySelectorAll('iframe')].find(e => see(e) && e.clientWidth > 300);
        if (fr && !fr.closest('section.bench')) return document.querySelector('.wrap');      // 內嵌的那一頁（透鏡立體視角）
        const bn = [...document.querySelectorAll('section.bench')].find(see);
        return [...(bn || document).querySelectorAll('[data-fspanel]')].find(see) || bn || document.querySelector('canvas,svg') && fsTarget(document.querySelector('canvas:not(#inkCv)') || document.body) || document.querySelector('.wrap'); }
      // 較早做的五個頁面（透鏡、針孔、橫波…）畫布不在面板裡，控制項散在頁面各處，
      // 所以改成整頁進全螢幕（標題與說明收起來），不然全螢幕裡沒有東西可以調
      const pg = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop();
      if (['lens', 'pinhole', 'wavetype'].includes(pg) && !best.closest('.panel')) return document.querySelector('.wrap');
      // 不可以只放大畫布本身：疊在上面的名稱、按鈕是另一層，會整個不見
      return fsTarget(best) || best.closest('.cbox') || best.closest('.stage3') || best.parentElement || best; };
    fx.addEventListener('click', () => {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      const el = biggest(); window.__fsCv = window.__fsBig || null; if (el && el.requestFullscreen) el.requestFullscreen(); });
    document.addEventListener('fullscreenchange', () => {
      fx.textContent = document.fullscreenElement ? '⛶ 離開全螢幕' : '⛶ 全螢幕'; });
    // ---- 全螢幕裡的雙指縮放／平移（瀏覽器在全螢幕時會鎖住原生 pinch-zoom，只能自己來）----
    const Z = { s: 1, tx: 0, ty: 0, wrap: null, pts: new Map(), d0: 0, s0: 1, mx: 0, my: 0, tx0: 0, ty0: 0 };
    window.__fsZoom = Z;                                   // 手寫層要用同一組變換才會對齊
    const SKIP = '.stepbar,.touchbtn,.fsfix,.fsz11,.fabtog,.fsMoreBtn,.fsDrawer,#inkCv,#inkGo,#inkBar';
    const ZMAX = 12;                                       // 最多放大到 12 倍
    Z.ix = 0; Z.iy = 0; Z.is = 1;                          // 墨水層上一次「真的重畫」時的變換
    let zq = 0;
    function zApply(now) {                                 // now=true：立刻套用（手勢結束、重設）
      if (!Z.wrap) return;
      if (!now) { if (zq) return; zq = (window.__rafRaw || requestAnimationFrame)(() => { zq = 0; zApply(true); }); return; }
      const one = Z.s === 1 && !Z.tx && !Z.ty;
      if (!one) { const [ox, oy] = zOrg(); Z.wrap.style.transformOrigin = `${-ox}px ${-oy}px`; }
      Z.wrap.style.transform = one ? '' : `translate(${Z.tx}px,${Z.ty}px) scale(${Z.s})`;
      const fe = document.fullscreenElement, ov = one ? '' : 'hidden';
      if (fe && fe.style.overflow !== ov) fe.style.overflow = ov;
      const fz = one ? '' : '1';
      if (document.documentElement.dataset.fsz !== fz) document.documentElement.dataset.fsz = fz;
      const ink = document.getElementById('inkCv');
      const lv = Z.live ? '1' : '';
      if (document.documentElement.dataset.fslive !== lv) document.documentElement.dataset.fslive = lv;
      if (Z.live) {                                        // 手勢進行中：墨水層只套 CSS 變換，不重畫
        if (ink) { const k = Z.s / Z.is;
          ink.style.transform = `translate(${Z.tx - k * Z.ix}px,${Z.ty - k * Z.iy}px) scale(${k})`;
          ink.style.transformOrigin = '0 0'; }
      } else {
        if (ink) ink.style.transform = '';
        Z.ix = Z.tx; Z.iy = Z.ty; Z.is = Z.s;
        if (window.__inkRedraw) window.__inkRedraw();
      }
    }
    function zReset() { Z.s = 1; Z.tx = 0; Z.ty = 0; Z.live = false; zApply(true); zSharp(); }
    /* 停手後把畫布用新倍率重畫一次（共用 fit 的頁面會依 __fsZoom.s 提高解析度），線條和字才會清楚 */
    let zst = 0, zsl = 1;
    function zSharp() { clearTimeout(zst); zst = setTimeout(() => {
      if (Z.live || Z.s === zsl) return; zsl = Z.s; if (Z.used) dispatchEvent(new Event('resize'));
      Z.wrap && Z.wrap.querySelectorAll('iframe').forEach(f => { try { f.contentWindow.dispatchEvent(new Event('resize')); } catch (x) {} }); }, 160); }
    /* 各頁算畫布解析度時乘上這個數；整個螢幕的像素總數有上限，動畫才不會變慢 */
    window.__fsK = () => { Z.used = true; if (!document.fullscreenElement || Z.s === 1) return 1;
      return Math.max(1, Math.min(Z.s, Math.sqrt(16e6 / (innerWidth * innerHeight)) / (devicePixelRatio || 1))); };
    /* 以畫面上的 (x,y) 為中心縮放 k 倍 */
    function zAt(x, y, k) { const s = Math.min(ZMAX, Math.max(1, Z.s * k)), r = s / Z.s;
      Z.tx = x - (x - Z.tx) * r; Z.ty = y - (y - Z.ty) * r; Z.s = s; zClamp(); }
    /* 內容不會被拖到完全看不見 */
    function zClamp() { if (Z.s === 1) { Z.tx = 0; Z.ty = 0; return; }
      const m = 160, [ox, oy] = zOrg(), l = ox * Z.s, t = oy * Z.s, w = Z.wrap.offsetWidth * Z.s, h = Z.wrap.offsetHeight * Z.s;
      Z.tx = Math.min(innerWidth - m - l, Math.max(m - w - l, Z.tx)); Z.ty = Math.min(innerHeight - m - t, Math.max(m - h - t, Z.ty)); }
    /* 內容沒放大時在螢幕上的位置；變換的原點放在螢幕左上角，手指下的點才不會滑掉，手寫的字也才對得齊 */
    function zOrg() { const f = document.fullscreenElement; return [Z.wrap.offsetLeft - (f ? f.scrollLeft : 0), Z.wrap.offsetTop - (f ? f.scrollTop : 0)]; }
    function zWrap(fe) {                                   // 把內容包進一層，浮動按鈕留在外面才不會跟著縮放
      if (!fe || Z.wrap) return;
      const w = document.createElement('div'); w.className = 'fszoom';
      [...fe.children].forEach(el => { if (!el.matches(SKIP)) w.appendChild(el); });
      fe.insertBefore(w, fe.firstChild); Z.wrap = w;
    }
    function zUnwrap() {
      if (!Z.wrap) return;
      const w = Z.wrap, fe = w.parentElement;
      while (w.firstChild) fe.insertBefore(w.firstChild, w);
      w.remove(); Z.wrap = null; Z.s = 1; Z.tx = 0; Z.ty = 0; Z.ix = 0; Z.iy = 0; Z.is = 1;
      Z.live = false; window.__rafHold = false;
      const ink0 = document.getElementById('inkCv'); if (ink0) ink0.style.transform = '';
      document.documentElement.dataset.fsz = '';
      if (fe) fe.style.overflow = '';
    }
    const zOn = e => {
      if (!document.fullscreenElement || e.pointerType === 'mouse') return;
      if (Z.pts.size === 0) Z.own = own3(e.target);         // 自己會縮放的圖（3D、平面拖曳縮放）不要搶
      if (Z.own) return;
      Z.pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (Z.pts.size === 2) {
        const [a, b] = [...Z.pts.values()];
        Z.d0 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; Z.s0 = Z.s;
        Z.mx = (a[0] + b[0]) / 2; Z.my = (a[1] + b[1]) / 2; Z.tx0 = Z.tx; Z.ty0 = Z.ty;
        Z.live = true; window.__rafHold = true;            // 手勢中暫停頁面動畫，不然全螢幕的大畫布每幀重畫會很卡
        e.preventDefault(); e.stopPropagation();
      }
    };
    const zMove = e => {
      if (!Z.pts.has(e.pointerId)) return;
      Z.pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (Z.pts.size < 2) return;
      e.preventDefault(); e.stopPropagation();
      const [a, b] = [...Z.pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const s = Math.min(ZMAX, Math.max(1, Z.s0 * d / Z.d0));
      // 讓兩指中點下的那一點固定不動，再加上中點自己的位移＝平移
      Z.tx = mx - (Z.mx - Z.tx0) * (s / Z.s0);
      Z.ty = my - (Z.my - Z.ty0) * (s / Z.s0);
      Z.s = s;
      zClamp();
      zApply();
    };
    const zEnd = () => {
      if (!Z.live) return;
      Z.live = false; window.__rafHold = false;
      zApply(true); zSharp();
      if (window.__rafResume) window.__rafResume();
    };
    const zOff = e => { Z.pts.delete(e.pointerId); if (Z.pts.size < 2) zEnd(); };
    ['pointerdown'].forEach(t => document.addEventListener(t, zOn, true));
    document.addEventListener('pointermove', zMove, true);
    ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, zOff, true));
    /* 觸控：兩指時不要讓瀏覽器自己捲動或縮放，不然手勢會一直被中斷（一頓一頓） */
/* 這張圖自己會不會縮放：送一個「滾 0 格」的滾輪給它，有接（preventDefault）就是會。
       以前用 touch-action 猜，有些圖只是要拖東西，結果兩指在上面完全沒反應 */
    let zProbe = false;
    const own3 = t => { if (!t || !t.closest) return false;
      const box = t.closest('.three3d,.stage3'), cv = t.closest('canvas') || (box && box.querySelector('canvas')); if (!cv) return false;
      const p = new WheelEvent('wheel', { deltaY: 0, ctrlKey: true, bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2 });
      zProbe = true; try { cv.dispatchEvent(p); } catch (x) {} zProbe = false; return p.defaultPrevented; };
    const zTouch = e => { if (document.fullscreenElement && e.cancelable && (Z.live || (PN.id != null && e.type === 'touchmove') || (e.touches.length > 1 && !Z.own))) e.preventDefault(); };
    /* 放大之後：在空白或文字、表格上拖曳＝移動畫面（畫布和滑桿照原本的用途） */
    const PN = { id: null, on: false, x: 0, y: 0, tx: 0, ty: 0, eat: 0 };
    const panOk = t => t && t.closest && Z.wrap && Z.wrap.contains(t) && !t.closest('canvas,svg,input,select,textarea,.three3d');
    const pnGo = e => Object.assign(PN, { id: e.pointerId, on: false, x: e.clientX, y: e.clientY, tx: Z.tx, ty: Z.ty });
    const pnNo = e => Z.s === 1 || !document.fullscreenElement || Z.pts.size > 1;
    document.addEventListener('pointerdown', e => { PN.id = null; if (pnNo(e)) return;
      if (e.button === 1 && Z.wrap && Z.wrap.contains(e.target)) { e.preventDefault(); return pnGo(e); }        // 滑鼠中鍵拖曳：在哪裡都能移動畫面
      if (e.button === 0 && panOk(e.target)) pnGo(e); }, true);
    /* 圖上：頁面自己沒有要拖的東西（沒有抓住指標），就當成移動畫面 */
    addEventListener('pointerdown', e => { if (PN.id != null || e.button !== 0 || e.defaultPrevented || pnNo(e)) return;
      const c = e.target.closest && e.target.closest('canvas,svg'); if (!c || !Z.wrap || !Z.wrap.contains(c) || own3(c)) return;
      for (let n = e.target; n && n !== Z.wrap; n = n.parentElement) if (n.hasPointerCapture && n.hasPointerCapture(e.pointerId)) return;
      pnGo(e); });
    document.addEventListener('pointermove', e => { if (PN.id !== e.pointerId) return;
      if (Z.pts.size > 1) { PN.id = null; PN.on = false; return; }
      const dx = e.clientX - PN.x, dy = e.clientY - PN.y; if (!PN.on && Math.hypot(dx, dy) < 8) return;
      if (!PN.on) { PN.on = true; Z.live = true; window.__rafHold = true; }
      Z.tx = PN.tx + dx; Z.ty = PN.ty + dy; zClamp(); zApply(); e.preventDefault(); e.stopPropagation(); }, true);
    ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { if (PN.id !== e.pointerId) return;
      PN.id = null; if (PN.on) { PN.on = false; PN.eat = performance.now(); zEnd(); } }, true));
    document.addEventListener('click', e => { if (PN.eat && performance.now() - PN.eat < 350) { e.preventDefault(); e.stopPropagation(); } PN.eat = 0; }, true);
    ['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, zTouch, { capture: true, passive: false }));
    /* 滑鼠滾輪／觸控板：在全螢幕裡直接滾就能放大縮小；畫布自己會用滾輪的照原本 */
    let zwt = 0;
    document.addEventListener('wheel', e => {
      const fe = document.fullscreenElement;
      if (zProbe || !fe || !Z.wrap || e.defaultPrevented || !Z.wrap.contains(e.target)) return;
      if (!e.ctrlKey && Z.s === 1 && fe.scrollHeight > fe.clientHeight + 60) return;      // 內容比螢幕長：滾輪留給捲動
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      const s0 = Z.s;
      zAt(e.clientX, e.clientY, Math.exp(-Math.max(-120, Math.min(120, d)) * (e.ctrlKey && Math.abs(d) < 40 ? .01 : .0018)));
      if (Z.s === s0) return;
      Z.live = true; window.__rafHold = true; zApply();
      clearTimeout(zwt); zwt = setTimeout(zEnd, 140);
    }, { passive: false });
    const z11 = document.createElement('button');
    z11.className = 'fsz11'; z11.type = 'button'; z11.textContent = '↺ 1:1';
    z11.title = '回到原來的大小'; z11.addEventListener('click', zReset);
    document.body.appendChild(z11);

    /* 全螢幕時只留「控制列＋按下 ⛶ 的那張圖＋狀態列」，其他面板（別的圖、算式、表格、題目）收進右邊抽屜：
       動畫才夠大，而且同一個實驗台的所有控制項都還在（抽屜一按就出來） */
    const moreBtn = document.createElement('button');
    moreBtn.className = 'fsMoreBtn'; moreBtn.type = 'button';
    moreBtn.setAttribute('aria-pressed', 'false');
    document.body.appendChild(moreBtn);
    const DR = { el: null, moved: [], blocks: [] };
    function drawerClose() {
      DR.moved.forEach(([m, b, away]) => { m.replaceWith(b); if (away) b.classList.add('fsAway'); }); DR.moved = [];
      if (DR.el) { DR.el.remove(); DR.el = null; }
      moreBtn.setAttribute('aria-pressed', 'false');
      window.__fsSolve && window.__fsSolve(); dispatchEvent(new Event('resize'));
    }
    function drawerOpen() {
      const fe = document.fullscreenElement; if (!fe || !DR.blocks.length) return;
      const d = document.createElement('div'); d.className = 'fsDrawer';
      const x = document.createElement('button'); x.type = 'button'; x.className = 'btn fsDrawerX'; x.textContent = '✕ 收起';
      x.addEventListener('click', drawerClose); d.appendChild(x);
      DR.blocks.forEach(b => { const away = b.classList.contains('fsAway'); b.classList.remove('fsAway');
        const m = document.createComment('fsdrawer'); b.before(m); d.appendChild(b); DR.moved.push([m, b, away]); });
      fe.appendChild(d); DR.el = d; moreBtn.setAttribute('aria-pressed', 'true');
      [0, 80].forEach(t => setTimeout(() => dispatchEvent(new Event('resize')), t));
    }
    moreBtn.addEventListener('click', () => DR.el ? drawerClose() : drawerOpen());
    const shown = el => !el.hidden && el.getClientRects().length > 0;
    const bigPic = el => [...el.querySelectorAll('canvas,svg')].some(c => c.getBoundingClientRect().width > 120 && !c.closest('button,.seg,.chip'));
    const hasCtl = el => !!el.querySelector('input,select,textarea,.seg,.btn,.slider,.tog,.chip');
    function drawerSetup(fe) {
      DR.blocks = [];
      document.querySelectorAll('.fsAway').forEach(e => e.classList.remove('fsAway'));
      const cv = window.__fsCv && fe.contains(window.__fsCv) ? window.__fsCv : null;
      if (fe.matches('section.bench')) {
        const kids = el => [...el.children].filter(c => !c.matches(SKIP) && shown(c));
        const list = Z.wrap ? kids(Z.wrap) : kids(fe);
        let mi = list.findIndex(el => cv ? el.contains(cv) : bigPic(el)); if (mi < 0) mi = list.length;
        const toolOnly = el => (el.matches('.toolbar') || !!el.querySelector(':scope > .toolbar, :scope > .slider')) && !el.querySelector('h2,h3,ul,ol,table,dl,.kv,select');
        if (cv || list.some(bigPic)) list.forEach((el, i) => {      // 整台都沒有圖（卡片、算式、內嵌頁）就全部留著
          if (i === mi || el.matches('.verdict') || el.closest('[data-fskeep]') || el.querySelector('[data-fskeep]')) return;   // 主圖、狀態列
          if (!el.matches('[data-fsmore]') && (i < mi ? hasCtl(el) && !bigPic(el) : toolOnly(el))) return;    // 主圖上面的控制列；下面只留單純的工具列（頁面標 data-fsmore 的一律收進抽屜）
          el.classList.add('fsAway'); DR.blocks.push(el);
        });
      } else {
        const host = fe.parentElement && (fe.parentElement.closest('section.bench, div.pane') || document.querySelector('.wrap'));
        const walk = el => [...el.children].forEach(c => {
          if (c === fe || c.matches(SKIP + ',header,.notes,.optnav,footer,script,.fsDrawer') || !shown(c)) return;
          if (c.contains(fe)) walk(c); else if (hasCtl(c)) DR.blocks.push(c); });
        if (host) walk(host);
      }
      // 頁面自己標 data-fsmore 的區塊（不管在第幾層）：全螢幕時一律收進抽屜，讓主圖用滿
      fe.querySelectorAll('[data-fsmore]').forEach(c => { if (!shown(c) || c.closest('.fsAway') || DR.blocks.includes(c)) return; c.classList.add('fsAway'); DR.blocks.push(c); });
      // 圖下方的說明框（sideStack）全螢幕時也收進抽屜，圖才能撐滿
      const side = [];
      fe.querySelectorAll('.sideStack').forEach(gd => { if (gd.closest('.fsAway')) return;
        [...gd.children].forEach(c => { if (!c.classList.contains('stackMain') && shown(c) && !DR.blocks.includes(c)) { c.classList.add('fsAway'); side.push(c); } }); });
      DR.blocks.unshift(...side);   // 這張圖自己的數值、說明排最前面
      moreBtn.textContent = side.length ? `☰ 數值、說明與設定（${DR.blocks.length}）` : `⚙ 其他圖表與設定（${DR.blocks.length}）`;
      moreBtn.style.display = DR.blocks.length ? 'block' : 'none';
      fe.classList.toggle('hasMore', DR.blocks.length > 0);
    }
    document.addEventListener('fullscreenchange', () => {
      const fe = document.fullscreenElement;
      if (DR.el) drawerClose();
      if (fe && Z.wrap && !fe.contains(Z.wrap)) zUnwrap();   // 全螢幕直接換到另一塊
      if (fe) zWrap(fe); else zUnwrap();
      if (fe) drawerSetup(fe); else moreBtn.style.display = 'none';
      if (!fe) document.querySelectorAll('.fsAway').forEach(e => e.classList.remove('fsAway'));
      document.querySelectorAll('canvas').forEach(c => { c._fsTop = null; c._fh = 0; });
      // 沒有用共用 fit() 的頁面（畫布高度寫在 CSS 裡）：全螢幕時也讓它長高一點
      if (fe) {
        fe.querySelectorAll('canvas').forEach(c => {
          if (c._usesFit || c.closest('.view3')) return;      // .view3：3D 畫面跟著外框，不另外拉高
          const r = c.getBoundingClientRect();
          if (!c._h0) c._h0 = r.height;
          const avail = Math.floor(innerHeight - r.top - 16);
          if (avail > c._h0 + 40) c.style.height = Math.min(avail, Math.round(c._h0 * 1.7)) + 'px';
        });
      } else {
        document.querySelectorAll('canvas').forEach(c => { if (c._h0) c.style.height = ''; });
      }
      // 全螢幕時只有該元素的子孫會顯示，所以把浮動按鈕搬進去
      const host = fe || document.body;
      document.querySelectorAll('.stepbar,.touchbtn,.fsfix,.fsz11,.fabtog,.fsMoreBtn,#inkCv,#inkGo,#inkBar').forEach(el => host.appendChild(el));
      // 同一塊之前開過就直接用上次的倍率，第一格就是對的大小
      const m = fe && fe._fsk0; FS.k = m && m[0] === innerWidth + 'x' + innerHeight ? m[1] : 1; FS.prev = 0;
      dispatchEvent(new Event('resize'));
      if (fe) fsSettle(); else { clearTimeout(FS.t); clearTimeout(FS.t2); FS.id = (FS.id || 0) + 1; setTimeout(() => dispatchEvent(new Event('resize')), 60); }
    });
  }

  // ---- 逐幀播放：全站共用。開啟後所有動畫停住，按「下一幀」才前進一格 ----
  function frameStep() {
    if (embedded) { window.__rafRaw = window.requestAnimationFrame.bind(window); return; }
    const raf0 = window.requestAnimationFrame.bind(window);
    window.__rafRaw = raf0;
    let on = false, q = [], vt = performance.now(), idc = 1, pend = 0;
    window.requestAnimationFrame = cb => { if (!on && !window.__rafHold) return raf0(cb); q.push(cb); return idc++; };
    const flush = adv => { vt += adv; const l = q; q = []; l.forEach(cb => { try { cb(vt); } catch (e) { console.error(e); } }); };
    const soon = () => { if (!on || window.__rafHold) return; clearTimeout(pend); pend = setTimeout(() => flush(0), 0); };
    window.__rafResume = () => { if (on) return; const l = q; q = []; l.forEach(cb => raf0(cb)); };
    ['pointerdown', 'pointerup', 'pointermove', 'input', 'change', 'keydown', 'wheel'].forEach(t =>
      addEventListener(t, soon, { passive: true, capture: true }));
    const wrap = document.createElement('div');
    wrap.className = 'stepbar';
    wrap.innerHTML = '<button type="button" aria-pressed="false" title="逐幀模式：動畫會停住，按「下一幀」才前進一格">⏭ 逐幀</button>' +
      '<button type="button" hidden>▸ 1 幀</button><button type="button" hidden>▸▸ 5 幀</button>';
    document.body.appendChild(wrap);
    const bs = wrap.querySelectorAll('button');
    bs[0].addEventListener('click', () => {
      on = !on;
      if (on) vt = performance.now(); else { const l = q; q = []; l.forEach(cb => raf0(cb)); }
      bs[0].setAttribute('aria-pressed', String(on));
      bs[0].textContent = on ? '⏭ 逐幀中' : '⏭ 逐幀';
      bs[1].hidden = bs[2].hidden = !on;
      document.documentElement.dataset.step = on ? '1' : '';
    });
    bs[1].addEventListener('click', () => flush(1000 / 60));
    bs[2].addEventListener('click', () => flush(5000 / 60));
  }


  // ---- 手寫批註：鋼筆（粗細隨速度）、雷射筆、橡皮擦。整頁都能寫，關頁就消失 ----
  function inkLayer() {
    if (document.getElementById('inkCv')) return;
    const COLS = ['#2b3138', '#e03131', '#e8590c', '#1864ab', '#2b8a3e', '#7048e8'];
    const MORE = ['#f59f00', '#e64980', '#0ca678', '#a9754a', '#868e96', '#ffffff'];
    const K = { on: false, tool: 'pen', col: COLS[1], w: 2.5, strokes: [], cur: null, pid: null,
                laser: null, fade: null, tmr: 0, act: new Set(), multi: false };
    let cv = null, g = null;                        // 第一次要寫字才真的建立畫布
    function ensure() {
      if (cv) return cv;
      cv = document.createElement('canvas'); cv.id = 'inkCv'; cv.dataset.nofs = '1'; g = cv.getContext('2d');
      (document.fullscreenElement || document.body).appendChild(cv); wire(); fit(); return cv;
    }
    function live() {                                // 有字、正在寫、或雷射還在淡出才需要這張畫布
      if (!cv) return;
      cv.classList.toggle('live', K.on || K.strokes.length > 0 || !!K.cur || !!K.laser || !!K.fade);
    }
    const go = document.createElement('button'); go.id = 'inkGo'; go.type = 'button';
    go.textContent = '✏️';
    go.title = '整頁都可以用手指寫字；寫字時不會動到動畫。再按「完成」回到操作模式。';
    const bar = document.createElement('div'); bar.id = 'inkBar';
    document.body.append(go, bar);

    // ---- 幾何：墨水存文件座標，畫布只有視窗大小 ----
    const Z = () => window.__fsZoom || { s: 1, tx: 0, ty: 0 };     // 全螢幕縮放的狀態
    window.__inkRedraw = () => { if (cv) draw(); };                 // 縮放時跟著重畫
    const fit = () => { if (!cv) return;
      // 大畫面（例如 4K 電視）用 1 倍就好：全螢幕貼圖愈大，合成愈慢
      const d = Math.min(innerWidth * innerHeight > 2.2e6 ? 1 : 2, devicePixelRatio || 1);
      cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
      g.setTransform(d, 0, 0, d, 0, 0); draw(); };
    // 墨水存「內容座標」：全螢幕放大／平移後，字才會黏在內容上一起走
    const pt = e => { const z = Z();
      return [(e.clientX - z.tx) / z.s + scrollX, (e.clientY - z.ty) / z.s + scrollY, performance.now()]; };

    // ---- 鋼筆：用書寫速度算粗細（手指沒有筆壓），起筆收筆收尖 ----
    function widths(st) {
      const p = st.pts, n = p.length, out = new Array(n); let w = st.w * .75;
      for (let i = 0; i < n; i++) {
        let v = 0;
        if (i > 0) { const dt = Math.max(4, p[i][2] - p[i - 1][2]);
          v = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / dt; }
        const u = Math.min(1, Math.max(0, (v - .12) / 1.5));          // px/ms → 0~1
        const raw = st.w * (1.3 - .92 * u);                            // 慢＝粗、快＝細
        w += (raw - w) * .32;                                          // 平滑，不然會一節一節
        out[i] = w;
      }
      const tp = Math.min(6, Math.floor(n / 2));                       // 兩端收尖
      for (let i = 0; i < tp; i++) { const f = .28 + .72 * (i + 1) / tp;
        out[i] *= f; out[n - 1 - i] *= f; }
      return out;
    }
    function build(st) {                                                // 變寬度筆畫＝填滿的多邊形
      const p = st.pts, n = p.length, P = new Path2D();
      if (n === 1) { P.arc(p[0][0], p[0][1], Math.max(.8, st.w * .45), 0, 7); return P; }
      const w = widths(st), L = [], R = [];
      for (let i = 0; i < n; i++) {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
        let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1;
        const nx = -dy / d * w[i] / 2, ny = dx / d * w[i] / 2;
        L.push([p[i][0] + nx, p[i][1] + ny]); R.push([p[i][0] - nx, p[i][1] - ny]);
      }
      const side = (A, first) => { if (first) P.moveTo(A[0][0], A[0][1]); else P.lineTo(A[0][0], A[0][1]);
        for (let i = 1; i < A.length - 1; i++)
          P.quadraticCurveTo(A[i][0], A[i][1], (A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2);
        P.lineTo(A[A.length - 1][0], A[A.length - 1][1]); };
      side(L, true); R.reverse(); side(R, false); P.closePath(); return P;
    }
    function draw() {
      if (!cv) return; live();
      g.clearRect(0, 0, innerWidth, innerHeight);
      const z = Z();
      const zz = window.__fsZoom;                                   // 真的重畫了，CSS 代用變換就要歸零
      if (zz) { zz.ix = z.tx; zz.iy = z.ty; zz.is = z.s; if (cv.style.transform) cv.style.transform = ''; }
      g.save(); g.translate(z.tx - scrollX, z.ty - scrollY); if (z.s !== 1) g.scale(z.s, z.s);
      K.strokes.forEach(st => { g.fillStyle = st.c; g.fill(st.path || (st.path = build(st))); });
      if (K.cur) { g.fillStyle = K.cur.c; g.fill(build(K.cur)); }
      const las = K.laser || K.fade;
      if (las && las.pts.length) {
        const al = K.fade ? Math.max(0, 1 - (performance.now() - K.fade.t0) / 900) : 1;
        g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = al;
        g.beginPath(); g.moveTo(las.pts[0][0], las.pts[0][1]);
        las.pts.forEach(q => g.lineTo(q[0], q[1]));
        g.shadowColor = 'rgba(255,40,30,.95)'; g.shadowBlur = 22;
        g.strokeStyle = 'rgba(255,45,35,.9)'; g.lineWidth = 9; g.stroke();
        g.shadowBlur = 10; g.strokeStyle = 'rgba(255,220,215,.95)'; g.lineWidth = 3; g.stroke();
        g.shadowBlur = 0; g.globalAlpha = 1;
      }
      g.restore();
    }
    function fadeTick() {
      if (!K.fade) return;
      if (performance.now() - K.fade.t0 > 900) { K.fade = null; draw(); return; }
      draw(); K.tmr = setTimeout(fadeTick, 16);                        // 用計時器，逐幀模式才不會卡住
    }
    function erase(x, y) { const n = K.strokes.length, r = 16 / Z().s;
      K.strokes = K.strokes.filter(st => !st.pts.some(q => Math.hypot(q[0] - x, q[1] - y) < r + st.w / 2));
      if (K.strokes.length !== n) draw(); }

    function wire() {
    cv.addEventListener('pointerdown', e => {
      if (!K.on) return;
      K.act.add(e.pointerId);
      if (K.act.size >= 2) {            // 第二根手指下去＝要縮放／平移，不是要寫字
        K.multi = true;                 // 把剛剛畫到一半的那一筆丟掉，才不會留下一條雜線
        if (K.cur) { K.cur = null; }
        if (K.laser) { K.laser = null; }
        if (K.pid !== null) { try { cv.releasePointerCapture(K.pid); } catch (_) {} K.pid = null; }
        draw(); return;
      }
      if (K.multi || K.pid !== null) return;                           // 同時只認一根手指＝手掌不會畫到
      K.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {}   // 抓不到就算了，不能讓它中斷後面的程式（否則 K.pid 卡住就再也寫不了）
      e.preventDefault();
      const q = pt(e);
      if (K.tool === 'er') { erase(q[0], q[1]); return; }
      if (K.tool === 'laser') { clearTimeout(K.tmr); K.fade = null; K.laser = { pts: [q] }; draw(); return; }
      K.cur = { c: K.col, w: K.w, pts: [q] }; draw();
    });
    cv.addEventListener('pointermove', e => {
      if (!K.on || e.pointerId !== K.pid) return; e.preventDefault();
      const q = pt(e);
      if (K.tool === 'er') { erase(q[0], q[1]); return; }
      const t = K.tool === 'laser' ? K.laser : K.cur; if (!t) return;
      const l = t.pts[t.pts.length - 1];
      if (Math.hypot(q[0] - l[0], q[1] - l[1]) < 1.1) return;
      t.pts.push(q); draw();
    });
    const up = e => {
      K.act.delete(e.pointerId);
      if (K.act.size === 0) K.multi = false;        // 手指全部離開才解除「多指手勢中」
      if (e.pointerId !== K.pid) return; K.pid = null;
      if (K.laser) { K.fade = { pts: K.laser.pts, t0: performance.now() }; K.laser = null;
        clearTimeout(K.tmr); K.tmr = setTimeout(fadeTick, 16); return; }
      if (K.cur) { K.cur.path = build(K.cur); K.strokes.push(K.cur); K.cur = null; draw(); }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }

    // ---- 工具列 ----
    const mk = (txt, title, cls, host) => { const b = document.createElement('button'); b.type = 'button';
      b.textContent = txt; if (title) b.title = title; if (cls) b.className = cls;
      (host || bar).appendChild(b); return b; };
    const sep = host => (host || bar).appendChild(Object.assign(document.createElement('span'), { className: 'sep' }));
    const penB = mk('✒️', '鋼筆：寫得慢的地方粗、快的地方細');
    const lasB = mk('🔦', '雷射筆：手指按著時軌跡會留著，放開後約 1 秒淡出');
    const erB = mk('擦', '橡皮擦：劃過哪一筆就整筆擦掉');
    sep();
    const swaps = [], mkSw = (c, host) => { const b = mk('', '筆的顏色', 'sw', host); b.style.background = c;
      b.addEventListener('click', () => { K.col = c; K.tool = 'pen'; sync(); }); swaps.push([b, c]); return b; };
    COLS.forEach(c => mkSw(c));
    const moreWrap = document.createElement('span'); moreWrap.className = 'more'; bar.appendChild(moreWrap);
    MORE.forEach(c => mkSw(c, moreWrap));
    const moreB = mk('＋', '展開其他顏色');
    moreB.addEventListener('click', () => { bar.classList.toggle('open');
      moreB.setAttribute('aria-pressed', String(bar.classList.contains('open'))); });
    sep();
    const WS = [[2.5, '細'], [4.5, '中'], [9, '粗']];
    const wB = mk('中', '筆的粗細：按一下換細／中／粗');
    wB.addEventListener('click', () => { const i = WS.findIndex(w => w[0] === K.w);
      [K.w] = WS[(i + 1) % WS.length]; K.tool = 'pen'; sync(); });
    sep();
    const unB = mk('↶', '復原上一筆'); unB.addEventListener('click', () => { K.strokes.pop(); draw(); });
    let arm = 0; const clB = mk('🗑', '全部清掉（要按兩次）');
    clB.addEventListener('click', () => {
      if (Date.now() - arm < 3000) { K.strokes = []; arm = 0; clB.textContent = '🗑'; clB.style.color = ''; draw(); }
      else { arm = Date.now(); clB.textContent = '確定'; clB.style.color = 'var(--red,#e03131)';
        setTimeout(() => { if (Date.now() - arm >= 3000) { clB.textContent = '🗑'; clB.style.color = ''; } }, 3100); } });
    mk('✓', '完成：回到操作動畫（寫的字會留著）').addEventListener('click', () => set(false));

    function sync() {
      penB.setAttribute('aria-pressed', String(K.tool === 'pen'));
      lasB.setAttribute('aria-pressed', String(K.tool === 'laser'));
      erB.setAttribute('aria-pressed', String(K.tool === 'er'));
      swaps.forEach(([b, c]) => b.setAttribute('aria-pressed', String(K.tool === 'pen' && c === K.col)));
      wB.textContent = (WS.find(w => w[0] === K.w) || WS[1])[1];
    }
    penB.addEventListener('click', () => { K.tool = 'pen'; sync(); });
    lasB.addEventListener('click', () => { K.tool = 'laser'; sync(); });
    erB.addEventListener('click', () => { K.tool = 'er'; sync(); });
    function set(v) { K.on = v; document.documentElement.dataset.ink = v ? '1' : '';
      // 全螢幕時只有全螢幕元素的子孫會顯示，所以每次開啟都把三個元素搬到正確的容器
      if (v) { ensure(); const host = document.fullscreenElement || document.body;
        [cv, go, bar].forEach(el => { if (el && el.parentElement !== host) host.appendChild(el); }); fit(); }
      else { K.pid = null; K.cur = null; K.laser = null; K.fade = null; clearTimeout(K.tmr); }
      sync(); live(); draw(); }
    go.addEventListener('click', () => set(true));
    addEventListener('keydown', e => { if (e.key === 'Escape' && K.on) set(false); });
    addEventListener('resize', fit); addEventListener('scroll', () => { if (cv) draw(); }, { passive: true });
    sync();
  }

  // 手機：右下角的「全螢幕／逐幀／單指操作」平常收成一顆 ⋯，點了才展開，免得蓋住畫面
  function fab() {
    if (embedded) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fabtog'; b.textContent = '⋯'; b.title = '全螢幕、逐幀、觸控模式';
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => { const o = document.documentElement.dataset.fab !== '1';
      document.documentElement.dataset.fab = o ? '1' : ''; b.setAttribute('aria-expanded', String(o)); b.textContent = o ? '✕' : '⋯'; });
    document.body.appendChild(b);
  }
  // 手機：實驗台選單是一列橫向捲動，把目前的實驗台捲到看得見的位置
  function benchScroll() {
    document.querySelectorAll('.benchbar > .seg, .panebar > .seg').forEach(seg => {
      const edge = () => seg.classList.toggle('at-end', seg.scrollLeft + seg.clientWidth >= seg.scrollWidth - 4);
      const show = () => { const on = seg.querySelector('button[aria-pressed="true"]'); if (!on || seg.scrollWidth <= seg.clientWidth) { edge(); return; }
        seg.scrollLeft = Math.max(0, on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2); edge(); };
      seg.addEventListener('scroll', edge, { passive: true });
      seg.addEventListener('click', () => setTimeout(show, 30));
      addEventListener('resize', edge);
      setTimeout(show, 80); setTimeout(show, 600);
    });
  }
  /* 圖旁邊的說明框（數值、敘述、表格）一律挪到圖的下面，圖用整個寬度 */
  function sideStack() {
    /* 判斷只看「這一格是不是文字框」，不看字數：很多框的字是操作之後才填進去的，一開始是空的；
       框裡就算附一張小曲線圖，也還是文字框（以前會被當成第二張主圖而漏掉） */
    const hasCv = el => !!el.querySelector('canvas:not([data-nofs]),svg.stage,svg[id]');
    const isText = el => el.matches('.box,.side,.info,table,dl,ul') || (!hasCv(el) && !el.querySelector('input[type=range]') && !!el.querySelector('h3,dl,table,ul,p,.kv'));
    let n = 0;
    document.querySelectorAll('.grid2, .grid, .cols, [class*="grid"], .duo, .split').forEach(gd => {
      if (gd.closest('.fsDrawer') || gd.dataset.keepside !== undefined) return;
      const kids = [...gd.children].filter(c => c.nodeType === 1 && !c.matches('script,style'));
      if (kids.length < 2) return;
      const cs = getComputedStyle(gd); if (cs.display !== 'grid' && !gd.classList.contains('grid2')) return;
      const mains = kids.filter(k => hasCv(k) && !isText(k)); if (mains.length !== 1) return;   // 兩張圖並排比較：不動
      const rest = kids.filter(k => k !== mains[0]);
      if (!rest.every(isText)) return;
      if (rest.reduce((a, k) => a + k.querySelectorAll('input[type=range]').length, 0) >= 2) return;   // 旁邊是一整排拉桿（操作面板）就留在旁邊
      gd.classList.add('sideStack'); mains[0].classList.add('stackMain'); n++;
    });
    if (n) [0, 120].forEach(t => setTimeout(() => dispatchEvent(new Event('resize')), t));
  }
  function init() { sideStack(); fold(); nav(); crumbs(); steadyBtns(); touchMode(); zoomRedraw(); fsBtns(); frameStep(); inkLayer(); fab(); benchScroll(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* 滾輪（2026-12-29，全站一致）：平常頁面的滾輪留給捲動頁面，按住 Ctrl 再滾才交給圖去放大縮小；全螢幕裡滾輪直接給圖。
   做法：在最外層先攔下來，不讓圖收到；不呼叫 preventDefault，所以頁面照常捲動。Shift＋滾輪（電路圖旋轉）照舊。
   圖會不會用滾輪：第一次先送一個 deltaY＝0 的假事件試試看，會 preventDefault 的才算，才顯示提示（KIT.pan 自己設 cv.__wh）。 */
(function () {
  if (window.__whGate) return; window.__whGate = true;
  let probing = false, shown = 0, tT = 0;
  const tip = cv => {
    if (shown >= 2) return; const h = cv.closest('.cbox') || cv.parentElement; if (!h) return;
    let t = h.querySelector(':scope > .zTip');
    if (!t) {
      if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
      t = document.createElement('div'); t.className = 'zTip'; t.textContent = '按住 Ctrl 再滾，可以放大縮小';
      t.style.cssText = 'position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:.45em 1em;border-radius:99px;background:rgba(8,24,46,.92);color:#ffe7a8;font-weight:700;font-size:.95rem;pointer-events:none;z-index:4;white-space:nowrap';
      h.appendChild(t);
    }
    t.hidden = false; clearTimeout(tT); tT = setTimeout(() => { t.hidden = true; shown++; }, 1500);
  };
  addEventListener('wheel', e => {
    if (probing || document.fullscreenElement || e.ctrlKey || e.metaKey || e.shiftKey || window.top !== window) return;
    const t = e.target; if (!t || !t.closest) return;
    const box = t.closest('.three3d,.stage3,.cbox'), cv = t.closest('canvas') || (box && box.querySelector('canvas'));
    if (!cv || cv.id === 'inkCv') return;
    if (document.documentElement.scrollHeight <= innerHeight + 8) return;      // 頁面沒得捲（嵌在別的地方），照原本的
    e.stopImmediatePropagation();
    if (cv.__wh == null) {
      const p = new WheelEvent('wheel', { deltaY: 0, bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY });
      probing = true; try { cv.dispatchEvent(p); } catch (x) {} probing = false; cv.__wh = p.defaultPrevented;
    }
    if (cv.__wh) tip(cv);
  }, { capture: true, passive: true });
})();

/* 離開全螢幕後回到原本的位置（2026-12-07）：進全螢幕前記下各區塊在畫面上的位置，
   離開後畫布會重新量尺寸、頁面長度改變，瀏覽器常常把頁面捲到最下面；這裡在接下來約 0.8 秒內把它捲回來。 */
(function () {
  if (window.__fsKeep) return; window.__fsKeep = true;
  let pre = null, held = null;
  const snap = () => { const m = new Map(); document.querySelectorAll('.wrap,.panel,.cbox,.bench').forEach(el => m.set(el, el.getBoundingClientRect().top)); pre = { y: scrollY, m }; };
  document.addEventListener('pointerdown', snap, true);
  document.addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F' || e.key === 'Enter' || e.key === ' ') snap(); }, true);
  document.addEventListener('fullscreenchange', () => {
    const fe = document.fullscreenElement;
    if (fe) { held = { el: fe, top: pre && pre.m.has(fe) ? pre.m.get(fe) : null, y: pre ? pre.y : scrollY }; return; }
    if (!held) return; const h = held; held = null; const t0 = performance.now();
    const fix = () => {
      if (h.top != null && h.el.isConnected) { const d = h.el.getBoundingClientRect().top - h.top; if (Math.abs(d) > 1) scrollBy(0, d); }
      else if (Math.abs(scrollY - h.y) > 1) scrollTo(0, h.y);
      if (performance.now() - t0 < 800) requestAnimationFrame(fix); };
    requestAnimationFrame(fix);
  });
})();
