exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
T='黑體輻射實驗'
D='把實驗裝置一件一件裝起來：空腔、小洞、三稜鏡、偵測器，一種波長一種波長量出黑體輻射曲線，再看普朗克怎麼解釋。'
def ctl(p,home=''):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步：</button><button class="btn" id="{p}Go">▶ 一直跑</button><button class="btn" id="{p}Rp">↻ 再看這一步</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.35','慢'),('1','正常'),('2','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label>{home}</div>
      <div class="toolbar"><span class="tlabel">看</span>{seg(p+'A',[('0','1 燙的東西會發光'),('1','2 實驗裝置'),('2','3 為什麼用小洞'),('3','4 換溫度、換盒子'),('4','5 普朗克'),('5','自己動手')])}<span class="tlabel">溫度</span>{seg(p+'Ts',[('book','3000～5000 K'),('real','1100～1600 K（當年做得到）')])}</div>
      <div class="toolbar" id="{p}G0" hidden><span class="tlabel">洞的大小</span>{seg(p+'Hs',[('0','小'),('1','中'),('2','大')])}<span class="slider" style="min-width:min(330px,100%)"><span class="tlabel">每撞一次吃掉</span><input type="range" id="{p}B" min="10" max="90" step="5" value="30"><output id="{p}Bo"></output></span></div>
      <div class="toolbar" id="{p}G4" hidden><span class="slider" style="min-width:min(330px,100%)"><span class="tlabel">溫度</span><input type="range" id="{p}T" min="1000" max="6000" step="50" value="5000"><output id="{p}To"></output></span><span class="tlabel">縱軸</span>{seg(p+'Ax',[('fix','比高低'),('real','真實比例'),('auto','只看形狀')])}<button class="btn" id="{p}Kp">📌 記住這條曲線</button><button class="btn" id="{p}Kc">✕ 清掉記住的</button><label class="tog"><input type="checkbox" id="{p}Rj"> 古典理論</label><span class="tlabel">材料</span>{seg(p+'M',[('0','鎢'),('1','陶瓷'),('2','石墨')])}<span class="tlabel">形狀</span>{seg(p+'H',[('0','圓筒'),('1','圓球'),('2','方盒')])}</div>'''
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
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 高1 物理 · <a href="../quantum/">光電效應與物質波</a></div>
      <h1>黑體輻射實驗</h1>
    </div>
    <p>按「下一步」，把實驗裝置一件一件裝起來，量出黑體輻射曲線。</p>
  </header>
  <nav hidden><span class="seg" id="benchSeg"><button data-v="flat" aria-pressed="true">平面版</button></span></nav>
  <section class="bench" id="b-flat">
    <section class="panel">{ctl('f','<span class="tlabel">畫面</span><button class="btn" id="fZo" aria-label="縮小">－</button><button class="btn" id="fZi" aria-label="放大">＋</button><button class="btn" id="fHome">⟲ 還原</button>')}</section>
    <section class="panel pic"><div class="cbox three3d stage3" id="stgF"><canvas id="cvF" aria-label="黑體輻射實驗平面圖"></canvas></div></section>
    <div class="verdict" id="fSay"></div>
  </section>
<!--SOLID-->  <section class="panel box wide"><h3>重點整理</h3><div class="tbw"><table class="tb"><tr><th>常見的誤會</th><th>應該這樣想</th></tr><tr><td>光照進小洞就不會反射</td><td>會反射，只是反射很多次，每次都被牆吃掉一部分，回到洞口時幾乎沒剩</td></tr><tr><td>黑體就是黑色的東西</td><td>黑體是「光進得去、出不來」的那個洞口；夠燙的時候，洞口是亮的</td></tr><tr><td>黑體輻射和盒子的材料、形狀有關</td><td>只和溫度有關：溫度越高，曲線越高，峰值的波長越短</td></tr><tr><td>普朗克提出光是一顆一顆的</td><td>普朗克說的是物體放出、吸收的能量一份一份（E＝nhf）；光本身是一顆一顆，是愛因斯坦 1905 年提出的</td></tr></table></div><p class="hint">裝置和光的路線是示意圖：真正的三稜鏡分開的角度並不平均，紅外線和紫外線的顏色也是假想的。實驗點加了一點點誤差。3000 K 以上的溫度是用普朗克公式算的；1900 年前後的空腔，大約只能精確量到 1500 ℃ 以下。</p></section>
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
os.makedirs('/home/claude/science/blackbody',exist_ok=True)
open('/home/claude/science/blackbody/index.html','w').write(H);print(len(H))
