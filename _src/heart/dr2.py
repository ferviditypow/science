# dr2.py page sel W H out cols tw "js|x0,y0>x1,y1|hold" ...（座標為畫布比例；hold=1 按住截圖）
import http.server,functools,threading,sys
from playwright.sync_api import sync_playwright
from PIL import Image
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/science'));threading.Thread(target=srv.serve_forever,daemon=True).start()
page,sel,w,h,out,c,tw=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],int(sys.argv[6]),int(sys.argv[7]);E=[];fs=[]
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
  pg=b.new_context(viewport={'width':w,'height':h},service_workers='block').new_page();pg.set_default_timeout(120000);pg.on('pageerror',lambda e:E.append(str(e)[:300]))
  pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/{page}');pg.wait_for_timeout(3500)
  for i,s in enumerate(sys.argv[8:]):
    js,mv,hold=s.split('|')
    if js:
      r=pg.evaluate(js);pg.wait_for_timeout(1200)
      if r is not None:print(r)
    if mv:
      pg.locator(sel).scroll_into_view_if_needed();bx=pg.locator(sel).bounding_box();P=[[float(v) for v in q.split(',')] for q in mv.split('>')];S=[(bx['x']+q[0]*bx['width'],bx['y']+q[1]*bx['height']) for q in P]
      pg.mouse.move(*S[0]);pg.mouse.down()
      for q in S[1:]:pg.mouse.move(*q,steps=10)
      if hold!='1':pg.mouse.up()
    pg.wait_for_timeout(1600);f=f'/tmp/dr{i}.png';pg.locator(sel).screenshot(path=f);fs.append(f)
    if hold=='1':pg.mouse.up()
  print(E[:5]);b.close()
ims=[Image.open(f).convert('RGB') for f in fs]
for x in ims:x.thumbnail((tw,tw*6))
hh=max(x.height for x in ims);im=Image.new('RGB',(c*(tw+6),-(-len(ims)//c)*(hh+6)),'#888')
for i,x in enumerate(ims):im.paste(x,((i%c)*(tw+6),(i//c)*(hh+6)))
im.save(out,quality=88)
