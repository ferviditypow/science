/* shared/kit.js — 新頁面共用的繪圖工具與實驗台框架。
   2026-12 起的新頁面使用（quantum 之後）；之前的頁面各自內建一份，不要回頭改它們。
   用法：
     <script src="../shared/site.js"></script><script src="../shared/kit.js"></script>
     const {$,C,fit,text,line,arrow,segOn,segSet,slider}=KIT;
     const B=KIT.benches(['a','b'],['自訂顏色變數']);   // #benchSeg 的 data-v 與 <section id="b-a"> 對應
     B.DRAW.a=()=>{…};  B.TICK.a=dt=>true/false（要不要繼續動）;  B.UI.a=()=>{…}（切到這個實驗台時）
     B.start();   // 讀網址的 #hash 決定一開始的實驗台
   畫布高度一律經過 fit()，它會接上 site.js 的 FSK（全螢幕自動填滿）。 */
(function(){
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,D2R=Math.PI/180;
const DPR=()=>Math.min((window.devicePixelRatio||1)*((window.visualViewport&&visualViewport.scale)||1)*(window.__fsK?__fsK():1),3);
const C={},CKEYS=['bg','panel','ink','muted','line','accent','accent-soft','blue','blue-soft','green','red','purple'];
function readColors(){const s=getComputedStyle(document.documentElement);CKEYS.forEach(k=>C[k]=s.getPropertyValue('--'+k).trim());
  C.dark=document.documentElement.dataset.theme==='dark'||(document.documentElement.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);}
function fit(cv,ratio,minH,maxH){const w=Math.max(10,cv.clientWidth);if(!cv.clientWidth&&cv.width>20){const d=DPR();return{g:cv.getContext('2d'),W:cv.width/d,H:cv.height/d};}
  const full=document.fullscreenElement&&document.fullscreenElement===cv.parentElement;
  let h=full?innerHeight:Math.round(window.FSK?FSK(cv,clamp(w*ratio,minH,maxH)):clamp(w*ratio,minH,maxH));
  if(cv._fh&&Math.abs(h-cv._fh)<=2)h=cv._fh;cv._fh=h;
  cv.style.height=h+'px';const d=DPR();
  if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}
  const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return{g,W:w,H:h};}
function segSet(el,v){el.querySelectorAll('button[data-v]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(v))));}
function segOn(el,fn){el.addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(b&&!b.disabled)fn(b.dataset.v);});}
const FONT='"SciSup","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
function text(g,s,x,y,{col=C.ink,size=13,bold=false,align='left',base='alphabetic',bg=null,mono=false}={}){
  g.font=`${bold?700:500} ${size}px ${mono?'"IBM Plex Mono",monospace':FONT}`;g.textAlign=align;g.textBaseline=base;
  const w=g.measureText(s).width,cw=g.canvas.clientWidth||1e9;let px=align==='center'?x-w/2:align==='right'?x-w:x;x+=Math.max(4-px,0)+Math.min(cw-4-(px+w),0);
  if(bg){px=align==='center'?x-w/2:align==='right'?x-w:x;const py=base==='middle'?y-size/2-1:base==='top'?y-1:y-size;g.save();g.fillStyle=bg;g.globalAlpha=.85;g.fillRect(px-3,py-2,w+6,size+5);g.restore();}
  g.fillStyle=col;g.fillText(s,x,y);return w;}
function line(g,x1,y1,x2,y2,col,w=2,dash=null){g.strokeStyle=col;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);}
function head(g,x,y,ang,col,size=10){g.fillStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(x-size*Math.cos(ang-.42),y-size*Math.sin(ang-.42));g.lineTo(x-size*Math.cos(ang+.42),y-size*Math.sin(ang+.42));g.closePath();g.fill();}
function arrow(g,x1,y1,x2,y2,col,w=2.4){const L=Math.hypot(x2-x1,y2-y1);if(L<2)return;const a=Math.atan2(y2-y1,x2-x1);line(g,x1,y1,x2-Math.cos(a)*5,y2-Math.sin(a)*5,col,w);head(g,x2,y2,a,col,Math.min(11,L*.6));}
function ball(g,x,y,r,col,ring,lw=1.2){g.beginPath();g.arc(x,y,r,0,TAU);if(col){g.fillStyle=col;g.fill();}if(ring){g.lineWidth=lw;g.strokeStyle=ring;g.stroke();}}
function rrect(g,x,y,w,h,r,fill,stroke,lw=1.5){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.setLineDash([]);g.stroke();}}
function handle(g,x,y,r=9){g.fillStyle=C.accent;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle=C.panel;g.lineWidth=2;g.stroke();}
/* 拖曳：handles() 回傳 [{x,y,r?,hit?(x,y),move(x,y),start?,end?,free?}]；綁在畫布本身（手機上才抓得到） */
function dragger(cv,handles,after){let cur=null;const pos=ev=>{const r=cv.getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top];};
  const pick=(x,y,touch)=>{let best=null,bd=1e9;for(const h of handles()){const d=h.hit?h.hit(x,y):Math.hypot(x-h.x,y-h.y);if(d<(h.r||(touch?30:22))&&d<bd){bd=d;best=h;}}return best;};
  cv.addEventListener('pointerdown',ev=>{const[x,y]=pos(ev);const h=pick(x,y,ev.pointerType!=='mouse');if(!h)return;cur={h,dx:h.free?0:h.x-x,dy:h.free?0:h.y-y};h.start&&h.start(x,y);
    try{cv.setPointerCapture(ev.pointerId);}catch(_){}ev.preventDefault();after();});
  cv.addEventListener('pointermove',ev=>{const[x,y]=pos(ev);if(!cur){cv.style.cursor=pick(x,y)?'grab':'';return;}cur.h.move(x+cur.dx,y+cur.dy);after();ev.preventDefault();});
  const up=()=>{if(!cur)return;if(cur.h.end)cur.h.end();cur=null;after();};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('touchstart',ev=>{const t=ev.touches[0];if(!t)return;const r=cv.getBoundingClientRect();if(pick(t.clientX-r.left,t.clientY-r.top,true))ev.preventDefault();},{passive:false});}
