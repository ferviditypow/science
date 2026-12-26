const B=KIT.benches(['w2','w3','m2','m3'],[]);const {DRAW,TICK,UI,kick}=B;
/* ============ 去汙：模擬（平面 dim 2、立體 dim 3 共用） ============ 座標 y 往上，布在 y＝0、水面 y＝YS */
const CF={k:'soap',w:'soft',lab:true},YS=6.3,TL=1.12,YB=.0;
const isHard=()=>CF.w==='hard'&&CF.k==='soap';
const sph=(i,n)=>{const y=1-2*(i+.5)/n,a=i*2.39996;return[Math.acos(clamp(y,-1,1)),a];};
class Wash{constructor(d){this.d=d;this.reset();}
  reset(){const d=this.d,n=d===2?[13,12,24]:[30,26,84];this.nm=n;this.m=[];let id=0;n.forEach((c,r)=>{for(let i=0;i<c;i++)this.m.push({r,i,id:id++,on:false,x:rnd(-8,8),y:YS+2,z:d===3?rnd(-2.2,2.2):0,a:rnd(0,6),b:d===3?rnd(-1,1):0,vx:0,vy:0,ph:rnd(0,9),dl:i*.045+r*.05,g:0});});
    this.ca=[];if(CF.w==='hard')for(let i=0;i<(d===2?20:62);i++)this.ca.push({x:-8.4+16.8*((.5+i*.7549)%1),y:.9+4.9*((.5+i*.5698)%1),z:d===3?rnd(-2.2,2.2):0,ph:rnd(0,9),on:true});this.sc=[];this.t=0;this.ph=0;this.q=0;this.lift=0;this.sp=0;this.rub=0;this.rin=0;this.mol=0;this.ct=0;this.free=0;}
  oil(){const q=sm(0,1,this.q),th=lerp(1.18,Math.PI,q),R1=1.32,f=this.d===2?t=>t-Math.sin(t)*Math.cos(t):t=>{const c=-Math.cos(t);return(2+c)*0+(2-3*Math.cos(t)+Math.cos(t)**3)/4*Math.PI;};const R=R1*(this.d===2?Math.sqrt(Math.PI/f(th)):Math.cbrt(Math.PI/f(th))),c=-R*Math.cos(th);const y=YB+c+this.lift*2.35,s=sm(0,1,this.sp),r3=lerp(R,R1*(this.d===2?.62:.74),s),dx=this.rin*22,O=[[-3.1,.55,.6],[.2,-.55,-.7],[3.6,.8,.4]];if(this.rin>=1)return[];
    if(s<=0)return[{x:dx,y,z:0,R,th}];return O.map((o,i)=>({x:o[0]*s+dx+Math.sin(this.t*.7+i*2)*.14*s,y:y+o[1]*s+Math.cos(this.t*.6+i)*.12*s,z:this.d===3?o[2]*s*1.6:0,R:r3,th:Math.PI}));}
  tgt(m){const d3=this.d===3,p=this.ph,n=this.nm;if(this.rin>0)return null;
    if(m.r===0&&p>=2){const x=d3?-8.2+16.4*((m.i*.618034)%1):-8.2+16.4*(m.i+.5)/n[0],z=d3?-2.3+4.6*(m.i+.5)/n[0]:0;return[x,YS-.06,z,Math.PI/2,0];}
    if(m.r===1&&p>=2){const c=[-6.5,3.7,0],R=TL+.16;if(d3){const[f,l]=sph(m.i,n[1]),u=[Math.sin(f)*Math.cos(l),Math.cos(f),Math.sin(f)*Math.sin(l)];return[c[0]+u[0]*R,c[1]+u[1]*R,c[2]+u[2]*R,null,null,u.map(v=>-v)];}const a=m.i/n[1]*TAU;return[c[0]+Math.cos(a)*R,c[1]+Math.sin(a)*R,0,a+Math.PI,0];}
    if(m.r===2&&p>=3){const D=this.oil();if(!D.length)return null;const L=D.length,k=m.i%L,o=D[k],j=Math.floor(m.i/L),c=Math.ceil((n[2]-k)/L);let u;if(d3){const[f0,l]=sph(j,c),f=f0*Math.min(1,(o.th-.12)/Math.PI);u=[Math.sin(f)*Math.cos(l),Math.cos(f),Math.sin(f)*Math.sin(l)];}else{const tt=o.th-.2*(o.th<3.1?1:0),f=L===1?lerp(-tt,tt,(j+.5)/c):(j+.5)/c*TAU;u=[Math.sin(f),Math.cos(f),0];}const H=o.R+.13;return[o.x+u[0]*H,o.y+u[1]*H,o.z+u[2]*H,Math.atan2(-u[1],-u[0]),0,u.map(v=>-v)];}return null;}
  step(dt){dt*=KIT.mol.on;if(!dt)return;this.t+=dt;const p=this.ph;if(p>=1)this.ct+=dt;if(this.go==='mol')this.mol=Math.min(1,this.mol+dt/1.6);
    if(this.go==='rub'){this.rub=Math.min(1,this.rub+dt*2);this.q=Math.min(1,this.q+dt/3.6);if(this.q>=1)this.lift=Math.min(1,this.lift+dt/1.6);}else this.rub=Math.max(0,this.rub-dt*2);
    if(this.go==='weak'){this.rub=Math.min(1,this.rub+dt*2);this.q=Math.min(.14,this.q+dt/20);this.wk=(this.wk||0)+dt;if(this.wk>3.2)this.go='';}
    if(this.go==='split')this.sp=Math.min(1,this.sp+dt/2.6);if(this.go==='rinse')this.rin=Math.min(1,this.rin+dt/3.4);
    for(const m of this.m){if(m.g)continue;if(!m.on){if(p>=1&&this.ct>m.dl*.8){m.on=true;m.y=YS+rnd(.6,1.6);m.vy=-2.6;m.x=rnd(-7.5,7.5);}else continue;}
      if(this.rin>0){m.x+=dt*(5+3*h01(m.id,3))*Math.min(1,this.rin*4);m.y+=Math.sin(this.t*3+m.id)*.3*dt;continue;}
      const T=this.ct>m.dl*.8+.7||p>2?this.tgt(m):null;if(T){const k=1-Math.exp(-dt*2.6);m.x+=(T[0]-m.x)*k;m.y+=(T[1]-m.y)*k;m.z+=(T[2]-m.z)*k;if(T[5]){m.u=T[5];}else m.u=null;if(T[3]!=null){let e=T[3]-m.a;e=Math.atan2(Math.sin(e),Math.cos(e));m.a+=e*k;}m.b+=(0-m.b)*k;m.w=1;if(m.u){m.dv=m.dv||[Math.cos(m.a),Math.sin(m.a),0];for(let i=0;i<3;i++)m.dv[i]+=(m.u[i]-m.dv[i])*k;const l=Math.hypot(...m.dv)||1;m.dv=m.dv.map(v=>v/l);}else m.dv=null;}
      else{m.w=0;m.dv=null;m.ph+=dt;m.vx+=rnd(-1,1)*dt*3.4;m.vy+=rnd(-1,1)*dt*3.4;const f=Math.exp(-dt*1.6);m.vx*=f;m.vy*=f;m.x+=m.vx*dt;m.y+=m.vy*dt;m.a+=Math.sin(m.ph*.8+m.id)*.6*dt;if(m.y>YS-.5){m.vy-=dt*4;}if(m.y<1.2)m.vy+=dt*3;m.x=clamp(m.x,-8.6,8.6);if(p>=1&&p<3&&Math.abs(m.x)<2.4&&m.y<3.2)m.vy+=dt*4;m.z=clamp(m.z,-2.4,2.4);}}
    /* 硬水：每個 Ca²⁺ 抓 2 個肥皂 → 皂垢 */if(isHard()&&p>=2){this.cn=(this.cn||0)-dt;if(this.cn<=0){const c=this.ca.find(c=>c.on&&!c.b),L=this.m.filter(m=>m.on&&!m.g&&!m.hd);if(c&&L.length>(this.d===2?9:24)){L.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y,a.z-c.z)-Math.hypot(b.x-c.x,b.y-c.y,b.z-c.z));c.b=L.slice(0,2).map(m=>m.id);c.u=0;L.slice(0,2).forEach(m=>{m.hd=1;m.f=[m.x,m.y,m.z];});}this.cn=this.d===2?.2:.08;}}
    for(const c of this.ca){if(!c.on)continue;if(this.rin>0){c.x+=dt*7;continue;}if(c.b){c.u+=dt/.8;const e=sm(0,1,c.u);c.b.forEach((id,i)=>{const m=this.m[id];m.x=lerp(m.f[0],c.x+(i?.26:-.26),e);m.y=lerp(m.f[1],c.y,e);m.z=lerp(m.f[2],c.z,e);m.a=lerp(m.a,i?0:Math.PI,e*.3);m.dv=null;});if(c.u>=1){c.on=false;c.b.forEach(id=>this.m[id].g=1);const k=this.sc.length;this.sc.push({x:c.x,y:c.y,z:c.z,t:0,ty:k%5===4?.7:YS-.05-.18*(k%3),ph:rnd(0,9),tx:c.x});}}else{c.ph+=dt;c.x+=Math.sin(c.ph*.9)*.22*dt;c.y+=Math.cos(c.ph*.7)*.22*dt;}}
    for(const s of this.sc){s.t+=dt;if(this.go==='float'||this.flo){this.flo=1;s.y+=(s.ty-s.y)*Math.min(1,dt*.9);}s.x+=Math.sin(s.ph+this.t*.5)*.05*dt;}}
  still(){return this.m.every(m=>m.on)&&this.ct>5.2;}}
