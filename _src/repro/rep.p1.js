import * as A from '../shared/anatomy.js';
import * as U from '../shared/studio.js';
const {THREE,V,lerp,clamp,ease,Stage,spark}=A,{INK,SUB,GOLD,GOOD,BAD,fs,setF,tx,loading,std,msh,lathe,reG,glassM,card,title,busyOn,ready,plot,arr}=U,{$,segOn,segSet,FONT}=KIT,TAU=Math.PI*2,D2R=Math.PI/180;
const B=KIT.benches(['mit2','mit','mei2','mei','cmp2','cmp'],[]);const {DRAW,TICK,UI,kick}=B;
const wait=st=>{const g=st.draw();if(g){setF(st.A);loading(g,st,'正在準備細胞…');}};
/* 手機直式：物體的世界範圍 → 剛好放進畫面的 f0–f1 高度 */const nC=(st,dir,x,y0,y1,w,f0,f1,pv)=>{const T=Math.tan(st.o.fov*Math.PI/360),asp=1/(st.o.nar||2.1),H=Math.max((y1-y0)/(f1-f0),w*1.05/asp);return[dir,[x,(y0+y1)/2-(.5-(f0+f1)/2)*H,0],H/2/T,asp,pv];};
/* 桌機：把 x0–x1、y0–y1 這塊放進畫面上緣 ft 到 fb 之間（0–1），用掉整個寬度 */const frame=(st,dir,x0,x1,y0,y1,ft,fb,pv)=>{const T=Math.tan(st.o.fov*Math.PI/360),asp=st.A.W/st.A.H,H=Math.max((y1-y0)/(fb-ft),(x1-x0)*1.05/asp);return[dir,[(x0+x1)/2,(y0+y1)/2-(.5-(ft+fb)/2)*H,0],H/2/T,asp,pv||[(x0+x1)/2,0]];};
/* 文字要不要顯示：三個分頁共用，會記住 */const TXT={on:true,cb:[]};try{TXT.on=localStorage.getItem('repro-txt')!=='0';}catch(e){}
const setTxt=v=>{TXT.on=v;try{localStorage.setItem('repro-txt',v?'1':'0');}catch(e){}document.querySelectorAll('.txtTog').forEach(c=>c.checked=v);TXT.cb.forEach(f=>f());kick();};document.querySelectorAll('.txtTog').forEach(c=>{c.checked=TXT.on;c.onchange=e=>setTxt(e.target.checked);});const BH=11.2;
/* 右下角那幾顆浮動按鈕（全螢幕、逐幀、單指操作）會蓋到最下面那條：量出它們的左緣，文字讓開 */const dockL=(cv,a,hb)=>{const r0=cv.getBoundingClientRect(),k=a.W/(r0.width||a.W);let x=a.W;document.querySelectorAll('.fsfix,.touchbtn,.stepbar,.fabtog,.fsMoreBtn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.bottom<r0.bottom-hb/k||r.top>r0.bottom||r.left<r0.left+r0.width*.6)return;x=Math.min(x,(r.left-r0.left)*k);});return x;};
/* ============ 共用：會分裂的細胞 ============ */
const PC=[0x2f6ff2,0xf23d60],PCS=['#6fa6ff','#ff7a90'],PL=[1.18,.8,.56],GN=[['A','a'],['B','b'],['D','d']];
const R0=2.3,C1=2.45,RA=R0*.794,C2=1.95,RB=RA*.794;
/* 單條染色體：著絲點在原點，上臂比下臂長 */
const ctGeo=L=>{const R=.118,up=.6*L,dn=.4*L,P=[],N=44;for(let i=0;i<=N;i++){const y=lerp(-dn,up,i/N);let r=R*(1-.4*Math.exp(-((y/.1)**2)));const e=Math.min(y+dn,up-y);if(e<R)r*=Math.sqrt(Math.max(0,1-(1-e/R)**2));P.push([Math.max(r,1e-4),y]);}return lathe(P,22);};
/* 細胞膜：兩顆黏在一起的球，d 是半距離；d 變大就凹進去、分開 */
const blobG=(Rm,d,dm)=>{const r=Rm*lerp(.8409,.794,ease(clamp(d/dm,0,1))),r4=r**4,F=(s,u)=>r4/((s-d)**2+u)**2+r4/((s+d)**2+u)**2,U=s=>{if(F(s,0)<1)return-1;let lo=0,hi=4*Rm*Rm;for(let i=0;i<26;i++){const m=(lo+hi)/2;F(s,m)>1?lo=m:hi=m;}return lo;};let lo=d,hi=d+2.2*Rm;for(let i=0;i<30;i++){const m=(lo+hi)/2;F(m,0)>1?lo=m:hi=m;}/* 快分開時慢慢變回正圓，不留尖角 */const w=ease(clamp((d/dm-.78)/.22,0,1)),lim=lerp(lo,d+r,w),P=[],N=88;for(let i=0;i<=N;i++){const s=-lim*Math.cos(Math.PI*i/N),v=U(s),m=v>0?Math.sqrt(v):0,c=Math.sqrt(Math.max(0,r*r-(Math.abs(s)-d)**2));P.push([Math.max(1e-4,lerp(m,c,w)),s]);}P[0][0]=1e-4;P[N][0]=1e-4;return lathe(P,60);};
/* 細胞核裡每條染色體的位置：彼此錯開，複製成 X 以後也不重疊 */const SLOT2=[[-.7,.5,.2,18],[.76,.45,-.2,-18],[-.62,-.85,-.15,-30],[.62,-.85,.2,30]],SLOT3=[[-1.13,.43,.2,7],[1.11,.44,-.2,-2],[-.94,-.86,-.15,-25],[.94,-.9,.2,20],[.03,.65,.3,-5],[.04,-.86,-.3,-81]];
/* 把幾條染色體排成一直排：回傳縮短比例和每條著絲點的高度 */const stack=(Ls,gap,maxH)=>{const sum=Ls.reduce((a,b)=>a+b,0),cs=Math.min(1,(maxH-gap*(Ls.length-1))/sum),y=[];let top=(sum*cs+gap*(Ls.length-1))/2;for(const L of Ls){y.push(top-.6*L*cs);top-=L*cs+gap;}return{cs,y};};
const KN={mit:6,mei:8};
class Div{
  constructor(root,kind){this.kind=kind;this.g=new THREE.Group();root.add(this.g);this.alt=0;this.np=0;this.ld=[-1,-1,-1];
    const mm=()=>glassM({rim:0xdcf4ff,body:0x4f9fd0,a0:.07,a1:.9,pw:2.3});
    this.blob=[0,1,2].map(i=>{const m=msh(new THREE.BufferGeometry(),mm());m.renderOrder=20;this.g.add(m);return m;});this.blob[0].rotation.z=-Math.PI/2;
    const ng=new THREE.SphereGeometry(1,48,32);this.nuc=[0,1,2,3,4].map(()=>{const m=msh(ng,glassM({rim:0xffe6bd,body:0xb07c3c,a0:.1,a1:.62,pw:1.7}));m.renderOrder=10;this.g.add(m);return m;});
    const fg=new THREE.CylinderGeometry(1,1,1,8),fm=new THREE.MeshBasicMaterial({color:0xfff0a8,transparent:true,opacity:.5,depthWrite:false});this.fm=fm;this.fib=[];for(let i=0;i<12;i++){const m=msh(fg,fm);m.renderOrder=5;this.g.add(m);this.fib.push(m);}
    /* 細胞質裡的小顆粒，跟著細胞分到兩邊 */this.sp=[];const sgm=new THREE.SphereGeometry(1,12,8),sm_=[0xffb46a,0x9fe0b0,0xffd98a].map(c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.45,emissive:c,emissiveIntensity:.45,transparent:true,opacity:.62,depthWrite:false}));for(let i=0;i<34;i++){const a=Math.random()*TAU,b=Math.acos(2*Math.random()-1),rr=lerp(1.82,2.05,Math.random()),o=V(rr*Math.sin(b)*Math.cos(a),rr*Math.cos(b),rr*Math.sin(b)*Math.sin(a)*.8),m=msh(sgm,sm_[i%3]);m.scale.setScalar(lerp(.05,.1,Math.random()));m.renderOrder=6;this.g.add(m);this.sp.push({m,o,ph:Math.random()*TAU});}
    this.pole=[0,1,2,3].map(()=>{const s=spark(0xfff2b0,.9,false);this.g.add(s);return s;});this.ch=[];this.build(2);}
  build(np){if(np===this.np)return;this.np=np;this.ch.forEach(c=>{this.g.remove(c.m);c.m.geometry.dispose();});this.ch=[];
    for(let p=0;p<np;p++)for(let o=0;o<2;o++)for(let c=0;c<2;c++){const L=PL[p],m=msh(ctGeo(L),new THREE.MeshPhysicalMaterial({color:PC[o],roughness:.34,clearcoat:.75,clearcoatRoughness:.25,emissive:PC[o],emissiveIntensity:.1}));
      const bd=msh(new THREE.CylinderGeometry(.134,.134,.1,24),new THREE.MeshPhysicalMaterial({color:o?0xf3f6fb:0xffd24a,roughness:.3,emissive:o?0x8a93a0:0xa87800,emissiveIntensity:.4}),0,.34*L,0);bd.visible=false;m.add(bd);
      if(!c){const ce=msh(new THREE.SphereGeometry(.1,20,14),std({color:o?0x9c2740:0x24458f,roughness:.4}));m.add(ce);}this.g.add(m);this.ch.push({p,o,c,m,bd,L,i:p*2+o});}}
  /* 第 k 個關鍵畫面時，這條染色體在哪裡：[x,y,z,傾斜角,粗細] */
  pose(h,k){const {p,o,c,i}=h,np=this.np,nc=np*2,s=(np>2?SLOT3:SLOT2)[i],sg=c?-1:1,X=16;
    if(k<=1)return[s[0],s[1],s[2],s[3]+(k?sg*X:0),c&&!k?0:1,1];
    if(this.kind==='mit'){/* 排成一直排：分裂時染色體會變短變粗，彼此不重疊 */const S_=stack(Array.from({length:nc},(_,j)=>PL[j>>1]),.15,3.95),y=S_.y[i],cs=S_.cs,z=(i%2?-.2:.2);
      if(k===2)return[0,y,z,sg*X,1,cs];if(k===3)return[-sg*1.25,y,z,sg*26,1,cs];if(k===4)return[-sg*1.98,y*.8,z,sg*30,1,cs];
      /* 子細胞比較小：位置和長度一起縮，排法和母細胞一樣、不重疊 */return[-sg*C1+s[0]*.8,s[1]*.8,s[2]*.8,s[3],1,.8];}
    const sd=(o?1:-1)*(this.alt&&p%2?-1:1),Ls=PL.slice(0,np),A_=stack(Ls,.22,3.7),B_=stack(Ls,.2,3.05),hh=(np-1)/2-p;
    if(k===2)return[sd*.36,A_.y[p],0,sg*X,1,A_.cs];if(k===3)return[sd*1.3,A_.y[p]*.94,0,sg*X,1,A_.cs];if(k===4)return[sd*C1,B_.y[p],0,sg*X,1,B_.cs];
    /* 橫著排成一排，也不重疊 */const H_=stack(Ls,.26,2.95),x5=sd*C1-H_.y[p];if(k===5)return[x5,0,0,90+sg*X,1,H_.cs];if(k===6)return[x5,sg*1.12,0,90+sg*28,1,H_.cs];
    return[sd*C1+hh*-(np>2?.6:.84)+(np>1?.06:0),sg*C2+(np>1?.08:0),p%2?-.15:.15,(np>1?(hh>0?16:hh<0?-16:0):20)*sg,1,1];}
  /* 每個關鍵畫面的細胞形狀 */
  cell(k){const m=this.kind==='mit';return m?{d:[0,0,0,.62,1.5,C1][k],n0:[1,1,0,0,0,0][k],nd:[0,0,0,0,0,1][k],sp:[0,0,1,1,0,0][k],px:[1.6,1.6,1.95,2.25,2.6,2.6][k]}
    :{d:[0,0,0,.62,C1,C1,C1,C1][k],d2:[0,0,0,0,0,0,.72,C2][k],n0:[1,1,0,0,0,0,0,0][k],nd:[0,0,0,0,0,0,0,1][k],sp:[0,0,1,1,0,0,0,0][k],px:[1.6,1.6,1.95,2.25,2.6,2.6,2.6,2.6][k],sp2:[0,0,0,0,0,1,1,0][k],py:[1.3,1.3,1.3,1.3,1.3,1.45,1.75,2][k]};}
  set(t,gene){const n=KN[this.kind]-1;t=clamp(t,0,n);const k=Math.min(n-1,Math.floor(t)),u=ease(t-k),a=this.cell(k),b=this.cell(k+1),L=q=>lerp(a[q],b[q],u),mit=this.kind==='mit';this.t=t;this.d2=mit?0:L('d2');
    for(const h of this.ch){const A_=this.pose(h,k),B_=this.pose(h,k+1),m=h.m;m.position.set(lerp(A_[0],B_[0],u),lerp(A_[1],B_[1],u),lerp(A_[2],B_[2],u));m.rotation.z=lerp(A_[3],B_[3],u)*D2R;const v=lerp(A_[4],B_[4],u),ls=lerp(A_[5],B_[5],u),th=Math.max(.02,v)*Math.min(1.28,1/Math.sqrt(ls));m.visible=v>.02;m.scale.set(th,ls,th);h.bd.visible=!!gene;}
    /* 細胞膜 */const d=L('d'),two=!mit&&t>=4;const sh=(i,Rm,dd,dm)=>{const key=Math.round(dd*400);if(this.ld[i]!==key){this.ld[i]=key;reG(this.blob[i],blobG(Rm,dd,dm));}};
    this.blob[0].visible=!two;if(!two)sh(0,R0,d,C1);for(const i of[1,2]){this.blob[i].visible=two;if(two){sh(i,RA,L('d2'),C2);this.blob[i].position.x=(i===1?-1:1)*C1;}}
    /* 小顆粒 */{const d2=mit?0:L('d2'),rs=(two?lerp(RA,RB,ease(clamp(d2/C2,0,1))):lerp(R0,RA,ease(clamp(d/C1,0,1))))/R0,T=this.T||0;for(const q of this.sp){const o=q.o;q.m.position.set((o.x<0?-1:1)*d+o.x*rs+Math.sin(T*.5+q.ph)*.05,(o.y<0?-1:1)*d2+o.y*rs+Math.cos(T*.43+q.ph)*.05,o.z*rs);}}
    /* 細胞核 */const n0=L('n0'),nd=L('nd');this.nuc[0].visible=n0>.02;this.nuc[0].scale.setScalar((this.np>2?1.9:1.72)*Math.max(.02,n0));
    for(let i=1;i<5;i++){const m=this.nuc[i],on=nd>.02&&(mit?i<3:true);m.visible=on;if(!on)continue;if(mit){m.position.set(i===1?-C1:C1,0,0);m.scale.setScalar((this.np>2?1.52:1.38)*nd);}else{m.position.set(i<3?-C1:C1,i%2?C2:-C2,0);m.scale.setScalar(1.05*nd);}}
    /* 紡錘絲 */const s1=L('sp'),s2=mit?0:L('sp2'),px=L('px'),py=mit?0:L('py');let f=0;const fib=(a_,b_,op)=>{const m=this.fib[f++];if(!m)return;const dv=b_.clone().sub(a_),len=dv.length();m.visible=true;m.position.copy(a_).addScaledVector(dv,.5);m.scale.set(.017,len,.017);m.quaternion.setFromUnitVectors(V(0,1,0),dv.normalize());};
    this.fm.opacity=.5*Math.max(s1,s2);
    if(s1>.02)for(const h of this.ch){const sg=h.c?-1:1,sd=mit?-sg:(h.o?1:-1)*(this.alt&&h.p%2?-1:1);if(!mit&&h.c)continue;fib(V(sd*px,0,0),h.m.position,s1);}
    if(s2>.02)for(const h of this.ch){const sd=(h.o?1:-1)*(this.alt&&h.p%2?-1:1);fib(V(sd*C1,(h.c?-1:1)*py,0),h.m.position,s2);}
    for(;f<this.fib.length;f++)this.fib[f].visible=false;
    this.pole.forEach((s,i)=>{const on=i<2?s1>.02:s2>.02;s.visible=on;if(!on)return;if(i<2&&s1>.02){s.position.set((i?1:-1)*px,0,0);s.material.opacity=s1;}if(s2>.02){s.position.set((i%2?1:-1)*C1,(i<2?1:-1)*py,0);s.material.opacity=s2;}s.scale.setScalar(.75);});
    if(s2>.02)this.pole.forEach((s,i)=>{s.visible=true;s.position.set((i%2?1:-1)*C1,(i<2?1:-1)*py,0);s.material.opacity=s2;});}
  /* 目前有哪些細胞：[中心x, 中心y, 半徑] */
  cells(){const t=this.t,mit=this.kind==='mit';if(mit)return t<4.5?[[0,0,R0]]:[[-C1,0,RA],[C1,0,RA]];if(t<3.5)return[[0,0,R0]];if(t<6.5){/* 第二次分裂時細胞上下拉長：多回傳一個「底部離中心多遠」 */const e=(this.d2||0)+lerp(RA,RB,ease(clamp((this.d2||0)/C2,0,1)));return[[-C1,0,RA,e],[C1,0,RA,e]];}return[[-C1,C2,RB],[C1,C2,RB],[-C1,-C2,RB],[C1,-C2,RB]];}
  /* 配子裡的基因 */
  gam(){const o=[];for(const sd of[-1,1]){let s='';for(let p=0;p<this.np;p++){const oo=(sd*(this.alt&&p%2?-1:1))>0?1:0;s+=GN[p][oo];}o.push(s);}return o;}}