const nf=(x,d=1)=>{const r=(Math.round(x*Math.pow(10,d))/Math.pow(10,d));return (Object.is(r,-0)?0:r).toFixed(d);};
/* 科學記號：sci(6.63e-34) → "6.63×10⁻³⁴" */
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const sci=(x,d=2)=>{if(!isFinite(x)||x===0)return '0';const[m,e]=x.toExponential(d).split('e');return m+'×10'+String(+e).split('').map(c=>SUP[c]).join('');};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const KIT={$,clamp,TAU,D2R,DPR,C,readColors,fit,segSet,segOn,text,line,head,arrow,ball,rrect,handle,dragger,nf,sci,rnd,pick,FONT};
/* 實驗台框架 */
KIT.benches=function(list,extraColors){(extraColors||[]).forEach(k=>CKEYS.includes(k)||CKEYS.push(k));readColors();
  const DRAW={},TICK={},UI={};let bench=list[0],raf=0,lastT=0;
  function kick(){if(!raf)raf=requestAnimationFrame(loop);}
  function loop(now){raf=0;const dt=lastT?Math.min(.05,(now-lastT)/1000):0;lastT=now;
    let more=false;try{more=TICK[bench]?TICK[bench](dt):false;DRAW[bench]&&DRAW[bench]();}catch(e){console.error(e);more=false;}
    if(more&&!raf)raf=requestAnimationFrame(loop);else if(!more)lastT=0;}
  function set(b,noHash){if(!list.includes(b))b=list[0];bench=b;segSet($('benchSeg'),b);
    list.forEach(k=>$('b-'+k).hidden=k!==b);if(!noHash)history.replaceState(null,'','#'+b);UI[b]&&UI[b]();kick();}
  segOn($('benchSeg'),v=>set(v));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{readColors();UI[bench]&&UI[bench]();kick();});
  new MutationObserver(()=>{readColors();UI[bench]&&UI[bench]();kick();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  addEventListener('resize',kick);
  const api={DRAW,TICK,UI,kick,set,get cur(){return bench;},
    start(){const h0=decodeURIComponent(location.hash.slice(1));set(list.includes(h0)?h0:list[0],true);}};
  /* 拉桿：<input type=range id=X> ＋ <output id=Xo> */
  KIT.slider=function(id,fn,fmt){const el=$(id),o=$(id+'o');const up=()=>{if(o)o.textContent=fmt?fmt(+el.value):el.value;};
    el.addEventListener('input',()=>{fn(+el.value);up();kick();});up();return v=>{el.value=v;up();};};
  KIT.tog=function(id,fn){const el=$(id);el.addEventListener('change',()=>{fn(el.checked);kick();});return el;};
  return api;};
/* 分子運動：停住／慢／正常。整頁共用，選過的會記住（下次開還是一樣）。
   KIT.motion(['a','b'],kick) 在這些實驗台的第一條工具列加上切換；畫的時候把 dt 乘上 KIT.mol.k（0、.35、1）。
   slow:false＝只有「停住／動」（KIT.mol.on 為 0 或 1）。 */
/* 記住的設定只用在「看得到這個切換」的頁面：沒有切換的頁面一律會動，不然在別頁按過停住，那一頁就整個凍住又解不開（12/27 三種光譜） */
KIT.mol={k:.35,on:1};
KIT.motion=function(ids,kick,{slow=true,label='分子',at=null}={}){const sync=()=>document.querySelectorAll('.molseg').forEach(s=>s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(s.dataset.slow==='1'?+b.dataset.v===KIT.mol.k:(+b.dataset.v>0)===(KIT.mol.k>0)))));
  ids.forEach(id=>{const t=at?document.querySelector(at):document.querySelector('#b-'+id+' .toolbar');if(!t)return;if(!KIT.mol.ui){KIT.mol.ui=1;try{const v=localStorage.getItem('sci-mol');if(['0','.35','1'].includes(v)){KIT.mol.k=+v;KIT.mol.on=+v>0?1:0;}}catch(e){}}const w=document.createElement('span');w.className='molw';w.style.cssText='display:inline-flex;align-items:center;gap:8px';w.innerHTML='<span class="tlabel">'+label+'</span><span class="seg molseg" role="group" data-slow="'+(slow?1:0)+'">'+(slow?[['0','⏸ 停住'],['.35','慢'],['1','正常']]:[['0','⏸ 停住'],['1','動']]).map(q=>'<button type="button" data-v="'+q[0]+'">'+q[1]+'</button>').join('')+'</span>';t.appendChild(w);segOn(w.lastChild,v=>{KIT.mol.k=!slow&&+v>0&&KIT.mol.k>0?KIT.mol.k:+v;KIT.mol.on=KIT.mol.k>0?1:0;try{localStorage.setItem('sci-mol',v==='1'?'1':v);}catch(e){}sync();kick();});});sync();};
