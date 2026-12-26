import * as A from '../shared/anatomy.js';
import * as U from '../shared/studio.js';
const {THREE,V,lerp,clamp,Stage}=A,{INK,SUB,GOLD,GOOD,BAD,fs,setF,tx,lead,msh,std,card,title,Swarm,glassM,lathe}=U,{$,segOn,segSet,FONT}=KIT,TAU=Math.PI*2;
const B=KIT.benches(['ix2','ix3','sf2','sf3'],[]);const {DRAW,TICK,UI,kick}=B;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},rnd=(a,b)=>a+Math.random()*(b-a);
/* 文字要不要顯示（三台共用，會記住） */const TXT={on:true};try{TXT.on=localStorage.getItem('water-txt')!=='0';}catch(e){}
document.querySelectorAll('.txtTog').forEach(c=>{c.checked=TXT.on;c.onchange=e=>{TXT.on=e.target.checked;try{localStorage.setItem('water-txt',TXT.on?'1':'0');}catch(_){}document.querySelectorAll('.txtTog').forEach(q=>q.checked=TXT.on);S3.fit=0;kick();};});
const dockL=(cv,a,hb)=>{const r0=cv.getBoundingClientRect(),k=a.W/(r0.width||a.W);let x=a.W;document.querySelectorAll('.fsfix,.touchbtn,.stepbar,.fabtog,.fsMoreBtn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.bottom<r0.bottom-hb/k||r.top>r0.bottom||r.left<r0.left+r0.width*.6)return;x=Math.min(x,(r.left-r0.left)*k);});return x;};
/* ============ 離子 ============ z 電荷、c 顏色、lm 導電能力（莫耳導電度） */
const ION={Ca:{z:2,t:'Ca²⁺',c:'#ffcf33',lm:119,r:1.12},Mg:{z:2,t:'Mg²⁺',c:'#78dd5e',lm:106,r:1},Na:{z:1,t:'Na⁺',c:'#b795ff',lm:50,r:1},H:{z:1,t:'H⁺',c:'#ff5b6b',lm:350,r:.82},Cl:{z:-1,t:'Cl⁻',c:'#35d6b8',lm:76,r:1.06},SO4:{z:-2,t:'SO₄²⁻',c:'#f58ad6',lm:160,r:1.22},HCO3:{z:-1,t:'HCO₃⁻',c:'#c9d6ea',lm:44.5,r:1.22},OH:{z:-1,t:'OH⁻',c:'#5fa9ff',lm:198,r:1.02},W:{z:0,t:'H₂O',c:'#bfeaff',lm:0,r:.95},Glu:{z:0,t:'葡萄糖',c:'#ffffff',lm:0,r:1.25}};
const WAT={tmp:{n:'暫時硬水',d:['soft'],s:[['Ca','HCO3','HCO3'],['Mg','HCO3','HCO3']]},perm:{n:'永久硬水',d:['soft','di'],s:[['Ca','Cl','Cl'],['Mg','SO4'],['Ca','SO4']]},both:{n:'兩種都有',d:['soft'],s:[['Ca','HCO3','HCO3'],['Mg','SO4'],['Ca','Cl','Cl']]},salt:{n:'食鹽水',d:['di'],s:[['Na','Cl'],['Na','Cl']]},mix:{n:'鈣、鎂、鈉都有',d:['di'],s:[['Ca','Cl','Cl'],['Na','Cl'],['Mg','SO4'],['Na','Cl']]}};
const CF={dev:'soft',w:'tmp',re:false,glu:false,bulb:true,lab:true,sp:1,zoom:'all',kind:'cat'};
const BASE=()=>CF.dev==='soft'?['Na']:['H','OH'];
/* ============ 離子交換的模擬 ============
   管子的座標：半徑 1、高 HC；樹脂顆粒固定不動，離子跟著水往下流，碰到還有空位的顆粒就交換。
   每顆樹脂有 2 對帶電的位置：二價離子一次占一對，換出 2 個一價離子 → 電荷永遠守恆。 */
const HC=5.5,RB=.29,T_IN=1.7,T_MID=2.3,T_OUT=1.9;
const beads2=()=>{const o=[];for(let r=0;r<8;r++)for(const x of r%2?[-.34,.34]:[-.68,0,.68])o.push([x,.72+r*.585,0]);return o;};
const beads3=()=>{const n=74,P=[];for(let i=0;i<n;i++){const a=i*2.39996,q=Math.sqrt(U.h01(i,1.3))*.7;P.push([Math.cos(a)*q,.62+4.4*(i+.5)/n,Math.sin(a)*q]);}for(let t=0;t<420;t++){for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=P[i],b=P[j],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)||1e-3,m=.6;if(d<m){const k=(m-d)/d*.5;a[0]-=dx*k;a[1]-=dy*k;a[2]-=dz*k;b[0]+=dx*k;b[1]+=dy*k;b[2]+=dz*k;}}for(const p of P){const q=Math.hypot(p[0],p[2]);if(q>.68){p[0]*=.68/q;p[2]*=.68/q;}p[1]=clamp(p[1],.62,5.02);}}return P.sort((a,b)=>a[1]-b[1]);};
class Col{constructor(dim,kind,base){this.kind=kind;this.base=base;this.d=dim;this.b=(dim===2?beads2():beads3()).map((p,i)=>({p,i,pr:[0,1].map(j=>{const s=[];for(const q of[-1,1]){if(dim===2){const a=j*Math.PI+(i%3-1)*.35+q*.72;s.push([Math.cos(a)*.205,Math.sin(a)*.205,0]);}else{const a=j*Math.PI+i*1.7,e=(U.h01(i*3+j,2.1)-.5)*1.5;s.push([Math.cos(a+q*.5)*Math.cos(e)*.185,Math.sin(e+q*.12)*.185,Math.sin(a+q*.5)*Math.cos(e)*.185]);}}return{s,q:[{k:base,u:1},{k:base,u:1}],d:null,w:null};})}));}
  used(){let n=0;for(const b of this.b)for(const p of b.pr)n+=p.d?2:(p.q[0].k!==this.base)+(p.q[1].k!==this.base);return n/(this.b.length*4);}
  /* 把樹脂直接設成用掉 f（由上往下） */
  fill(f,L){const n=this.b.length*2,m=Math.round(f*n);let i=0;for(const b of this.b)for(const p of b.pr){const k=L[i%L.length];p.w=null;if(i++<m){if(Math.abs(ION[k].z)===2){p.d={k,u:1};}else{p.d=null;p.q=[{k,u:1},{k,u:1}];}}else{p.d=null;p.q=[{k:this.base,u:1},{k:this.base,u:1}];}}}}
