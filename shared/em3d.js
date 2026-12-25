/* shared/em3d.js — 3D 共用工具（ES module）。2026-12 起的電與磁頁面使用。
   import * as E from '../shared/em3d.js';  需要先載入 kit.js（用 KIT.C 的顏色）與 importmap 的 three。
   makeView(cv,kick)：建立 renderer／場景／相機與「自由旋轉」控制（單指轉、兩指縮放扭轉平移、滾輪每格 9%）。 */
import * as THREE from 'three';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export {THREE};
export function makeView(cv,kick){const ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false});
  ren.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.05,900);cam.position.set(0,0,40);
  scene.add(new THREE.HemisphereLight(0xffffff,0x667788,1.3));
  const dl=new THREE.DirectionalLight(0xffffff,1.3);dl.position.set(3,4,6);cam.add(dl);scene.add(cam);
  const root=new THREE.Group();scene.add(root);
  const v={ren,scene,cam,root,cv,w:0,h:0,labels:[],touched:false};
  v.ctl=freeCtl(cam,cv,()=>kick(),()=>{v.touched=true;});v.ctl.up=true;
  v.render=bg=>{root.updateMatrixWorld();placeLabels(v);ren.setClearColor(bg||KIT.C.panel);ren.render(scene,cam);};
  return v;}
export function freeCtl(cam,cv,onChange,onStart){const st={q:new THREE.Quaternion(),d:40,px:0,py:0,lock:null,up:false,lim:null,upv:new THREE.Vector3(0,1,0)};globalThis.__rotReg&&__rotReg(cv);
  const tq=new THREE.Quaternion(),te=new THREE.Euler(),P=new Map();let G=null;
  const apply=()=>{st.q.normalize();cam.quaternion.copy(st.q);cam.position.set(st.px,st.py,st.d).applyQuaternion(st.q);cam.updateMatrixWorld();onChange();};
  const upp=()=>2*st.d*Math.tan(cam.fov*Math.PI/360)/Math.max(1,cv.clientHeight);
  const turn=(rx,ry,rz)=>{te.set(rx,ry,rz,'YXZ');st.q.multiply(tq.setFromEuler(te));};
  st.setView=(dir,up,dist)=>{const m=new THREE.Matrix4().lookAt(new THREE.Vector3(...dir),new THREE.Vector3(0,0,0),new THREE.Vector3(...up));
    st.q.setFromRotationMatrix(m);st.upv.set(...up).normalize();st.d=dist;st.px=0;st.py=0;apply();};
  const anchor=()=>{G=[...P.values()].map(p=>p.slice());D=null;};
  /* up＝true：直立轉盤。左右拖只繞直立軸轉，上下拖只調俯仰（有上下限），不會歪掉；先往哪邊拖就以那邊為主，另一邊要拖超過 36px 才算 */
  let D=null;const dz=(v,z)=>Math.sign(v)*Math.max(0,Math.abs(v)-z);
  const X=new THREE.Vector3(1,0,0),dir=new THREE.Vector3(),elev=()=>Math.asin(clamp(dir.set(0,0,1).applyQuaternion(st.q).dot(st.upv),-1,1));
  const table=(yaw,pit)=>{if(st.yl&&yaw){const f=te.setFromQuaternion(st.q,'YXZ').y,t=f+yaw,y=st.yl[0]+clamp(Math.atan2(Math.sin(t-st.yl[0]),Math.cos(t-st.yl[0])),-st.yl[1],st.yl[1]);yaw=y-f;}
    if(yaw)st.q.premultiply(tq.setFromAxisAngle(st.upv,yaw));if(pit){const e=elev(),n=clamp(e-pit,Math.min(e,-.42),Math.max(e,1.35));st.q.multiply(tq.setFromAxisAngle(X,e-n));}};
  /* 扶正：保留現在看的方向，把歪掉的角度轉回來 */
  st.level=()=>{dir.set(0,0,1).applyQuaternion(st.q);if(Math.abs(dir.dot(st.upv))>.995)return;st.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(dir,new THREE.Vector3(),st.upv));apply();};
  addEventListener('rotlock',()=>{if(globalThis.__rotLock!==false)st.level();});
  const zoom=f=>{const d=st.lim?clamp(st.d*f,st.lim[0],st.lim[1]):clamp(st.d*f,.4,900);if(st.up){const r=d/st.d;st.px*=r;st.py*=r;}st.d=d;};
  /* 回正：還沒被轉過時記下現在的角度，按「回正」就回到這裡 */
  let home=null,dirty=false;{const sv=st.setView;if(sv)st.setView=(...a)=>{sv(...a);dirty=false;home=null;};}const keep=()=>{if(!dirty){home={q:st.q.clone(),d:st.d,px:st.px,py:st.py};dirty=true;}};
  if(!cv._rotReset)cv._rotReset=()=>{if(home){st.q.copy(home.q);st.d=home.d;st.px=home.px;st.py=home.py;apply();}dirty=false;};
  cv.addEventListener('wheel',keep,{capture:true,passive:true});
  cv.addEventListener('pointerdown',e=>{if(st.lock&&st.lock(e))return;try{cv.setPointerCapture(e.pointerId);}catch(_){}keep();
    P.set(e.pointerId,[e.clientX,e.clientY,e.button===2||e.ctrlKey]);anchor();onStart&&onStart();e.preventDefault();});
  cv.addEventListener('pointermove',e=>{const p0=P.get(e.pointerId);if(!p0||!G)return;
    P.set(e.pointerId,[e.clientX,e.clientY,p0[2]]);const a=[...P.values()];
    const k=Math.PI*1.15/Math.max(120,Math.min(cv.clientWidth,cv.clientHeight));
    if(a.length===1){const dx=a[0][0]-G[0][0],dy=a[0][1]-G[0][1];
      if(a[0][2]){const u=upp();st.px-=dx*u;st.py+=dy*u;}
      else if(globalThis.__rotLock!==false){table(-dx*k*.8,0);G=a.map(p=>p.slice());apply();e.preventDefault();return;}
      else if(st.up){D=D||{x:0,y:0,ex:0,ey:0,m:''};D.x+=dx;D.y+=dy;if(!D.m&&Math.hypot(D.x,D.y)>6)D.m=Math.abs(D.x)>=Math.abs(D.y)*.8?'x':'y';const ex=dz(D.x,D.m==='y'?36:0),ey=dz(D.y,D.m==='y'?0:36);table(-(ex-D.ex)*k*.8,-(ey-D.ey)*k*.6);D.ex=ex;D.ey=ey;G=a.map(p=>p.slice());apply();e.preventDefault();return;}
      else turn(-dy*k,-dx*k,0);}
    else if(G.length>=2){const[g0,g1]=G,[a0,a1]=a;
      const d0=Math.hypot(g1[0]-g0[0],g1[1]-g0[1])||1,d1=Math.hypot(a1[0]-a0[0],a1[1]-a0[1])||1;
      const ph=Math.atan2(a1[1]-a0[1],a1[0]-a0[0])-Math.atan2(g1[1]-g0[1],g1[0]-g0[0]);
      zoom(d0/d1);if(!st.up&&globalThis.__rotLock===false)turn(0,0,ph);
      const u=upp();st.px-=((a0[0]+a1[0])-(g0[0]+g1[0]))/2*u;st.py+=((a0[1]+a1[1])-(g0[1]+g1[1]))/2*u;}
    anchor();apply();e.preventDefault();});
  const up=e=>{if(P.delete(e.pointerId))anchor();};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();const px=e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*300:e.deltaY;
    zoom(Math.exp(clamp(px/100,-1,1)*.09));onStart&&onStart();apply();},{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  return st;}
