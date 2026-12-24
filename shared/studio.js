/* 3D 生物頁共用的繪圖工具：舞台上的字與標籤、幾何、材質、圖表。
   由 coord/ 的寫法整理出來，homeo/ 使用。 */
import * as A from './anatomy.js';
const {THREE,V,P,lerp,clamp,ease,glass,spark}=A,TAU=Math.PI*2,FONT=KIT.FONT;
export const INK='#f2f7ff',SUB='#a9c3e2',GOLD='#ffd27a',GOOD='#8ff0c4',BAD='#ff9d8f';
let FS=16;export const fs=()=>FS;export const setF=A_=>{FS=clamp(Math.min(A_.W/112,A_.H/54),A_.nar?11.5:12,18.5);return FS;};

export const tx=(g,s,x,y,o={})=>{const z=(o.size||1)*FS;g.font=(o.w||(o.bold===false?400:600))+' '+z+'px '+(o.serif?'"Noto Serif TC",serif':FONT);g.textAlign=o.align||'left';g.textBaseline='middle';const w=g.measureText(s).width;if(o.pill){const px=g.textAlign==='center'?x-w/2:g.textAlign==='right'?x-w:x;g.fillStyle=o.pill;g.beginPath();g.roundRect(px-z*.7,y-z*.95,w+z*1.4,z*1.9,z*.95);g.fill();if(o.ring){g.strokeStyle=o.ring;g.lineWidth=1.4;g.stroke();}}else{g.shadowColor='rgba(4,12,26,.85)';g.shadowBlur=z*.5;}g.fillStyle=o.col||INK;g.fillText(s,x,y+z*.04);g.shadowBlur=0;return w;};
export const lead=(g,x1,y1,x2,y2,c)=>{g.strokeStyle=c;g.globalAlpha=.85;g.lineWidth=1.5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.globalAlpha=1;g.fillStyle=c;g.beginPath();g.arc(x2,y2,3.4,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1;g.beginPath();g.arc(x2,y2,6.5,0,TAU);g.stroke();};

export function labels(g,st,L,xl,xr,top=6.6){for(const sd of[0,1]){const it=L.filter(o=>o.sd===sd).map(o=>({...o,q:st.pj(o.p,o.o)})).sort((a,b)=>a.q[1]-b.q[1]);const gp=FS*2.15;let y=sd?-99:FS*top-gp;it.forEach(o=>{o.y=Math.max(y+gp,o.q[1]+(o.dy||0)*FS);y=o.y;});let lim=st.A.H-FS*2;for(let i=it.length-1;i>=0;i--){it[i].y=Math.min(it[i].y,lim);lim=it[i].y-gp;}it.forEach(o=>{const x=sd?xr:xl;lead(g,x+(sd?-FS*.6:FS*.6),o.y,o.q[0],o.q[1],o.c);tx(g,o.t,x,o.y,{align:sd?'left':'right',col:o.c,size:o.on?1.25:1.05});});}}

export const loading=(g,st)=>{tx(g,'正在載入人體模型…',st.A.W/2,st.A.H/2,{align:'center',size:1.3,col:SUB});};

export const std=(o)=>new THREE.MeshPhysicalMaterial(Object.assign({roughness:.5,envMapIntensity:.8},o));
export const msh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o;};
export const cvT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
export const rbox=(w,h,d,r)=>{const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.absarc(x,y,r*.001,0,Math.PI/2);s.absarc(-x,y,r*.001,Math.PI/2,Math.PI);s.absarc(-x,-y,r*.001,Math.PI,Math.PI*1.5);s.absarc(x,-y,r*.001,Math.PI*1.5,TAU);const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:5,curveSegments:5});g.translate(0,0,-(d-2*r)/2);return g;};
export const lathe=(p,n=64)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),n);
export const tube=(p,r,n=40,m,cl)=>msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p,!!cl,'centripetal'),n,r,12,!!cl),m);