let UID=1;
class Sim{constructor(dim){this.d=dim;this.reset();}
  reset(){const b=BASE();this.col=[new Col(this.d,'cat',b[0])];if(b[1])this.col.push(new Col(this.d,'an',b[1]));this.ion=[];this.bk=[];this.T=0;this.nx=0;this.si=0;this.sets={};this.done=[];this.feed=false;this.fast=1;this.hold=false;this.gate=-1;this.trk=null;this.fl=[];this.leak=0;this.out={};this.i=-1;this.run=false;this.auto=false;this.snap=[];this.wait=0;}
  clear(){this.ion=[];this.trk=null;this.hold=false;this.gate=-1;this.fl=[];}
  add(k,seg,o={}){const q={id:UID++,k,z:ION[k].z,seg,s:0,x:rnd(-.5,.5),y:0,zz:this.d===3?rnd(-.5,.5):0,ph:rnd(0,9),m:'flow',lx:rnd(-.8,.8),...o};this.ion.push(q);return q;}
  spawn(c=0){const L=WAT[CF.w].s[this.si++%WAT[CF.w].s.length].slice();if(CF.glu&&this.si%2)L.push('Glu');const id=UID++;this.sets[id]={n:L.length,lm:0};L.forEach((k,i)=>this.add(k,'in',{s:-i*.09+rnd(-.02,.02),set:id}));return id;}
  spawnR(){/* 再生液：濃度高很多 */const F=CF.dev==='soft'?[['Na','Cl']]:[['H','Cl'],['Na','OH']];F.forEach((L,c)=>{for(let i=0;i<2;i++)for(const k of L)this.add(k,'r'+c,{s:rnd(-.18,0)});});}
  free(pr,k){return!pr.d&&!pr.w&&pr.q[0].k===k&&pr.q[1].k===k;}
  rel(k,b,s,o,c){/* 從樹脂上放出來 */const d=b.p,p=[d[0]+s[0],d[1]+s[1],d[2]+s[2]];const l=Math.hypot(s[0],s[1],s[2])||1,e=(RB+.12)/l;return this.add(k,'c'+c,{x:p[0],y:p[1],zz:p[2],m:'rel',u:0,f:p,g:[d[0]+s[0]*e,d[1]+Math.abs(s[1])*e*.6+.12,d[2]+s[2]*e],set:o&&o.set,nw:1});}
  hit(o,b,c){const C=this.col[c],z=o.z;if(!z||(C.kind==='cat')!==(z>0))return false;const slot=()=>({k:o.k,u:0,tk:!!this.trk&&this.trk.includes(o.set),f:[o.x-b.p[0],o.y-b.p[1],o.zz-b.p[2]]}),S=this.sets[o.set];
    if(o.k!==C.base){if(Math.abs(z)===2){let p=b.pr.find(p=>this.free(p,C.base))||b.pr.find(p=>!p.d&&!p.w&&(p.q[0].k===C.base)!==(p.q[1].k===C.base)&&Math.random()<.5);if(!p)p=b.pr.find(p=>!p.d&&!p.w&&p.q[0].k!==C.base&&p.q[1].k!==C.base&&Math.random()<.12);if(!p)return false;const old=p.q;p.d=slot();p.q=[null,null];old.forEach((q,i)=>this.rel(q.k,b,p.s[i],o,c));if(S)S.n+=1;this.fl.push({c,b,t:0,k:o.k});return true;}
      for(const p of b.pr){if(p.d||p.w)continue;const i=p.q[0].k===C.base?0:p.q[1].k===C.base?1:-1;if(i<0)continue;const old=p.q[i].k;p.q[i]=slot();this.rel(old,b,p.s[i],o,c);this.fl.push({c,b,t:0,k:o.k});return true;}return false;}
    if(!CF.re)return false;/* 再生：高濃度的 Na⁺（H⁺、OH⁻）把原本抓住的換下來 */
    for(const p of b.pr){if(p.d){if(p.w){const k=p.d.k;p.q=[p.w,slot()];p.d=null;p.w=null;this.rel(k,b,p.s[0],o,c);this.fl.push({c,b,t:0,k:o.k});}else p.w=slot();return true;}const i=p.q[0]&&p.q[0].k!==C.base?0:p.q[1]&&p.q[1].k!==C.base?1:-1;if(i>=0){const k=p.q[i].k;p.q[i]=slot();this.rel(k,b,p.s[i],o,c);return true;}}return false;}
  unwait(){for(const C of this.col)for(const b of C.b)for(const p of b.pr)p.w=null;}
  leave(o){/* 流到燒杯 */const S=this.sets[o.set];if(S){S.n--;S.lm+=ION[o.k].lm;}if(o.k==='Ca'||o.k==='Mg')this.leak++;this.out[o.k]=(this.out[o.k]||0)+1;const op=o.k==='H'?'OH':o.k==='OH'?'H':0;if(op){const i=this.bk.findIndex(b=>b.k===op);if(i>=0){this.bk.splice(i,1);o.k='W';}}
    this.bk.push({k:o.k,x:rnd(.08,.92),y:0,ty:rnd(.1,.94),z:rnd(-.7,.7),ph:rnd(0,9)});while(this.bk.length>26){const i=this.bk.findIndex(b=>b.k==='W');this.bk.splice(i>=0&&this.bk.filter(b=>b.k==='W').length>12?i:0,1);}}
  step(dt){dt*=KIT.mol.k>0?1:0;if(!dt)return;dt*=this.fast;const n=Math.max(1,Math.ceil(dt/.035));for(let i=0;i<n;i++)this.sub(dt/n);}
  sub(dt){this.T+=dt;if(this.feed){this.nx-=dt;if(this.nx<=0){if(CF.re)this.spawnR();else this.spawn();this.nx+=CF.re?.5:(this.d===3?.62:1.15);}}
    for(const f of this.fl)f.t+=dt;this.fl=this.fl.filter(f=>f.t<.7);
    for(const C of this.col)for(const b of C.b)for(const p of b.pr){for(const q of[p.d,p.w,p.q[0],p.q[1]])if(q&&q.u<1)q.u=Math.min(1,q.u+dt/.42);}
    const D=[],two=this.col.length>1;for(const o of this.ion){if(o.nw!=null)o.nw=Math.max(0,o.nw-dt*.9);
      if(o.m==='meet'){o.u+=dt/.55;const e=sm(0,1,o.u);if(o.seg[0]==='c'){o.x=lerp(o.f[0],o.g[0],e);o.y=lerp(o.f[1],o.g[1],e);o.zz=lerp(o.f[2],o.g[2],e);}else o.s=lerp(o.f[0],o.g[0],e);if(o.u>=1){if(o.boss){o.k='W';o.z=0;o.m='flow';o.wn=1;}else D.push(o);}continue;}
      if(o.wn)o.wn=Math.max(0,o.wn-dt*1.1);
      if(o.m==='rel'){o.u+=dt/.5;const e=sm(0,1,o.u);o.x=clamp(lerp(o.f[0],o.g[0],e),-.93,.93);o.y=lerp(o.f[1],o.g[1],e);o.zz=lerp(o.f[2],o.g[2],e);if(o.u>=1)o.m='flow';continue;}
      if(o.seg[0]==='c'){const c=+o.seg[1],lim=this.gate===c?.1:this.hold&&c===1?4.75+(o.id%5)*.1:99;o.ph+=dt;o.x+=(Math.sin(o.ph*2.3+o.id)*.35+(o.y<.3?(o.lx-o.x)*2.6:0))*dt;if(this.d===3)o.zz+=(Math.cos(o.ph*1.9+o.id*2)*.35-o.zz*.12)*dt;const vy=(o.k==='W'?1.15:1)*.98;if(o.y<lim)o.y+=vy*dt;
        const R=.93,q=this.d===3?Math.hypot(o.x,o.zz):Math.abs(o.x);if(q>R){o.x*=R/q;o.zz*=R/q;}let got=false;for(const b of this.col[c].b){const dy=o.y-b.p[1];if(dy>.4||dy<-.4)continue;const dx=o.x-b.p[0],dz=o.zz-b.p[2],d=Math.hypot(dx,dy,dz)||1e-3,m=RB+(this.d===3?.02:.055);if(d<m){if(this.hit(o,b,c)){got=true;break;}if(this.d===3){/* 顆粒很密：順著表面滑 */const k=(m-d)/d*.35;o.x+=dx*k;o.zz+=dz*k;}else if(Math.abs(b.p[0])<.5||Math.abs(o.x)<Math.abs(b.p[0])+.16){const k=(m-d)/d;o.x+=dx*k+(Math.abs(b.p[0])>.5?-Math.sign(b.p[0]):dx>=0?1:-1)*dt*1.1;o.y+=dy*k;}}}
        if(got){D.push(o);continue;}if(o.y>=HC){if(CF.re&&two){o.seg='w'+c;o.s=0;}else{o.seg=c===0&&two?'mid':'out';o.s=0;}}continue;}
      const T=o.seg==='in'||o.seg[0]==='r'?T_IN:o.seg==='mid'?T_MID:T_OUT;o.s+=dt/T;if(o.s>=1){if(o.seg==='in'||o.seg[0]==='r'){o.y=0;o.s=0;o.seg='c'+(o.seg==='in'?0:o.seg[1]);}else if(o.seg==='mid'){o.y=0;o.s=0;o.seg='c1';}else{if(o.seg==='out')this.leave(o);D.push(o);}}}
    if(D.length){const s=new Set(D);this.ion=this.ion.filter(o=>!s.has(o));}
    if(two&&!this.hold&&!CF.re){/* H⁺ 遇到 OH⁻ 就變成水 */const hs=this.ion.filter(o=>o.k==='H'&&o.m==='flow'&&(o.seg==='c1'||o.seg==='out'));for(const o of this.ion){if(o.k!=='OH'||o.m!=='flow'||!hs.length)continue;let b=null,bd=this.trk?9:1.3;for(const h of hs){if(h.seg!==o.seg||h.m!=='flow')continue;const d=o.seg==='c1'?Math.hypot(h.x-o.x,h.y-o.y,h.zz-o.zz):Math.abs(h.s-o.s)*1.5;if(d<bd){bd=d;b=h;}}if(!b)continue;for(const q of[o,b]){q.m='meet';q.u=0;q.f=q.seg==='c1'?[q.x,q.y,q.zz]:[q.s];}const g=o.seg==='c1'?[(o.x+b.x)/2,Math.max(o.y,b.y),(o.zz+b.zz)/2]:[Math.max(o.s,b.s)];o.g=b.g=g;b.boss=true;for(const q of[o,b]){const S=this.sets[q.set];if(S)S.n--;}b.set0=b.set;b.set=null;}}
    for(const b of this.bk)b.y+=(b.ty-b.y)*Math.min(1,dt*.9);
    for(const k in this.sets){const S=this.sets[k];if(S.n<=0){this.done.push(S.lm);if(this.done.length>10)this.done.shift();delete this.sets[k];}}}
  cond(){if(CF.re||!this.done.length)return null;const s=WAT[CF.w].s,f=s.reduce((a,L)=>a+L.reduce((q,k)=>q+ION[k].lm,0),0)/s.length;return this.done.reduce((a,b)=>a+b,0)/this.done.length/f;}
  /* 目前這一步追蹤的離子 */
  tk(f){return this.ion.filter(o=>this.trk.includes(o.set)&&f(o));}}
