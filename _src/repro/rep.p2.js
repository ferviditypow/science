/* ============ 3 兩種分裂比一比、判斷 ============ */
const S3={m:'cmp',T:0,to:0,auto:false,w:0,sp:1,q:null,ans:null,n:0,okN:0};let st3=null,EM=null,EE=null,ok3=false;
const K3=[0,1,2,3,5,7],N3=['一開始','複製一次','排到中央','分開','分成兩個細胞','減數分裂再分一次'];
const SAY3=['＠是體細胞，＃是生殖細胞。一開始兩個細胞的染色體一樣，都是兩兩成對。','兩種分裂都<b>只複製一次</b>。','細胞分裂：一條一條排在中央。減數分裂：<b>成對的靠在一起</b>再排。','細胞分裂分開的是<b>複製的染色體</b>；減數分裂先分開的是<b>成對的染色體</b>。','細胞分裂到這裡結束，兩個子細胞和母細胞一樣。減數分裂還要再分一次。','減數分裂第二次才把複製的染色體分開，得到四個細胞，染色體只剩一半。'];
const ROW=[['發生在','體細胞','睪丸、卵巢的生殖細胞',0],['染色體複製','1 次','1 次',1],['排在中央時','一條一條排','成對的靠在一起',2],['先分開的是','複製的染色體','成對的染色體',3],['分裂次數','1 次','2 次',5],['子細胞','2 個','4 個',5],['子細胞的染色體','和母細胞一樣','只剩一半、不成對',5],['用來','生長、修補、無性生殖','產生精子和卵',5]];
const QZ=[['mit',2,0,'每一條都單獨排在中央，成對的沒有靠在一起，所以是細胞分裂。'],['mit',3,0,'分開的是複製的染色體，兩邊都還有成對的（一藍一紅），所以是細胞分裂。'],['mit',5,0,'兩個細胞裡的染色體都還成對，和母細胞一樣，是細胞分裂的結果。'],['mei',2,1,'成對的染色體靠在一起，是減數分裂的第一次分裂。'],['mei',3,1,'成對的染色體分開，每一條都還是 X，是減數分裂的第一次分裂。'],['mei',4,1,'每個細胞裡沒有成對的，而且都還是 X：第一次分裂剛結束。'],['mei',6,2,'細胞裡沒有成對的染色體，分開的是複製的染色體，是第二次分裂。'],['mei',7,2,'四個細胞、染色體只剩一半，是第二次分裂結束。']];
const si3=()=>{let i=0;K3.forEach((k,j)=>{if(S3.T>=k-1e-3)i=j;});return i;},go3=i=>{S3.to=K3[clamp(i,0,K3.length-1)];kick();cUI();};
const newQ=()=>{let q;do{q=QZ[Math.floor(Math.random()*QZ.length)];}while(S3.q&&q===S3.q.q);S3.q={q,alt:Math.random()<.5?1:0};S3.ans=null;if(EE)EE.alt=S3.q.alt;if(st3)cam3(false);kick();cUI();};
function cUI(){segSet($('cM'),S3.m);$('c1').hidden=S3.m!=='cmp';$('c2').hidden=S3.m!=='quiz';$('c3').hidden=S3.m!=='cmp';segSet($('cV'),String(S3.sp));const i=si3(),end=S3.to>=7;$('cNx').textContent=end?'⟲ 從頭再看':'下一步：'+N3[Math.min(5,K3.indexOf(S3.to)+1)];$('cBk').disabled=S3.to<=0;$('cGo').textContent=S3.auto?'❚❚ 暫停':'▶ 連續播放';segSet($('cAn'),S3.ans==null?'x':String(S3.ans));
  $('cSay').innerHTML=S3.m==='cmp'?SAY3[i].replace('＠',st3&&st3.A&&st3.A.nar?'上面':'左邊').replace('＃',st3&&st3.A&&st3.A.nar?'下面':'右邊'):S3.ans==null?'這個細胞正在進行哪一種分裂？先看<b>成對的染色體有沒有在一起</b>，再看分開的是哪一種。':(S3.ans===S3.q.q[2]?'<b>答對了。</b>':'<b>再看一次。</b>')+S3.q.q[3];}
