exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
T='細胞分裂與減數分裂'
D='用立體的細胞一步一步看：染色體複製、排到中央、分開、細胞一分為二；減數分裂多了成對的染色體分離，得到染色體減半的配子。兩種分裂並排比較，還可以看圖判斷。'
def pn(id,h):return f'<div class="toolbar" id="{id}">{h}</div>'
def ctl(p,extra=''):
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Go">▶ 連續播放</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.5','慢'),('1','正常'),('2','快')],1)}<span class="tlabel">染色體</span>{seg(p+'N',[('1','1 對'),('2','2 對'),('3','3 對')],1)}{extra}<label class="tog"><input type="checkbox" id="{p}G"> 標出基因</label><label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></div>
      <div class="toolbar">{sl(p+'P','拖曳時間',0,5 if p=='i' else 7,.01,0,520)}</div>'''
def flat(b,p,cv,kind,lab,first=False):
    ex=(f'<span class="tlabel">排法</span>'+seg(p+'A',[('0','第一種'),('1','第二種')])) if kind=='mei' else ''
    c=ctl(p,ex).replace('0,7,.01','0,5,.01' if kind=='mit' else '0,7,.01')
    c=c.rstrip();assert c.endswith('</div>');c=c[:-6]+f'<button class="btn" id="{p}Hm">⟲ 畫面還原</button></div>'
    if kind=='mit':c=c.replace('max="7"','max="5"')
    return f'<section class="bench" id="b-{b}"'+('' if first else ' hidden')+f'><section class="panel">{c}</section><section class="panel pic"><div class="cbox three3d stage3" id="stg{cv}"><canvas id="cv{cv}" aria-label="{lab}"></canvas></div></section><div class="verdict" id="{p}Say"></div></section>'
CMP2=f'''<section class="bench" id="b-cmp2" hidden><section class="panel"><div class="toolbar"><span class="tlabel">看什麼</span>{seg('rM',[('cmp','並排比較'),('quiz','看圖判斷')])}<span class="tgrp" id="r1"><button class="btn" id="rBk">◀ 上一步</button><button class="btn primary" id="rNx">下一步</button><button class="btn" id="rGo">▶ 連續播放</button><button class="btn" id="rRe">⟲ 重來</button><span class="tlabel">速度</span>{seg('rV',[('0.5','慢'),('1','正常'),('2','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></span><span class="tgrp" id="r2" hidden><button class="btn primary" id="rNew">換一題</button><span class="tlabel">我的答案</span>{seg('rAn',[('0','細胞分裂'),('1','減數：第一次'),('2','減數：第二次')],-1)}</span><button class="btn" id="rHm">⟲ 畫面還原</button></div></section><section class="panel pic"><div class="cbox three3d stage3" id="stgR"><canvas id="cvR" aria-label="兩種分裂比較平面圖"></canvas></div></section><div class="verdict" id="rSay"></div></section>'''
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
<meta property="og:description" content="染色體複製、分離，細胞分裂和減數分裂哪裡不一樣。">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;800&family=Noto+Serif+TC:wght@700;900&display=swap">
<link rel="stylesheet" href="../shared/ui.css">
<link rel="stylesheet" href="../shared/kit.css">
<style>
{css}.tgrp{{display:contents}}.tgrp[hidden],.toolbar[hidden]{{display:none!important}}
.btn[aria-pressed="true"]{{background:var(--ink);color:var(--panel);border-color:var(--ink)}}.btn:disabled{{opacity:.4}}
.wide{{grid-column:1/-1}}.tbw{{overflow-x:auto}}.tbw .tb td,.tbw .tb th{{white-space:nowrap}}@media(max-width:700px){{.tbw .tb{{font-size:.84em}}}}
</style>
{pwa}
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 國1 生物</div>
      <h1>細胞分裂與減數分裂</h1>
    </div>
    <p>按「下一步」看染色體怎麼複製、怎麼分開；也可以用手指拖時間軸，停在任何一刻。</p>
  </header>
  <nav class="panel benchbar" aria-label="實驗台">
    <span class="tlabel">實驗台</span>
    <span class="seg" id="benchSeg" role="group">
      <button data-v="mit2" aria-pressed="true"><span class="n">1</span>細胞分裂　平面版</button>
      <button data-v="mit" aria-pressed="false"><span class="n">2</span>細胞分裂　3D 版</button>
      <button data-v="mei2" aria-pressed="false"><span class="n">3</span>減數分裂　平面版</button>
      <button data-v="mei" aria-pressed="false"><span class="n">4</span>減數分裂　3D 版</button>
      <button data-v="cmp2" aria-pressed="false"><span class="n">5</span>比一比　平面版</button>
      <button data-v="cmp" aria-pressed="false"><span class="n">6</span>比一比　3D 版</button>
    </span>
  </nav>

  {flat('mit2','p','P','mit','細胞分裂平面圖',True)}
  <section class="bench" id="b-mit" hidden>
    <section class="panel">
      {ctl('i')}
    </section>
    {pic('I','細胞分裂')}
    <div class="verdict" id="iSay"></div>
    <div class="grid2 even">
      <section class="panel box"><h3>細胞分裂</h3><ul><li>發生在<b>體細胞</b>：生長、修補傷口、無性生殖。</li><li>染色體<b>複製一次</b>，細胞<b>分裂一次</b>，得到 2 個子細胞。</li><li>分開的是<b>複製的染色體</b>，所以子細胞和母細胞的染色體完全一樣。</li><li>人的體細胞有 23 對（46 條）染色體，分裂後還是 23 對。</li></ul></section>
      <section class="panel box"><h3>染色體</h3><ul><li>染色體在細胞核裡，上面有許多基因。</li><li>大小、形狀一樣的兩條是一對，叫<b>同源染色體</b>，一條來自爸爸，一條來自媽媽。</li><li>複製後的兩條還連在一起，看起來像 X。</li><li>下面的折線圖照課堂上的算法：複製後數目算兩倍。</li></ul></section>
    </div>
  </section>

  {flat('mei2','q','Q','mei','減數分裂平面圖')}
  {CMP2}
  <section class="bench" id="b-mei" hidden>
    <section class="panel">
      {ctl('e','<span class="tlabel">排法</span>'+seg('eA',[('0','第一種'),('1','第二種')]))}
    </section>
    {pic('E','減數分裂')}
    <div class="verdict" id="eSay"></div>
    <div class="grid2 even">
      <section class="panel box"><h3>減數分裂</h3><ul><li>只發生在<b>生殖細胞</b>：睪丸、卵巢；花的雄蕊、雌蕊。</li><li>染色體<b>複製一次</b>，細胞<b>連續分裂兩次</b>，得到 4 個細胞。</li><li>第一次：<b>成對的染色體分離</b>。第二次：複製的染色體分離。</li><li>配子的染色體只有體細胞的一半，而且不成對。人的精子、卵各有 23 條。</li></ul></section>
      <section class="panel box"><h3>為什麼要減半</h3><ul><li>精子和卵結合成受精卵，染色體又變回成對：23＋23＝46。</li><li>如果不先減半，每一代的染色體都會加倍。</li><li>打開「標出基因」，換一種排法：成對的染色體往哪邊走是隨機的，所以同一個人可以做出不同的配子。</li></ul></section>
    </div>
  </section>

  <section class="bench" id="b-cmp" hidden>
    <section class="panel">
      <div class="toolbar"><span class="tlabel">看什麼</span>{seg('cM',[('cmp','並排比較'),('quiz','看圖判斷')])}<span class="tgrp" id="c1"><button class="btn" id="cBk">◀ 上一步</button><button class="btn primary" id="cNx">下一步</button><button class="btn" id="cGo">▶ 連續播放</button><button class="btn" id="cRe">⟲ 重來</button><span class="tlabel">速度</span>{seg('cV',[('0.5','慢'),('1','正常'),('2','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label></span><span class="tgrp" id="c2" hidden><button class="btn primary" id="cNew">換一題</button><span class="tlabel">我的答案</span>{seg('cAn',[('0','細胞分裂'),('1','減數：第一次'),('2','減數：第二次')],-1)}</span></div><div class="toolbar" id="c3"><span class="tlabel">拖曳畫面</span>{seg('cDr',[('mv','移動'),('rot','旋轉')])}{sl('cKL','左邊大小',0.4,2.4,0.05,1,200)}{sl('cKR','右邊大小',0.4,2.4,0.05,1,200)}<button class="btn" id="cHome">⟲ 位置大小還原</button></div>
    </section>
    {pic('C','兩種分裂比較')}
    <div class="verdict" id="cSay"></div>
    <div class="grid2 even">
      <section class="panel box wide"><h3>兩種分裂的比較</h3><div class="tbw"><table class="tb"><tr><th></th><th>細胞分裂</th><th>減數分裂</th></tr><tr><td>發生在</td><td>體細胞</td><td>生殖細胞</td></tr><tr><td>染色體複製</td><td>1 次</td><td>1 次</td></tr><tr><td>細胞分裂</td><td>1 次</td><td>2 次</td></tr><tr><td>成對的染色體分離</td><td>沒有</td><td>有（第一次分裂）</td></tr><tr><td>子細胞</td><td>2 個</td><td>4 個</td></tr><tr><td>子細胞的染色體</td><td>和母細胞一樣，成對</td><td>減半，不成對</td></tr></table></div></section>
      <section class="panel box wide"><h3>看圖判斷的方法</h3><ul><li>成對的染色體靠在一起，或成對的正在分開：減數分裂的第一次分裂。</li><li>細胞裡找不到成對的染色體，複製的染色體正在分開：減數分裂的第二次分裂。</li><li>細胞裡有成對的染色體，複製的染色體正在分開：細胞分裂。</li></ul></section>
    </div>
  </section>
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
import os;os.makedirs('/home/claude/science/repro',exist_ok=True)
H=H.replace('min-width:520px','min-width:min(520px,100%)')
open('/home/claude/science/repro/index.html','w').write(H);print(len(H))