/* ============ 一步一步 ============ */
const TWO=o=>Math.abs(o.z)===2,CAT=o=>o.z>0&&o.k!=='H'&&o.k!=='Na',nameW=()=>WAT[CF.w].n;
const STEPS={soft:[
  {n:'硬水流進樹脂管',go:S=>{S.clear();S.gate=0;S.trk=[S.spawn(),S.spawn()];},ok:S=>S.tk(CAT).every(o=>o.seg==='c0'&&o.y>.08)||!S.tk(CAT).length,say:()=>'硬水裡有 Ca²⁺、Mg²⁺。樹脂上固定著帶負電的 –SO₃⁻，原本吸著 <b>Na⁺</b>。',eq:'鈉型樹脂：R–Na'},
  {n:'Ca²⁺、Mg²⁺ 換成 Na⁺',go:S=>{S.gate=-1;},ok:S=>!S.tk(CAT).length,dl:1.1,say:()=>'<b>1 個 Ca²⁺（帶 2 個正電）換走 2 個 Na⁺</b>。Ca²⁺ 電荷多，被樹脂吸得比較緊，所以留在樹脂上。陰離子也帶負電，樹脂不抓，直接流過去。',eq:'Ca²⁺ ＋ 2 R–Na → R₂Ca ＋ 2 Na⁺'},
  {n:'軟水流出來',ok:S=>S.trk.every(i=>!S.sets[i]),dl:.4,say:()=>'流出來的水沒有 Ca²⁺、Mg²⁺，是<b>軟水</b>。但是水裡多了 Na⁺，離子沒有變少，所以<b>導電度幾乎不變</b>，不是純水。',eq:'流出：Na⁺ 和原本的陰離子'},
  {n:'用久了，樹脂飽和',go:S=>{S.trk=null;S.feed=true;S.leak=0;S.fast=S.d===3?9:6;},ok:S=>S.col[0].used()>.985&&S.leak>=3,end:S=>{S.feed=false;},say:()=>'由上往下，樹脂上的 Na⁺ 慢慢換光。全部變成 Ca²⁺、Mg²⁺ 之後就<b>抓不住新的</b>，硬水直接漏出來。',eq:'R–Na 用完 → 硬水漏過去'},
  {n:'用濃食鹽水再生',go:S=>{CF.re=true;S.clear();S.bk=[];S.done=[];S.feed=true;S.fast=S.d===3?7:3.5;},ok:S=>S.col[0].used()<.012,end:S=>{S.feed=false;S.unwait();},dl:1.5,say:()=>'倒入<b>濃食鹽水</b>：Na⁺ 的濃度非常高，反過來把 Ca²⁺、Mg²⁺ 換下來排掉，樹脂恢復成 R–Na，可以重複使用。',eq:'R₂Ca ＋ 2 Na⁺（濃）→ 2 R–Na ＋ Ca²⁺'}],
di:[
  {n:'水流進左管',go:S=>{S.clear();S.gate=0;S.trk=[S.spawn(),S.spawn()];},ok:S=>S.tk(o=>o.z>0&&o.k!=='H').every(o=>o.seg==='c0'&&o.y>.08),say:()=>'左管裝<b>陽離子交換樹脂 R–H</b>，吸著 H⁺；右管裝<b>陰離子交換樹脂 R′–OH</b>，吸著 OH⁻。',eq:'左管 R–H　右管 R′–OH'},
  {n:'左管：陽離子換成 H⁺',go:S=>{S.gate=-1;},ok:S=>!S.tk(o=>o.z>0&&o.k!=='H').length,dl:1.1,say:()=>'所有的<b>陽離子</b>都被左管抓住，換出 H⁺。二價的 Ca²⁺ 換出 2 個 H⁺，一價的 Na⁺ 換出 1 個。陰離子直接通過。',eq:'Ca²⁺ ＋ 2 R–H → R₂Ca ＋ 2 H⁺'},
  {n:'變成酸，流到右管',go:S=>{S.gate=1;},ok:S=>S.tk(o=>o.z).every(o=>o.seg==='c1'&&o.y>.06),say:()=>'從左管流出來的只有 H⁺ 和陰離子，等於<b>鹽酸、硫酸</b>，水是<b>酸性</b>。',eq:'左管流出：H⁺ ＋ Cl⁻、SO₄²⁻（酸性）'},
  {n:'右管：陰離子換成 OH⁻',go:S=>{S.gate=-1;S.hold=true;},ok:S=>!S.tk(o=>o.z<0&&o.k!=='OH').length,dl:1.3,say:()=>'<b>陰離子</b>被右管抓住，換出 OH⁻。電荷一樣要相等：1 個 SO₄²⁻ 換出 2 個 OH⁻，1 個 Cl⁻ 換出 1 個。',eq:'Cl⁻ ＋ R′–OH → R′–Cl ＋ OH⁻'},
  {n:'H⁺ 和 OH⁻ 變成水',go:S=>{S.hold=false;},ok:S=>!S.tk(o=>o.k==='H'||o.k==='OH').length&&!S.ion.some(o=>o.m==='meet'),dl:.5,say:()=>'換出來的 H⁺ 和 OH⁻ <b>數目剛好相等</b>，馬上結合成水。',eq:'H⁺ ＋ OH⁻ → H₂O'},
  {n:'流出去離子水',ok:S=>!S.ion.length,dl:.4,say:()=>'流出來的水幾乎沒有離子，叫<b>去離子水</b>，導電度大幅下降、燈泡不亮。'+(CF.glu?'<b>葡萄糖不帶電</b>，樹脂抓不到，還留在水裡。':'但是不帶電的東西（例如葡萄糖）、細菌除不掉。'),eq:'M⁺ ＋ X⁻ ＋ RH ＋ R′OH → RM ＋ R′X ＋ H₂O'},
  {n:'用久了，樹脂飽和',go:S=>{S.trk=null;S.feed=true;S.leak=0;S.lk=0;S.fast=S.d===3?9:6;},ok:S=>Math.min(S.col[0].used(),S.col[1].used())>.965&&(S.cond()||0)>.7,end:S=>{S.feed=false;},say:()=>'兩管的 H⁺、OH⁻ 都換光之後，離子直接漏出來，燈泡又亮了。',eq:'R–H、R′–OH 用完 → 離子漏過去'},
  {n:'再生：左鹽酸、右氫氧化鈉',go:S=>{CF.re=true;S.clear();S.bk=[];S.done=[];S.feed=true;S.fast=S.d===3?7:3.5;},ok:S=>S.col.every(c=>c.used()<.012),end:S=>{S.feed=false;S.unwait();},dl:1.5,say:()=>'兩管<b>分開</b>再生：左管用<b>鹽酸</b>提供 H⁺，右管用<b>氫氧化鈉</b>提供 OH⁻，把抓住的離子換下來排掉。',eq:'左：R₂Ca ＋ 2 H⁺ → 2 R–H ＋ Ca²⁺　　右：R′–Cl ＋ OH⁻ → R′–OH ＋ Cl⁻'}]};
