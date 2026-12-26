# aud.py [pages]：每頁每個分頁，找出「畫面右邊有文字」的：DOM 面板在圖的右邊、或畫布裡右側有一整塊字
import http.server,functools,threading,sys,json,glob,os
from playwright.sync_api import sync_playwright
R='/home/claude/science'
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
SKIP={'note','lens3d','mirror','wave3d','ripple','moon3d','universe','seasons','tools','shared','vendor','_src','icons','thumbs'}
pages=sys.argv[1:] or sorted(p.split('/')[-2] for p in glob.glob(R+'/*/index.html') if p.split('/')[-2] not in SKIP)
INIT="""(()=>{const F=CanvasRenderingContext2D.prototype.fillText;window.__T=new Map();CanvasRenderingContext2D.prototype.fillText=function(s,x,y,w){try{const c=this.canvas;if(c.isConnected){const m=this.getTransform(),p=m.transformPoint({x,y});let a=__T.get(c);if(!a||performance.now()-a.t>400){a={t:performance.now(),L:[]};__T.set(c,a);}if(a.L.length<400)a.L.push([p.x/c.width,p.y/c.height,String(s),this.textAlign]);}}catch(e){}return F.apply(this,arguments);};})()"""
JS="""()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).visibility!=='hidden';};
 const fe=document.fullscreenElement||document.body;
 const cs=[...fe.querySelectorAll('canvas,svg')].filter(e=>vis(e)&&e.id!=='inkCv').map(e=>({e,r:e.getBoundingClientRect()})).filter(o=>o.r.width>240&&o.r.height>160).sort((a,b)=>b.r.width*b.r.height-a.r.width*a.r.height);
 if(!cs.length)return null;const m=cs[0].r,out={main:[Math.round(m.left),Math.round(m.top),Math.round(m.width),Math.round(m.height)],dom:[],cv:null};
 const seen=[];fe.querySelectorAll('.panel,.box,.card,aside,.side,.kv,dl,table,.verdict,.hint,p,ul,.cbox').forEach(e=>{if(!vis(e)||e.closest('.toolbar,header,nav'))return;const r=e.getBoundingClientRect();const ov=Math.min(r.bottom,m.bottom)-Math.max(r.top,m.top);if(ov<40)return;const t=(e.innerText||'').trim();if(r.left>=m.right-12||(r.right<=m.left+12)){if(seen.some(s=>s.contains(e)))return;seen.push(e);const c=e.querySelector('canvas,svg');out.dom.push([(r.left>=m.right-12?'右':'左'),e.tagName+'.'+e.className,Math.round(r.width),t.replace(/\\s+/g,' ').slice(0,60),t.length,!!c]);}});
 let best=null;for(const [c,a] of __T){if(!c.isConnected||!vis(c))continue;const r=c.getBoundingClientRect();if(r.width<400)continue;const q=a.L.filter(t=>t[0]>.6&&t[1]<.78&&t[2].length>1),ls=q.reduce((s,t)=>s+t[2].length,0);if(!best||ls>best[0])best=[ls,q.length,q.slice(0,14).map(t=>t[2]).join('|').slice(0,150)];}out.cv=best;return out;}"""
TABS="()=>[...document.querySelectorAll('#benchSeg button,.tabs button,.benchbar .seg button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim())"
CLK="i=>{const b=[...document.querySelectorAll('#benchSeg button,.tabs button,.benchbar .seg button')].filter(b=>b.offsetParent)[i];b&&b.click()}"
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
  ctx=b.new_context(viewport={'width':1860,'height':940},service_workers='block');ctx.add_init_script(INIT)
  for n in pages:
    pg=ctx.new_page();pg.set_default_timeout(60000)
    try:
      pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/{n}/',wait_until='load');pg.wait_for_timeout(1800);T=pg.evaluate(TABS) or ['']
      for i,t in enumerate(T):
        if len(T)>1:pg.evaluate(CLK,i)
        pg.wait_for_timeout(1700);o=pg.evaluate(JS)
        if not o:continue
        d=[x for x in o['dom'] if x[4]>8];c=o['cv']
        if d or (c and c[0]>28):print(json.dumps([n,i,t,o['main'],{'dom':d[:4]} if d else 0,c if c and c[0]>28 else 0],ensure_ascii=False),flush=True)
    except Exception as e:print(n,'ERR',str(e)[:120],flush=True)
    pg.close()
  b.close()