segOn($('cM'),v=>{S3.m=v;S3.auto=false;if(v==='quiz'&&!S3.q)newQ();if(v==='cmp'&&EE)EE.alt=0;cam3(true);cUI();kick();});segOn($('cV'),v=>{S3.sp=+v;cUI();});
$('cNx').onclick=()=>{S3.auto=false;if(S3.to>=7){S3.T=0;S3.to=0;}else go3(K3.indexOf(S3.to)+1);kick();cUI();};$('cBk').onclick=()=>{S3.auto=false;go3(K3.indexOf(S3.to)-1);};$('cGo').onclick=()=>{S3.auto=!S3.auto;if(S3.auto){if(S3.T>=7){S3.T=0;S3.to=0;}S3.w=.2;}kick();cUI();};$('cRe').onclick=()=>{S3.auto=false;S3.T=0;S3.to=0;kick();cUI();};
$('cNew').onclick=newQ;segOn($('cAn'),v=>{if(v==='x')return;S3.ans=+v;S3.n++;if(S3.ans===S3.q.q[2])S3.okN++;kick();cUI();});
const XM=-5.4,XE=5.4,BH3=9.6,BHQ=6.2;
/* 左右兩個各自的位置和大小：拖曳移動、兩指或滾輪縮放、滑桿也可以調 */
const SD=[{dx:0,dy:0,k:1},{dx:0,dy:0,k:1}],DR={m:'mv'};
const sdUI=()=>{[['cKL',0],['cKR',1]].forEach(([id,j])=>{$(id).value=SD[j].k;$(id+'o').textContent='×'+SD[j].k.toFixed(2);});segSet($('cDr'),DR.m);},sdHome=j=>{for(const o of j==null?SD:[SD[j]]){o.dx=o.dy=0;o.k=1;}sdUI();kick();};
[['cKL',0],['cKR',1]].forEach(([id,j])=>{$(id).oninput=e=>{SD[j].k=+e.target.value;sdUI();kick();};});segOn($('cDr'),v=>{DR.m=v;sdUI();});$('cHome').onclick=()=>sdHome();sdUI();
{const cv=$('cvC'),P=new Map();let side=0,pin=0;const on=()=>S3.m==='cmp'&&DR.m==='mv'&&st3&&ok3,xy=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*st3.A.W/r.width,(e.clientY-r.top)*st3.A.H/r.height];},
    sideOf=e=>{const p=xy(e);if(st3.A.nar){const a=st3.pj(V(SD[0].dx,2.6+SD[0].dy,0))[1],b=st3.pj(V(SD[1].dx,-1.3+SD[1].dy,0))[1];return p[1]<(a+b)/2?0:1;}const a=st3.pj(st3.side(V(XM+SD[0].dx,0,0)))[0],b=st3.pj(st3.side(V(XE+SD[1].dx,0,0)))[0];return p[0]<(a+b)/2?0:1;},
    ppu=()=>{const a=st3.pj(V(0,0,0)),b=st3.pj(V(0,1,0));return Math.hypot(a[0]-b[0],a[1]-b[1])||1;},stop=e=>{e.stopImmediatePropagation();};
  cv.addEventListener('pointerdown',e=>{if(!on())return;stop(e);if(!P.size)side=sideOf(e);P.set(e.pointerId,xy(e));try{cv.setPointerCapture(e.pointerId);}catch(_){}pin=0;},true);
  cv.addEventListener('pointermove',e=>{if(!on()||!P.has(e.pointerId))return;stop(e);const p0=P.get(e.pointerId),p=xy(e),o=SD[side];P.set(e.pointerId,p);
    if(P.size>=2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)o.k=clamp(o.k*d/pin,.4,2.4);pin=d;sdUI();}else{const u=ppu();o.dx+=(p[0]-p0[0])/u;o.dy-=(p[1]-p0[1])/u;}kick();},true);
  const up=e=>{if(!P.has(e.pointerId))return;if(on())stop(e);P.delete(e.pointerId);pin=0;};cv.addEventListener('pointerup',up,true);cv.addEventListener('pointercancel',up,true);
  cv.addEventListener('wheel',e=>{if(!on())return;stop(e);e.preventDefault();const o=SD[sideOf(e)];o.k=clamp(o.k*Math.exp(-KIT.wheel(e)*.0016),.4,2.4);sdUI();kick();},{capture:true,passive:false});
  cv.addEventListener('dblclick',e=>{if(!on())return;stop(e);sdHome(sideOf(e));},true);}