const SM={f:new Sim(2),s:null},ST=()=>STEPS[CF.dev];
const snap=S=>structuredClone({col:S.col.map(c=>c.b.map(b=>b.pr)),ion:S.ion,bk:S.bk,sets:S.sets,done:S.done,si:S.si,i:S.i,trk:S.trk,hold:S.hold,gate:S.gate,re:CF.re,T:S.T});
const back=(S,q)=>{q=structuredClone(q);S.col.forEach((c,j)=>c.b.forEach((b,i)=>b.pr=q.col[j][i]));Object.assign(S,{ion:q.ion,bk:q.bk,sets:q.sets,done:q.done,si:q.si,i:q.i,trk:q.trk,hold:q.hold,gate:q.gate,fl:[]});CF.re=q.re;S.run=S.auto=S.feed=false;S.fast=1;};
function endStep(S){const s=ST()[S.i];s.end&&s.end(S);S.run=false;S.fast=1;S.wait=0;}
function next(S){if(S.run){/* 直接看結果 */let n=0;while(S.run&&n++<9000)adv(S,.05);return;}if(S.auto){S.auto=false;S.feed=false;S.fast=1;S.ion=[];}if(S.i>=ST().length-1){CF.re=false;S.reset();}else if(S.i<0&&S.ion.length)S.clear();S.snap[S.i+1]=snap(S);S.i++;const s=ST()[S.i];CF.re=CF.re&&!!s.end;s.go&&s.go(S);S.run=true;S.wait=0;}
function adv(S,dt){S.step(dt);if(S.run){if(ST()[S.i].ok(S)){S.wait+=dt;if(S.wait>=(ST()[S.i].dl||.25)){endStep(S);sync();}}else S.wait=0;}}
/* ============ 放大一個交換位置：每個角色在每一步的位置（平面與 3D 共用） ============ */
const MO={i:0,u:1,run:false,T:0};
const MSET=()=>{const an=CF.kind==='an',H=CF.dev==='di',b=an?'OH':H?'H':'Na',big=an?'SO4':'Ca',co=an?(CF.dev==='di'?'H':'Na'):'Cl';const S1=[7.35,2.75,0],S2=[7.35,6.25,0],mid=[7.1,4.5,.25],
  A_=[{k:big,p:[[12,-1.6,.6],[10.6,3.4,.5],[9,4.5,.3],mid,mid,mid,[11.6,12.6,.4]],w:[6,6,4,0,0,0,6],id:'x'},
  {k:b,p:[S1,S1,S1,[9.6,2.2,.8],[10.4,12.6,.8],0,0],w:[0,0,0,4,4,0,0]},{k:b,p:[S2,S2,S2,[9.5,7.1,-.6],[9.4,13,-.4],0,0],w:[0,0,0,4,4,0,0]},
  {k:co,p:[[13.2,-2.4,-.6],[13.4,2.4,-.6],[13.5,3.6,-.6],[13.4,5.2,-.6],[13.2,12.8,-.6],0,0],w:[0,0,0,0,0,0,0]},{k:co,p:[[14.4,-3.6,.3],[14.4,4.4,.3],[14.4,5.4,.3],[14.4,6.8,.3],[14.2,13.4,.3],0,0],w:[0,0,0,0,0,0,0]}];
  /* 再生：一大群 */const rc=an?'Na':'Cl';for(let i=0;i<6;i++){const s=[[10.2,2],[11.8,3.4],[10.4,5.2],[12.2,6.2],[10.8,7.6],[12.8,1.4]][i];A_.push({k:b,p:[0,0,0,0,[s[0],s[1]-11,(i%3-1)*.7],[s[0],s[1],(i%3-1)*.7],i===0?S1:i===2?S2:[s[0],s[1]+(i<5?1.2:2),(i%3-1)*.7]],w:[0,0,0,0,0,0,0]});A_.push({k:rc,p:[0,0,0,0,[s[0]+2,s[1]-11.4,(i%3-1)*-.7],[13.3+(i%2)*1.2,1+i*1.35,(i%3-1)*-.7],[13.3+(i%2)*1.2,1.7+i*1.35,(i%3-1)*-.7]],w:[0,0,0,0,0,0,0]});}
  return A_;};