const KEYW=['m','ca','sc','ph','q','lift','sp','rub','rin','mol','ct','go','cn','flo','wk'];
const nmK=()=>CF.k==='soap'?'肥皂':'合成清潔劑',MOLS={n:'認識一個分子',go:S=>{S.ph=0;S.mol=0;S.go='mol';},ok:S=>S.mol>=1,dl:.6,say:()=>CF.k==='soap'?'一個肥皂分子有兩端：長長的碳鏈<b>親油、不親水</b>；帶負電的 –COO⁻ <b>親水</b>。':'合成清潔劑（直鏈苯磺酸鈉）也有兩端：長碳鏈和苯環<b>親油</b>；帶負電的 –SO₃⁻ <b>親水</b>。',eq:'一端親油、一端親水'};
const STW=()=>isHard()?[MOLS,
  {n:'放進硬水：Ca²⁺ 抓走肥皂',go:S=>{S.go='';S.ph=2;},ok:S=>S.ct>3&&!S.ca.some(c=>c.on&&c.b)&&S.m.filter(m=>m.on&&!m.g&&!m.hd).length<=(S.d===2?9:24),dl:.6,say:()=>'硬水裡的 <b>1 個 Ca²⁺ 會抓住 2 個肥皂分子</b>，變成不溶於水的<b>皂垢</b>。',eq:'2 C₁₇H₃₅COO⁻ ＋ Ca²⁺ → (C₁₇H₃₅COO)₂Ca↓'},
  {n:'皂垢浮在水面、沾在布上',go:S=>{S.go='float';S.ph=3;},ok:S=>S.sc.every(s=>Math.abs(s.y-s.ty)<.15),dl:.6,say:()=>'灰白色的皂垢浮在水面，也會沾在衣服上，所以洗完反而髒髒的。',eq:'皂垢不溶於水'},
  {n:'剩下的太少，洗不乾淨',go:S=>{S.go='weak';S.wk=0;},ok:S=>S.go==='',dl:.4,say:()=>'剩下的肥皂太少，包不住油汙，搓了還是黏在布上。要先<b>軟化硬水</b>，或改用<b>合成清潔劑</b>（不會和 Ca²⁺ 變成沉澱）。',eq:'硬水降低肥皂的去汙力'}]:[MOLS,
  {n:'放進水裡：排成一層、聚成微胞',go:S=>{S.go='';S.ph=2;},ok:S=>S.still(),dl:.5,say:()=>`${nmK()}一到水裡，親油端就想躲開水：有的在<b>水面</b>把親油端伸到空氣中，讓水的<b>表面張力變小</b>，容易滲進布的纖維；有的聚成一團，親油端朝內，叫<b>微胞</b>。${CF.w==='hard'?'硬水裡的 Ca²⁺ 不會讓它沉澱。':''}`,eq:'親油端躲開水 → 表面張力變小、形成微胞'},
  {n:'親油端插進油汙',go:S=>{S.go='';S.ph=3;S.ct=9;},ok:S=>{const L=S.m.filter(m=>m.r===2);return L.every(m=>{const t=S.tgt(m);return t&&Math.hypot(t[0]-m.x,t[1]-m.y,t[2]-m.z)<.3;});},dl:.6,say:()=>'<b>親油端插進油汙</b>，親水端留在外面的水裡，把油汙的表面包起來。',eq:'親油端插進油，親水端留在水裡'},
  {n:'搓洗：油汙捲起來，離開布',go:S=>{S.go='rub';},ok:S=>S.lift>=1,dl:.5,say:()=>'搓洗的時候，油汙被親水端往水裡拉，和布接觸的地方<b>越來越小</b>，最後捲成一顆球，離開纖維。',eq:'油汙和布的接觸面越來越小 → 脫離'},
  {n:'分成小油滴，互相排斥（乳化）',go:S=>{S.go='split';},ok:S=>S.sp>=1,dl:1.2,say:()=>'大油滴分散成<b>小油滴</b>，表面都是親水端的<b>負電</b>，小油滴<b>互相排斥</b>，不會再黏在一起，穩定地懸浮在水中，這就是<b>乳化</b>。',eq:'表面都帶負電 → 互相排斥 → 乳化'},
  {n:'用水沖掉',go:S=>{S.go='rinse';},ok:S=>S.rin>=1,dl:.4,say:()=>'小油滴跟著水一起被沖走，布就乾淨了。',eq:'油滴跟著水流走'}];
