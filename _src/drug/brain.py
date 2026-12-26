import http.server,functools,threading,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/science'));threading.Thread(target=srv.serve_forever,daemon=True).start();P=srv.server_address[1]
html='''<script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><script src="/shared/kit.js"></script><canvas id=c width=1000 height=860></canvas><canvas id=h></canvas><script type=module>
import * as A from '/shared/anatomy.js';const {THREE,flesh,cavity,Stage}=A;
const core=await A.pack('core');const st=new Stage(document.getElementById('c'),document.getElementById('h'),()=>{},{exposure:1.15});const T=new THREE.Group();
for(const [n,m,k] of [...['cortex','cortexSenL','cortexSenR','cortexMotL','cortexMotR','cortexVis','cortexAud'].map(n=>[n,0xe0958c,1.5]),['cerebellum',0xc0686a,1.6],['brainstem',0xe0b070,1]]){cavity(core[n],k);T.add(new THREE.Mesh(core[n],flesh(m)));}
const b=new THREE.Box3().setFromObject(T),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());T.position.sub(c);st.root.add(T);st.ren.setPixelRatio(1);st.ren.setSize(1000,860,false);st.ren.setClearColor(0,0);
const cam=new THREE.PerspectiveCamera(20,1000/860,.1,100);cam.position.set(-1,.12,.12).normalize().multiplyScalar(Math.max(s.y,s.z)*3.4);cam.lookAt(0,0,0);st.ren.render(st.scene,cam);window.R=document.getElementById('c').toDataURL('image/png');window.B=[s.x,s.y,s.z,c.x,c.y,c.z];</script>'''
open('/home/claude/science/_t.html','w').write(html)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']);pg=b.new_page();pg.on('pageerror',lambda e:print(e));pg.goto(f'http://127.0.0.1:{P}/_t.html');pg.wait_for_function('window.R',timeout=60000);d=pg.evaluate('R');print(pg.evaluate('B'));b.close()
im=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((520,520));im.save('/tmp/br/brain.webp',quality=84,method=6);im.save('/tmp/br/brain.png');print(im.size)