const MST=()=>{const an=CF.kind==='an',H=CF.dev==='di',b=an?'OH⁻':H?'H⁺':'Na⁺',x=an?'SO₄²⁻':'Ca²⁺',g=an?'–N(CH₃)₃⁺':'–SO₃⁻',r=an?'氫氧化鈉':H?'鹽酸':'濃食鹽水',c=an?'負':'正',o=an?'正':'負',co=an?ION[CF.dev==='di'?'H':'Na'].t:'Cl⁻';return[
  {n:'樹脂的一小段',say:`左邊是樹脂的<b>聚苯乙烯骨架</b>（不溶於水），上面用共價鍵接著帶${o}電的 <b>${g}</b>，跑不掉；旁邊吸著可以交換的 <b>${b}</b>。`},
  {n:`${x} 帶著水分子進來`,say:`${x} 被一圈水分子包住，跟著水流進樹脂的孔洞。${co} 的電性和 ${g} 相同，互相排斥，不會被抓。`},
  {n:'被兩個 '+g+' 吸引',say:`${x} 帶 2 個${c}電，和 ${g} 的吸引力比 ${b} 強，一邊靠近一邊甩掉身上的水分子。`},
  {n:`換下 2 個 ${b}`,say:`${x} 卡在兩個 ${g} 中間，原本的 <b>2 個 ${b}</b> 被換到水裡。進去 2 個${c}電，出來也是 2 個${c}電，<b>電荷守恆</b>。`},
  {n:`${b} 跟著水流走`,say:H?(an?`換出的 OH⁻ 和左管來的 H⁺ 結合成水。`:`換出的 H⁺ 跟著 Cl⁻ 流到右管。`):`Na⁺ 跟著水流出去，水就軟化了。${x} 留在樹脂上。`},
  {n:`再生：倒入${r}`,say:`${r}裡有<b>非常多的 ${b}</b>，擠滿整個孔洞。`},
  {n:`${x} 被換下來`,say:`${x} 雖然吸得緊，但是 ${b} 的數量太多，一直來搶位置，${x} 就被換下來排掉，樹脂又能用了。`}];};
