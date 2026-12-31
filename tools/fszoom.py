"""全螢幕縮放檢查：每一個能放大到全螢幕的地方，實際用滾輪、兩指、拖曳操作一次。
用法：python3 tools/fszoom.py 0 1 [頁名 …]；結果寫到 /tmp/fsa0.jsonl。視窗大小要和模擬螢幕一樣大，不然滾輪事件會不正常。"""
import http.server,functools,threading,sys,json,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));part,n=int(sys.argv[1]),int(sys.argv[2]);only=sys.argv[3:]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
S=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=R));threading.Thread(target=S.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{S.server_address[1]}/'
SK={'note','lens3d','mirror','wave3d','ripple','moon3d','universe','seasons','fitness','tools','shared','vendor','_src','thumbs'}
P=only or [d for d in sorted(os.listdir(R)) if os.path.exists(f'{R}/{d}/index.html') and d not in SK]+['lens/3d.html']
P=P[part::n];out=open(f'/tmp/fsa{part}.jsonl','a')
INIT="""window.__pc=0;addEventListener('pointercancel',()=>__pc++,true);
window.__wh=0;addEventListener('wheel',e=>{if(!e.isTrusted)return;const f=e.target;setTimeout(()=>{},0);window.__wt=(f.id||f.tagName);},{passive:true});window.addEventListener("DOMContentLoaded",()=>addEventListener("wheel",e=>{if(e.isTrusted)window.__cust=e.defaultPrevented&&(window.__fsZoom||{}).s===1},{passive:true}));"""
TG="""()=>{const see=e=>e.getClientRects().length&&!e.closest('[hidden]');window.__tb=[...document.querySelectorAll('.fsbtn,.fsfix,#tFS')].filter(see);return __tb.length}"""
INFO="""()=>{const fe=document.fullscreenElement;if(!fe)return null;let b=null,a=0;fe.querySelectorAll('canvas,svg').forEach(c=>{if(c.id==='inkCv'||c.closest('button,.fsAway'))return;const r=c.getBoundingClientRect(),k=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));if(k>a){a=k;b=c}});
 window.__m=b;const w=fe.querySelector(':scope>.fszoom'),r=(b||w||fe).getBoundingClientRect();return {k:[fe.tagName,fe.id,fe.className,b&&b.id].join('|'),cx:Math.min(1700,Math.max(200,r.left+r.width/2)),cy:Math.min(900,Math.max(150,r.top+r.height/2)),big:b&&(b.id||b.tagName),ta:b&&getComputedStyle(b).touchAction,wrap:!!w}}"""
Z0="()=>{if(document.querySelector('.fsz11'))document.querySelector('.fsz11').click()}"
ST="()=>{const z=window.__fsZoom||{s:0},m=window.__m;return{s:+z.s.toFixed(2),tx:Math.round(z.tx||0),ty:Math.round(z.ty||0),px:m&&m.width&&m.clientWidth&&m.tagName==='CANVAS'?+(m.width/m.clientWidth).toFixed(2):null,cust:!!window.__cust,pc:window.__pc}}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--window-size=1920,1080'])
    for d in P:
        er=[]
        cx=b.new_context(viewport={'width':1920,'height':1080},has_touch=True,service_workers='block');pg=cx.new_page();pg.set_default_timeout(20000);pg.on('pageerror',lambda e:er.append(str(e)[:100]));pg.add_init_script(INIT);c=cx.new_cdp_session(pg);c.send('Performance.enable')
        def met():return{x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
        def T(t,Ps):c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(Ps)]})
        try:
            pg.goto(U+d+('' if d.endswith('html') else '/'),wait_until='load');pg.wait_for_timeout(1200)
            bs=pg.evaluate("[...document.querySelectorAll('.benchbar button[data-v],#benchSeg button[data-v],nav button[data-v],.tabs button')].map((b,i)=>{b.dataset.zz=i;return b.textContent.trim().slice(0,20)})") or ['—']
            for bi,bn in enumerate(bs):
                if bn!='—':pg.evaluate(f"document.querySelector('[data-zz=\"{bi}\"]').click()");pg.wait_for_timeout(700)
                seen=set()
                for ti in range(pg.evaluate(TG)):
                    pg.evaluate(TG)
                    try:pg.evaluate(f"__tb[{ti}]&&(__tb[{ti}].scrollIntoView({{block:'center'}}),__tb[{ti}].click())")
                    except Exception:continue
                    pg.wait_for_timeout(900);I=pg.evaluate(INFO)
                    if not I:out.write(json.dumps({'p':d,'b':bn,'t':ti,'fail':'no fullscreen'},ensure_ascii=False)+'\n');continue
                    if I['k'] not in seen:
                        seen.add(I['k']);x,y=I['cx'],I['cy'];r={'p':d,'b':bn,'t':ti,'k':I['k'],'ta':I['ta'],'big':I['big']}
                        pg.evaluate("()=>{window.__cust=false;window.__pc=0}");s0=pg.evaluate(ST);pg.mouse.move(x,y);m0=met()
                        for _ in range(8):pg.mouse.wheel(0,-120);pg.wait_for_timeout(16)
                        m1=met();pg.wait_for_timeout(550);r['w']=pg.evaluate(ST);r['wms']=round((m1['TaskDuration']-m0['TaskDuration'])*1000/8,1);r['s0']=s0
                        m0=met();pg.mouse.down()
                        for q in range(1,9):pg.mouse.move(x-20*q,y-8*q)
                        m1=met();pg.mouse.up();pg.wait_for_timeout(250);r['d']=pg.evaluate(ST);r['dms']=round((m1['TaskDuration']-m0['TaskDuration'])*1000/8,1)
                        pg.evaluate(Z0);pg.wait_for_timeout(250);pg.evaluate("()=>{window.__pc=0}")
                        m0=met();T('touchStart',[(x-40,y)]);T('touchStart',[(x-40,y),(x+40,y)])
                        for q in range(1,13):T('touchMove',[(x-40-q*12,y),(x+40+q*12,y)])
                        m1=met();r['pl']=pg.evaluate(ST);r['pms']=round((m1['TaskDuration']-m0['TaskDuration'])*1000/12,1)
                        m0=met()
                        for q in range(1,9):T('touchMove',[(x-184+q*15,y),(x+184+q*15,y)])
                        m1=met();r['p2']=pg.evaluate(ST);r['p2ms']=round((m1['TaskDuration']-m0['TaskDuration'])*1000/8,1);T('touchEnd',[]);pg.wait_for_timeout(500);r['pe']=pg.evaluate(ST)
                        pg.evaluate(Z0);pg.wait_for_timeout(150);r['err']=er[:];er.clear();out.write(json.dumps(r,ensure_ascii=False)+'\n');out.flush()
                    pg.evaluate("()=>document.fullscreenElement&&document.exitFullscreen()");pg.wait_for_timeout(250)
        except Exception as e:out.write(json.dumps({'p':d,'x':str(e)[:200]},ensure_ascii=False)+'\n');out.flush()
        print(d,flush=True);cx.close()