export function isoSurf(f,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),N=(i,j,k)=>i+n[0]*(j+n[1]*k),v=new Float32Array(n[0]*n[1]*n[2]);for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)v[N(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);const id=new Int32Array(v.length).fill(-1),Q=[],I=[];
  for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){let c=0,s=[0,0,0];for(let e=0;e<12;e++){const ax=e>>2,u=e&1,w=(e>>1)&1,a=[0,0,0],b=[0,0,0];a[(ax+1)%3]=b[(ax+1)%3]=u;a[(ax+2)%3]=b[(ax+2)%3]=w;b[ax]=1;const p=v[N(i+a[0],j+a[1],k+a[2])],q=v[N(i+b[0],j+b[1],k+b[2])];if((p<0)!==(q<0)){const t=p/(p-q);for(let d=0;d<3;d++)s[d]+=lerp(a[d],b[d],t);c++;}}if(c){id[N(i,j,k)]=Q.length/3;Q.push(lo[0]+(i+s[0]/c)*h,lo[1]+(j+s[1]/c)*h,lo[2]+(k+s[2]/c)*h);}}
  for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){const a=v[N(i,j,k)]<0;for(let ax=0;ax<3;ax++){const d=[0,0,0];d[ax]=1;if(a===v[N(i+d[0],j+d[1],k+d[2])]<0)continue;const u=[0,0,0],w=[0,0,0];u[(ax+1)%3]=1;w[(ax+2)%3]=1;const q=[N(i-u[0]-w[0],j-u[1]-w[1],k-u[2]-w[2]),N(i-w[0],j-w[1],k-w[2]),N(i,j,k),N(i-u[0],j-u[1],k-u[2])].map(t=>id[t]);if(q.some(t=>t<0))continue;a?I.push(q[0],q[1],q[2],q[0],q[2],q[3]):I.push(q[0],q[2],q[1],q[0],q[3],q[2]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);const m=new Float32Array(Q.length),e=.015;for(let i=0;i<Q.length;i+=3){const x=Q[i],y=Q[i+1],z=Q[i+2],a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;m.set([a/l,b/l,c/l],i);}g.setAttribute('normal',new THREE.BufferAttribute(m,3));return g;}

export const sleeve=(c=0x2c5fa8)=>{const g=new THREE.Group(),m=std({color:c,roughness:.9,sheen:1,sheenColor:new THREE.Color(0x9cc4ff),sheenRoughness:.5,side:THREE.DoubleSide});const p=[];for(let i=0;i<=60;i++){const t=i/60;p.push([.415+.32*t+.012*Math.sin(t*95)*(1-t*.5),.92+t*9]);}const o=msh(lathe([[.385,1.02],[.405,.93],...p]),m);o.scale.z=.86;g.add(o);return g;};

/* 葉片（花瓣）：L 長、W 半寬、cup 兩側上翹、bend 尖端下垂 */
export function leafGeo(L,W,cup=.2,bend=.1,sh=(t)=>Math.pow(Math.sin(Math.PI*Math.pow(t,.72)),.8),nu=28,nv=10){const p=[],uv=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const t=i/nu,s=j/nv*2-1,w=W*sh(t);p.push(L*t,s*w,cup*Math.abs(s)*Math.abs(s)*w-bend*t*t*L);uv.push(t,j/nv);}for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}

const LM={};export function leafMat(a,b,petal){const k=a+b+(petal||'');return LM[k]||(LM[k]=std({map:cvT(512,256,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);if(petal){q.addColorStop(0,b);q.addColorStop(.35,a);q.addColorStop(1,a);}else{q.addColorStop(0,b);q.addColorStop(.18,a);q.addColorStop(1,a);}c.fillStyle=q;c.fillRect(0,0,w,h);if(petal){for(let i=0;i<26;i++){c.strokeStyle=`rgba(${i%2?'255,255,255':'120,0,50'},.10)`;c.lineWidth=2+Math.random()*3;const y=h*(i+.5)/26;c.beginPath();c.moveTo(0,h/2+(y-h/2)*.7);c.quadraticCurveTo(w*.5,y,w,h/2+(y-h/2)*.6);c.stroke();}}else{c.strokeStyle=b;c.globalAlpha=.75;c.lineWidth=6;c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();c.lineWidth=2.4;for(let i=0;i<11;i++)for(const s of[-1,1]){const x=w*(.04+i*.085);c.globalAlpha=.55;c.beginPath();c.moveTo(x,h/2);c.quadraticCurveTo(x+w*.08,h/2+s*h*.2,x+w*.17,h/2+s*h*.5);c.stroke();}c.globalAlpha=1;for(let i=0;i<1500;i++){c.fillStyle=`rgba(${Math.random()<.5?'0,40,0':'220,255,180'},.05)`;c.fillRect(Math.random()*w,Math.random()*h,3,3);}}}),roughness:.55,side:THREE.DoubleSide,clearcoat:petal?.05:.14,clearcoatRoughness:.35,sheen:petal?.3:0,sheenColor:new THREE.Color(b),envMapIntensity:petal?.8:.5}));}