/* ============ 控制 ============ */
const cur=()=>B.cur==='ix3'?SM.s:SM.f,SAY0={soft:'鈉型樹脂：把硬水的 Ca²⁺、Mg²⁺ 換成 Na⁺。按「下一步」追蹤一組離子，或按「一直流」。',di:'兩管串聯：先抓陽離子、再抓陰離子，流出來的是去離子水。按「下一步」追蹤一組離子，或按「一直流」。'};
function sync(){for(const p of['f','s']){const S=SM[p],ml=CF.zoom==='mol';if(!S&&!ml)continue;const L=ml?MST():ST(),i=ml?MO.i:S.i,run=ml?MO.run:S.run,last=i>=L.length-1&&!run;$(p+'Nx').textContent=run?'直接看結果 ▸▸':last?'從頭再來':'下一步：'+L[i+1].n;$(p+'Bk').disabled=i<(ml?1:0)||(S&&S.auto&&!ml);$(p+'Go').hidden=ml;$(p+'Go').textContent=S&&S.auto?'❚❚ 停':'▶ 一直流';
    segSet($(p+'V'),String(CF.sp));segSet($(p+'Dv'),CF.dev);segSet($(p+'Z'),CF.zoom);segSet($(p+'K'),CF.kind);$(p+'K').hidden=!ml||CF.dev==='soft';$(p+'Wt').querySelectorAll('button').forEach(b=>{const v=b.dataset.v;b.hidden=v==='re'?false:!WAT[v].d.includes(CF.dev);if(v==='re')b.textContent=CF.dev==='soft'?'濃食鹽水（再生）':'鹽酸、氫氧化鈉（再生）';});segSet($(p+'Wt'),CF.re?'re':CF.w);for(const q of['Wt','Us'])$(p+q).parentElement.style.display=ml?'none':'';for(const q of['Gl','Bu','Wl'])if($(p+q))($(p+q).closest('label')||$(p+q)).style.display=ml?'none':'';$(p+'Gl').checked=CF.glu;$(p+'Bu').checked=CF.bulb;$(p+'Lb').checked=CF.lab;
    $(p+'Say').innerHTML=ml?L[i].say:S.auto?(CF.re?ST()[ST().length-1].say():autoSay(S)):i<0?SAY0[CF.dev]:L[i].say();}}
