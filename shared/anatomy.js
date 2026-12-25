/* shared/anatomy.js — 真實人體解剖模型的 3D 展示（ES module）。coord/、homeo/ 使用。
   模型來源：BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan
   （shared/body/ 內的檔案是由它精簡、擺姿勢、磨平而來，同樣以 CC BY-SA 釋出）
   座標：x＝螢幕右（人體左側）、y＝上、z＝朝前；單位 1＝10 公分。
   const st=new Stage(cv,hud,kick); const core=await pack('core'); st.root.add(...) */
import * as THREE from 'three';
import {freeCtl} from './em3d.js';
export {THREE};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const P=p=>V(p[0]/100,p[2]/100,-p[1]/100);
const base=new URL('./body/',import.meta.url).href,CACHE={};
/* ---------- 讀檔 ---------- */
export function pack(name){return CACHE[name]||(CACHE[name]=(async()=>{const r=await fetch(base+name+'.bin.gz');if(!r.ok)throw new Error('讀不到模型 '+name);let buf=await r.arrayBuffer();const u=new Uint8Array(buf);
  if(u[0]===31&&u[1]===139)buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new Uint32Array(buf,0,1)[0],H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,M={head:H};
  for(const p of H.parts){const q=new Uint16Array(buf,o+p.p,p.v*3),pos=new Float32Array(p.v*3),s=H.s,l=H.lo,k=p.v;for(let i=0;i<k;i++){pos[i*3]=(q[i]*s+l[0])/100;pos[i*3+1]=(q[2*k+i]*s+l[2])/100;pos[i*3+2]=-(q[k+i]*s+l[1])/100;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));const idx=p.b?new Uint32Array(buf,o+p.i,p.f*3):new Uint16Array(buf,o+p.i,p.f*3);g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();
    if(p.j!=null){g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(buf,o+p.j,k*4),4));const w=new Uint8Array(buf,o+p.w,k*4);for(let i=0;i<k*4;i+=4)w[i]+=255-w[i]-w[i+1]-w[i+2]-w[i+3];/* 四捨五入的誤差補回去，否則頂點會跑掉 */g.setAttribute('skinWeight',new THREE.BufferAttribute(w,4,true));}
    if(p.c!=null){const c=new Uint8Array(buf,o+p.c,k*3),f=new Float32Array(k*3);for(let i=0;i<k*3;i++)f[i]=c[i]/160;g.setAttribute('color',new THREE.BufferAttribute(f,3));}
    M[p.n]=g;}
  return M;})());}
export const rig=()=>CACHE.rig||(CACHE.rig=fetch(base+'rig.json').then(r=>r.json()));
/* 皺褶陰影：凹下去的地方變暗、凸起的地方變亮，寫進頂點顏色 */
export function cavity(g,k=1,sm=2){if(g.attributes.color)return g;const p=g.attributes.position.array,n=g.attributes.normal.array,ix=g.index.array,N=p.length/3,S=new Float32Array(N*3),c=new Float32Array(N);let el=0;
  for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=ix[t+e]*3,b=ix[t+(e+1)%3]*3;for(let d=0;d<3;d++){S[a+d]+=p[b+d];S[b+d]+=p[a+d];}c[a/3]++;c[b/3]++;if(t<3000)el+=Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);}
  el/=Math.min(3000,ix.length);let v=new Float32Array(N);for(let i=0;i<N;i++){const w=c[i]||1;v[i]=((S[i*3]/w-p[i*3])*n[i*3]+(S[i*3+1]/w-p[i*3+1])*n[i*3+1]+(S[i*3+2]/w-p[i*3+2])*n[i*3+2])/(el||1);}
  for(let q=0;q<sm;q++){const a=new Float32Array(N);c.fill(0);for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const i=ix[t+e],j=ix[t+(e+1)%3];a[i]+=v[j];a[j]+=v[i];c[i]++;c[j]++;}for(let i=0;i<N;i++)v[i]=.4*v[i]+.6*a[i]/(c[i]||1);}
  const col=new Float32Array(N*3);for(let i=0;i<N;i++){const f=clamp(1-v[i]*4.2*k,.34,1.16);col[i*3]=Math.pow(f,.8);col[i*3+1]=f;col[i*3+2]=f;}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;}

