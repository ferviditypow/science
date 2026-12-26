exec(open('/home/claude/build/gas_html.py').read().split("T='氣體定律")[0])
import os
def step(p,mid='',home=True):
    h=f'<button class="btn" id="{p}Home">⟲ 畫面還原</button>' if home else ''
    return f'''<div class="toolbar"><button class="btn" id="{p}Bk">◀ 上一步</button><button class="btn primary" id="{p}Nx">下一步</button><button class="btn" id="{p}Re">⟲ 重來</button><span class="tlabel">速度</span>{seg(p+'V',[('0.4','慢'),('1','正常'),('2.5','快')],1)}<label class="tog"><input type="checkbox" class="txtTog" checked> 顯示文字</label>{h}</div>'''+(f'<div class="toolbar">{mid}</div>' if mid else '')
def bflat(b,p,k,mid,lab,first=False):
    return f'''<section class="bench" id="b-{b}"{'' if first else ' hidden'}>
    <section class="panel">{step(p,mid)}</section>
    <section class="panel pic"><div class="cbox three3d stage3" id="stg{k}"><canvas id="cv{k}" aria-label="{lab}"></canvas></div></section>
    <div class="verdict" id="{p}Say"></div>
  </section>'''
def bsolid(b,p,k,mid,lab):
    return f'''<section class="bench" id="b-{b}" hidden>
    <section class="panel">{step(p,mid,False)}</section>
    {pic(k,lab)}
    <div class="verdict" id="{p}Say"></div>
  </section>'''
def page(folder,T,D,h1,sub,benches,body,after=''):
    nav=''.join(f'<button data-v="{b}" aria-pressed="{"true" if i==0 else "false"}"><span class="n">{i+1}</span>{t}</button>' for i,(b,t) in enumerate(benches))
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
      <div class="eyebrow"><a href="../">自然科模擬動畫</a> · 高1 化學 · 化學與生活</div>
      <h1>{h1}</h1>
    </div>
    <p>{sub}</p>
  </header>
  <nav class="panel benchbar" aria-label="實驗台">
    <span class="tlabel">實驗台</span>
    <span class="seg" id="benchSeg" role="group">{nav}</span>
  </nav>
  {body}
  {after}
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
    os.makedirs('/home/claude/science/'+folder,exist_ok=True);open(f'/home/claude/science/{folder}/index.html','w').write(H);print(len(H))