/* ============ 1、2 細胞分裂、減數分裂 ============ */
const STEP={mit:[[0,'母細胞'],[1,'染色體複製'],[2,'排在細胞中央'],[3,'複製的染色體分離'],[4,'細胞從中間凹進去'],[5,'兩個子細胞']],
  mei:[[0,'生殖細胞'],[1,'染色體複製'],[2,'成對的染色體靠在一起'],[3,'第一次分裂：成對的染色體分離'],[4,'變成兩個細胞'],[6,'第二次分裂：複製的染色體分離'],[7,'四個配子']]};
const SAY={mit:['體細胞裡的染色體<b>兩兩成對</b>：藍色來自爸爸、紅色來自媽媽，一樣長的兩條是一對。','分裂之前，每一條染色體都先<b>複製</b>出一模一樣的一條，兩條還連在一起，看起來像 X。','複製好的染色體排到細胞中央。','<b>複製的染色體分開</b>，各往一邊走。成對的染色體沒有分開，所以兩邊拿到的一模一樣。','細胞從中間凹進去，準備分成兩個。','兩個子細胞的染色體和母細胞<b>完全一樣</b>。生長、修補傷口、無性生殖，都靠細胞分裂。'],
  mei:['睪丸、卵巢裡的生殖細胞，一開始和體細胞一樣，染色體兩兩成對。','每一條染色體先複製一次。整個減數分裂<b>只複製這一次</b>。','<b>成對的染色體靠在一起</b>，一對一對排在中央。這是細胞分裂沒有的。','第一次分裂：<b>成對的染色體分開</b>，各往一邊。這是和細胞分裂最大的不同。','變成兩個細胞，每個細胞裡每一對只剩其中一條（還是複製過的 X）。','第二次分裂不再複製：<b>複製的染色體分開</b>，和細胞分裂那一步一樣。','得到四個配子，染色體只有母細胞的<b>一半</b>，而且不成對。精子和卵結合後，又變回成對。']};
