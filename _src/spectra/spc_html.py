exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
T='三種光譜：連續、發射、吸收（平面版與 3D 版）'
D='一步一步看：燈絲為什麼發出連續光譜、電子從高能階跳下來怎麼變成亮線、白光穿過低溫氣體為什麼出現暗線（但不是 0）。'
def ctl(p,home=''):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Go">▶ 一直跑</button><button class="btn" id="{p}Rp">↻ 再看這一步</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.13','超慢'),('0.35','慢'),('1','正常'),('2.5','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></div>
      <div class="toolbar"><span class="tlabel">看</span>{seg(p+'A',[('0','連續光譜'),('1','發射光譜'),('2','吸收光譜'),('3','三種一起比較')])}<span class="tlabel">原子</span>{seg(p+'El',[('Na','鈉'),('H','氫'),('T','三能階（0、3、4 eV）')])}<button class="btn" id="{p}Sm" style="visibility:hidden">慢動作：一顆電子撞上去</button></div>
      <div class="toolbar"><span class="tgrp" id="{p}G2"><span class="slider" style="min-width:230px"><span class="tlabel">氣體濃度</span><input type="range" id="{p}C" min="5" max="100" step="5" value="65"><output id="{p}Co"></output></span><span class="tgrp" id="{p}Sl"><span class="tlabel">白光燈</span></span>{seg(p+'Sd',[('0','正對稜鏡'),('1','移到旁邊')])}</span><label class="tog"><input type="checkbox" id="{p}Cv" checked> 強度曲線</label><label class="tog"><input type="checkbox" id="{p}Lm" checked> 標示波長</label>{home}</div>'''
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
<meta property="og:description" content="{D}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;800&family=Noto+Serif+TC:wght@700;900&display=swap">
<link rel="stylesheet" href="../shared/ui.css">
<link rel="stylesheet" href="../shared/kit.css">
<style>
{css}.btn:disabled{{opacity:.4}}.wide{{grid-column:1/-1}}.tbw{{overflow-x:auto}}@media(max-width:700px){{.tbw .tb{{font-size:.84em}}}}.tgrp{{display:contents}}.tgrp[hidden],[hidden]{{display:none!important}}
</style>
{pwa}
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 高1 物理、高2 化學 · <a href="../spectrum/">原子光譜與能階</a></div>
      <h1>三種光譜</h1>
    </div>
    <p>按「下一步」，跟著一顆光子、一顆電子，看連續、發射、吸收光譜各是怎麼來的。</p>
  </header>
  <nav class="panel benchbar" aria-label="版本">
    <span class="tlabel">版本</span>
    <span class="seg" id="benchSeg" role="group">
      <button data-v="flat" aria-pressed="true"><span class="n">1</span>平面版</button>
      <button data-v="solid" aria-pressed="false"><span class="n">2</span>3D 版</button>
    </span>
  </nav>
  <section class="bench" id="b-flat">
    <section class="panel">{ctl('f','<button class="btn" id="fHome">⟲ 畫面還原</button>')}</section>
    <section class="panel pic"><div class="cbox three3d stage3" id="stgF"><canvas id="cvF" aria-label="三種光譜平面圖"></canvas></div></section>
    <div class="verdict" id="fSay"></div>
  </section>
  <section class="bench" id="b-solid" hidden>
    <section class="panel">{ctl('s')}</section>
    {pic('S','三種光譜立體圖')}
    <div class="verdict" id="sSay"></div>
  </section>
  <section class="panel box wide"><h3>三種光譜整理</h3><div class="tbw"><table class="tb"><tr><th></th><th>連續光譜</th><th>發射光譜（亮線）</th><th>吸收光譜（暗線）</th></tr><tr><td>怎麼產生</td><td>高溫的固體、液體、高壓氣體；大量帶電粒子做各種加速度運動</td><td>稀薄氣體的原子被激發，電子從高能階跳回低能階</td><td>連續的白光穿過溫度較低的氣體，能量剛好等於能階差的光被吸收</td></tr><tr><td>看起來</td><td>一整條彩虹，沒有中斷</td><td>黑底，幾條亮線</td><td>彩虹上有幾條暗線（比較暗，不是 0）</td></tr><tr><td>例子</td><td>白熾燈、燒紅的木炭、熔岩、太陽本體</td><td>氫、汞、鈉的放電管，霓虹燈，煙火，極光</td><td>在地球上看到的太陽光譜</td></tr></table></div></section>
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
import os
os.makedirs('/home/claude/science/spectra',exist_ok=True)
open('/home/claude/science/spectra/index.html','w').write(H);print(len(H))
