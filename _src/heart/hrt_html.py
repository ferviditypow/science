exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
T='心臟（新版）：平面版與 3D 版'
D='心臟的構造和一次心跳：心房收縮、心室收縮、舒張，瓣膜怎麼開關、血液往哪裡流。平面版和 3D 版各一份。'
def ctl(p,extra='',extra2=''):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Go">▶ 連續播放</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.5','慢'),('1','正常'),('2','快'),('r','真實')],1)}<span class="tlabel">一次心跳</span>{seg(p+'M',[('2','分兩步'),('3','分三步')])}<span class="tlabel">標示</span>{seg(p+'L',[('name','名稱'),('code','代號'),('none','不標')])}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></div>
      <div class="toolbar">{seg(p+'E',[('1','簡單版'),('0','詳細版')])}<label class="tog"><input type="checkbox" id="{p}Ti" checked> 充氧血紅、缺氧血藍</label><label class="tog"><input type="checkbox" id="{p}Fl" checked> 血流</label>{extra}<label class="tog"><input type="checkbox" id="{p}Lu"> 肺臟</label><label class="tog"><input type="checkbox" id="{p}Sn"> 心音</label><span class="tlabel">心臟異常</span><select id="{p}D"><option value="">正常</option><option value="mit">左邊房室瓣關不緊</option><option value="tri">右邊房室瓣關不緊</option><option value="aov">主動脈瓣關不緊</option><option value="pul">肺動脈瓣關不緊</option><option value="vsd">心室中隔缺損</option></select>{extra2}</div>'''
def cv2(k,lab):return f'<section class="panel pic"><div class="cbox three3d stage3" id="stg{k}"><canvas id="cv{k}" aria-label="{lab}"></canvas></div></section>'
H=f'''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{T}</title>
<meta name="description" content="{D}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="自然科模擬動畫">
<meta property="og:title" content="{T}">
<meta property="og:description" content="一次心跳分三步看：瓣膜怎麼開關、血液往哪裡流。">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;800&family=Noto+Serif+TC:wght@700;900&display=swap">
<link rel="stylesheet" href="../shared/ui.css">
<link rel="stylesheet" href="../shared/kit.css">
<style>
{css}.btn:disabled{{opacity:.4}}.wide{{grid-column:1/-1}}.tbw{{overflow-x:auto}}.tbw .tb td,.tbw .tb th{{white-space:nowrap}}@media(max-width:700px){{.tbw .tb{{font-size:.84em}}}}
</style>
{pwa}
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 國1 生物 · <a href="../circulation/">循環系統（舊版心臟在這裡）</a></div>
      <h1>心臟（新版）</h1>
    </div>
    <p>按「下一步」看一次心跳的三個階段：哪裡在收縮、瓣膜怎麼開關、血液往哪裡流。</p>
  </header>
  <nav class="panel benchbar" aria-label="實驗台">
    <span class="tlabel">版本</span>
    <span class="seg" id="benchSeg" role="group">
      <button data-v="flat" aria-pressed="true"><span class="n">1</span>平面版</button>
      <button data-v="solid" aria-pressed="false"><span class="n">2</span>3D 版</button>
    </span>
  </nav>
  <section class="bench" id="b-flat">
    <section class="panel">{ctl('f',"<span class='tlabel'>樣式</span>"+seg('fBw',[('0','彩色'),('1','考卷黑白')]),'<button class="btn" id="fHome">⟲ 畫面還原</button>')}</section>
    {cv2('F','心臟剖面')}
    <div class="verdict" id="fSay"></div>
  </section>
  <section class="bench" id="b-solid" hidden>
    <section class="panel">{ctl('s','<label class="tog"><input type="checkbox" id="sCut" checked> 剖開</label><span class="tlabel">看</span>'+seg('sW',[('def','剖面'),('front','身體正面'),('back','背面'),('left','左側'),('top','上方')]))}</section>
    {pic('S','立體心臟')}
    <div class="verdict" id="sSay"></div>
  </section>
  <div class="grid2 even">
    <section class="panel box"><h3>四個腔室</h3><ul><li><b>心房</b>在上面，接收流回心臟的血；<b>心室</b>在下面，把血打出去，所以心室的肌肉比較厚，<b>左心室最厚</b>。</li><li>右邊（圖的左邊）是<b>缺氧血</b>：上、下大靜脈 → 右心房 → 右心室 → 肺動脈 → 肺。</li><li>左邊是<b>充氧血</b>：肺靜脈 → 左心房 → 左心室 → 主動脈 → 全身。</li><li>左右兩邊中間有<b>心室中隔</b>隔開，血液不會混在一起。</li></ul></section>
    <section class="panel box"><h3>瓣膜</h3><ul><li><b>房室瓣</b>在心房和心室之間；<b>動脈瓣</b>在心室和動脈之間。</li><li>瓣膜只能往一個方向開，血液只能照「心房 → 心室 → 動脈」的方向流，不會倒流。</li><li>心室收縮時房室瓣關上，發出第一心音；心室舒張時動脈瓣關上，發出第二心音。</li></ul></section>
    <section class="panel box wide"><h3>一次心跳</h3><div class="tbw"><table class="tb"><tr><th></th><th>心房收縮</th><th>心室收縮</th><th>心房、心室舒張</th></tr><tr><td>房室瓣</td><td>開</td><td>關</td><td>開</td></tr><tr><td>動脈瓣</td><td>關</td><td>開</td><td>關</td></tr><tr><td>血液</td><td>心房 → 心室</td><td>心室 → 動脈</td><td>靜脈 → 心房 → 心室</td></tr></table></div></section>
  </div>
  <p class="mini" style="margin:10px 4px;color:var(--muted)">3D 模型改作自 BodyParts3D, © The Database Center for Life Science，授權 <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en">CC BY-SA 2.1 JP</a>。</p>
</div>
<script src="../shared/site.js"></script>
<script src="../shared/kit.js"></script>
<script type="importmap">{{"imports":{{"three":"../vendor/three/three.module.min.js"}}}}</script>
<script type="module">
/*MAIN*/
</script>
</body>
</html>
'''
import os;os.makedirs('/home/claude/science/heart',exist_ok=True)
open('/home/claude/science/heart/index.html','w').write(H);print(len(H))