const cam3=now=>{if(!st3)return;const a=st3.A,c=S3.m==='cmp',ph=c?(S3.to>=6.5?1:0):(S3.q&&S3.q.q[0]==='mei'&&S3.q.q[1]>=7?1:0);setF(a);const f=fs();S3.ph=ph;S3.asp=a.W/a.H;S3.cm=S3.m;
  if(a.nar){st3.o.nar=TXT.on||!c?2.1:1.35;st3.go(c?nC(st3,[-.02,.1,1],0,-3.4,4.1,5.4,.11,TXT.on?.47:.9,[0,0]):nC(st3,[-.02,.1,1],0,-3.6,3.6,9.4,.11,.5,[0,0]),now);}
  else if(c)st3.go(frame(st3,[-.02,.1,1],-9.9,9.9,ph?-3.45:-2.5,ph?3.45:2.5,f*7.6/a.H,1-((TXT.on?f*BH3:0)+f*1.3)/a.H,[0,0]),now);
  else st3.go(frame(st3,[-.02,.1,1],-4.5,4.5,ph?-3.45:-2.5,ph?3.45:2.5,f*5.4/a.H,1-(f*BHQ+f*1.3)/a.H,[0,0]),now);
  if(!now&&st3.tw)st3.tw.q=st3.tw.q0.clone();};TXT.cb.push(()=>{if(st3)cam3(false);});
async function init3(){if(st3)return;busyOn();st3=new Stage($('cvC'),$('hudC'),kick,{ratio:.52,max:880,nar:2.1});st3.size();cam3(true);kick();await 0;EM=new Div(st3.root,'mit');EE=new Div(st3.root,'mei');ok3=true;cam3(true);cUI();kick();ready();{const cv=$('cvC'),r0=cv._rotReset;cv._rotReset=()=>{sdHome();r0&&r0();};}}
UI.cmp=()=>{init3();cUI();};
TICK.cmp=dt=>{if(!ok3)return false;st3.tick(dt);EM.T=EE.T=(EM.T||0)+Math.min(.05,dt);if(S3.m!=='cmp')return true;if((S3.to>=6.5?1:0)!==S3.ph)cam3(false);const d=S3.to-S3.T;if(Math.abs(d)>1e-3){const v=Math.min(.05,dt)/1.5*S3.sp*(d<0?2.2:1);S3.T+=Math.sign(d)*Math.min(Math.abs(d),v);if(Math.abs(S3.to-S3.T)<=1e-3){S3.T=S3.to;S3.w=1.1;}const i=si3();if(i!==S3.li){S3.li=i;cUI();}return true;}
  if(S3.auto){S3.w-=dt;if(S3.w<=0){if(S3.to>=7){S3.auto=false;cUI();}else go3(K3.indexOf(S3.to)+1);}}return true;};