const autoSay=S=>{const u=Math.max(...S.col.map(c=>c.used()));return u>.97?ST()[CF.dev==='soft'?3:6].say():CF.dev==='soft'?'硬水一直流：Ca²⁺、Mg²⁺ 從上面開始一顆一顆占住樹脂，流出來的是 Na⁺。':'水一直流：左管換出 H⁺，右管換出 OH⁻，在右管裡結合成水。';};
const soak=()=>[SM.f,SM.s].filter(Boolean),resetAll=()=>{CF.re=false;soak().forEach(S=>S.reset());soak().forEach(S=>S.snap=[]);MO.i=0;MO.u=1;MO.run=false;};
for(const p of['f','s']){const S=()=>SM[p];$(p+'Nx').onclick=()=>{if(CF.zoom==='mol'){if(MO.run){MO.u=1;MO.run=false;}else if(MO.i>=6){MO.i=0;MO.u=1;}else{MO.i++;MO.u=0;MO.run=true;}}else next(S());sync();kick();};
  $(p+'Bk').onclick=()=>{if(CF.zoom==='mol'){MO.run=false;MO.i=Math.max(0,MO.i-1);MO.u=1;}else{const s=S();if(s.i>=0&&s.snap[s.i]){const q=s.snap[s.i];back(s,q);}}sync();kick();};
  $(p+'Go').onclick=()=>{const s=S();if(s.auto){s.auto=s.feed=false;}else{if(s.run)endStep(s);if(s.i>=0&&!CF.re)s.trk=null;s.i=-1;s.hold=false;s.gate=-1;s.fast=1;s.auto=s.feed=true;}sync();kick();};
  $(p+'Re').onclick=()=>{resetAll();sync();kick();};segOn($(p+'V'),v=>{CF.sp=+v;sync();kick();});
  segOn($(p+'Dv'),v=>{CF.dev=v;if(!WAT[CF.w].d.includes(v))CF.w='perm';if(v==='soft')CF.kind='cat';resetAll();S3.fit=0;S3.mk='';sync();kick();});segOn($(p+'Z'),v=>{CF.zoom=v;S3.fit=0;S3.mk='';sync();kick();});segOn($(p+'K'),v=>{CF.kind=v;MO.i=0;MO.u=1;MO.run=false;S3.mk='';sync();kick();});
  segOn($(p+'Wt'),v=>{const s=S();if(v==='re'){CF.re=true;s.run=false;s.clear();s.bk=[];s.done=[];s.i=-1;s.auto=s.feed=true;s.fast=2;}else{if(CF.re)soak().forEach(q=>{q.unwait();q.clear();q.bk=[];});CF.re=false;CF.w=v;s.run=false;s.i=-1;s.done=[];s.clear();s.fast=1;}sync();kick();});
  $(p+'Gl').onchange=e=>{CF.glu=e.target.checked;sync();kick();};$(p+'Bu').onchange=e=>{CF.bulb=e.target.checked;sync();kick();};$(p+'Lb').onchange=e=>{CF.lab=e.target.checked;sync();kick();};
  KIT.slider(p+'Us',v=>{const s=S();if(!s)return;s.run=false;s.i=-1;s.trk=null;s.done=[];const L=[];WAT[CF.w].s.forEach(q=>L.push(...q));const cat=L.filter(k=>ION[k].z>0),an=L.filter(k=>ION[k].z<0);s.col.forEach((c,j)=>c.fill(v/100,j?an:cat));sync();},v=>v+'%');}
