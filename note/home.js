// 首頁：班級、縮圖、搜尋、開講義、匯出
const Home = (() => {
const $ = id => document.getElementById(id), svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const FIX = { 國1: '#3b8f4a', 國2: '#0b7a75', 國3: '#2a7fc0', 高1: '#cf5a1c', 高2: '#b23a7e', 高3: '#6646c4' }, PAL = ['#8a6d1f', '#4c6a92', '#a14444', '#4f7f63', '#7a5a9e', '#9a6340'], DEF = Object.keys(FIX);
const kc = c => { const k = (c || '').split('/')[0]; if (FIX[k]) return FIX[k]; let h = 0; for (const x of k) h = (h * 31 + x.charCodeAt(0)) >>> 0; return k ? PAL[h % PAL.length] : '#8a94a1'; };
const IC = { time: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', fold: '<path d="M3.500 18.500v-12A1.500 1.500 0 015 5h4l2 2.500h8a1.500 1.500 0 011.500 1.500v9.500A1.500 1.500 0 0119 20H5a1.500 1.500 0 01-1.500-1.500z"/>', go: '<path d="M9.500 6l6 6-6 6"/>', more: '<g fill="currentColor" stroke="none"><circle cx="5.500" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18.500" cy="12" r="1.700"/></g>', pen: '<path d="M5 19l.8-3.800L16 5l3 3L8.800 18.200zM14 7l3 3"/>', out: '<path d="M12 14.500V4M8 7.500L12 3.500l4 4M5 12.500V18a2 2 0 002 2h10a2 2 0 002-2v-5.500"/>', del: '<path d="M5 7h14M10 7V4.800h4V7M7 7l.8 12.200h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/>', add: '<path d="M12 5.500v13M5.500 12h13"/>' };
const TAB = /Android/i.test(navigator.userAgent) || (/Linux/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);      // 平板（平板的 Chrome 常自稱是電腦版 Linux）
let on = true, at = '*', all = [], dirs = [], word = '', turn = 0, tT = 0;
const say = (t, ms = 3200) => { $('toast').textContent = t; $('toast').style.opacity = 1; clearTimeout(tT); tT = setTimeout(() => $('toast').style.opacity = 0, ms); };
const ask = (d, f) => new Promise(r => { const e = $(d); const end = v => { e.removeEventListener('close', no); if (e.open) e.close(); r(v); }, no = () => end(null); e.addEventListener('close', no); e.showModal(); f(end, e); });
document.addEventListener('click', e => { if (e.target.closest('[data-x]')) e.target.closest('dialog').close(); });
const day = t => { const d = new Date(t), n = new Date(), k = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return k <= 0 ? '今天' : k === 1 ? '昨天' : (d.getFullYear() !== n.getFullYear() ? d.getFullYear() + '/' : '') + `${d.getMonth()+1}/${d.getDate()} 週${'日一二三四五六'[d.getDay()]}`; };
const hm = t => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const go1 = async (f, m) => { try { return await f(); } catch (e) { console.warn(e); say(m); } };
const sure = n => ask('md', end => { $('mh').textContent = `放在「${n}」裡面嗎？`; $('ms').textContent = `這個資料夾的名字不是 OneDrive。按「就放這裡」，筆記會存在「${n} › 上課筆記」。`; $('m1').textContent = '就放這裡'; $('m2').textContent = '重新選'; $('m1').onclick = () => end(1); $('m2').onclick = () => { end(0); setTimeout(() => go1(() => Cloud.pick(sure), '這個資料夾不能選')); }; });
const link = async () => Cloud.state === 'ask' ? go1(() => Cloud.connect(), '沒有連上，再按一次試試') : true;

// ---- 清單 ----
async function scan() {
  const my = ++turn, recs = await Store.list(); let w = { files: [], dirs: [] }; if (Cloud.state === 'ok') try { w = await Cloud.walk(); } catch { say('讀不到 OneDrive 資料夾'); } if (my !== turn) return;
  const by = new Map(recs.map(r => [r.path, r])), seen = new Set();
  all = w.files.map(f => { seen.add(f.path); const r = by.get(f.path), same = r && r.file && r.file.mt === f.mt && r.file.size === f.size; return { ...f, at: r && (same || r.at > (r.sync || 0)) ? r.at : f.mt, n: same ? r.n : 0, thumb: same || r && r.at > r.sync ? r.thumb : null, wait: r && r.at > (r.sync || 0) }; });
  for (const r of recs) if (!seen.has(r.path) && (r.at > (r.sync || 0) || (Cloud.state !== 'ok' && r.file))) all.push({ path: r.path, name: r.name, cls: r.cls, at: r.at, n: r.n, thumb: r.thumb, wait: r.at > (r.sync || 0) });
  all.sort((a, b) => b.at - a.at); dirs = [...new Set([...w.dirs, ...all.map(x => x.cls).filter(Boolean)])]; draw(); }
const tops = () => { const t = [...new Set(dirs.map(d => d.split('/')[0]))]; return t.sort((a, b) => (DEF.indexOf(a) + 1 || 99) - (DEF.indexOf(b) + 1 || 99) || a.localeCompare(b, 'zh-Hant', { numeric: true })); };
function rail() {
  $('cls').innerHTML = `<button data-c="*" aria-current="${at === '*'}">${svg(IC.time)}最近寫過</button>${tops().length ? '<hr>' : ''}` + tops().map(c => `<button data-c="${esc(c)}" style="--kc:${kc(c)}" aria-current="${at.split('/')[0] === c}"><i></i>${esc(c)}<small>${all.filter(x => x.cls === c || x.cls.startsWith(c + '/')).length || ''}</small></button>`).join('');
  const s = Cloud.state, n = all.filter(x => x.wait).length, o = $('od'); o.dataset.s = s === 'ok' ? (n || Cloud.fail > 1 ? 'lo' : 'ok') : 'lo'; $('addc').hidden = s !== 'ok';
  o.innerHTML = `<span>${s === 'ok' ? (Cloud.fail > 1 ? 'OneDrive 沒存到' : n ? `還有 ${n} 份在存` : '都存好了') : s === 'no' ? '只存在這台' : s === 'ask' ? '按一下接上 OneDrive' : s === 'lost' ? '找不到資料夾' : TAB ? '存在這台平板' : '還沒選資料夾'}<small>${esc(Cloud.where)}</small></span>`; }
const card = x => `<article class="card" data-p="${esc(x.path)}" style="--kc:${kc(x.cls)}"><button class="op"><span class="pg"><img alt="" ${x.thumb ? `src="${x.thumb}"` : 'hidden'}>${x.wait ? '<span class="wt">還沒存到 OneDrive</span>' : ''}</span><b>${esc(x.name)}</b><small>${at === '*' || word ? esc(x.cls.split('/')[0]) + '　' : ''}${word ? day(x.at) : hm(x.at)}${x.n ? `　${x.n} 頁` : ''}</small></button><button class="mo" aria-label="更多">${svg(IC.more)}</button></article>`;
function draw() {
  rail(); const h = $('hs'), s = Cloud.state, f = word.trim().toLowerCase(), P = at === '*' ? '' : at; let o = '';
  $('ht').innerHTML = f ? '<b>搜尋結果</b>' : at === '*' ? '<b>最近寫過</b>' : at.split('/').map((x, i, a) => i < a.length - 1 ? `<button data-c="${esc(a.slice(0, i+1).join('/'))}">${esc(x)}</button>${svg(IC.go)}` : `<b>${esc(x)}</b>`).join('');
  if (s === 'none' && !all.length && TAB) { h.innerHTML = `<div class="hero"><h2>按「開講義」就可以寫</h2><p>筆記會自動存在這台平板。平板和 OneDrive 還沒有自動同步，要給別人或拿到電腦上，先用「匯出」。</p><button class="txt2" data-a="pick">改存到平板裡的資料夾</button></div>`; return; }
  if (s === 'none' && !all.length) { h.innerHTML = `<div class="hero"><h2>先選你的 OneDrive 資料夾</h2><p>按下面的按鈕，選「OneDrive」那個資料夾。程式會在裡面建一個「上課筆記」，以後每份筆記都自動存進去，另一台電腦打開就看得到。</p><p>每台電腦只要選一次。</p><button class="pri" data-a="pick">選資料夾</button></div>`; return; }
  if (s === 'ask') o += '<div class="note1"><span>按一下，讓程式繼續使用 OneDrive 資料夾。</span><button class="pri" data-a="link">接上 OneDrive</button></div>';
  if (s === 'lost') o += '<div class="note1"><span>找不到原本的資料夾，可能被改名或搬走了。</span><button class="pri" data-a="pick">重新選</button></div>';
  if (s === 'no') o += '<div class="note1"><span>這個瀏覽器不能連資料夾，筆記只會存在這台。電腦請用 Chrome 或 Edge 開。</span></div>';
  if (s === 'none' && !TAB) o += '<div class="note1"><span>筆記現在只存在這台電腦。</span><button class="pri" data-a="pick">選 OneDrive 資料夾</button></div>';
  let l = all; if (f) l = l.filter(x => f.split(/\s+/).every(k => (x.name + ' ' + x.cls).toLowerCase().includes(k))); else if (P) l = l.filter(x => x.cls === P); else l = l.slice(0, 60);
  if (P && !f) { const ds = dirs.filter(d => d.startsWith(P + '/') && !d.slice(P.length + 1).includes('/')); o += `<div class="grid f">${ds.map(d => `<button class="fold" data-c="${esc(d)}" style="--kc:${kc(d)}">${svg(IC.fold)}${esc(d.slice(P.length + 1))}<small>${all.filter(x => x.cls === d || x.cls.startsWith(d + '/')).length || ''}</small></button>`).join('')}${s === 'ok' ? `<button class="fold" data-a="sub" style="--kc:var(--dim);color:var(--dim)">${svg(IC.add)}新增資料夾</button>` : ''}</div>`; }
  const inner = P && !f && dirs.some(d => d.startsWith(P + '/')); if (!l.length && inner) ; else if (!l.length) o += `<div class="hero"><h2>${f ? '找不到這個名字的筆記' : '這裡還沒有筆記'}</h2><p>${f ? '換幾個字試試，打班級名稱也可以找。' : '按右上角「開講義」，選一份 PDF，再選是哪一班，就可以開始寫。原本的講義不會被改到。'}</p></div>`;
  else if (f) o += `<div class="grid">${l.map(card).join('')}</div>`;
  else { const g = new Map(); for (const x of l) { const d = day(x.at); (g.get(d) || g.set(d, []).get(d)).push(x); } for (const [d, a] of g) o += `<h2>${d}</h2><div class="grid">${a.map(card).join('')}</div>`; }
  h.innerHTML = o; thumbs(); }

// ---- 縮圖：沒看過的筆記，捲到才產生 ----
const want = new Set(); let making = false; const io = new IntersectionObserver(es => { for (const e of es) { const p = e.target.dataset.p; e.isIntersecting ? want.add(p) : want.delete(p); } make(); }, { root: $('hs'), rootMargin: '200px' });
function thumbs() { io.disconnect(); want.clear(); for (const c of $('hs').querySelectorAll('.card')) if (c.querySelector('img').hidden) io.observe(c); }
async function make() { if (making) return; making = true; while (on && want.size) { const p = [...want][0]; want.delete(p); const x = all.find(y => y.path === p); if (!x || !x.h) continue; const k = `${p}|${x.mt}|${x.size}`; let t = await Store.thumb(k); if (!t) try { const d = await openPdf(await x.h.getFile()), g = await d.getPage(1), v = g.getViewport({ scale: 1 }), s = 360 / v.width, c = document.createElement('canvas'); c.width = 360; c.height = Math.min(520, Math.round(v.height * s)); const z = c.getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, 360, 520); await g.render({ canvasContext: z, viewport: g.getViewport({ scale: s }) }).promise; t = c.toDataURL('image/jpeg', .82); d.destroy(); await Store.setThumb(k, t); } catch { continue; }
    x.thumb = t; const im = $('hs').querySelector(`[data-p="${CSS.escape(p)}"] img`); if (im) { im.src = t; im.hidden = false; } } making = false; }

// ---- 進出 ----
async function show() { on = true; $('home').classList.remove('off'); draw(); try { await Ed.close(); } catch (e) { console.warn(e); } await scan(); }
function hide() { on = false; $('home').classList.add('off'); menu(); }
async function enter(id) { await Ed.open(id); hide(); }
async function openPath(p) { await link(); say('開啟中…', 60000); await go1(async () => { const id = await Cloud.open(p); await enter(id); say('', 0); }, '這份打不開'); }

// ---- 開講義 → 選班級 ----
const guess = s => { const m = [...s.replace(/[一二三]/g, c => '一二三'.indexOf(c) + 1).matchAll(/([國高])中?([123])/g)].pop(); return m ? m[1] + m[2] : null; };
async function pickFile() { if (!window.showOpenFilePicker) { $('fpdf').click(); return; } let h; try { [h] = await showOpenFilePicker({ id: 'kai', types: [{ description: 'PDF 講義', accept: { 'application/pdf': ['.pdf'] } }], ...(Cloud.state === 'ok' ? { startIn: await Store.get('lastH') || Cloud.base } : {}) }); } catch (e) { if (e.name === 'AbortError') return; try { [h] = await showOpenFilePicker(); } catch { return; } } await take(h); }
async function take(h, f) {
  if (h) { f = await h.getFile(); Store.set('lastH', h).catch(() => {}); } if (!/\.pdf$/i.test(f.name)) return say('要選 PDF 檔'); const inn = h && await Cloud.inNotes(h); if (inn) return openPath(inn);
  if (f.name.includes('（上課筆記 ')) { const x = await Cloud.job('read', [await f.arrayBuffer()]).catch(() => null); if (x) { const r = (await Store.list()).find(n => n.id === x.j.id), p = r ? r.path : Cloud.pathOf(x.j.cls, x.j.name); if (r || await Cloud.statAt(p)) return openPath(p); } }
  const side = h && await Cloud.whereIs(h), name = f.name.replace(/\.pdf$/i, ''), g = at !== '*' ? at.split('/')[0] : guess((side ? side.p.join('/') + '/' : '') + name); const c = await chooseClass(name, g, '這份給哪一班用？'); if (!c) return;
  const old = has(c, name); let nm = name; if (old) { const a = await ask('md', end => { $('mh').textContent = `${c}寫過這份了`; $('ms').textContent = `${name}，上次寫是 ${day(old.at)} ${hm(old.at)}`; $('m1').textContent = '接著寫'; $('m2').textContent = '開一份乾淨的'; $('m1').onclick = () => end(1); $('m2').onclick = () => end(2); }); if (!a) return; if (a === 1) return openPath(old.path); }
  say('讀取中…', 60000); await go1(async () => { const id = await Cloud.create(new Blob([await f.arrayBuffer()], { type: 'application/pdf' }), { name: nm, cls: c, side }); await enter(id); say(`${c}　${name}`); }, '這份 PDF 打不開'); }
const has = (c, name) => all.find(x => x.path === Cloud.pathOf(c, name));
function chooseClass(name, g, title, skip) { return ask('kd', end => { $('kh').textContent = title; $('ks').textContent = name; $('ki').value = ''; const l = [...new Set([...tops(), ...DEF])].filter(c => c !== skip); l.sort((a, b) => (b === g) - (a === g));
  $('kls').innerHTML = l.slice(0, 12).map(c => { const o = has(c, name); return `<button data-k="${esc(c)}" class="${c === g ? 'gs' : ''}" style="--kc:${kc(c)}">${esc(c)}${o ? `<small>寫過 ${day(o.at)}</small>` : ''}</button>`; }).join(''); $('kls').onclick = e => { const b = e.target.closest('[data-k]'); if (b) end(b.dataset.k); }; $('kf').onsubmit = e => { e.preventDefault(); const v = Cloud.safe($('ki').value); if ($('ki').value.trim()) end(v); }; }); }
const text = (title, sub, val, ok) => ask('nd', end => { $('nh').textContent = title; $('ns').textContent = sub; $('ns').hidden = !sub; $('ni').value = val; $('nk').textContent = ok; $('nf').onsubmit = e => { e.preventDefault(); const v = $('ni').value.trim(); if (v) end(v); }; setTimeout(() => { $('ni').focus(); $('ni').select(); }, 30); });
async function blank() { await link(); let c = at === '*' ? await chooseClass('一張白紙開始，寫的時候可以再加頁', null, '空白筆記給哪一班用？') : at; if (!c) return; const t = new Date(); await go1(async () => enter(await Cloud.create(null, { name: `${t.getMonth()+1}月${t.getDate()}日`, cls: c })), '開不起來'); }

// ---- 匯出 ----
async function exportNote(id, name, cls) { await ask('xd', end => { $('xs').textContent = name; const run = async plain => { const nm = Cloud.safe(plain === 'ink' ? `${name}（${(cls || '').split('/')[0] || '筆記'} 上課）` : name) + '.pdf'; let h = null; if (window.showSaveFilePicker) try { h = await showSaveFilePicker({ id: 'chu', suggestedName: nm, types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] }); } catch (e) { if (e.name === 'AbortError') return; }
    end(1); say('匯出中…', 60000); await go1(async () => { if (Ed.note && Ed.note.id === id) await Ed.flush(); let r = await Cloud.job('build', [id, { plain }]); if (r.raster) { await Cloud.now(id); r = await Cloud.job('build', [id, { plain }]); } if (!r.bytes) throw 0; const b = new Blob([r.bytes], { type: 'application/pdf' }); if (h) { const w = await h.createWritable(); await w.write(b); await w.close(); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } say('匯出好了'); }, plain === 'clean' ? '這份是空白筆記，沒有講義可以匯出' : '匯出失敗，再試一次'); }; $('x1').onclick = () => run('ink'); $('x2').onclick = () => run('clean'); }); }

// ---- 每張卡片的選單 ----
function menu(b, items) { const m = $('menu'); if (!b) return m.classList.remove('on'); m.innerHTML = ''; for (const [ic, t, f, bad] of items) { const e = document.createElement('button'); e.innerHTML = svg(IC[ic]) + t; if (bad) e.className = 'bad'; e.onclick = v => { v.stopPropagation(); if (bad && !e.classList.contains('sure')) { e.classList.add('sure'); e.lastChild.textContent = bad; return; } menu(); f(); }; m.append(e); } m.classList.add('on'); const r = b.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px'; m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? r.top - m.offsetHeight : r.bottom) + 'px'; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) menu(); }, true);
const moved = async (x, c, n) => { await link(); await go1(async () => { const to = await Cloud.relocate(x.path, c, n); const r = (await Store.list()).find(z => z.path === to); if (r) Ed.rename(r); await scan(); }, '那裡已經有同名的筆記，換個名字再試'); };
function cardMenu(b, x) { menu(b, [['pen', '改名', async () => { const v = await text('改名', '', x.name, '改好'); if (v && v !== x.name) moved(x, x.cls, v); }], ['fold', '移到別的班', async () => { const c = await chooseClass(x.name, null, '要移到哪一班？', x.cls); if (c) moved(x, c, x.name); }],
  ...dirs.filter(d => d.startsWith(x.cls.split('/')[0] + '/') && d !== x.cls).slice(0, 5).map(d => ['fold', '移到 ' + esc(d.split('/').slice(1).join('／')), () => moved(x, d, x.name)]),
  ['out', '匯出給學生', async () => { await link(); say('準備中…', 60000); const id = await go1(() => Cloud.open(x.path), '這份打不開'); say('', 0); if (id) exportNote(id, x.name, x.cls); }],
  ['del', '刪除', async () => { await link(); await go1(async () => { if (Ed.note && Ed.note.path === x.path) Ed.drop(); await Cloud.remove(x.path); say('刪掉了。30 天內可以從 OneDrive 網頁的資源回收筒救回來', 5000); await scan(); }, '刪不掉，檔案可能正在被別的程式使用'); }, '確定刪除']]); }

// ---- 按鈕 ----
$('home').addEventListener('click', async e => { const c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]'), m = e.target.closest('.mo'), o = e.target.closest('.op');
  if (c) { at = c.dataset.c; word = $('q').value = ''; $('hs').scrollTop = 0; draw(); } else if (m) cardMenu(m, all.find(x => x.path === m.parentNode.dataset.p)); else if (o) openPath(o.parentNode.dataset.p);
  else if (a) { const k = a.dataset.a; if (k === 'pick') await go1(() => Cloud.pick(sure), '這個資料夾不能選，改選裡面的資料夾試試'); else if (k === 'link') await link(); else if (k === 'sub') { const v = await text('新增資料夾', `放在「${at}」裡面，例如「第一次段考」`, '', '新增'); if (v) { await go1(() => Cloud.mkdir(at + '/' + Cloud.safe(v)), '建不起來'); scan(); } } } });
$('addc').onclick = async () => { const v = await text('新增班級', '會在「上課筆記」裡多一個資料夾', '', '新增'); if (v) { const n = Cloud.safe(v); await go1(() => Cloud.mkdir(n), '建不起來'); at = n; scan(); } };
$('q').oninput = e => { word = e.target.value; draw(); };
$('hopen').onclick = async () => { await link(); pickFile(); }; $('hnew').onclick = blank; $('fpdf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) take(null, f); };
$('od').onclick = async () => { const s = Cloud.state; if (s === 'ask') return link(); if (s === 'none' || s === 'lost') return go1(() => Cloud.pick(sure), '這個資料夾不能選，改選裡面的資料夾試試'); if (s === 'no') return;
  $('ss').textContent = Cloud.where; $('sl').innerHTML = `<li>講義也在「${esc(Cloud.base.name)}」裡的話，旁邊會自動多放一份筆記。</li>` + Cloud.extra.map(x => `<li>另外加的講義資料夾：${esc(x)}</li>`).join('') + (Cloud.fail ? `<li>上次沒存進去，會自己再試。${esc(Cloud.last)}</li>` : ''); $('sd').showModal(); };
$('s1').onclick = async () => { $('sd').close(); await go1(() => Cloud.pick(sure), '這個資料夾不能選，改選裡面的資料夾試試'); }; $('s2').onclick = async () => { $('sd').close(); if (await Cloud.addFolder()) say('加好了'); };
$('lib').onclick = show; $('exp').onclick = () => { const n = Ed.note; if (n) exportNote(n.id, n.name, n.cls); };
$('home').addEventListener('dragover', e => e.preventDefault()); $('home').addEventListener('drop', async e => { e.preventDefault(); const i = [...e.dataTransfer.items].find(x => x.kind === 'file'); if (!i) return; const f = i.getAsFile(), h = i.getAsFileSystemHandle ? await i.getAsFileSystemHandle() : null; take(h, f); });

// ---- 寫字畫面左上角的存檔狀態。正常時一直是同一個字，寫字時不會跳動 ----
const mark = (t, s) => { const e = $('st'); if (e.textContent !== t) e.textContent = t; if (e.dataset.s !== s) e.dataset.s = s; }; let dead = false;
const lamp = () => { const s = Cloud.state; dead ? mark('沒存到', 'no') : s !== 'ok' ? mark('只在這台', 'lo') : Cloud.fail > 1 ? mark('等 OneDrive', 'lo') : mark('已存檔', 'ok'); };
Ed.on(m => { dead = m === 'dead'; lamp(); }); $('st').onclick = async () => { if (Cloud.state === 'ask') await link(); else if (Cloud.state === 'none') await go1(() => Cloud.pick(sure), '這個資料夾不能選'); else say(Cloud.state === 'ok' ? `存在 ${Cloud.where}${Ed.note && Ed.note.cls ? ' › ' + Ed.note.cls : ''}` : '這個瀏覽器只能存在這台電腦'); lamp(); };
let sT = 0; Cloud.on(m => { lamp(); if (m && m.clash) { say(`另一台電腦也改過這份，這台寫的另外存成「${m.name}」`, 8000); Store.note(m.clash).then(n => n && Ed.rename(n)); } if (on && (m === 'state' || m === 'saved' || m === 'fail')) { clearTimeout(sT); sT = setTimeout(scan, m === 'state' ? 0 : 400); } });
addEventListener('beforeunload', e => { if (Cloud.state === 'ok' && !on && (Ed.dirty || Cloud.busy())) { if (Ed.note) Cloud.now(Ed.note.id); e.preventDefault(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && on && !document.querySelector('dialog[open]')) scan(); });

(async () => { lamp(); try { await Store.open(); await Cloud.init(); for (const r of await Store.list()) if (!r.file && !(r.at > (r.sync || 0)) && Date.now() - r.at > 864e5) await Store.remove(r.id); } catch (e) { console.warn(e); say('這個瀏覽器不讓網頁存資料，寫的東西關掉會不見', 9000); } await scan(); lamp();
  if (window.launchQueue) launchQueue.setConsumer(async p => { if (p.files && p.files.length) { if (!on) await show(); take(p.files[0]); } }); if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {}); })();
return { get on() { return on; }, show, hide, scan, take, say, get all() { return all; } };
})();