/* 有粗細變化的莖：pts 為 Vector3[]，rf(t) 半徑 */
export function stalk(pts,rf,n=60,m=14){const c=new THREE.CatmullRomCurve3(pts,false,'centripetal'),F=c.computeFrenetFrames(n,false),p=[],nr=[],uv=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,o=c.getPointAt(t),r=rf(t);for(let j=0;j<=m;j++){const a=j/m*TAU,x=F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));p.push(o.x+x.x*r,o.y+x.y*r,o.z+x.z*r);nr.push(x.x,x.y,x.z);uv.push(t,j/m);}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;}

export const reG=(m,g)=>{m.geometry.dispose();m.geometry=g;};
export const basis=(x,n)=>{const X=x.clone().normalize(),Y=n.clone().cross(X).normalize(),Z=X.clone().cross(Y);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z));};

/* ---------- 補充工具 ---------- */
export const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);};
export const E3=(c,r)=>(x,y,z)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2];return(Math.hypot(a,b,d)-1)*Math.min(...r);};
export const C3=(a,b,r1,r2=r1)=>{const u=b.map((v,i)=>v-a[i]),l=u[0]**2+u[1]**2+u[2]**2;return(x,y,z)=>{const t=clamp(((x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2])/l,0,1);return Math.hypot(x-a[0]-u[0]*t,y-a[1]-u[1]*t,z-a[2]-u[2]*t)-lerp(r1,r2,t);};};
/* 把一串距離場融合成一塊；ks 可給各自的融合半徑 */
export const blend=(L,k=.1,ks={})=>(x,y,z)=>{let d=L[0](x,y,z);for(let i=1;i<L.length;i++)d=smin(d,L[i](x,y,z),ks[i]??k);return d;};
export const paint=(g,f)=>{const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set(f(p.getX(i),p.getY(i),p.getZ(i),i).map(v=>Math.pow(Math.max(0,v),2.2)),i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;};
export const smoothP=(p,n=60)=>new THREE.SplineCurve(p.map(a=>new THREE.Vector2(...a))).getPoints(n).map(v=>[Math.max(0,v.x),v.y]);
export const h01=(i,k=1)=>{const x=Math.sin(i*127.1*k+k*311.7)*43758.5453;return x-Math.floor(x);};
export const glassM=(o={})=>glass(Object.assign({rim:0xf0f8ff,body:0x9fc4ea,a0:.055,a1:.95,pw:1.9},o));
export const water=(c=0x4aa6e0,op=.55,o={})=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,transparent:true,opacity:op,roughness:.2,clearcoat:.4,envMapIntensity:.4,depthWrite:false},o));
/* 一群會動的小球（分子、血糖…） */
export class Swarm{constructor(geo,mat,n){this.n=n;this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.o=new THREE.Object3D();this.i=0;this.c=new THREE.Color();}
  begin(){this.i=0;return this;}
  add(x,y,z,s=1,q){if(this.i>=this.n)return;const o=this.o;o.position.set(x,y,z);if(q)o.quaternion.copy(q);else o.quaternion.identity();o.scale.setScalar(s);o.updateMatrix();this.m.setMatrixAt(this.i++,o.matrix);}
  col(c){this.m.setColorAt(this.i-1,this.c.set(c));}
  end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;this.m.visible=this.i>0;}}