const W2=new Wash(2);let W3=null;const R2=new Runner(W2,STW,KEYW,()=>syncW());let R3=null;
const DW=()=>`選清潔劑和水，按「下一步」看油汙怎麼被洗掉。`;
function syncW(){R2.ui(['a'],DW());if(R3)R3.ui(['b'],DW());for(const p of['a','b']){segSet($(p+'K'),CF.k);segSet($(p+'W'),CF.w);$(p+'Lb').checked=CF.lab;}}
const both=f=>[R2,R3].forEach(r=>r&&f(r));R2.bind(['a']);
for(const p of['a','b']){segOn($(p+'K'),v=>{CF.k=v;both(r=>r.reset());syncW();kick();});segOn($(p+'W'),v=>{CF.w=v;both(r=>r.reset());syncW();kick();});$(p+'Lb').onchange=e=>{CF.lab=e.target.checked;syncW();kick();};}
const HC_=()=>CF.k==='soap'?'#4f9dff':'#ffb13d',LGW=()=>{const L=[[HC_(),'親水端 '+(CF.k==='soap'?'–COO⁻':'–SO₃⁻')],['#ffe2a0','親油端（碳鏈）'],['#c98a2b','油汙']];if(CF.w==='hard')L.push(['#ffcf33','Ca²⁺']);if(isHard())L.push(['#b9b3a2','皂垢']);return L;};
/* 清潔劑分子的球棒座標（放大看一個分子用）：[元素, x, y, z] 與鍵 */
const MOLG=()=>{const at=[],bd=[],C=(x,y,z=0)=>at.push(['C',x,y,z])-1,H=(i,x,y,z)=>{const a=at[i];at.push(['H',a[1]+x,a[2]+y,a[3]+z]);bd.push([i,at.length-1]);};let p=-1;const n=CF.k==='soap'?17:12,x0=CF.k==='soap'?-7.4:-7.7,dx=CF.k==='soap'?.72:.74;for(let i=0;i<n;i++){const u=i%2?1:-1,c=C(x0+i*dx,u*.24);if(p>=0)bd.push([p,c]);for(const z of[-1,1])H(c,0,u*.36,z*.46);if(!i)H(c,-.5,-.2,0);p=c;}
  let x=x0+n*dx;if(CF.k==='soap'){const c=C(x+.05,-.05);bd.push([p,c]);for(const s of[-1,1]){at.push(['O',x+.62,s*.62-.05,0]);bd.push([c,at.length-1,s>0?2:1]);}at.push(['Na',x+2.5,-.1,0]);}
  else{const R=.78,cx=x+R+.05,r=[];for(let k=0;k<6;k++){const a=Math.PI-k*TAU/6;r.push(C(cx+Math.cos(a)*R,Math.sin(a)*R));}bd.push([p,r[0]]);r.forEach((c,k)=>{bd.push([c,r[(k+1)%6],k%2?1:2]);if(k!==0&&k!==3){const a=at[c];at.push(['H',cx+(a[1]-cx)*1.62,a[2]*1.62,0]);bd.push([c,at.length-1]);}});at.push(['S',cx+R+.85,0,0]);const s=at.length-1;bd.push([r[3],s]);for(const[a,b,z]of[[.35,.78,.3],[.35,-.78,.3],[.6,0,-.72]]){at.push(['O',at[s][1]+a,b,z]);bd.push([s,at.length-1]);}at.push(['Na',at[s][1]+2.6,0,0]);}return{at,bd};};
const EC={C:['#8a97a9',.3],H:['#eef4ff',.17],O:['#ff5a4e',.34],S:['#ffd03a',.42],Na:['#b795ff',.44],N:['#5f80ff',.34]};
