exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
T='硬水軟化與離子交換樹脂：平面版與 3D 版'
D='硬水的 Ca²⁺、Mg²⁺ 怎麼被樹脂換掉？軟水器、陰陽離子交換樹脂、再生，一步一步追蹤每一顆離子；再比較煮沸、熟石灰、碳酸鈉、蒸餾、逆滲透。'
WT=[('tmp','暫時硬水'),('perm','永久硬水'),('both','兩種都有'),('salt','食鹽水'),('mix','鈣、鎂、鈉都有'),('re','再生液')]
def ctl(p,home):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Go">▶ 一直流</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.4','慢'),('1','正常'),('2.5','快')],1)}<span class="tlabel">看</span>{seg(p+'Z',[('all','整套裝置'),('mol','放大到分子')])}{seg(p+'K',[('cat','左管 陽離子樹脂'),('an','右管 陰離子樹脂')])}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></div>
      <div class="toolbar"><span class="tlabel">裝置</span>{seg(p+'Dv',[('soft','軟水器（一管）'),('di','陰陽離子交換（兩管）')])}<span class="tgrp"><span class="tlabel">流進去的水</span>{seg(p+'Wt',WT)}</span></div>
      <div class="toolbar"><span class="tgrp">{sl(p+'Us','樹脂已經用掉',0,100,5,0,250)}</span><label class="tog"><input type="checkbox" id="{p}Gl"> 水裡有葡萄糖</label><label class="tog"><input type="checkbox" id="{p}Bu" checked> 導電度燈泡</label><label class="tog"><input type="checkbox" id="{p}Lb" checked> 離子標示</label>{home}</div>'''
def cts(p,home=''):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">方法</span>{seg(p+'M',[('none','不處理'),('boil','煮沸'),('lime','加熟石灰'),('soda','加碳酸鈉')],1)}<span class="tlabel">速度</span>{seg(p+'V',[('0.4','慢'),('1','正常'),('2.5','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label><label class="tog"><input type="checkbox" id="{p}Lb" checked> 離子標示</label>{home}</div>'''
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
<meta property="og:description" content="追蹤每一顆離子：軟水器、去離子水、再生。">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;800&family=Noto+Serif+TC:wght@700;900&display=swap">
<link rel="stylesheet" href="../shared/ui.css">
<link rel="stylesheet" href="../shared/kit.css">
<style>
{css}.btn:disabled{{opacity:.4}}.wide{{grid-column:1/-1}}.tbw{{overflow-x:auto}}.tbw .tb td,.tbw .tb th{{white-space:nowrap}}@media(max-width:700px){{.tbw .tb{{font-size:.84em}}}}.tgrp{{display:contents}}.tgrp[hidden],[hidden]{{display:none!important}}
</style>
{pwa}
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 高1 化學 · <a href="../chemlife/">化學與生活</a></div>
      <h1>硬水軟化與離子交換</h1>
    </div>
    <p>按「下一步」追蹤一組離子：誰被樹脂抓住、誰被換出來。</p>
  </header>
  <nav class="panel benchbar" aria-label="實驗台">
    <span class="tlabel">實驗台</span>
    <span class="seg" id="benchSeg" role="group">
      <button data-v="ix2" aria-pressed="true"><span class="n">1</span>離子交換樹脂　平面版</button>
      <button data-v="ix3" aria-pressed="false"><span class="n">2</span>離子交換樹脂　3D 版</button>
<button data-v="sf2" aria-pressed="false"><span class="n">3</span>其他軟化方法　平面版</button>
      <button data-v="sf3" aria-pressed="false"><span class="n">4</span>其他軟化方法　3D 版</button>    </span>
  </nav>
  <section class="bench" id="b-ix2">
    <section class="panel">{ctl('f','<button class="btn" id="fHome">⟲ 畫面還原</button>')}</section>
    <section class="panel pic"><div class="cbox three3d stage3" id="stgF"><canvas id="cvF" aria-label="離子交換樹脂平面圖"></canvas></div></section>
    <div class="verdict" id="fSay"></div>
  </section>
  <section class="bench" id="b-ix3" hidden>
    <section class="panel">{ctl('s','')}</section>
    {pic('S','立體離子交換樹脂')}
    <div class="verdict" id="sSay"></div>
  </section>
  <section class="bench" id="b-sf2" hidden>
    <section class="panel">{cts('g','<button class="btn" id="gHome">⟲ 畫面還原</button>')}</section>
    <section class="panel pic"><div class="cbox three3d stage3" id="stgG"><canvas id="cvG" aria-label="硬水軟化方法平面圖"></canvas></div></section>
    <div class="verdict" id="gSay"></div>
  </section>
  <section class="bench" id="b-sf3" hidden>
    <section class="panel">{cts('h')}</section>
    {pic('H','硬水軟化方法立體圖')}
    <div class="verdict" id="hSay"></div>
  </section>
  <section class="panel box wide"><h3>五種軟化方法比一比</h3><div class="tbw"><table class="tb"><tr><th>方法</th><th>暫時硬水</th><th>永久硬水</th><th>怎麼做到的</th></tr><tr><td>煮沸</td><td>✔</td><td>✘</td><td>HCO₃⁻ 受熱分解成 CO₃²⁻，CO₃²⁻ 再和 Ca²⁺ 結合成 CaCO₃ 沉澱</td></tr><tr><td>加熟石灰 Ca(OH)₂</td><td>✔</td><td>✘</td><td>OH⁻ 把 HCO₃⁻ 變成 CO₃²⁻，CO₃²⁻ 再和 Ca²⁺ 結合成 CaCO₃ 沉澱</td></tr><tr><td>加碳酸鈉 Na₂CO₃</td><td>✔</td><td>✔</td><td>CO₃²⁻ 直接和 Ca²⁺ 結合成 CaCO₃</td></tr><tr><td>蒸餾</td><td>✔</td><td>✔</td><td>收集水蒸氣再冷凝，離子留在原來的水裡</td></tr><tr><td>陽離子交換</td><td>✔</td><td>✔</td><td>Ca²⁺、Mg²⁺ 換成 Na⁺</td></tr></table></div></section>
  <div class="grid2 even">
    <section class="panel box"><h3>軟水器（鈉型樹脂）</h3><ul><li>把 Ca²⁺、Mg²⁺ 換成 Na⁺：<b>Ca²⁺ ＋ 2 NaZ → CaZ₂ ＋ 2 Na⁺</b>。天然的泡沸石 NaAlSiO₄ 也是同樣的原理。</li><li>1 個 Ca²⁺ 換出 <b>2 個</b> Na⁺，電荷守恆。</li><li>暫時硬水、永久硬水都可以軟化。</li><li>水裡的離子沒有變少，<b>導電度不會大幅下降</b>。</li><li>用<b>濃食鹽水</b>再生。</li></ul></section>
    <section class="panel box"><h3>陰陽離子交換（兩管）</h3><ul><li>左管 R–H 抓陽離子、換出 H⁺；右管 R′–OH 抓陰離子、換出 OH⁻；H⁺ ＋ OH⁻ → H₂O。</li><li>流出來的是<b>去離子水</b>，導電度大幅下降。</li><li>左管用<b>鹽酸</b>再生，右管用<b>氫氧化鈉</b>再生。</li><li>缺點：<b>不帶電的東西</b>（例如葡萄糖）、細菌和部分有機物除不掉。</li></ul></section>
  </div>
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
os.makedirs('/home/claude/science/water',exist_ok=True)
open('/home/claude/science/water/index.html','w').write(H);print(len(H))