/* 紅血球：中間凹的圓盤 */
export const rbcG=(r=.2)=>new THREE.LatheGeometry(Array.from({length:25},(_,i)=>{const t=i/24*Math.PI,x=Math.sin(t),c=Math.cos(t);const h=.32*(1-.62*Math.exp(-Math.pow(x/.52,2)*1.4));return new THREE.Vector2(Math.max(0,r*Math.pow(x,.72)),r*h*Math.sign(c)*Math.pow(Math.abs(c),.55));}),28);
export const hexG=(r=.1,h=.07)=>{const s=new THREE.Shape();for(let i=0;i<6;i++){const a=i*TAU/6;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:r*.16,bevelThickness:r*.16,bevelSegments:3});g.translate(0,0,-h/2);return g;};
export const beat=p=>{p%=1;return Math.exp(-Math.pow((p-.12)/.05,2))+.6*Math.exp(-Math.pow((p-.3)/.07,2));};
export const card=(g,x,y,w,h,t)=>{g.save();g.fillStyle='rgba(8,24,46,.66)';g.strokeStyle='rgba(150,200,255,.24)';g.lineWidth=1.2;g.beginPath();g.roundRect(x,y,w,h,FS*.9);g.fill();g.stroke();g.restore();if(t)tx(g,t,x+w/2,y+FS*1.5,{align:'center',size:1.12});};
export const title=(g,tag,t,o={})=>{const nar=o.nar;const c=o.warm?['#ffd58a','rgba(140,96,24,.42)']:['#8fd8ff','rgba(24,90,140,.45)'];tx(g,tag,FS*1.6,FS*1.9,{size:.95,col:c[0],pill:c[1]});tx(g,t,FS*1.1,FS*4.4,{size:nar?1.5:1.85,serif:1,w:900});};
/* 發光的狀態膠囊 */
export const pill=(g,t,x,y,on,c,o={})=>{const z=FS*(o.size||1.08);g.font='600 '+z+'px '+FONT;const w=g.measureText(t).width+z*1.7;g.save();if(on){g.shadowColor=c;g.shadowBlur=z*.9;}g.fillStyle=on?c:'rgba(150,190,230,.10)';g.strokeStyle=on?'rgba(255,255,255,.5)':'rgba(150,190,230,.28)';g.lineWidth=1.2;g.beginPath();g.roundRect(x,y-z*1.02,w,z*2.04,z*1.02);g.fill();g.shadowBlur=0;g.stroke();g.fillStyle=on?'#fff':'rgba(190,212,238,.62)';g.textAlign='left';g.textBaseline='middle';g.fillText(t,x+z*.85,y+z*.05);g.restore();return w;};
/* 數值條：0～1，中間綠色是正常 */
export const gauge=(g,n,s,x,y,W,l,c)=>{tx(g,n,x,y,{size:1.12});if(s)tx(g,s,x+W,y,{size:1.05,align:'right',col:c});const yy=y+FS*1.65,h=FS*.6;g.fillStyle='rgba(150,190,230,.16)';g.beginPath();g.roundRect(x,yy-h/2,W,h,h/2);g.fill();const w=Math.max(h,W*clamp(l,0,1));const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,c+'55');q.addColorStop(1,c);g.fillStyle=q;g.beginPath();g.roundRect(x,yy-h/2,w,h,h/2);g.fill();g.shadowColor=c;g.shadowBlur=16;g.fillStyle='#fff';g.beginPath();g.arc(x+w-h/2,yy,h*.62,0,TAU);g.fill();g.shadowBlur=0;};
/* 折線圖（深色舞台用） */
export function graph(g,x,y,w,h,o){const Y=v=>y+h-(v-o.min)/(o.max-o.min)*h;card(g,x-FS*(o.pl||1.2),y-FS*3,w+FS*((o.pl||1.2)+1.2),h+FS*4.9);tx(g,o.yl,x-FS*((o.pl||1.2)-1),y-FS*1.6,{size:1.05,col:INK});if(o.v!=null)tx(g,o.v,x+w,y-FS*1.6,{size:1.35,align:'right',col:o.vc||GOLD,w:800});if(o.xl)tx(g,o.xl,x+w,y+h+FS*1.05,{size:.9,align:'right',col:SUB});
  g.save();if(o.band){const a=Y(o.band[1]),b=Y(o.band[0]);g.fillStyle='rgba(126,240,184,.13)';g.fillRect(x,a,w,b-a);g.strokeStyle='rgba(126,240,184,.4)';g.setLineDash([6,6]);g.lineWidth=1;g.beginPath();g.moveTo(x,a);g.lineTo(x+w,a);g.moveTo(x,b);g.lineTo(x+w,b);g.stroke();g.setLineDash([]);if(o.bl!==0)tx(g,o.bl||'正常範圍',x+w-FS*.4,Math.max(a+FS*.8,Math.min(b-FS*.7,a+FS*.9)),{size:.85,align:'right',col:'#9ff0cc'});}
  (o.ticks||[]).forEach(v=>{tx(g,String(v),x-FS*.5,Y(v),{size:.85,align:'right',col:SUB});g.strokeStyle='rgba(170,200,235,.13)';g.lineWidth=1;g.beginPath();g.moveTo(x,Y(v));g.lineTo(x+w,Y(v));g.stroke();});g.strokeStyle='rgba(200,225,255,.5)';g.lineWidth=1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+h);g.lineTo(x+w,y+h);g.stroke();
  g.beginPath();g.rect(x,y-FS*.4,w+FS*.6,h+FS*.6);g.clip();let lp=-1e9,rw=0;(o.marks||[]).forEach(m=>{const px=x+m.i/(o.n-1)*w;if(px<x)return;rw=px-lp<FS*5?(rw+1)%3:0;lp=px;g.strokeStyle='rgba(255,210,122,.45)';g.lineWidth=1.3;g.setLineDash([5,5]);g.beginPath();g.moveTo(px,y+FS*(2+rw*1.4));g.lineTo(px,y+h);g.stroke();g.setLineDash([]);tx(g,m.t,Math.max(px,x+FS*1.7),y+FS*(.9+rw*1.4),{size:.95,align:'center',col:GOLD});});
  (o.s||[]).forEach(q=>{const L=q.d;if(!L.length)return;g.beginPath();L.forEach((v,i)=>{const px=x+i/(o.n-1)*w;g[i?'lineTo':'moveTo'](px,Y(v));});g.strokeStyle=q.c;g.lineWidth=FS*.24;g.lineJoin='round';g.shadowColor=q.c;g.shadowBlur=12;g.stroke();g.shadowBlur=0;const lx=x+(L.length-1)/(o.n-1)*w;g.lineTo(lx,y+h);g.lineTo(x,y+h);g.globalAlpha=.10;g.fillStyle=q.c;g.fill();g.globalAlpha=1;g.fillStyle='#fff';g.shadowColor=q.c;g.shadowBlur=16;g.beginPath();g.arc(lx,Y(L[L.length-1]),FS*.42,0,TAU);g.fill();g.shadowBlur=0;});g.restore();}