const tickIx=(S,dt)=>{dt=Math.min(.05,dt);if(CF.zoom==='mol'){MO.T+=dt*KIT.mol.on;if(MO.run){MO.u=Math.min(1,MO.u+dt/3*CF.sp);if(MO.u>=1){MO.run=false;sync();}}return true;}
  if(S.run||S.auto||S.ion.length||S.fl.length)adv(S,(S.run||S.auto||S.ion.length)?((S.run||S.auto)?dt*CF.sp:0):0);S.tw=(S.tw||0)+dt*KIT.mol.on;for(const b of S.bk)b.y+=(b.ty-b.y)*Math.min(1,dt*.9);return true;};
/* 每個角色現在的位置：[{k,x,y,z,w（水合的水分子數）,a（透明度）}] */
const actors=()=>{const i=MO.i,u=MO.u,e=sm(0,1,u);return MSET().map((a,j)=>{const q=a.p[i],p=i?a.p[i-1]:q;if(!q&&!p)return null;if(!q||(!p&&!q))return null;let P=q,al=1;if(i&&p){const s=clamp(e*1.35-(j%4)*.08,0,1),k=s*s*(3-2*s);P=[0,1,2].map(d=>lerp(p[d],q[d],k));if(i===3&&j>0&&j<3)P[0]+=Math.sin(k*Math.PI)*.5;}else if(i&&!p)al=e;return{k:a.k,x:P[0],y:P[1],z:P[2],w:lerp(i&&p?a.w[i-1]:a.w[i],a.w[i],e),a:al,j,id:a.id};}).filter(Boolean);};
