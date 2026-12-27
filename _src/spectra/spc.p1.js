import * as A from '../shared/anatomy.js';
import * as U from '../shared/studio.js';
const {THREE,V,lerp,clamp,Stage}=A,{INK,SUB,GOLD,GOOD,BAD,fs,setF,tx,lead,msh,std,card,title,Swarm,glassM,lathe}=U,{$,segOn,segSet,FONT}=KIT,TAU=Math.PI*2;
const B=KIT.benches(['flat','solid'],[]);const {DRAW,TICK,UI,kick}=B;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},rnd=(a,b)=>a+Math.random()*(b-a),pickW=L=>{let t=L.reduce((a,b)=>a+b[2],0)*Math.random();for(const l of L)if((t-=l[2])<=0)return l;return L[0];};
const TXT={on:true};try{TXT.on=localStorage.getItem('spc-txt')!=='0';}catch(e){}
const dockL=(cv,a,hb)=>{const r0=cv.getBoundingClientRect(),k=a.W/(r0.width||a.W);let x=a.W;document.querySelectorAll('.fsfix,.touchbtn,.stepbar,.fabtog,.fsMoreBtn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.bottom<r0.bottom-hb/k||r.top>r0.bottom||r.left<r0.left+r0.width*.6)return;x=Math.min(x,(r.left-r0.left)*k);});return x;};
/* ============ 三種原子 ============
   lv：能階 [名稱, 能量 eV, 圖上的高度 0～1]；em：會放出的光 [高, 低, 強弱, 波長]；ab：低溫時會吸收的 [低, 高, 深淺, 波長]；b：電子平常在哪一階 */
const EL={Na:{n:'鈉',b:0,u:'nm',lv:[['基態 3s',0,0],['3p',2.10,.52],['5s',4.12,.87],['4d',4.28,1]],em:[[1,0,1,589],[2,1,.34,616],[3,1,.40,568]],ab:[[0,1,1,589]],note:'低溫的鈉，電子都在基態，只能從基態往上跳，所以看得見的暗線只有 589 nm 的黃光。'},
  H:{n:'氫',b:1,u:'nm',lv:[['n＝1',-10.2,0],['n＝2',0,.30],['n＝3',1.89,.58],['n＝4',2.55,.76],['n＝5',2.86,.89],['n＝6',3.02,1]],em:[[2,1,1,656],[3,1,.62,486],[4,1,.42,434],[5,1,.30,410]],ab:[[1,2,1,656],[1,3,.92,486],[1,4,.84,434],[1,5,.74,410]],note:'氫要有電子先在 n＝2，才會吸收可見光（例如恆星表面）。電子都在 n＝1 的低溫氫氣，只吸收看不見的紫外線。'},
  T:{n:'三能階',b:0,u:'eV',lv:[['0 eV',0,0],['3 eV',3,.70],['4 eV',4,1]],em:[[1,0,1,3],[2,0,.75,4],[2,1,.7,1]],ab:[[0,1,1,3],[0,2,.95,4],[1,2,.82,1]],note:'能量剛好 1、3、4 eV 的光子會被吸收，2、5 eV 的直接通過。（1 eV 要電子已經在 3 eV 那一階才吸收得到。）'}};
const CF={el:'Na',act:0,conc:.65,side:false,curve:true,lam:true,sp:1};const E=()=>EL[CF.el];
/* 橫軸：左邊短波長（能量大），右邊長波長（能量小） */
const ux=v=>E().u==='nm'?(v-392)/(692-392):(5.4-v)/4.8,uv=u=>E().u==='nm'?392+u*300:5.4-u*4.8;
const rgbN=l=>{let r=0,g=0,b=0;if(l<440){r=-(l-440)/60;b=1;}else if(l<490){g=(l-440)/50;b=1;}else if(l<510){g=1;b=-(l-510)/20;}else if(l<580){r=(l-510)/70;g=1;}else if(l<645){r=1;g=-(l-645)/65;}else r=1;const f=l<420?.55+.45*(l-380)/40:l>680?.6+.4*(720-l)/40:1;return[r,g,b].map(v=>Math.round(255*Math.pow(clamp(v*clamp(f,.45,1),0,1),.8)));};
const colU=u=>{const v=uv(u);if(E().u==='nm')return rgbN(v);const l=1240/v;if(l>700){const t=clamp((l-700)/900,0,1);return[Math.round(lerp(235,120,t)),Math.round(lerp(20,42,t)),Math.round(lerp(20,42,t))];}if(l<400){const t=clamp((400-l)/160,0,1);return[Math.round(lerp(150,176,t)),Math.round(lerp(60,130,t)),255];}return rgbN(l);};
const css=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`,hot=c=>c.map(v=>Math.round(lerp(v,255,.45)));
/* ============ 光譜的形狀 ============ */
const SG=.0052,ln=(u,v)=>Math.exp(-Math.pow((u-ux(v))/SG,2)/2),ln2=(u,v)=>.86*ln(u,v)+.14*Math.exp(-Math.pow((u-ux(v))/(SG*3.2),2)/2);
const hump=u=>.46+.52*Math.exp(-Math.pow((u-.52)/.40,2));
/* 被吸收的那個波長，還剩多少會往原方向走 */const left=(d=1)=>1-d*(1-Math.exp(-CF.conc*3.1))*.96;
const spec=(act,u,side=CF.side)=>{const e=E();if(act===0)return hump(u);if(act===1)return Math.min(1,e.em.reduce((a,l)=>a+Math.pow(l[2],.7)*ln2(u,l[3]),0));if(side)return Math.min(1,e.ab.reduce((a,l)=>a+.55*l[2]*(.35+.65*CF.conc)*ln2(u,l[3]),0));return hump(u)*e.ab.reduce((a,l)=>a*(1-(1-left(l[2]))*ln2(u,l[3])),1);};
/* ============ 場景的座標（平面版：x 往右、y 往下） ============ */
const Y0=2.95,CELL={x:5.1,y:.95,w:6.1,h:4.0},LAMP=[1.7,Y0],LAMP2=[3.15,5.02],SLIT=12.35,PRI=13.75,SCR=17.75,SY=[.95,5.0];
const BD=()=>CF.act===2&&CF.side?[.924,-.382]:[1,0],LP=()=>CF.act===2&&CF.side?LAMP2:LAMP,scrY=u=>lerp(SY[1],SY[0],u);
const ATP=[[8.15,2.95,.80],[6.2,1.95,.44],[6.35,3.95,.44],[10.05,1.8,.44],[10.2,3.85,.44],[8.2,1.42,.36]];
/* ============ 模擬 ============ */
class Sim{constructor(){this.reset();}
  atoms(){this.sl=null;this.zt=0;this.at=ATP.map((p,i)=>({x:p[0],y:p[1],r:p[2],i,lv:E().b,fr:E().b,u:1,t:0,hold:false,ph:rnd(0,9)}));}
  reset(){this.atoms();this.p=[];this.e=[];this.fl=[];this.mk=[];this.G=0;this.T=0;this.nx=0;this.ne=0;this.heat=0;this.i=-1;this.run=this.auto=false;this.w=0;this.mode='';this.snap=[];this.nin=0;this.nout=0;this.pr=[];this.info=null;this.ex=0;this.zm=this.zm||0;}
  clr(){this.p=[];this.e=[];this.fl=[];this.info=null;this.atoms();}
  ph(o){const c=colU(o.u);this.p.push({c,t:0,sp:4.2,f:rnd(0,9),z:0,dz:o.k==='re'&&!o.aim?rnd(-.75,.75):0,...o});}
  /* 燈放出一顆：u 指定顏色，to 指定要撞哪個原子 */
  lamp(u,o={}){const L=LP(),d=BD(),n=[-d[1],d[0]],w=o.w??rnd(-.62,.62);this.ph({u,x:L[0]+d[0]*1.05+n[0]*w,y:L[1]+d[1]*1.05+n[1]*w,dx:d[0],dy:d[1],k:'beam',z:rnd(-.4,.4),...o});}
  star(){return this.at[0];}
  /* ---- 慢動作：一顆自由電子撞上一顆原子裡的電子。座標以原子核為中心，y 往上 ---- */
  Ro(a,i){return a.r*(.34+.66*Math.pow(i/(E().lv.length-1),.9));}
  slow(){this.atoms();this.p=[];this.e=[];this.info=null;const a=this.star(),e=E(),to=SLOW[CF.el].to,R=this.Ro(a,e.b),th=2.55,d=.19;this.sl={k:'in',t:0,th,to,R,C:[R*Math.cos(th),R*Math.sin(th)],d,E0:SLOW[CF.el].E,dE:+(e.lv[to][1]-e.lv[e.b][1]).toFixed(2),hit:0,g:0,f:[-9,0],al:0,n:0};this.zt=1;this.slo(0);}
  slo(dt){const L=this.sl,a=this.star(),e=E(),tc=3.3,v=.8,w=.8,R_=i=>this.Ro(a,i);if(!L)return;
    if(L.k==='in'||L.k==='hit'){/* 撞到的前後再放慢 */L.t+=dt*(Math.abs(L.t-tc-.05)<.33?.36:1);if(L.k==='in')L.t=Math.min(L.t,tc-.62);const p=L.t-tc;
      if(p<0){L.f=[L.C[0]-L.d+v*p,L.C[1]];L.al=clamp(L.t*3,0,1);L.a=L.th-w*p;L.r=L.R;}
      else{if(!L.hit){L.hit=1;a.fr=a.lv;a.lv=L.to;a.u=0;a.hold=true;this.info={up:true,e:1,to:L.to};this.fl.push({x:a.x+L.C[0]-L.d/2,y:a.y-L.C[1],r:.30,t:0,c:[190,225,255]});}
        const v2=v*Math.sqrt(Math.max(.05,1-L.dE/L.E0));{const D=.72*(1-Math.exp(-v2*p/.72));L.f=[L.C[0]-L.d-.16*D,L.C[1]-.98*D];}a.u=clamp(p/1.7,0,1);L.a=L.th-w*p;L.r=lerp(L.R,R_(L.to),sm(0,1,a.u));L.g=p;}}
    else{/* 往下跳 */L.a-=w*dt;L.f[1]-=.12*dt;L.al=Math.max(0,L.al-dt*.9);if(L.k==='down'){L.t+=dt;const l=L.q[L.n];if(l){const u=clamp((L.t-.5)/1.5,0,1);if(L.t>.5&&a.lv!==l[1]){a.fr=a.lv;a.lv=l[1];a.u=0;this.info={l,up:false};}if(L.t>.5)a.u=u;L.r=lerp(R_(l[0]),R_(l[1]),sm(0,1,u));if(u>=.5&&!L.ph){L.ph=1;const c=ux(l[3]);this.ph({u:c,x:a.x+a.r*.55,y:a.y,dx:1,dy:0,k:'re',aim:true,sp:1.25,stop:10.62-1.02*L.n,z:0,nm:l[3]});this.fl.push({x:a.x,y:a.y,r:a.r*.8,t:0,c:colU(c)});}if(u>=1){L.n++;L.t=0;L.ph=0;a.hold=false;}}}
      else L.r=R_(a.lv);}
    a.loc=[Math.cos(L.a)*L.r,Math.sin(L.a)*L.r];}
  jump(a,to){a.fr=a.lv;a.lv=to;a.u=0;a.t=0;}
  emitA(a,ang){/* 往下跳，放出光子 */const L=E().em.filter(l=>l[0]===a.lv);if(!L.length){this.jump(a,E().b);return;}const l=CF.act===2?(L.find(q=>q[1]===a.from)||L[0]):pickW(L),u=ux(l[3]);this.jump(a,l[1]);const th=ang??rnd(0,TAU);a.last={l,up:false,t:0};if(a.i===0)this.info={l,up:false};
    this.ph({u,x:a.x+Math.cos(th)*a.r,y:a.y+Math.sin(th)*a.r,dx:Math.cos(th),dy:Math.sin(th),k:'re',aim:Math.abs(th)<.02});this.fl.push({x:a.x,y:a.y,r:a.r,t:0,c:colU(u)});}
  step(dt){dt*=KIT.mol.on;if(!dt)return;const n=Math.ceil(dt/.03);for(let i=0;i<n;i++)this.sub(dt/n);}
  sub(dt){this.T+=dt;const act=CF.act,e=E();if(this.sl)this.slo(dt);for(const f of this.fl)f.t+=dt;this.fl=this.fl.filter(f=>f.t<.7);for(const m of this.pr)m.t+=dt;this.pr=this.pr.filter(m=>m.t<.9);
    const M=this.mode,crowd=M==='crowd';this.heat=clamp(this.heat+(act===1?-1:M==='cold'?-1:1)*dt/1.6,0,1);if(act===2)this.heat=1;if(crowd)this.G+=(1-this.G)*(1-Math.exp(-dt/2.6));
    /* 放出 */if(act===0&&(crowd||M==='few')&&this.heat>.8){this.nx-=dt;if(this.nx<=0){this.lamp(Math.random()*.96+.02);this.nx+=crowd?.085:.34;}}
    if(act===2&&crowd){this.nx-=dt;if(this.nx<=0){const r=Math.random()<.42;if(r){const l=pickW(e.ab),u=ux(l[3]);this.lamp(u,{l});this.nin++;}else this.lamp(this.offU());this.nx+=.10;}}
    if(act===1){this.ex=Math.min(1,this.ex+dt);if(crowd){this.ne-=dt;if(this.ne<=0){this.e.push({x:CELL.x+.35,y:rnd(CELL.y+.4,CELL.y+CELL.h-.4),v:5.2,vy:0,hit:0});this.ne+=.17;}}}
    /* 自由電子撞原子 */for(const q of this.e){q.x+=q.v*dt;q.y+=q.vy*dt;if(q.hit)continue;for(const a of this.at){if(a.lv!==e.b||a.u<1||a.hold)continue;const d=Math.hypot(q.x-a.x,q.y-a.y);if(d<a.r*.85){const up=e.em.map(l=>l[0]),to=q.to??pickW(e.em)[0];a.from=a.lv;this.jump(a,to);a.dw=q.to!=null?1e9:rnd(.55,1.2);a.hold=q.to!=null;if(a.i===0)this.info={up:true,e:1,to};q.hit=1;q.v*=.45;q.vy=(q.y<a.y?-1:1)*1.4;this.fl.push({x:q.x,y:q.y,r:a.r*.6,t:0,c:[160,205,255]});break;}}}
    this.e=this.e.filter(q=>q.x<CELL.x+CELL.w-.3&&q.y>CELL.y&&q.y<CELL.y+CELL.h);
    /* 原子 */for(const a of this.at){if(this.sl&&a.i===0)continue;if(a.last)a.last.t+=dt;if(a.u<1){a.u=Math.min(1,a.u+dt/.34);continue;}a.t+=dt;if(a.lv!==e.b&&!a.hold&&a.t>(a.dw||.8)){if(act===1)this.emitA(a,a.ang??(Math.random()<.30?0:rnd(.25,TAU-.25)));else{this.emitA(a,a.ang??(CF.side?(Math.random()<.26?0:rnd(.25,TAU-.25)):rnd(.35,TAU-.35)));}if(a.lv!==e.b)a.dw=.5;}}
    /* 光子 */const D=[];for(const q of this.p){q.t+=dt;if(q.stop!=null&&q.x>=q.stop){if(this.sl&&this.sl.k==='idle'&&(this.sl.w-=dt)<0)delete q.stop;continue;}q.x+=q.dx*q.sp*dt;q.y+=q.dy*q.sp*dt;q.z+=q.dz*q.sp*dt*.62;if(q.slit)q.z*=Math.exp(-dt*5);
      if(q.k==='beam'&&q.l&&!q.dead&&act===2){const pass=q.pass??(q.pass=Math.random()<left(q.l[2]));if(!pass){const c=q.to!=null?this.at[q.to]:null,L=c?[c]:this.at;for(const a of L){const near=Math.hypot(q.x-a.x,q.y-a.y),lat=Math.abs((q.x-a.x)*q.dy-(q.y-a.y)*q.dx);if(near<a.r*(q.to!=null?.5:1.0)&&(lat<a.r)){if(a.lv===q.l[0]&&a.u>=1&&!a.hold||(CF.el==='T'&&q.l[0]===1&&a.lv===0&&a.u>=1)){if(CF.el==='T'&&q.l[0]===1&&a.lv===0)a.lv=1;a.from=q.l[0];this.jump(a,q.l[1]);a.dw=q.to!=null?1e9:rnd(.45,.95);a.hold=q.to!=null;if(a.i===0)this.info={l:q.l,up:true};this.fl.push({x:a.x,y:a.y,r:a.r,t:0,c:q.c});q.dead=1;D.push(q);break;}}}
          /* 都沒撞到：整團氣體還有很多原子，算在後面被吸收 */if(!q.dead&&(q.x-CELL.x)*q.dx>0&&q.x>CELL.x+CELL.w-.7){this.fl.push({x:q.x,y:q.y,r:.3,t:0,c:q.c});q.dead=1;D.push(q);this.ph({u:q.u,x:q.x,y:q.y,...(t=>({dx:Math.cos(t),dy:Math.sin(t)}))(rnd(.5,TAU-.5)),k:'re'});}}}
      /* 進狹縫 → 稜鏡 → 屏幕 */const on=q.dx>.999||q.k==='pr';if(on&&q.x>SLIT&&!q.slit){q.slit=1;q.y0=q.y;}if(q.slit&&q.k!=='pr'){q.y=lerp(q.y0,Y0,sm(SLIT-.1,PRI-.55,q.x));}if(q.slit&&q.x>=PRI&&q.k!=='pr'){q.k='pr';const tx_=SCR-PRI,ty=scrY(q.u)-Y0,l=Math.hypot(tx_,ty);q.dx=tx_/l;q.dy=ty/l;q.y=Y0;q.x=PRI;}
      if(q.k==='beam'&&q.dx<.999&&q.x>SLIT-.3)D.push(q);else if(q.k==='pr'&&q.x>=SCR){D.push(q);this.pr.push({u:q.u,c:q.c,t:0});if(q.l&&act===2)this.nout++;if(!crowd)this.mk.push(q.u);}else if(q.x>19.4||q.x<-1||q.y<-1||q.y>6.6||(q.k==='re'&&!q.slit&&(q.x>SLIT+.2)))D.push(q);}
    if(D.length){const s=new Set(D);this.p=this.p.filter(q=>!s.has(q));}}
  offU(){let u;do u=Math.random()*.96+.02;while(E().ab.some(l=>Math.abs(u-ux(l[3]))<.035));return u;}
  /* 光譜上現在的亮度 */
  I(u){let v=spec(CF.act,u)*this.G;if(this.G<.98)for(const m of this.mk){const d=(u-m)/SG;if(d*d<40)v+=.5*(1-this.G)*Math.exp(-d*d/2);}return Math.min(1,v);}}
/* ============ 一步一步 ============ */
/* 慢動作用的自由電子：能量（eV）、把原子裡的電子撞到哪一階 */
const SLOW={Na:{E:5,to:3},H:{E:3,to:2},T:{E:5,to:2}},fall=()=>{let v=SLOW[CF.el].to;const o=[];while(v!==E().b){const l=E().em.filter(q=>q[0]===v).sort((a,b)=>b[1]-a[1])[0];if(!l)break;o.push(l);v=l[1];}return o;};
/* 往下跳：一次跳一段。jmp「4d → 3p」、jE 少掉幾 eV */
const jmp=k=>{const l=fall()[k];return l?[l[0],l[1]].map(i=>E().lv[i][0].replace('基態 ','')).join(' → '):'';},jE=k=>{const l=fall()[k],e=E().lv;const d=(e[l[0]][1]-e[l[1]][1]).toFixed(2);return E().u==='nm'?d:+d;},jl=k=>E().u==='nm'?` ${lab(fall()[k][3])} 的`:'',jq=k=>`光子能量 hf ＝ E高 − E低 ＝ ${jE(k)} eV`+(E().u==='nm'?` → ${lab(fall()[k][3])}`:''),
  downGo=(S,k)=>{const L=S.sl;L.k='down';L.t=0;L.n=k;L.ph=0;L.q=fall().slice(0,k+1);},downOk=S=>S.sl.n>=S.sl.q.length&&S.p.every(q=>q.x>=q.stop);
const ACT=['連續光譜','發射光譜','吸收光譜','三種一起比較'];
const STEPS=[[
  {n:'燈絲加熱，開始發光',go:S=>{S.clr();S.G=0;S.mk=[];S.heat=0;S.mode='';},ok:S=>S.heat>=1,dl:.4,say:'鎢絲通電之後非常熱（約 2700 ℃），開始發光。高溫的固體、液體、高壓氣體都一樣。',eq:'高溫的固體、液體、高壓氣體'},
  {n:'帶電粒子亂動，放出各種光子',go:S=>{S.heat=1;S.mode='few';},ok:S=>S.mk.length>=14,dl:.3,say:'裡面的帶電粒子擠在一起、不停碰撞，每一個的<b>加速度都不一樣</b>，放出的光子能量也不一樣：<b>什麼能量都有</b>。',eq:'能量像斜坡：任何大小都可以'},
  {n:'連成一整條彩虹',go:S=>{S.heat=1;S.mode='crowd';},ok:S=>S.G>.96,say:'光子夠多之後，每一種波長都有，中間沒有斷掉，這就是<b>連續光譜</b>。強度曲線是一條平滑的線。',eq:'每一種波長都有 → 連續'}],[
  {n:'稀薄氣體，原子各自獨立',go:S=>{S.clr();S.G=0;S.mk=[];S.ex=0;S.mode='';},ok:S=>S.ex>=1,say:'稀薄氣體的原子離得很遠，互不干擾。電子只能站在固定的<b>能階</b>上，平常都在能量最低的地方。',eq:'能量像樓梯：只能站在某幾階'},
  {n:'放大：一顆自由電子飛過來',go:S=>{S.slow();},ok:S=>S.sl.t>=3.3-.63,dl:.2,say:()=>`通電之後，放電管裡有很多<b>自由電子</b>高速飛行。放大看其中一顆：它帶著 <b>${SLOW[CF.el].E.toFixed(2)} eV</b> 的能量，正飛向原子裡的電子。`,eq:'自由電子帶著能量飛過來'},
  {n:'撞上去，跳到高能階',go:S=>{S.sl.k='hit';},ok:S=>S.sl.g>=2.4,dl:.4,say:()=>{const q=SLOW[CF.el],e=E(),d=e.lv[q.to][1]-e.lv[e.b][1];return `自由電子<b>撞到原子裡的電子</b>，交出 <b>${d.toFixed(2)} eV</b>，自己變慢、轉彎，只剩 ${(q.E-d).toFixed(2)} eV。原子裡的電子得到的能量<b>剛好等於能階差</b>，就從 ${e.lv[e.b][0]} 跳到 <b>${e.lv[q.to][0]}</b>。`;},eq:'自由電子少掉的能量 ＝ 原子裡的電子跳上去的能階差'},
  {n:()=>fall().length>1?'第一次往下跳：'+jmp(0):'往下跳，放出光子',go:S=>{downGo(S,0);},ok:S=>downOk(S),dl:.4,say:()=>fall().length>1?`電子待不住，會<b>往下跳</b>。這次先從 <b>${jmp(0)}</b>，少掉 ${jE(0)} eV，變成<b>一顆${jl(0)}光子</b>。它還沒回到最低的地方，等一下會再跳一次。`:`電子待不住，馬上<b>往下跳</b>，少掉 ${jE(0)} eV，變成<b>一顆${jl(0)}光子</b>。跳多少，光子的能量就是多少，所以顏色是固定的。`,eq:()=>jq(0)},
  {skip:()=>fall().length<2,n:()=>'第二次往下跳：'+jmp(1),go:S=>{downGo(S,1);},ok:S=>downOk(S),dl:.4,say:()=>`再從 <b>${jmp(1)}</b>，回到最低的地方，少掉 ${jE(1)} eV，變成<b>另一顆${jl(1)}光子</b>。兩次跳的能階差不一樣，所以兩顆光子的能量也不一樣。`,eq:()=>jq(1)},
  {n:'光子到屏幕，變成亮線',go:S=>{S.sl.k='idle';S.zt=0;S.sl.w=.9;S.p.forEach(q=>{q.sp=4.2;});},ok:S=>!S.p.length,dl:.5,say:'把畫面拉遠：光子穿過狹縫和三稜鏡，打在屏幕上<b>固定的位置</b>。',eq:'一種能量差 → 一個位置'},
  {n:'一大群原子 → 幾條亮線',go:S=>{S.sl=null;S.zt=0;S.star().loc=null;S.p=[];S.mode='crowd';},ok:S=>S.G>.96,say:'一大群原子不停地被撞上去、跳下來。能放出的能量就只有那幾種，所以光譜是<b>黑底加上幾條亮線</b>，這就是<b>發射光譜</b>。',eq:'只有某幾種能量 → 亮線'}],[
  {n:'能量不合的光子，直接穿過去',go:S=>{S.clr();S.G=0;S.mk=[];S.nin=S.nout=0;S.mode='';const n=7;for(let i=0;i<n;i++){let u=(i+.5)/n;if(E().ab.some(l=>Math.abs(u-ux(l[3]))<.05))u+=.055;S.lamp(u,{w:(i%2?.25:-.25)*(i%3),x:LP()[0]+1.05-i*.95});}},ok:S=>!S.p.length,say:'連續的白光射進<b>溫度較低的氣體</b>。光子的能量和能階差<b>對不上</b>，原子就不理它，光子直接穿過去。',eq:'能量 ≠ 能階差 → 穿過去'},
  {n:'能量剛好，被吸收',go:S=>{S.atoms();const l=E().ab[0];S.lamp(ux(l[3]),{l,to:0,w:0,pass:false});},ok:S=>S.star().hold&&S.star().u>=1,dl:.8,say:'光子的能量<b>剛好等於能階差</b>：光子整顆被吸收、消失，電子跳到高能階。',eq:'光子能量 ＝ E高 − E低 → 吸收'},
  {n:'又跳下來，往四面八方放',go:S=>{const s=S.star(),l=E().ab[0];if(s.lv===E().b){s.lv=l[1];s.from=l[0];s.u=1;}s.hold=false;s.dw=.15;s.ang=-2.2;S.at.forEach((a,i)=>{if(!i)return;a.lv=l[1];a.from=l[0];a.u=1;a.t=0;a.dw=.35+i*.28;a.ang=[0,2.5,1.2,-.9,.55,-1.7][i];});},ok:S=>S.at.every(a=>a.lv===E().b)&&!S.p.length,end:S=>{S.at.forEach(a=>a.ang=undefined);},dl:.3,say:'電子馬上又跳下來，放出<b>一樣能量的光子</b>。但是方向是<b>隨機的，四面八方都有</b>，很少剛好往原來的方向走。',eq:'放出來的方向：四面八方'},
  {n:'累積起來 → 暗線（但不是 0）',go:S=>{S.nin=S.nout=0;S.mode='crowd';},ok:S=>S.G>.96,say:()=>`那個波長的光到得了屏幕的<b>變少了</b>，比旁邊暗很多，看起來就是<b>暗線</b>。不是完全沒有光：還剩大約 <b>${Math.round(left()*100)}%</b>。`,eq:'暗線 ＝ 比旁邊暗很多，不是 0'},
  {n:'把燈移到旁邊，暗線變亮線',go:S=>{CF.side=true;S.p=[];S.G=0;S.mk=[];S.mode='crowd';},ok:S=>S.G>.96,say:'白光不再直接照進稜鏡，只看得到氣體<b>往四面八方放出來的光</b>：同樣的位置變成<b>亮線</b>。可見那些光真的有放出來，只是平常被旁邊強很多的白光比下去。',eq:'同一團氣體：正對看是暗線，側面看是亮線'}],[
  {n:'上下對齊看',go:S=>{S.G=0;S.mode='crowd';},ok:S=>S.G>.97,say:()=>'同一種原子，<b>亮線和暗線的位置一樣</b>，因為能階差一樣。每種元素的能階都不同，光譜就像元素的條碼。'+E().note,eq:'亮線、暗線的位置相同'}]];
const SY_=q=>typeof q==='function'?q():q;
const SM=new Sim(),FLAT=STEPS.flatMap((L,a)=>L.map((s,j)=>({...s,a,j})));
const SK=i=>FLAT[i]&&FLAT[i].skip&&FLAT[i].skip(),nx=i=>{i++;while(SK(i))i++;return i;},ACTS=a=>FLAT.filter((s,i)=>s.a===a&&!SK(i));
const ended=()=>{const S=SM,s=FLAT[S.i];if(S.auto||!s||s.a!==CF.act)return false;const k=nx(S.i);return !FLAT[k]||FLAT[k].a!==CF.act;};
const snap=S=>structuredClone({sl:S.sl,zt:S.zt,p:S.sl?S.p:[],at:S.at,G:S.G,mk:S.mk,heat:S.heat,i:S.i,act:CF.act,side:CF.side,mode:S.mode,nin:S.nin,nout:S.nout,ex:S.ex,info:S.info});
const back=(S,q)=>{q=structuredClone(q);CF.act=q.act;CF.side=q.side;Object.assign(S,{at:q.at,G:q.G,mk:q.mk,heat:q.heat,i:q.i,mode:q.mode,nin:q.nin,nout:q.nout,ex:q.ex,info:q.info,p:[],e:[],fl:[],run:false,auto:false,sl:q.sl,zt:q.zt||0});/* 複製後的譜線要指回原本那一條 */const L=E().em.concat(E().ab),fx=l=>l&&(L.find(z=>z[0]===l[0]&&z[1]===l[1]&&z[3]===l[3])||l);if(S.info&&S.info.l)S.info.l=fx(S.info.l);S.p=q.p||[];};
function endS(S){const s=FLAT[S.i];s.end&&s.end(S);S.run=false;S.w=0;}
function next(){const S=SM;if(S.run){let n=0;while(S.run&&n++<9000)adv(.04);return;}if(S.auto){S.auto=false;S.i=FLAT.findIndex(s=>s.a===CF.act)-1;}if(ended())return;/* 每一種光譜各自結束，不接到下一種 */{const k=nx(S.i);S.snap[k]=snap(S);S.i=k;}const s=FLAT[S.i];if(s.a!==CF.act){CF.act=s.a;CF.side=false;S.clr();S.G=0;S.mk=[];}if(s.a===2&&s.j<4)CF.side=false;s.go(S);S.run=true;S.w=0;}
function adv(dt){const S=SM;S.step(dt);if(S.run){if(FLAT[S.i].ok(S)){S.w+=dt;if(S.w>=(FLAT[S.i].dl||.3)){endS(S);sync();}}else S.w=0;}}
const again=()=>{const S=SM,i=S.i;if(i<0||S.auto||!S.snap[i])return;back(S,S.snap[i]);next();},zoom1=()=>{goAct(1);const S=SM;S.ex=1;S.i++;S.snap[S.i]=snap(S);next();};
const goAct=(a,auto)=>{const S=SM;CF.act=a;CF.side=false;S.reset();S.i=FLAT.findIndex(s=>s.a===a)-1;if(auto){S.auto=true;S.mode='crowd';S.heat=1;S.ex=1;}};
const SAYA=['高溫的固體發光：各種能量的光子都有，合起來是一整條彩虹。','稀薄氣體通電：電子撞上去、跳下來，只放出固定幾種能量的光子。','白光穿過低溫氣體：能量剛好等於能階差的光子被吸收，再往四面八方放。',''];
function sync(){const S=SM,last=!S.run&&ended();for(const p of['f','s']){$(p+'Nx').textContent=S.run?'直接看結果 ▸▸':last?'播完了':'下一步：'+SY_(FLAT[S.auto?FLAT.findIndex(s=>s.a===CF.act):nx(S.i)].n);$(p+'Nx').disabled=last;$(p+'Bk').disabled=$(p+'Rp').disabled=S.i<0||S.auto||!S.snap[S.i];$(p+'Sm').style.visibility=CF.act===1?'':'hidden';$(p+'Go').textContent=S.auto?'❚❚ 停':'▶ 一直跑';segSet($(p+'V'),String(CF.sp));segSet($(p+'A'),String(CF.act));segSet($(p+'El'),CF.el);segSet($(p+'Sd'),CF.side?'1':'0');$(p+'G2').hidden=CF.act!==2&&CF.act!==3;$(p+'Sd').hidden=$(p+'Sl').hidden=CF.act!==2;$(p+'Cv').checked=CF.curve;$(p+'Cv').closest('label').hidden=!!LM();$(p+'Lm').checked=CF.lam;$(p+'C').value=CF.conc*100;$(p+'Co').textContent=Math.round(CF.conc*100)+'%';
    const at=S.i>=0&&!S.auto&&FLAT[S.i].a===CF.act;$(p+'Say').innerHTML=at?SY_(FLAT[S.i].say)+(CF.act===2&&FLAT[S.i].j===1?'<br>'+E().note:''):CF.act===3?SY_(STEPS[3][0].say):SAYA[CF.act]+(CF.act===2?'<br>'+E().note:'');}}
document.querySelectorAll('.txtTog').forEach(c=>{c.checked=TXT.on;c.onchange=e=>{TXT.on=e.target.checked;try{localStorage.setItem('spc-txt',TXT.on?'1':'0');}catch(_){}document.querySelectorAll('.txtTog').forEach(q=>q.checked=TXT.on);S3.fit=0;kick();};});
for(const p of['f','s']){$(p+'Nx').onclick=()=>{next();sync();kick();};$(p+'Bk').onclick=()=>{const S=SM;if(S.i>=0&&S.snap[S.i])back(S,S.snap[S.i]);sync();kick();};
  $(p+'Go').onclick=()=>{const S=SM;if(S.auto){S.auto=false;S.mode='';}else goAct(CF.act,true);sync();kick();};$(p+'Re').onclick=()=>{/* 留在目前這一種光譜 */goAct(CF.act);sync();kick();};$(p+'Rp').onclick=()=>{again();sync();kick();};$(p+'Sm').onclick=()=>{zoom1();sync();kick();};segOn($(p+'V'),v=>{CF.sp=+v;sync();});segOn($(p+'A'),v=>{goAct(+v,true);sync();kick();});
  segOn($(p+'El'),v=>{CF.el=v;const a=CF.act,au=SM.auto||SM.i>=0&&FLAT[SM.i].a===a&&SM.G>.5;goAct(a,au);sync();kick();});segOn($(p+'Sd'),v=>{CF.side=v==='1';SM.p=[];SM.G=0;SM.mk=[];SM.nin=SM.nout=0;if(!SM.auto){SM.auto=true;SM.run=false;SM.mode='crowd';}sync();kick();});
  $(p+'C').oninput=e=>{CF.conc=+e.target.value/100;SM.nin=SM.nout=0;sync();kick();};$(p+'Cv').onchange=e=>{CF.curve=e.target.checked;sync();kick();};$(p+'Lm').onchange=e=>{CF.lam=e.target.checked;sync();kick();};}
addEventListener('fullscreenchange',()=>{S3.fit=0;sync();kick();});
const tick=dt=>{dt=Math.min(.05,dt);if(SM.run||SM.auto)adv(dt*CF.sp);SM.tw=(SM.tw||0)+dt*KIT.mol.on*(SM.sl&&SM.zt?(SM.run?.22*CF.sp:0):1);SM.zm=SM.zt>SM.zm?Math.min(1,SM.zm+dt/1.1):Math.max(SM.zt,SM.zm-dt/1.1);return true;};