/* 染色體數目（照講義：複製後算兩倍） */
const CNT={mit:[1,2,2,2,2,1],mei:[1,2,2,2,1,1,1,.5]};
function mk(kind,pf,cv){const S={np:2,alt:0,t:0,to:0,auto:false,gene:false,sp:1,w:0},steps=STEP[kind],keys=steps.map(s=>s[0]),KM=KN[kind]-1;let st=null,E=null,ok=false;
  const si=()=>{let i=0;keys.forEach((k,j)=>{if(S.t>=k-1e-3)i=j;});return i;},nxK=()=>{const k=keys.find(k=>k>S.to+1e-3);return k==null?KM:k;},pvK=()=>{const k=[...keys].reverse().find(k=>k<S.t-.02);return k==null?0:k;},go=k=>{S.to=k;kick();ui();};
  const ui=()=>{const i=si(),end=S.to>=KM;$(pf+'Nx').textContent=end?'⟲ 從頭再看':'下一步：'+steps[keys.indexOf(nxK())][1];$(pf+'Bk').disabled=S.t<=.02;$(pf+'Go').textContent=S.auto?'❚❚ 暫停':'▶ 連續播放';segSet($(pf+'N'),String(S.np));segSet($(pf+'V'),String(S.sp));$(pf+'G').checked=S.gene;if(kind==='mei')segSet($('eA'),String(S.alt));$(pf+'P').value=S.t;$(pf+'Po').textContent='第 '+(i+1)+' 步';
    $(pf+'Say').innerHTML=SAY[kind][i];};
  $(pf+'Nx').onclick=()=>{S.auto=false;if(S.to>=KM){S.t=0;S.to=0;}else go(nxK());kick();ui();};$(pf+'Bk').onclick=()=>{S.auto=false;go(pvK());};
  $(pf+'Go').onclick=()=>{S.auto=!S.auto;if(S.auto){if(S.to>=KM&&S.t>=KM){S.t=0;S.to=0;}S.w=.2;}kick();ui();};$(pf+'Re').onclick=()=>{S.auto=false;S.t=0;S.to=0;kick();ui();};
  segOn($(pf+'N'),v=>{S.np=+v;S.t=0;S.to=0;S.auto=false;if(E)E.build(S.np);cam(true);kick();ui();});segOn($(pf+'V'),v=>{S.sp=+v;ui();});$(pf+'G').onchange=e=>{S.gene=e.target.checked;kick();ui();};
  if(kind==='mei')segOn($('eA'),v=>{S.alt=+v;if(E)E.alt=S.alt;kick();ui();});
  KIT.slider(pf+'P',v=>{S.auto=false;S.t=v;S.to=v;/* 拖到哪就停在哪 */kick();ui();},()=>'第 '+(si()+1)+' 步');
  const cam=now=>{if(!st)return;const a=st.A,mei=kind==='mei',ph=mei&&S.to>=6.5?1:0;setF(a);const f=fs();S.ph=ph;S.asp=a.W/a.H;S.tx=TXT.on;
    if(a.nar){st.o.nar=TXT.on?2.1:1.25;st.go(nC(st,[-.02,.1,1],0,mei?-3.8:-2.6,mei?3.8:2.6,9,.11,TXT.on?(mei?.5:.4):.88,[0,0]),now);}
    else st.go(frame(st,[-.02,.1,1],-4.5,4.5,ph?-3.45:mei?-2.5:-2.35,ph?3.45:mei?2.5:2.35,f*5.4/a.H,1-((TXT.on?f*BH:0)+f*(TXT.on?2.7:1.4))/a.H,[0,0]),now);
    if(!now&&st.tw)st.tw.q=st.tw.q0.clone();};TXT.cb.push(()=>{if(st)cam(false);});
  async function init(){if(st)return;busyOn();st=new Stage($('cv'+cv),$('hud'+cv),kick,{ratio:.52,max:880,nar:2.1});st.size();cam(true);kick();await 0;E=new Div(st.root,kind);E.alt=S.alt;E.build(S.np);E.set(0,S.gene);ok=true;cam(true);ui();kick();ready();}
  UI[kind]=()=>{init();ui();};
  TICK[kind]=dt=>{if(!ok)return false;st.tick(dt);E.T=(E.T||0)+Math.min(.05,dt);if(kind==='mei'&&(S.to>=6.5?1:0)!==S.ph)cam(false);const d=S.to-S.t;if(Math.abs(d)>1e-3){const v=Math.min(.05,dt)/1.5*S.sp*(d<0?2.2:1);S.t+=Math.sign(d)*Math.min(Math.abs(d),v);if(Math.abs(S.to-S.t)<=1e-3){S.t=S.to;S.w=.9;}$(pf+'P').value=S.t;const i=si();if(i!==S.li){S.li=i;ui();}return true;}
    if(S.auto){S.w-=dt;if(S.w<=0){if(S.to>=KM){S.auto=false;ui();}else go(nxK());}return true;}return true;};
  DRAW[kind]=()=>{if(!st)return;if(!ok)return wait(st);if(!st.size())return;if(Math.abs(st.A.W/st.A.H-S.asp)>.01)cam(true);E.set(S.t,S.gene);const g=st.draw();if(!g)return;const a=st.A;setF(a);hud(g,a,st,E,S,kind,si());};
  return{S,get E(){return E;},get st(){return st;}};}