/* 平面圖的放大與拖曳（全站共用）。Z＝{k,x,y}（或左右兩半的陣列），畫的時候：畫面座標 ＝ 原本座標×k ＋ (x,y)。
   最小就是滿版、拖不出邊界。全螢幕：滾輪直接縮放；平常頁面：滾輪捲動頁面，Ctrl＋滾輪才縮放。home 左邊自動加 －、＋。
   範圍：cv._zr()＝[左,上,右,下]；沒有就用整張畫布扣掉下面的文字條 cv._zb；左右兩半看 cv._split()。 */
KIT.hmax=(m,n)=>n||document.fullscreenElement?m:Math.min(m,Math.max(400,innerHeight-28));
KIT.pan=(cv,ZZ,home,kick,o={})=>{cv.__wh=true;const A=Array.isArray(ZZ)?ZZ:[ZZ],P=new Map(),mx=o.max||12;let sd=0,tip=0,tT=0,sz=null,bo,bi;
  const reg=j=>{if(cv._zr)return cv._zr(j);const W=cv.clientWidth,H=cv.clientHeight,t=document.querySelector('.txtTog'),B=H-(!t||t.checked?cv._zb||0:0);if(A.length<2)return[0,0,W,B];const m=cv._split?cv._split():[W/2,0];return m[1]?j?[0,m[1],W,B]:[0,0,W,m[1]]:j?[m[0],0,W,B]:[0,0,m[0],B];};
  const fix=()=>{if(!cv.clientWidth)return;A.forEach((z,j)=>{const[L,T,R,B]=reg(j);z.k=clamp(z.k,1,mx);z.x=clamp(z.x,R-R*z.k,L-L*z.k);z.y=clamp(z.y,B-B*z.k,T-T*z.k);});const one=A.every(z=>z.k<=1.001);if(bo){bo.disabled=home.disabled=one;bi.disabled=A.every(z=>z.k>=mx-.01);}};
  const zoom=(z,f,x,y)=>{const k=clamp(z.k*f,1,mx),q=k/z.k;z.x=x-(x-z.x)*q;z.y=y-(y-z.y)*q;z.k=k;fix();kick();};
  const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];},side=p=>{if(A.length<2)return 0;const m=cv._split?cv._split():[cv.clientWidth/2,0];return m[1]?+(p[1]>m[1]):+(p[0]>m[0]);};
  cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{if(e.button)return;const p=xy(e);if(!P.size)sd=side(p);P.set(e.pointerId,p);try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener('pointermove',e=>{const l=P.get(e.pointerId),p=xy(e);if(!l){if(!o.cursor)cv.style.cursor=A[side(p)].k>1.001?'grab':'';return;}const z=A[sd];
    if(P.size===1){P.set(e.pointerId,p);if(z.k<=1.001)return;z.x+=p[0]-l[0];z.y+=p[1]-l[1];fix();kick();return;}
    const md=()=>{const[a,b]=[...P.values()];return[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];},m0=md();P.set(e.pointerId,p);const m1=md();z.x+=m1[0]-m0[0];z.y+=m1[1]-m0[1];zoom(z,m0[2]>4?m1[2]/m0[2]:1,m1[0],m1[1]);});
  const up=e=>P.delete(e.pointerId);cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  const say=()=>{if(tip>=2)return;const h=cv.parentElement;let t=h.querySelector(':scope>.zTip');if(!t){if(getComputedStyle(h).position==='static')h.style.position='relative';t=document.createElement('div');t.className='zTip';t.textContent='按住 Ctrl 再滾，可以放大縮小';t.style.cssText='position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:.45em 1em;border-radius:99px;background:rgba(8,24,46,.92);color:#ffe7a8;font-weight:700;font-size:.95rem;pointer-events:none;z-index:4';h.appendChild(t);}t.hidden=false;clearTimeout(tT);tT=setTimeout(()=>{t.hidden=true;tip++;},1500);};
  cv.addEventListener('wheel',e=>{if(!document.fullscreenElement&&!e.ctrlKey&&!e.metaKey){say();return;}e.preventDefault();const p=xy(e);zoom(A[side(p)],Math.exp(-KIT.wheel(e)*.0016),p[0],p[1]);},{passive:false});
  const rs=()=>{A.forEach(z=>{z.k=1;z.x=z.y=0;});fix();kick();};
  if(home){const sp=document.createElement('span');sp.style.cssText='display:inline-flex;gap:8px;white-space:nowrap';home.before(sp);sp.append(home);const mk=(t,n)=>{const b=document.createElement('button');b.type='button';b.className='btn zbtn';b.textContent=t;b.setAttribute('aria-label',n);home.before(b);return b;},st=f=>()=>A.forEach((z,j)=>{const[L,T,R,B]=reg(j);zoom(z,f,(L+R)/2,(T+B)/2);});bo=mk('－','縮小');bi=mk('＋','放大');bo.onclick=st(1/1.3);bi.onclick=st(1.3);home.onclick=rs;}
  cv.addEventListener('dblclick',rs);
  /* 畫面大小變了（全螢幕、轉向）就回到滿版 */new ResizeObserver(()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;if(sz&&(Math.abs(sz[0]-w)>2||Math.abs(sz[1]-h)>2))rs();sz=[w,h];fix();}).observe(cv);
  document.addEventListener('click',()=>setTimeout(fix,60));ZZ.reset=rs;ZZ.fix=fix;return ZZ;};
/* 滾輪一格最多算 100：有些滑鼠一格送出好幾百 */
KIT.wheel=e=>clamp(e.deltaMode===1?e.deltaY*33:e.deltaMode===2?e.deltaY*300:e.deltaY,-100,100);
window.KIT=KIT;
})();
