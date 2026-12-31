/* ============ 共用工具（化學與生活各頁） ============ */
import * as A from '../shared/anatomy.js';
import * as U from '../shared/studio.js';
const {THREE,V,lerp,clamp,Stage}=A,rbox=U.rbox,{INK,SUB,GOLD,GOOD,BAD,fs,setF,tx,lead,msh,std,card,title,Swarm,glassM,lathe}=U,{$,segOn,segSet,FONT}=KIT,TAU=Math.PI*2;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},rnd=(a,b)=>a+Math.random()*(b-a),h01=U.h01;
const TXT={on:true};try{TXT.on=localStorage.getItem('cl-txt')!=='0';}catch(e){}
document.querySelectorAll('.txtTog').forEach(c=>{c.checked=TXT.on;c.onchange=e=>{TXT.on=e.target.checked;try{localStorage.setItem('cl-txt',TXT.on?'1':'0');}catch(_){}document.querySelectorAll('.txtTog').forEach(q=>q.checked=TXT.on);kick();};});
const dockL=(cv,a,hb)=>{const r0=cv.getBoundingClientRect(),k=a.W/(r0.width||a.W);let x=a.W;document.querySelectorAll('.fsfix,.touchbtn,.stepbar,.fabtog,.fsMoreBtn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.bottom<r0.bottom-hb/k||r.top>r0.bottom||r.left<r0.left+r0.width*.6)return;x=Math.min(x,(r.left-r0.left)*k);});return x;};
const hexA=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mix=(a,b,t)=>{const p=hexA(a),q=hexA(b);return'rgb('+p.map((v,i)=>Math.round(lerp(v,q[i],t)))+')';},rgba=(c,a)=>{const p=hexA(c);return`rgba(${p[0]},${p[1]},${p[2]},${a})`;};
let DP=1;const SPR={};const spr=(key,sz,f)=>{let z=Math.max(4,Math.round(sz));/* 大小分級、最大 320：縮放時不必每一種大小都重做一張貼圖 */if(z>24)z=Math.min(320,Math.round(24*Math.pow(1.15,Math.ceil(Math.log(z/24)/.1398))));const k=key+z;if(SPR[k])return SPR[k];if(Object.keys(SPR).length>500)for(const q in SPR)delete SPR[q];const c=document.createElement('canvas');c.width=c.height=z*2;const g=c.getContext('2d');g.scale(z,z);g.translate(1,1);f(g);return SPR[k]=c;};
/* 一顆有光澤的球；t＝上面的字 */
const ballS=(c,sz)=>spr('q'+c,sz,g=>{const q=g.createRadialGradient(-.3,-.38,.05,0,0,1);q.addColorStop(0,'#ffffff');q.addColorStop(.28,c);q.addColorStop(.8,c);q.addColorStop(1,mix(c,'#0b1626',.55));g.fillStyle=q;g.beginPath();g.arc(0,0,.95,0,TAU);g.fill();});
const orb=(g,x,y,r,c,t,o={})=>{if(r<.6)return;if(o.a!=null)g.globalAlpha=o.a;if(o.glow){const q=g.createRadialGradient(x,y,0,x,y,r*3);q.addColorStop(0,`rgba(255,255,255,${.55*o.glow})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r*3,0,TAU);g.fill();}g.drawImage(ballS(c,r*DP),x-r,y-r,r*2,r*2);if(t&&r>7){const n=t.replace(/[⁺⁻²³]/g,'').length;g.font=`800 ${r*(n>3?.62:n>2?.74:n>1?.9:1.05)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.tc||'rgba(12,18,34,.94)';g.fillText(t,x,y+r*.05);}g.globalAlpha=1;};
const bond2=(g,p,q,w,c='#d3deea')=>{g.lineCap='round';g.strokeStyle='rgba(10,20,36,.55)';g.lineWidth=w*1.5;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();g.lineCap='butt';};
/* 平面圖的拖曳與縮放 */
const panZ=(cv,home)=>KIT.pan(cv,{k:1,x:0,y:0},home,kick);
/* 把世界座標（寬 W、高 H，y 往下）放進畫布 */
const fitV=(a,Z,W,H,top,bot)=>{const s0=Math.min((a.W-fs()*1.2)/W,(bot-top)/H),s=s0*Z.k,ox=(a.W-W*s0)/2*Z.k+Z.x,oy=(top+((bot-top)-H*s0)/2)*Z.k+Z.y;return{s,ox,oy,Q:(x,y)=>[ox+x*s,oy+y*s]};};
/* 最下面：步驟、一句重點、圖例 [[顏色, 名稱]…] */
const hbOf=a=>TXT.on?fs()*(a.nar?10.6:6.4):0;
function strip(g,a,cv,hb,L,i,eq,leg=[]){cv._zb=hb;const f=fs(),nar=a.nar,by=a.H-hb,bx=f*.9,bw=Math.min(a.W-f*.9,dockL(cv,a,hb)-f*.6)-bx;g.clearRect(0,by-f*.3,a.W,hb+f*.3);/* 放大的東西不要透到文字條後面 */card(g,bx,by,bw,hb-f*.8);let x=bx+f*1.2,y=by+f*1.95;const z=1.02;
  if(nar){L.forEach((_,j)=>{g.fillStyle=j===i?GOLD:j<i?'rgba(150,200,255,.55)':'rgba(150,190,230,.22)';g.beginPath();g.arc(x+f*.7+j*f*1.9,y,f*.62,0,TAU);g.fill();tx(g,String(j+1),x+f*.7+j*f*1.9,y+f*.04,{size:.78,align:'center',w:800,col:'#0b1d33'});});y+=f*2;tx(g,i>=0?L[i].n:'按「下一步」開始',x,y,{size:1.08,w:800,col:'#ffe7a8'});}
  else{g.font='700 '+z*f+'px '+FONT;const ws=L.map(p=>g.measureText(p.n).width+f*2.9),tot=ws.reduce((p,q)=>p+q,0),k=Math.min(1,(bw-f*2)/tot);L.forEach((p,j)=>{const w=ws[j]*k,cu=j===i,dn=j<i;g.fillStyle=cu?'rgba(255,210,122,.18)':'rgba(150,190,230,.07)';g.strokeStyle=cu?'rgba(255,210,122,.75)':'rgba(150,190,230,.16)';g.lineWidth=1.1;g.beginPath();g.roundRect(x,y-f,w-f*.35,f*2,f);g.fill();g.stroke();g.fillStyle=cu?GOLD:dn?'rgba(150,200,255,.55)':'rgba(150,190,230,.2)';g.beginPath();g.arc(x+f*k,y,f*.66*k,0,TAU);g.fill();tx(g,String(j+1),x+f*k,y+f*.03,{size:.78*k,align:'center',w:800,col:cu||dn?'#0b1d33':SUB});tx(g,p.n,x+f*1.95*k,y,{size:z*k,w:cu?800:600,col:cu?'#ffe7a8':dn?INK:'rgba(180,202,230,.62)'});x+=w;});}
  y+=f*2.35;x=bx+f*1.4;g.font='800 '+f*(nar?1:1.28)+'px '+FONT;const w0=g.measureText(eq).width,room=bw-f*2.4,w1=tx(g,eq,x,y,{size:(nar?1:1.28)*Math.min(1,room/w0),w:800,col:INK});if(nar)y+=f*2;else x+=w1+f*2.6;
  for(const[c,t]of leg){g.font='700 '+f*.98+'px '+FONT;const w=g.measureText(t).width+f*2.2;if(x+w>bx+bw)break;g.drawImage(ballS(c,f*.62*DP),x,y-f*.62,f*1.24,f*1.24);tx(g,t,x+f*1.6,y,{size:.98,w:700,col:SUB});x+=w+f*.4;}}
/* 一步一步的引擎：st＝模擬（要有 step(dt)、reset()），L()＝步驟，KEY＝要存的欄位 */
class Runner{constructor(st,L,KEY,sync){Object.assign(this,{S:st,L,KEY,sync,i:-1,run:false,w:0,snap:[]});}
  reset(){this.S.reset();this.i=-1;this.run=false;this.snap=[];}
  next(){if(this.run){let n=0;while(this.run&&n++<6000)this.adv(.03);return;}const L=this.L();if(this.i>=L.length-1){this.reset();return;}this.snap[this.i+1]=structuredClone(Object.fromEntries(this.KEY.map(k=>[k,this.S[k]])));this.i++;L[this.i].go&&L[this.i].go(this.S);this.run=true;this.w=0;}
  back(){if(this.i>=0&&this.snap[this.i]){Object.assign(this.S,structuredClone(this.snap[this.i]));this.i--;this.run=false;}}
  adv(dt){this.S.step(dt);if(!this.run)return;const s=this.L()[this.i];if(s.ok(this.S)){this.w+=dt;if(this.w>=(s.dl??.35)){this.run=false;s.end&&s.end(this.S);this.sync();}}else this.w=0;}
  say(d){const s=this.L()[this.i];return s?(typeof s.say==='function'?s.say(this.S):s.say):d;}
  bind(P){for(const p of P){$(p+'Nx').onclick=()=>{this.next();this.sync();kick();};$(p+'Bk').onclick=()=>{this.back();this.sync();kick();};$(p+'Re').onclick=()=>{this.reset();this.sync();kick();};segOn($(p+'V'),v=>{SP.v=+v;this.sync();});}}
  ui(P,d){const L=this.L(),last=this.i>=L.length-1&&!this.run;for(const p of P){$(p+'Nx').textContent=this.run?'直接看結果 ▸▸':last?'從頭再來':'下一步：'+L[this.i+1].n;$(p+'Bk').disabled=this.i<0;segSet($(p+'V'),String(SP.v));$(p+'Say').innerHTML=this.say(d);}}
  tick(dt){dt=Math.min(.05,dt);this.adv(this.run?dt*SP.v:dt*.6);return true;}}
const SP={v:1};
/* ---- 3D ---- */
const ballM=(tr)=>new THREE.ShaderMaterial({transparent:!!tr,vertexShader:`varying vec3 vN,vP,vC;void main(){\n#ifdef USE_INSTANCING_COLOR\nvC=instanceColor;\n#else\nvC=vec3(1.);\n#endif\nvec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vP=-mv.xyz;vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying vec3 vN,vP,vC;void main(){vec3 n=normalize(vN),v=normalize(vP),l=normalize(vec3(-.45,.75,.65));float d=max(dot(n,l),0.),f=pow(1.-max(dot(n,v),0.),2.6),s=pow(max(dot(n,normalize(l+v)),0.),46.);vec3 c=vC*(.36+.78*d)+vC*f*.18+vec3(s*.7);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
class Sticks{constructor(n,c=0xb9c6d6){this.n=n;this.m=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,14),ballM(),n);this.m.frustumCulled=false;this.o=new THREE.Object3D();this.y=V(0,1,0);this.c=new THREE.Color(c);}begin(){this.i=0;return this;}add(a,b,r=.055,c){if(this.i>=this.n)return;const o=this.o,d=b.clone().sub(a),l=d.length();if(l<1e-5)return;o.position.copy(a).addScaledVector(d,.5);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(this.y,d.multiplyScalar(1/l));o.updateMatrix();this.m.setMatrixAt(this.i,o.matrix);this.m.setColorAt(this.i++,c?new THREE.Color(c):this.c);}end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;}}
const metal=(c=0xb9c6d6)=>std({color:c,metalness:.85,roughness:.28,envMapIntensity:1.1});
const deskG=(r,y)=>{const tb=msh(new THREE.CircleGeometry(r,72),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:U.cvT(256,256,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'rgba(130,185,240,.34)');q.addColorStop(1,'rgba(130,185,240,0)');c.fillStyle=q;c.fillRect(0,0,w,w);})}));tb.rotation.x=-Math.PI/2;tb.position.y=y;tb.renderOrder=-2;return tb;};
const freeG=g=>g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!o.isSprite)[].concat(o.material).forEach(m=>{m.map&&m.map.dispose();m.dispose();});});
/* 3D 畫面：box＝[寬, 下, 上]，dir＝看的方向 */
class View3{constructor(k,o={}){this.k=k;this.o=o;}init(){if(this.st)return;this.st=new Stage($('cv'+this.k),$('hud'+this.k),kick,{ratio:this.o.ratio||.55,max:980,nar:TXT.on?1.62:1.35,exposure:1.12});this.st.size();}
  set(key,mk){if(this.mk===key)return;this.mk=key;if(this.G){this.st.root.remove(this.G.g);freeG(this.G.g);}this.G=mk();this.st.root.add(this.G.g);this.q='';}
  ready(){return this.st&&this.st.size();}
  cam(b,dir,now=true){const st=this.st,a=st.A;setF(a);const f=fs(),hb=hbOf(a),nar=a.nar,q=[TXT.on,(a.W/a.H).toFixed(2),b,dir].join('|');if(q===this.q)return;const first=!this.q;this.q=q;const Tn=Math.tan(st.o.fov*Math.PI/360),ft=(nar?f*7.4:f*(b[4]??3.4))/a.H,fb=1-(hb+f*.6)/a.H,H=Math.max((b[2]-b[1])/(fb-ft),(nar?b[3]??b[0]:b[0])/(a.W/a.H));st.go([dir,[0,(b[1]+b[2])/2-(.5-(ft+fb)/2)*H,0],H/2/Tn,a.W/a.H,[0,0]],now||first);}
  un(p=V(0,0,0)){return Math.abs(this.st.pj(p.clone().add(V(0,1,0)))[1]-this.st.pj(p)[1])||60;}
  /* 球上的字：[字, x, y, z, 半徑] ，前面的優先 */
  labels(g,L){const st=this.st,cp=st.root.worldToLocal(st.cam.position.clone()),used=[],un=this.un();L.forEach(o=>o[5]=cp.distanceTo(V(o[1],o[2],o[3])));L.sort((a,b)=>a[5]-b[5]);for(const[t,x,y,z,s]of L){const q=st.pj(V(x,y,z)),r=s*un;if(used.some(u=>Math.hypot(u[0]-q[0],u[1]-q[1])<(u[2]+r)*.62))continue;used.push([q[0],q[1],r]);if(r<6.5||!t)continue;const n=t.replace(/[⁺⁻²³]/g,'').length;g.font=`800 ${r*(n>3?.62:n>2?.76:n>1?.92:1.1)}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(12,18,34,.95)';g.fillText(t,...q);}}}
const tag=(g,t,x,y,o={})=>tx(g,t,x,y,{align:'center',size:1.06,w:800,col:INK,pill:'rgba(6,20,40,.72)',...o});
/* 左右兩半各自拖曳、縮放 */
const panZ2=(cv,home)=>KIT.pan(cv,[{k:1,x:0,y:0},{k:1,x:0,y:0}],home,kick);
const h2o=(g,x,y,r,a)=>{for(const s of[-1,1])orb(g,x+s*r*.85,y+r*.6,r*.6,'#eef4ff','',{a});orb(g,x,y,r,'#ff5a4e','',{a});};
const mixC=(a,b,k)=>'#'+[0,1,2].map(n=>Math.round(lerp(hexA(a)[n],hexA(b)[n],k)).toString(16).padStart(2,'0')).join('');
/* 左右對照的平面圖：畫兩半，f(k,Q,s,x0,ww,y) */
const duo2=(id,Z,w,h,f,hbf)=>{const cv=$(id),n=(cv.clientWidth||900)<620,{g,W,H}=KIT.fit(cv,n?(TXT.on?1.95:1.7):.55,380,KIT.hmax(1100,n)),a={W,H,nar:n};DP=Math.min(3,(cv.width/W)||1);setF(a);const z0=fs(),hb=hbf?(TXT.on?hbf(n):0):hbOf(a),bot=H-hb-z0*.4,top=z0*(n?6:6.2),hh=n?(bot-top)/2:bot-top,ww=n?W:W/2,sc=Math.min(ww/w,(hh-z0*2.6)/h);cv._split=()=>n?[0,(top+hh)*cv.clientHeight/H]:[cv.clientWidth/2,0];
  for(const k of[0,1]){const x0=n?0:k*ww,y0=n?top+k*hh:top,z=Z[k];g.save();g.beginPath();g.rect(x0,n?y0-z0*.4:0,ww,n?hh:bot);g.clip();const s=sc*z.k,cx=(x0+ww/2)*z.k+z.x-x0*(z.k-1)*0,cy=(y0+z0*2.4+(hh-z0*2.4)/2)*z.k+z.y;f(g,a,k,(x,y)=>[cx+x*s,cy-y*s],s);g.restore();f.lab&&f.lab(g,a,k,x0+ww/2,y0+z0*(n?.9:.6));}
  g.strokeStyle='rgba(160,200,240,.28)';g.lineWidth=1.4;g.beginPath();if(n){g.moveTo(z0,top+hh-z0*.4);g.lineTo(W-z0,top+hh-z0*.4);}else{g.moveTo(W/2,z0*1.2);g.lineTo(W/2,bot);}g.stroke();return{g,a,cv,hb,n};};
const one2=(id,Z,W0,H0,W1,H1,top=1,rt=1.45,qz)=>{const cv=$(id),n=(cv.clientWidth||900)<620,{g,W,H}=KIT.fit(cv,n?(TXT.on?rt:rt-.3):.55,380,KIT.hmax(980,n)),a={W,H,nar:n};DP=Math.min(3,(cv.width/W)||1);setF(a);const f=fs(),hb=qz?f*(n?9:5):hbOf(a),v=fitV(a,Z,n?W1:W0,n?H1:H0,f*(n?6:top),H-hb-f*.3),s=v.s,cx=v.ox+(n?W1:W0)/2*s,cy=v.oy+(n?H1:H0)/2*s;return{g,a,cv,hb,n,s,f,Q:(x,y)=>[cx+x*s,cy-y*s]};};
/* 酵素：一團珠子排成 C 形 */const ENZ=Array.from({length:46},(_,i)=>{const a=.75+(TAU-1.5)*((i*.618034)%1),r=.72+.5*h01(i,8);return[Math.cos(a)*r,Math.sin(a)*r,(h01(i,9)-.5)*1.1,.2+.1*h01(i,3),i%3];}),EC3=['#ff9f5a','#ffbd80','#f0803a'];