DRAW.cmp=()=>{if(!st3)return;if(!ok3)return wait(st3);if(!st3.size())return;if(Math.abs(st3.A.W/st3.A.H-S3.asp)>.01)cam3(true);const c=S3.m==='cmp',nar0=st3.A.nar;
  if(c){EM.g.visible=EE.g.visible=true;if(nar0){EM.g.scale.setScalar(.6*SD[0].k);EE.g.scale.setScalar(.6*SD[1].k);EM.g.position.set(SD[0].dx,2.6+SD[0].dy,0);EE.g.position.set(SD[1].dx,-1.3+SD[1].dy,0);}else{/* 左右並排，各自在原地轉；位置、大小各自調 */EM.g.scale.setScalar(SD[0].k);EE.g.scale.setScalar(SD[1].k);EM.g.position.copy(st3.side(V(XM+SD[0].dx,SD[0].dy,0)));EE.g.position.copy(st3.side(V(XE+SD[1].dx,SD[1].dy,0)));}EM.set(Math.min(S3.T,5),false);EE.set(S3.T,false);}
  else{const q=S3.q.q,mit=q[0]==='mit';EM.g.visible=mit;EE.g.visible=!mit;const E_=mit?EM:EE;E_.g.scale.setScalar(1);E_.g.position.set(0,0,0);E_.set(q[1],false);}
  const g=st3.draw();if(!g)return;const a=st3.A;setF(a);const f=fs(),nar=a.nar,q=(x,y,z=0)=>st3.pj(V(x,y,z));
  if(!c){title(g,'判斷','這是哪一種分裂？',{nar});const O=['細胞分裂','減數分裂：第一次分裂','減數分裂：第二次分裂'];
    if(nar){const X0=f*.6,W=a.W-f*1.2,y=a.H*.56,hh=f*10.5;card(g,X0,y,W,hh);tx(g,'看圖判斷',X0+f*1.2,y+f*1.7,{size:1.1,col:SUB});O.forEach((s,j)=>{const yy=y+f*4+j*f*2.1,pick=S3.ans===j,right=S3.ans!=null&&j===S3.q.q[2];tx(g,(right?'✔ ':pick?'✘ ':'・')+s,X0+f*1.4,yy,{size:1.1,w:right||pick?800:600,col:right?GOOD:pick?BAD:INK});});tx(g,'答對 '+S3.okN+'／'+S3.n+' 題',X0+W-f*1.2,y+f*1.7,{size:1.05,align:'right',col:GOLD,w:700});return;}
    const hb=f*BHQ,by=a.H-hb,bx=f*.9,bw=Math.min(a.W-f*.9,dockL(st3.cv,a,hb)-f*.6)-bx;card(g,bx,by,bw,hb-f*.8);const yy=by+(hb-f*.8)/2;tx(g,S3.ans==null?'用上面的按鈕回答':'',bx+f*1.6,yy,{size:1.1,col:SUB});O.forEach((s,j)=>{const pick=S3.ans===j,right=S3.ans!=null&&j===S3.q.q[2];tx(g,(right?'✔ ':pick?'✘ ':'')+s,bx+bw*(.32+j*.2),yy,{size:1.35,align:'center',w:right||pick?800:600,col:right?GOOD:pick?BAD:INK});});tx(g,'答對 '+S3.okN+'／'+S3.n+' 題',bx+bw-f*1.6,yy,{size:1.15,align:'right',col:GOLD,w:700});return;}
  const i=si3();title(g,'兩種分裂比一比',N3[i],{nar});
  if(nar){for(const[yy,s,t]of[[2.6,'細胞分裂','體細胞'],[-1.3,'減數分裂','生殖細胞']]){const p=q(0,yy+(yy>0?1.62:2.15));tx(g,s+'（'+t+'）',p[0],p[1],{size:1.05,align:'center',w:800,col:'#bfe3ff'});}
    if(!TXT.on)return;const X0=f*.6,W=a.W-f*1.2,y=a.H*.5,rh=f*2.3,c0=X0+f*1,c1=X0+W*.3,c2=X0+W*.63,hh=rh*(ROW.length+1)+f*1;card(g,X0,y,W,hh);tx(g,'細胞分裂',c1,y+f*.5+rh*.5,{size:1,w:800,col:'#bfe3ff'});tx(g,'減數分裂',c2,y+f*.5+rh*.5,{size:1,w:800,col:'#ffd9a0'});
    ROW.forEach(([n,a_,b_,k],j)=>{const yy=y+f*.5+rh*(j+1.5),on=S3.T>=k-1e-3,dif=a_!==b_;g.strokeStyle='rgba(150,200,255,.14)';g.lineWidth=1;g.beginPath();g.moveTo(X0+f*.8,yy-rh/2);g.lineTo(X0+W-f*.8,yy-rh/2);g.stroke();tx(g,n,c0,yy,{size:.86,col:SUB});tx(g,on?a_:'？',c1,yy,{size:.88,w:700,col:on?INK:'rgba(180,202,230,.4)'});tx(g,on?b_:'？',c2,yy,{size:.88,w:700,col:on?(dif?'#ffe7a8':INK):'rgba(180,202,230,.4)'});});return;}
  /* 左右各一個：上面寫名稱 */for(const[x,s,t,cl]of[[XM,'細胞分裂','體細胞','#bfe3ff'],[XE,'減數分裂','生殖細胞','#ffd9a0']]){const p=[q(x,0)[0],f*6.6];const w=tx(g,s,p[0],p[1],{size:1.5,align:'center',w:800,col:cl});tx(g,'（'+t+'）',p[0]+w/2+f*.3,p[1]+f*.1,{size:1.05,col:SUB});}
  /* 中間一條淡淡的分隔線 */{const x=q(0,0)[0],y1=a.H-(TXT.on?f*BH3:0)-f*1.2;g.save();g.strokeStyle='rgba(150,200,255,.2)';g.lineWidth=1.2;g.setLineDash([f*.5,f*.5]);g.beginPath();g.moveTo(x,f*5.6);g.lineTo(x,y1);g.stroke();g.restore();}
  if(!TXT.on)return;
  /* 最下面：比較表（橫的），一欄一欄出現 */const hb=f*BH3,by=a.H-hb,bx=f*.9,bw=Math.min(a.W-f*.9,dockL(st3.cv,a,hb)-f*.6)-bx,rh=(hb-f*1.6)/3,c0=bx+f*1.2,w0=f*7.2,cw=(bw-w0-f*1.6)/ROW.length;card(g,bx,by,bw,hb-f*.8);
  tx(g,'細胞分裂',c0,by+f*.4+rh*1.5,{size:1.18,w:800,col:'#bfe3ff'});tx(g,'減數分裂',c0,by+f*.4+rh*2.5,{size:1.18,w:800,col:'#ffd9a0'});
  for(const j of[1,2]){g.strokeStyle='rgba(150,200,255,.16)';g.lineWidth=1;g.beginPath();g.moveTo(bx+f*.8,by+f*.4+rh*j);g.lineTo(bx+bw-f*.8,by+f*.4+rh*j);g.stroke();}
  ROW.forEach(([n,a_,b_,k],j)=>{const cx=c0+w0+cw*(j+.5),on=S3.T>=k-1e-3,dif=a_!==b_,fit=(s,z)=>{g.font='700 '+z*f+'px '+FONT;const w=g.measureText(s).width;return w>cw-f*.6?z*(cw-f*.6)/w:z;};tx(g,n,cx,by+f*.4+rh*.5,{size:fit(n,1.02),align:'center',col:SUB});tx(g,on?a_:'？',cx,by+f*.4+rh*1.5,{size:on?fit(a_,1.12):1.12,align:'center',w:700,col:on?INK:'rgba(180,202,230,.4)'});tx(g,on?b_:'？',cx,by+f*.4+rh*2.5,{size:on?fit(b_,1.12):1.12,align:'center',w:700,col:on?(dif?'#ffe7a8':INK):'rgba(180,202,230,.4)'});});};