/* ---------- 材質 ---------- */
export const flesh=(c,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,roughness:.5,clearcoat:.38,clearcoatRoughness:.3,sheen:.12,sheenColor:new THREE.Color(0xff9c8a),sheenRoughness:.6,vertexColors:true,envMapIntensity:.55},o));
export const bone=(o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:0xe9dcc3,roughness:.62,clearcoat:.12,vertexColors:true,envMapIntensity:.7},o));
/* 玻璃皮膚：正面幾乎透明、邊緣發亮；solid 由 0（玻璃）到 1（真實膚色） */
const VS=`
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN,vV,vP,vQ;
void main(){vQ=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
#include <project_vertex>
vN=normalize(transformedNormal);vV=normalize(-mvPosition.xyz);vP=(modelMatrix*vec4(transformed,1.)).xyz;}`;
const FS=`
uniform vec3 rim,body,skin;uniform float a0,a1,pw,solid,op,hot,cold,face;varying vec3 vN,vV,vP,vQ;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float nv=clamp(dot(n,normalize(vV)),0.,1.),f=pow(1.-nv,pw);
vec3 L=normalize(vec3(.35,.75,.62)),L2=normalize(vec3(-.8,.25,-.2));float d=clamp(dot(n,L),0.,1.),d2=clamp(dot(n,L2),0.,1.),wrap=clamp((dot(n,L)+.45)/1.45,0.,1.);
vec3 H=normalize(L+normalize(vV));float sp=pow(clamp(dot(n,H),0.,1.),42.);
vec3 g=mix(body,rim,f)+rim*sp*.55+rim*d2*.12;float ga=mix(a0,a1,f)+sp*.3+d*.035;
float fm=face*smoothstep(13.85,14.5,vQ.y)*smoothstep(.45,1.15,vQ.z)*(1.-smoothstep(15.6,15.95,vQ.y));g=mix(g,vec3(.60,.74,.93)*(.2+.85*wrap)+rim*(f*.5+sp*.3),clamp(fm*1.6,0.,1.));ga=max(ga,fm);
vec3 sk=skin*(.26+.86*wrap)+skin*vec3(1.,.42,.3)*pow(1.-abs(wrap-.42),7.)*.16+vec3(1.)*sp*.12+rim*f*.22;sk=mix(sk,sk*vec3(1.28,.72,.64)+vec3(.09,0.,0.),hot);sk=mix(sk,sk*vec3(.78,.86,1.06),cold);
gl_FragColor=vec4(mix(g,sk,solid),mix(ga,1.,solid)*op);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function glass(o={}){const u=Object.assign({rim:0xbfe6ff,body:0x3f78b8,skin:0xe2a583,a0:.05,a1:.85,pw:2.4,solid:0,op:1,hot:0,cold:0,face:0},o),U={};for(const k in u)U[k]={value:['rim','body','skin'].includes(k)?new THREE.Color(u[k]):u[k]};
  const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false});m.toneMapped=true;return m;}
/* 玻璃殼：先寫深度再上色，才不會看到裡面一層疊一層 */
export function shell(geo,mat,mk){const pre=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false,depthWrite:true,transparent:true});const g=new THREE.Group(),a=mk(geo,pre),b=mk(geo,mat);a.renderOrder=20;b.renderOrder=21;a.frustumCulled=b.frustumCulled=false;g.add(a,b);g.userData={pre:a,col:b,mat};return g;}

/* ---------- 神經與訊號 ---------- */
const NV=`varying float vU;varying vec3 vN,vV;void main(){vU=uv.x;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;
const NF=`uniform vec3 col,sig;uniform float head,tail,glow,base,halo,op,len;varying float vU;varying vec3 vN,vV;
void main(){float nv=abs(dot(normalize(vN),normalize(vV)));float s=head-vU*len;float w=(s>=0.&&head>-.5)?exp(-s/tail):0.;float on=(s>=0.&&head>-.5)?1.:0.;
if(halo>.5){float a=pow(nv,2.2)*(w*.95+on*.16)*glow;gl_FragColor=vec4(sig*a*1.5,a*op);}
else{vec3 c=mix(col,sig,max(w,on*.62));vec3 l=c*(.5+.6*nv)+sig*w*1.6;gl_FragColor=vec4(l,op*mix(base,1.,max(on,w)));}
#include <colorspace_fragment>
}`;
export class Nerve{/* pts：Vector3[]；o：{r,col,sig} */
  constructor(pts,o={}){this.o=Object.assign({r:.05,col:0xf2d58a,sig:0x4dc3ff,base:.42,seg:0},o);this.g=new THREE.Group();const mk=h=>new THREE.ShaderMaterial({uniforms:{col:{value:new THREE.Color(this.o.col)},sig:{value:new THREE.Color(this.o.sig)},head:{value:-1},tail:{value:1.1},glow:{value:1},base:{value:this.o.base},halo:{value:h},op:{value:1},len:{value:1}},vertexShader:NV,fragmentShader:NF,transparent:true,depthWrite:false,blending:h?THREE.AdditiveBlending:THREE.NormalBlending});
    this.m=[mk(0),mk(1)];this.a=new THREE.Mesh(new THREE.BufferGeometry(),this.m[0]);this.b=new THREE.Mesh(new THREE.BufferGeometry(),this.m[1]);this.a.renderOrder=8;this.b.renderOrder=30;this.a.frustumCulled=this.b.frustumCulled=false;this.g.add(this.a,this.b);this.set(pts);}
  set(pts,r){if(r)this.o.r=r;this.c=new THREE.CatmullRomCurve3(pts,false,'centripetal');this.len=this.c.getLength();const n=this.o.seg||Math.max(16,Math.round(this.len*7));this.a.geometry.dispose();this.b.geometry.dispose();this.a.geometry=new THREE.TubeGeometry(this.c,n,this.o.r,8);this.b.geometry=new THREE.TubeGeometry(this.c,n,this.o.r*4.6,10);this.m.forEach(m=>m.uniforms.len.value=this.len);return this;}
  at(d){return this.c.getPointAt(clamp(d/this.len,0,1));}
  head(d,sig){this.m.forEach(m=>{m.uniforms.head.value=d;if(sig!=null)m.uniforms.sig.value.set(sig);});}
  op(v){this.m.forEach(m=>m.uniforms.op.value=v);this.g.visible=v>.01;}}
export const glowTex=(()=>{let t;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.18,'rgba(255,255,255,.72)');q.addColorStop(.5,'rgba(255,255,255,.17)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return t=new THREE.CanvasTexture(c);};})();
export const spark=(col,s=1,ov=true)=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:!ov,toneMapped:false}));p.scale.setScalar(s);p.renderOrder=40;return p;};