/* 發光的箭頭 */
export const arr=(g,a,b,c,d,col,w=FS*.36)=>{const L=Math.hypot(c-a,d-b)||1,ux=(c-a)/L,uy=(d-b)/L,h=Math.min(L*.6,w*3.2),q=w*1.7;g.save();g.shadowColor=col;g.shadowBlur=w*2.4;g.strokeStyle=g.fillStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a,b);g.lineTo(c-ux*h,d-uy*h);g.stroke();g.beginPath();g.moveTo(c,d);g.lineTo(c-ux*h-uy*q,d-uy*h+ux*q);g.lineTo(c-ux*h+uy*q,d-uy*h-ux*q);g.closePath();g.fill();g.restore();};
/* 沿著曲線流動的光點 */
export class Flow{constructor(n,size=.2,col=0xffffff){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));this.n=n;this.m=new THREE.Points(g,new THREE.PointsMaterial({size,map:A.glowTex(),color:col,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));this.m.frustumCulled=false;this.m.renderOrder=42;this.i=0;this.c=new THREE.Color();}
  begin(){this.i=0;return this;}
  add(p,c,k=1){if(this.i>=this.n)return;const a=this.m.geometry.attributes;a.position.setXYZ(this.i,p.x,p.y,p.z);this.c.set(c||0xffffff).multiplyScalar(k);a.color.setXYZ(this.i,this.c.r,this.c.g,this.c.b);this.i++;}
  end(){const g=this.m.geometry;g.setDrawRange(0,this.i);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;this.m.visible=this.i>0;}}
export const curve=(L,k)=>{const c=new THREE.CatmullRomCurve3(L.map(p=>p.isVector3?p:P(p)),false,'centripetal');c.len=c.getLength();return c;};
let busy=0;export const busyOn=()=>{busy++;document.body.dataset.busy=1;},ready=()=>{if(--busy<=0)delete document.body.dataset.busy;if(document.fullscreenElement&&window.__fsSolve)setTimeout(window.__fsSolve,300);};