export function sizeView(v,ratio,minH,maxH){const w=v.cv.parentElement.clientWidth;if(!w)return false;
  const full=document.fullscreenElement===v.cv.parentElement;
  let h=full?innerHeight:Math.round(clamp(w*ratio,minH,maxH));if(!full&&window.FSK)h=FSK(v.cv,h);
  if(w===v.w&&h===v.h)return false;v.w=w;v.h=h;v.ren.setSize(w,h,false);v.cv.style.height=h+'px';
  v.cam.aspect=w/h;v.cam.updateProjectionMatrix();return true;}
export function clearG(g){while(g.children.length){const o=g.children.pop();
  o.traverse&&o.traverse(x=>{if(x.geometry)x.geometry.dispose();
    if(x.material)(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose();});});}}
/* 文字標籤：固定螢幕大小（h＝畫面高度的比例），跑出畫面時沿 back 方向拉回 */
export function label(v,txt,col,pos,opt={}){const c=document.createElement('canvas'),fs=64,g0=c.getContext('2d');
  g0.font=`700 ${fs}px "Noto Sans TC",sans-serif`;const tw=Math.ceil(g0.measureText(txt).width)+26;
  c.width=tw;c.height=fs*1.42;const g=c.getContext('2d');
  if(opt.bg!==false){g.fillStyle=KIT.C.panel;g.globalAlpha=.86;g.beginPath();g.roundRect(2,6,c.width-4,c.height-12,20);g.fill();g.globalAlpha=1;}
  g.font=`700 ${fs}px "Noto Sans TC",sans-serif`;g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,c.width/2,c.height/2+2);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.renderOrder=999;sp.position.copy(pos);v.labels.push({sp,ar:c.width/c.height,h:opt.h||.045});return sp;}
const _p=new THREE.Vector3();
export function placeLabels(v){v.labels=v.labels.filter(L=>L.sp.parent);if(!v.labels.length)return;v.cam.updateMatrixWorld();const tf=Math.tan(v.cam.fov*Math.PI/360);
  for(const L of v.labels){L.sp.getWorldPosition(_p);const d=_p.distanceTo(v.cam.position),h=2*d*tf*L.h;L.sp.scale.set(h*L.ar,h,1);}}
/* 立體箭頭：一個 group，用 setArrow 改起點、方向、長度 */
export function arrowObj(col,r=.08){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:col,roughness:.45,emissive:col,emissiveIntensity:.18});
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,14),m),hd=new THREE.Mesh(new THREE.ConeGeometry(r*2.6,1,18),m);g.add(sh,hd);g.userData={sh,hd,r,m};return g;}
const _y=new THREE.Vector3(0,1,0);
export function setArrow(a,o,dir,len){const {sh,hd,r}=a.userData;if(!(len>1e-4)){a.visible=false;return;}a.visible=true;
  const hl=Math.min(len*.45,r*7);a.position.copy(o);a.quaternion.setFromUnitVectors(_y,dir.clone().normalize());
  sh.scale.set(1,Math.max(1e-3,len-hl),1);sh.position.set(0,(len-hl)/2,0);hd.scale.set(1,hl,1);hd.position.set(0,len-hl/2,0);}
/* 管線（電線、磁力線） */
export function tube(pts,col,r=.05,opt={}){const curve=new THREE.CatmullRomCurve3(pts,!!opt.closed,'catmullrom',.2);
  return new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(8,pts.length*(opt.seg||2)),r,8,!!opt.closed),
    new THREE.MeshStandardMaterial({color:col,roughness:.5,transparent:opt.op!=null,opacity:opt.op??1,emissive:opt.glow?col:0x000000,emissiveIntensity:opt.glow||0}));}
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
