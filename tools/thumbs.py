"""thumbs.py [頁面…]：開每一頁拍主畫面，存成 thumbs/<頁>.webp（640×360）。SPEC 可指定 hash、先執行的 JS、裁切中心與倍率。"""
import http.server,functools,threading,sys,io,os
from playwright.sync_api import sync_playwright
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C=lambda s:f"document.querySelector('{s}').click()"
SPEC={ # 頁: (hash, js, 等待ms, 放大倍率, 中心x, 中心y)
}
T=lambda t:"(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&b.textContent.trim().includes('"+t+"'));if(!b)throw Error('no "+t+"');b.click()})()"
SPEC.update({
 'atom':('#a3d','',2500,1,.5,.5),'buoyancy':('#boat','',2500,1,.5,.5),'heart':('#solid','',9000,1,.5,.5),'blackbody':('',"document.querySelector('#fA button[data-v=\"5\"]').click()",5000,1,.5,.5),'spectra':('#solid',"document.querySelector('#sA button[data-v=\"2\"]').click()",14000,1,.5,.5),'water':('#ix3',"document.querySelector('#sDv button[data-v=di]').click()",5000,1,.5,.5),'soap':('#w3',"for(let i=0;i<10;i++)document.getElementById('bNx').click()",5000,1,.5,.5),'sugar':('#p3',"for(let i=0;i<6;i++)document.getElementById('dNx').click()",5000,1,.5,.5),'protein':('#f3',"for(let i=0;i<6;i++)document.getElementById('dNx').click()",5000,1,.5,.5),'drug':('#s3',"for(let i=0;i<5;i++)document.getElementById('bNx').click()",5000,1,.5,.5),'nano':('#g3',"for(let i=0;i<8;i++)document.getElementById('dNx').click()",5000,1,.5,.5),'polymer':('#h3',"for(let i=0;i<2;i++)document.getElementById('fNx').click()",5000,1,.5,.5),'chemlife':('#nano','',3000,1,.5,.5),'circulation':('#heart',T('3D 立體'),4500,1.15,.5,.5),
 'energy':('#cons','',2500,1,.5,.5),'emwave':('#wave','',3500,1.1,.5,.5),'interference':('#two','',5000,1,.4,.5),'moon':('#3d','',4500,1,.5,.45),
 'nuclear':('#chain','',4500,1,.5,.5),'orbital':('#shape',T('3d'),4500,1.1,.5,.5),'periodic':('#size','',2500,1,.5,.5),'pressure':('#link','',2500,1,.5,.5),
 'quantum':('#pe','',4000,1,.5,.5),'rate':('#area','',3500,1,.5,.5),'sound':('#scope','',3000,1,.5,.5),'thermo':('#spread','',3500,1,.5,.5),
 'torque':('#lev','',2500,1.1,.5,.5),'wavetype':('',"document.querySelector('#play')&&document.querySelector('#play').click()",9000,1,.35,.45),
 'reproduction':('#f2',"for(let i=0;i<2;i++)document.querySelector('#aNx').click()",3500,1.25,.5,.42),'repro':('#mei',"(()=>{const e=document.querySelector('#eP');e.value=3;e.dispatchEvent(new Event('input',{bubbles:true}))})()",4500,1.55,.3,.52),'kinetics':('#col',C('#cM [data-v=pe]')+';'+C('#eX [data-v=o3]'),4500,1.42,.31,.42),'hybrid':('#vsepr','',3000,1.2,.5,.52),'colligative':('#os','',3000,1,.5,.5),'imf':('#hb','',3500,1,.5,.5),'induction':('#coil','',2500,1,.5,.5),
 'lens':('','',2500,1.15,.5,.45),'power':('#bulb','',3000,1,.5,.5),'redox':('#e','',3000,1.1,.42,.5),'pinhole':('','',2500,1,.5,.5),'echem':('#cell','',3000,1,.5,.5),
 'color':('#mix','',3000,1,.5,.5),'static':('#ind','',3000,1,.5,.5),'refraction':('#depth','',2500,1,.5,.5),'reflection':('#mirror','',4000,1,.5,.5)})
PAGES='acidbase atom blackbody buoyancy chemlife circuit circulation colligative color combustion coord doppler echem emwave energy gas gasmix heart homeo hybrid imf induction interference kinetics lens magnet moon motor nuclear orbital periodic pinhole power pressure quantum rate repro reproduction redox reflection refraction seasons3d protein drug nano polymer soap sugar sound spectra spectrum static structure thermo torque universe3d water wave wavetank wavetype'.split()
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=srv.serve_forever,daemon=True).start()
CSS='.rotbtn,.fsbtn,.fsfix,.stepbar,.touchbtn,.fsz11,.fabtog,.fsMoreBtn,#inkGo,#inkBar,.ov,.grpnav,.stage .hint,.fsbox>button{display:none!important}'
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
  for n in sys.argv[1:] or PAGES:
    h,js,ms,z,cx,cy=(SPEC.get(n) or ('','',2500,1,.5,.5))
    pg=b.new_context(viewport={'width':1200,'height':1000},device_scale_factor=1,service_workers='block').new_page();pg.set_default_timeout(90000)
    try:
      pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/{n}/{h}');pg.wait_for_timeout(1500)
      if js:pg.evaluate(js)
      pg.wait_for_timeout(ms);pg.add_style_tag(content=CSS)
      r=pg.evaluate("""()=>{const L=[...document.querySelectorAll('canvas,svg')].filter(c=>c.getClientRects().length&&c.id!=='inkCv').map(c=>[c,c.getBoundingClientRect()]).filter(([c,r])=>r.width>250&&r.height>120&&r.top<1400);L.sort((a,b)=>b[1].width*b[1].height-a[1].width*a[1].height);const c=L[0][0];const y=c.getBoundingClientRect().top+scrollY;scrollTo(0,Math.max(0,y-20));const r=c.getBoundingClientRect();return[r.x,r.y,r.width,r.height]}""")
      pg.wait_for_timeout(400);im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
      x,y,w,hh=r;hh=min(hh,1000-y);cw=min(w,hh*16/9)/z;ch=cw*9/16
      X=min(max(x+w*cx-cw/2,x),x+w-cw);Y=min(max(y+hh*cy-ch/2,y),y+hh-ch)
      im=im.crop((round(X),round(Y),round(X+cw),round(Y+ch))).resize((640,360),Image.LANCZOS);im.save(f'{R}/thumbs/{n}.webp',quality=80,method=6)
    except Exception as e:print('!!',n,str(e)[:160])
    pg.context.close()
  b.close()