/* ---------- 舞台 ---------- */
export class Stage{
  constructor(cv,hud,kick,o={}){this.cv=cv;cv._aq=true;this.hud=hud;this.kick=kick;this.o=Object.assign({fov:26,ratio:.58,min:380,max:820,nar:1.25},o);
    const r=this.ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=o.exposure||1.1;if(o.shadow){r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;}
    this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(this.o.fov,1,.3,400);this.root=new THREE.Group();this.scene.add(this.root,this.cam);
    {const s=new THREE.Scene(),bg=new THREE.BoxGeometry(40,24,40),bc=new Float32Array(bg.attributes.position.count*3);for(let i=0;i<bg.attributes.position.count;i++){const k=bg.attributes.position.getY(i)>0?.5:.16;bc.set([k*.92,k*.98,k*1.08],i*3);}bg.setAttribute('color',new THREE.BufferAttribute(bc,3));s.add(new THREE.Mesh(bg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
      const sb=(x,y,z,w,h,i,c=0xffffff)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};sb(4,11.5,5,16,9,6);sb(-18,4,6,5,15,4.5,0xbfe0ff);sb(18,5,2,4,13,4.2,0xffe2c4);sb(3,2,19,10,6,2);const pm=new THREE.PMREMGenerator(r);this.scene.environment=pm.fromScene(s,.04).texture;pm.dispose();}
    const L=this.sun=new THREE.DirectionalLight(0xfff1e2,1.9);L.position.set(5,9,8);this.root.add(L,L.target);const b=new THREE.DirectionalLight(0x8fc7ff,1.5);b.position.set(-7,4,-6);this.root.add(b);this.root.add(new THREE.HemisphereLight(0xdfeeff,0x4a4038,.3));if(o.shadow){L.castShadow=true;L.shadow.mapSize.setScalar(innerWidth<800?1024:2048);Object.assign(L.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});L.shadow.radius=6;L.shadow.normalBias=.02;L.shadow.bias=-.0004;}
    this.tgt=V(0,0,0);this.ctl=freeCtl(this.cam,cv,()=>kick(),()=>{this.tw=null;});this.ctl.up=!this.o.free;cv._rotReset=()=>{if(this.last)this.go(this.last);};this.A={W:1,H:1};this.ql=0;this.qt=0;this.qn=0;this.qs=0;this.off=0;this.offT=0;}
  q(d){return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(V(...d),V(0,0,0),V(0,1,0)));}
  /* c：[方向, 目標, 距離, 寬高比, 轉軸 [x,z]]。轉軸是「物體自己的中心線」：物體不在畫面正中央時，用 px／py 平移畫面，左右拖就會在原地轉。
     side(v)：放在轉軸旁邊的另一個物體，回傳它現在的位置——畫面上不動、在原地跟著轉。 */
  go(c,now){this.last=c;const k=Math.max(1,(c[3]||1.05)/((this.A.W/this.A.H)||1)),q=this.q(c[0]),t=V(...c[1]),pv=c[4]||this.o.piv,p=pv?V(pv[0],c[1][1],pv[1]):t.clone(),r=t.sub(p).applyQuaternion(q.clone().invert()),T={q,d:c[2]*k+r.z,t:p,x:r.x,y:r.y};this.yaw0=Math.atan2(c[0][0],c[0][2]);this.ctl.lim=[T.d*.3,T.d*1.6];{const y=c[5]||this.o.yl;this.ctl.yl=y?[this.yaw0,y]:null;}if(now||this.A.W===1){this.ctl.q.copy(T.q);this.ctl.d=T.d;this.ctl.px=T.x;this.ctl.py=T.y;this.tgt.copy(T.t);this.tw=null;}else this.tw={q0:this.ctl.q.clone(),d0:this.ctl.d,x0:this.ctl.px,y0:this.ctl.py,t0:this.tgt.clone(),u:0,...T};this.kick();}
  get yaw(){const e=new THREE.Euler().setFromQuaternion(this.ctl.q,'YXZ');return e.y-(this.yaw0||0);}
  side(v){const p=this.tgt,a=this.yaw,c=Math.cos(a),s=Math.sin(a),x=v.x-p.x,z=v.z-p.z;return V(p.x+x*c+z*s,v.y,p.z-x*s+z*c);}
  tick(dt){let go=false;if(this.tw){const c=this.tw;c.u=Math.min(1,c.u+dt/1.25);const t=ease(c.u);this.ctl.q.slerpQuaternions(c.q0,c.q,t);this.ctl.d=lerp(c.d0,c.d,t);this.ctl.px=lerp(c.x0,c.x,t);this.ctl.py=lerp(c.y0,c.y,t);this.tgt.lerpVectors(c.t0,c.t,t);if(c.u>=1)this.tw=null;go=true;}
    if(Math.abs(this.off-this.offT)>.002){this.off+=(this.offT-this.off)*Math.min(1,dt*4);go=true;}else this.off=this.offT;return go;}
  /* 自動調整解析度：先用最清楚的；連續 24 格的中位數真的慢才降一級，之後夠快就再調回來。剛載入、剛換畫面的卡頓不算 */
  pace(t){const d=t-this.qt;this.qt=t;if(d>700||d<1){this.qw=t+1500;this.qd=[];return;}if(t<(this.qw||0))return;const L=this.qd||(this.qd=[]);L.push(d);if(L.length<24)return;const m=L.sort((a,b)=>a-b)[12];this.qd=[];if(m>40&&this.ql<3){if(t-(this.qu||-1e9)<9000)this.qh=t+90000;this.ql++;this.qw=t+400;}else if(m<20&&this.ql>0&&t>(this.qh||0)){this.ql--;this.qu=t;this.qh=t+7000;this.qw=t+400;}}
  size(){const p=this.cv.parentElement,w=p.clientWidth;if(!w)return false;const nar=w<700,full=document.fullscreenElement===p;let h=full?innerHeight:Math.round(clamp(w*(nar?this.o.nar:this.o.ratio),this.o.min,this.o.max));if(!full&&window.FSK)h=FSK(this.cv,h);
    this.pace(performance.now());
    const d0=Math.min(2,devicePixelRatio||1),pc=d0*Math.min(1,Math.sqrt(9e6/(w*h*d0*d0))),pr=Math.max(pc*[1,.88,.76,.66][this.ql],Math.min(pc,window.__glMin?__glMin(d0):.8)),A=this.A;if(A.W!==w||A.H!==h||A.pr!==pr){const f=A.W===1;this.A={W:w,H:h,pr,d:d0,nar};this.ren.setDrawingBufferSize(w,h,pr);this.cv.style.height=this.hud.style.height=h+'px';this.hud.width=Math.round(w*d0);this.hud.height=Math.round(h*d0);this.cam.aspect=w/h;if(f&&this.last)this.go(this.last,true);}return true;}
  draw(cb){if(!this.size())return null;const A=this.A,c=this.ctl;c.q.normalize();this.cam.quaternion.copy(c.q);this.cam.position.set(c.px,c.py,c.d).applyQuaternion(c.q);this.cam.setViewOffset(A.W,A.H,-this.off*A.W,0,A.W,A.H);this.root.position.copy(this.tgt).negate();this.cam.updateMatrixWorld();this.root.updateMatrixWorld(true);if(cb)cb();this.ren.render(this.scene,this.cam);const g=this.hud.getContext('2d');g.setTransform(A.d,0,0,A.d,0,0);g.clearRect(0,0,A.W,A.H);return g;}
  pj(p,o){const v=p.clone();(o||this.root).localToWorld(v);v.project(this.cam);return[(v.x+1)/2*this.A.W,(1-v.y)/2*this.A.H];}
}
/* ---------- 可以動的人（坐姿）：骨架只有手臂、手腕、大腿、小腿 ---------- */
export class Figure{
  constructor(sit,rg){this.J=rg.joints;const J=this.J,b=[];const mk=(p,par)=>{const o=new THREE.Bone();const w=P(p),q=par?par.userData.w:V(0,0,0);o.userData.w=w;o.position.copy(w).sub(q);b.push(o);if(par)par.add(o);return o;};const r=mk([0,0,0]);this.B={T:r};for(const s of['R','L']){const j=J[s],u=mk(j.s,r),f=mk(j.e,u),h=mk(j.w,f),t=mk(j.h,r),k=mk(j.k,t);Object.assign(this.B,{['U'+s]:u,['F'+s]:f,['H'+s]:h,['Th'+s]:t,['Sh'+s]:k});}
    this.order=['T','UR','FR','HR','ThR','ShR','UL','FL','HL','ThL','ShL'];this.root=new THREE.Group();this.root.add(r);r.updateMatrixWorld(true);this.sk=new THREE.Skeleton(this.order.map(k=>this.B[k]));this.ident=new THREE.Matrix4();this.sit=sit;}
  mesh(geo,mat){const m=new THREE.SkinnedMesh(geo,mat);m.bind(this.sk,this.ident);m.frustumCulled=false;return m;}
  add(name,mat,cav=1){const g=this.sit[name];if(cav)cavity(g,cav);const m=this.mesh(g,mat);this.root.add(m);return m;}
  /* 角度（度）：把姿勢調到目標；ax 相對螢幕座標 */
  pose(d){for(const k in d){const [x,y,z]=d[k];this.B[k].rotation.set(x*Math.PI/180,y*Math.PI/180,z*Math.PI/180);}this.B.T.updateMatrixWorld(true);}
  /* 某根骨架上的點（原姿勢座標）現在在哪 */
  pt(p,bi){const o=this.B[this.order[bi]];return p.clone().sub(o.userData.w).applyMatrix4(o.matrixWorld).applyMatrix4(this._inv||(this._inv=new THREE.Matrix4()).copy(this.root.matrixWorld).invert());}
  upd(){this.root.updateMatrixWorld(true);(this._inv||(this._inv=new THREE.Matrix4())).copy(this.root.matrixWorld).invert();}
}
/* ---------- 可以彎手指的手（右手；mir=true 變左手） ---------- */
export class Hand{
  constructor(pk,mat,mir=false,name='skin'){const h=pk.head,sx=mir?-1:1,b=[],Q=p=>{const v=P(p);v.x*=sx;return v;};let g=pk[name];if(mir){if(!pk._mir){const q=g.clone(),a=q.attributes.position,ix=q.index.array;for(let i=0;i<a.count;i++)a.setX(i,-a.getX(i));for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}q.computeVertexNormals();pk._mir=q;}g=pk._mir;}
    h.joints.forEach((p,i)=>{const o=new THREE.Bone(),w=Q(p),q=h.parent[i];o.userData.w=w;o.position.copy(w).sub(q<0?V(0,0,0):b[q].userData.w);const a=h.axis[i];o.userData.a=V(a[0],a[2],-a[1]).normalize();if(mir)o.userData.a.set(o.userData.a.x,-o.userData.a.y,-o.userData.a.z);b.push(o);if(q>=0)b[q].add(o);});
    this.b=b;this.nm={};h.names.forEach((n,i)=>this.nm[n]=b[i]);this.in=new THREE.Group();this.in.add(b[0]);b[0].updateMatrixWorld(true);this.o=b[0].userData.w.clone();this.in.position.copy(this.o).negate();this.g=new THREE.Group();this.g.add(this.in);if(mat.vertexColors)cavity(g,1.1,1);
    const m=this.m=new THREE.SkinnedMesh(g,mat);this.g.updateMatrixWorld(true);m.bind(new THREE.Skeleton(b,b.map(o=>new THREE.Matrix4().makeTranslation(-o.userData.w.x,-o.userData.w.y,-o.userData.w.z))),new THREE.Matrix4());m.frustumCulled=false;this.in.add(m);this.tips=h.tips.map(Q);}
  /* 每根手指三節的彎曲角度（度），正＝往手心彎；張開用 sp */
  curl(f,a,b=a,c=b,sp=0){[a,b,c].forEach((v,i)=>{const o=this.nm[f+i];if(!o)return;o.quaternion.setFromAxisAngle(o.userData.a,v*Math.PI/180);if(!i&&sp)o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),sp*Math.PI/180));});}
  tip(i){const o=this.b[3+i*3];return this.tips[i].clone().sub(o.userData.w).applyMatrix4(o.matrixWorld);}
}
export const skin=(o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:0xe3a888,roughness:.52,vertexColors:true,envMapIntensity:.62,sheen:.55,sheenColor:new THREE.Color(0xff7a5c),sheenRoughness:.45,clearcoat:.1,clearcoatRoughness:.5},o));