/* 圖上的字：文字都在最下面一條，可以關掉 */
const SHORT={mit:['母細胞','複製','排到中央','分離','凹進去','兩個子細胞'],mei:['生殖細胞','複製','成對的靠在一起','第一次分裂','兩個細胞','第二次分裂','四個配子']};
function hud(g,a,st,E,S,kind,i){const f=fs(),nar=a.nar,q=(x,y,z=0)=>st.pj(V(x,y,z)),steps=STEP[kind],mit=kind==='mit',np=E.np,n=np*2,on=TXT.on;title(g,mit?'細胞分裂':'減數分裂',steps[i][1],{nar});
  const cs=E.cells(),k=Math.round(clamp(S.t,0,KN[kind]-1)),c=CNT[kind][k]*n;
  if(on){/* 每個細胞下面：幾條 */cs.forEach(([x,y,r,e],j)=>{const p=q(x,y-(e||r));if(!mit&&cs.length===4&&j<2)return;const s=cs.length===1?(k===0?n+' 條（'+np+' 對）':'複製後 '+c+' 條'):cs.length===2?(mit?(S.t>=5?n+' 條（'+np+' 對）':''):(c+' 條'+(S.t>=4&&S.t<5.5?'，不成對':''))):(np+' 條，不成對');if(s)tx(g,s,p[0],p[1]+f*1.4,{size:nar?1:1.25,align:'center',w:800,col:GOLD});});
    if(!mit&&cs.length===4){const p=q(0,0);tx(g,'每個配子 '+np+' 條',p[0],p[1],{size:nar?1:1.2,align:'center',w:800,col:GOLD,pill:'rgba(8,24,46,.6)'});}
    /* 提示 */if(Math.abs(S.t-S.to)<.02){const lab=(x,y,s,c=INK)=>{const p=q(x,y);tx(g,s,p[0],p[1],{size:nar?.92:1.1,align:'center',w:700,col:c,pill:'rgba(8,24,46,.7)'});};
      /* 提示都寫在細胞外面，不蓋到細胞 */if(k===1)lab(0,R0+.32,'一條變兩條，連在一起');if(!mit&&k===2)lab(0,R0+.32,np>1?'一藍一紅是一對':'這兩條是一對','#bfe3ff');if(k===3)lab(0,R0+.32,mit?'複製的染色體分開':'成對的染色體分開','#ffe7a8');if(!mit&&k===6)lab(0,0,'複製的染色體分開','#ffe7a8');}}
  /* 基因 */if(S.gene)for(const h of E.ch){if(!h.m.visible||h.m.scale.x<.5)continue;const w=h.bd.getWorldPosition(V(0,0,0));st.root.worldToLocal(w);const p=st.pj(w),an=h.m.rotation.z,ox=Math.cos(an)*(h.c?1:-1),oy=-Math.sin(an)*(h.c?1:-1);tx(g,GN[h.p][h.o],p[0]+ox*f*1.25,p[1]+oy*f*1.25,{size:nar?.95:1.15,align:'center',w:800,col:h.o?'#ffffff':'#ffd24a'});}
  const hb=on&&!nar?f*BH:0;
  /* 圖例 */{const p=nar?[f*1,on?a.H*(mit?.43:.53):a.H-f*1.6]:[f*1.4,a.H-hb-f*1.5];g.fillStyle=PCS[0];g.beginPath();g.arc(p[0]+f*.5,p[1],f*.42,0,TAU);g.fill();const w=tx(g,'來自爸爸',p[0]+f*1.3,p[1],{size:.98,col:SUB});g.fillStyle=PCS[1];g.beginPath();g.arc(p[0]+f*2.6+w,p[1],f*.42,0,TAU);g.fill();tx(g,'來自媽媽',p[0]+f*3.4+w,p[1],{size:.98,col:SUB});}
  if(!on)return;
  /* 染色體數目變化的折線 */const KM=KN[kind]-1,C=CNT[kind],pts=[];for(let j=0;j<=KM;j++){if(j)pts.push([C[j]!==C[j-1]?j-.5:j,C[j-1]*n]);if(j&&C[j]!==C[j-1])pts.push([j-.5,C[j]*n]);pts.push([j,C[j]*n]);}
  const cur=(()=>{const t=S.t,j=Math.min(KM-1,Math.floor(t)),u=t-j;return(C[j]!==C[j+1]?(u<.5?C[j]:C[j+1]):C[j])*n;})(),PO=(px,py,pw,ph,card)=>plot(g,px,py,pw,ph,{card,x:[0,KM+.2],y:[0,n*2.3],xt:[],yt:[n/2,n,n*2].filter((v,ix)=>mit?ix>0:true),xl:'時間',yl:'一個細胞裡的染色體（條）',pl:3,L:[{p:pts,c:'#ffd27a',w:.22,a:.9}],D:[{x:S.t,y:cur,c:'#fff',r:.5}]}),sum=mit?'複製一次、分裂一次：'+n+' → '+n*2+' → '+n:'複製一次、分裂兩次：'+n+' → '+n*2+' → '+n+' → '+np,gam=!mit&&S.gene?(()=>{const G=E.gam();return'配子的基因：'+G[0]+'、'+G[0]+'、'+G[1]+'、'+G[1];})():'';
  if(nar){/* 手機：圖在上、文字在下 */const X0=f*.6,W=a.W-f*1.2;let y=a.H*(mit?.455:.555);const rh=f*1.85,h1=rh*steps.length+f*1.3;card(g,X0,y,W,h1);
    steps.forEach(([kk,name],j)=>{const yy=y+f*.65+rh*(j+.5),cu=j===i,done=j<i;g.fillStyle=cu?'#ffd27a':done?'rgba(150,200,255,.5)':'rgba(150,190,230,.16)';g.beginPath();g.arc(X0+f*1.7,yy,f*.72,0,TAU);g.fill();tx(g,String(j+1),X0+f*1.7,yy+f*.04,{size:.82,align:'center',w:800,col:cu||done?'#0b1d33':SUB});tx(g,name,X0+f*3,yy,{size:.98,w:cu?800:600,col:cu?'#ffe7a8':done?INK:'rgba(180,202,230,.55)'});});y+=h1+f*3.4;
    const ph=Math.max(f*5,Math.min(f*13,a.H-f*6.2-y));PO(X0+f*3.4,y,W-f*5,ph);tx(g,sum,X0+W/2,y+ph+f*3.6,{size:.95,align:'center',w:800,col:GOOD});return;}
  /* 桌機、教室螢幕：最下面一條 */const by=a.H-hb,bx=f*.9,bw=Math.min(a.W-f*.9,dockL(st.cv,a,hb)-f*.6)-bx;card(g,bx,by,bw,hb-f*.8);
  {const names=SHORT[kind],z=1.18,lim=bx+bw*.6;g.font='700 '+z*f+'px '+FONT;let x=bx+f*1.4,y=by+f*2.3;names.forEach((nm,j)=>{const w=g.measureText(nm).width+f*3;if(x+w>lim){x=bx+f*1.4;y+=f*2.9;}const cu=j===i,done=j<i;g.fillStyle=cu?'rgba(255,210,122,.16)':'rgba(150,190,230,.07)';g.strokeStyle=cu?'rgba(255,210,122,.7)':'rgba(150,190,230,.16)';g.lineWidth=1.2;g.beginPath();g.roundRect(x,y-f*1.15,w-f*.6,f*2.3,f*1.15);g.fill();g.stroke();
      g.fillStyle=cu?'#ffd27a':done?'rgba(150,200,255,.55)':'rgba(150,190,230,.2)';g.beginPath();g.arc(x+f*1.15,y,f*.74,0,TAU);g.fill();tx(g,String(j+1),x+f*1.15,y+f*.04,{size:.88,align:'center',w:800,col:cu||done?'#0b1d33':SUB});tx(g,nm,x+f*2.2,y,{size:z,w:cu?800:600,col:cu?'#ffe7a8':done?INK:'rgba(180,202,230,.6)'});x+=w;});
    tx(g,sum,bx+f*1.6,by+hb-f*2.5,{size:1.15,w:800,col:GOOD});if(gam)tx(g,gam,bx+bw*.36,by+hb-f*2.5,{size:1.15,w:800,col:'#ffd24a'});}
  PO(bx+bw*.63+f*3,by+f*3.1,bw*.36-f*4.6,hb-f*6.9,0);}
const BM=mk('mit','i','I'),BE=mk('mei','e','E');
