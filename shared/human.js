/* shared/human.js — 國1 生物頁面共用的人體圖（協調作用、恆定）。
   HUMAN.view(cv,MW,MH,ratio,minH,maxH) → {g,W,H,s,X,Y}：把 MW×MH 的模型座標放進畫布，之後都用模型座標畫。 */
(function(){
const K=window.KIT,TAU=Math.PI*2,C=K.C;
const SK={fill:'#f7dcc6',edge:'#b88663',shade:'#efc7a8'};
const Lbl='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
function view(cv,MW,MH,ratio,minH,maxH){const {g,W,H}=K.fit(cv,ratio||MH/MW,minH||300,maxH||620);const s=Math.min(W/MW,H/MH),ox=(W-MW*s)/2,oy=(H-MH*s)/2;
  g.fillStyle=C.panel;g.fillRect(0,0,W,H);g.save();g.translate(ox,oy);g.scale(s,s);cv._v={s,ox,oy};g.lineCap='round';g.lineJoin='round';
  return{g,W,H,s,ox,oy,L:-ox/s,R:(W-ox)/s,T:-oy/s,B:(H-oy)/s};}
const pos=(cv,ev)=>{const r=cv.getBoundingClientRect(),v=cv._v||{s:1,ox:0,oy:0};return[(ev.clientX-r.left-v.ox)/v.s,(ev.clientY-r.top-v.oy)/v.s];};
/* 模型座標的文字：size 是螢幕上的像素（自動除以縮放），不會因為縮放變太小 */
function T(g,s,x,y,o={}){const k=g.getTransform().a/(K.DPR()),sz=Math.max((o.size||15),(o.min||(k<.48?9.6:12))/k);g.font=(o.bold===false?500:700)+' '+sz+'px '+Lbl;g.textAlign=o.align||'left';g.textBaseline='middle';
  const w=g.measureText(s).width;if(o.bg){const px=o.align==='center'?x-w/2:o.align==='right'?x-w:x;g.save();g.globalAlpha=o.bga||.9;g.fillStyle=o.bg;g.beginPath();g.roundRect(px-sz*.35,y-sz*.72,w+sz*.7,sz*1.44,sz*.35);g.fill();if(o.ring){g.globalAlpha=1;g.strokeStyle=o.ring;g.lineWidth=1.4;g.stroke();}g.restore();}
  g.fillStyle=o.col||C.ink;g.fillText(s,x,y);return w;}
const P=(g,d,fill,stroke,lw)=>{const p=d instanceof Path2D?d:new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p);}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||2;g.stroke(p);}return p;};
/* 折線：依比例取點 */
function poly(pts){let L=0;const a=[0];for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);a.push(L);}
  return{L,at(t){const d=Math.max(0,Math.min(1,t))*L;let i=1;while(i<pts.length-1&&a[i]<d)i++;const u=(d-a[i-1])/Math.max(1e-6,a[i]-a[i-1]);return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u];}};}
/* 平滑曲線（Catmull–Rom）→ 密的折線 */
function smooth(pts,n=10){if(pts.length<3)return pts;const o=[];for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t3)));}}o.push(pts[pts.length-1]);return o;}
function stroke(g,pts,col,w,dash,al){g.save();if(al!=null)g.globalAlpha=al;g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.restore();}
/* 正面半身（200×250），o:{x,y,k} */
const FR='M100 6 C117 6 123 19 122 34 C121 47 114 57 108 61 L108 70 C110 77 122 80 135 84 C151 88 157 98 159 113 L166 152 L173 194 C175 203 166 206 161 199 L152 160 L144 122 C143 142 139 152 138 166 C138 182 145 196 146 214 L144 246 L56 246 L54 214 C55 196 62 182 62 166 C61 152 57 142 56 122 L48 160 L39 199 C34 206 25 203 27 194 L34 152 L41 113 C43 98 49 88 65 84 C78 80 90 77 92 70 L92 61 C86 57 79 47 78 34 C77 19 83 6 100 6 Z';
function front(g,x,y,k,o={}){g.save();g.translate(x,y);g.scale(k,k);P(g,FR,o.fill||SK.fill,o.edge||SK.edge,1.6);
  if(o.face!==false){g.strokeStyle=SK.edge;g.lineWidth=1.3;g.beginPath();g.moveTo(94,49);g.quadraticCurveTo(100,53,106,49);g.stroke();[92,108].forEach(a=>{g.fillStyle='#5b4636';g.beginPath();g.arc(a,35,1.8,0,TAU);g.fill();});
    P(g,'M78 32 C76 12 86 3 100 3 C114 3 124 12 122 32 C118 20 110 17 100 17 C90 17 82 20 78 32 Z','#5a4334');}
  if(o.inside)o.inside(g);g.restore();}
window.HUMAN={SK,view,pos,T,P,poly,smooth,stroke,front,FR};
})();
