const BENCH=['n2','n3','f2','f3','a2','a3'];const B=KIT.benches(BENCH,[]);const {DRAW,TICK,UI,kick}=B;const CF={lab:true,ov:1};
/* 左右兩排名稱，自動排開不重疊。L：{t, q:[畫面 x, y], sd:0 左 1 右, c} */
function lab2(g,a,L,xl,xr,top,bot){const f=fs();for(const sd of[0,1]){const it=L.filter(o=>o.sd===sd).sort((p,q)=>p.q[1]-q.q[1]),gp=f*2.2;let y=top-gp;it.forEach(o=>{o.y=Math.max(y+gp,o.q[1]);y=o.y;});let lim=bot;for(let i=it.length-1;i>=0;i--){it[i].y=Math.min(it[i].y,lim);lim=it[i].y-gp;}it.forEach(o=>{const x=sd?xr:xl;lead(g,x+(sd?-f*.5:f*.5),o.y,o.q[0],o.q[1],o.c||INK);tx(g,o.t,x,o.y,{align:sd?'left':'right',col:o.c||INK,size:a.nar?.92:1.1,w:700,pill:'rgba(6,20,40,.62)'});});}}
const cols=(a,s)=>{const f=fs();return a.nar?[f*5.6,a.W-f*5.6]:[Math.max(f*9,a.W/2-s*6.2),Math.min(a.W-f*9,a.W/2+s*6.2)];};
/* ============ 花：授粉、花粉管、受精、結果 ============ */
const YC=2.1,MALE='#ffe27a',FEM='#c9f28c';
const OVU=()=>CF.ov>1?[[-.4,1.42],[.4,1.42],[-.43,.6],[.43,.6]]:[[0,.95]],OVR=()=>CF.ov>1?.3:.5;
const ANT=[[-2.55,3.15],[-1.6,3.8],[1.6,3.8],[2.55,3.15]],LAND=j=>{const n=OVU().length;return n>1?(j-1.5)*.13:0;};
/* 花粉管：從柱頭經過花柱，到胚珠下面的卵細胞 */
let TB=null;const TUBE=()=>TB||(TB=OVU().map(([x,y],j)=>{const r=OVR(),n=OVU().length,lx=LAND(j),sg=n>1?(x<0?1:-1):1,c=new THREE.CatmullRomCurve3([[lx,4.62],[lx*.5,4.2],[lx*.35,3],[lx*.4,2.02],[x+sg*(r+.12),y+r*.6],[x+sg*(r+.12),y-r*.45],[x+sg*r*.55,y-r-.08],[x,y-r*.6]].map(p=>V(p[0],p[1],0)),false,'centripetal');c.pts=c.getSpacedPoints(70);return c;}));
const EGG=j=>{const[x,y]=OVU()[j],r=OVR();return[x,y-r*.42,r*.3];};
/* 蜜蜂的位置（p：0～1） */
const BEE=p=>{const A=[-7.6,6.6],S_=[-.05,5.02],N=[1.62,4.32],Z=[7.8,7];const L=(a,b,t,h)=>{t=sm(0,1,t);return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+Math.sin(t*Math.PI)*h];};return p<.35?L(A,S_,p/.35,.9):p<.55?S_:p<.72?L(S_,N,(p-.55)/.17,.7):p<.84?N:L(N,Z,(p-.84)/.16,.6);};
class Flo{constructor(){this.reset();}reset(){Object.assign(this,{rip:0,pol:0,tube:0,fer:0,fr:0,go:'',t:0,zm:0});}
  step(dt){this.t+=dt;const g=this.go,up=(k,T)=>{this[k]=Math.min(1,this[k]+dt/T);};if(g==='rip')up('rip',2.2);if(g==='pol')up('pol',5);if(g==='tube')up('tube',6);if(g==='fer')up('fer',4);if(g==='fr')up('fr',6.5);
    const z=(g==='tube'&&this.tube>.42)||g==='fer'?1:0;this.zm+=(z-this.zm)*Math.min(1,dt*1.5);}}
const KEYF=['rip','pol','tube','fer','fr','go','zm'];
const STF=()=>[{n:'花粉成熟',go:S=>{S.go='rip';},ok:S=>S.rip>=1,dl:.4,say:'<b>雄蕊</b>頂端的<b>花藥</b>成熟後裂開，露出一粒一粒的<b>花粉</b>。每一粒花粉裡面都帶著<b>精細胞</b>。',eq:'雄蕊＝花絲＋花藥　　花藥製造花粉'},
  {n:'授粉',go:S=>{S.go='pol';},ok:S=>S.pol>=1,dl:.4,say:'蜜蜂身上沾著<b>別朵花</b>的花粉，停在<b>柱頭</b>上，花粉就黏住了。花粉落到柱頭上，叫做<b>授粉</b>。這時候還<b>沒有受精</b>。',eq:'授粉：花粉 → 雌蕊的柱頭'},
  {n:'長出花粉管',go:S=>{S.go='tube';},ok:S=>S.tube>=1,dl:.5,say:()=>'花粉長出<b>花粉管</b>，穿過花柱，一路伸到子房裡的<b>胚珠</b>。精細胞沿著花粉管往下走，所以<b>不需要水</b>。'+(CF.ov>1?'<b>一個胚珠要一條花粉管</b>：有 4 個胚珠，就要 4 粒花粉。':''),eq:'花粉管把精細胞送到胚珠'},
  {n:'受精',go:S=>{S.go='fer';},ok:S=>S.fer>=1,dl:.5,say:'精細胞和胚珠裡的<b>卵細胞</b>結合，變成<b>受精卵</b>。這才是<b>受精</b>，地點在<b>胚珠裡面</b>。',eq:'受精：精細胞＋卵細胞 → 受精卵'},
  {n:'結成果實',go:S=>{S.go='fr';},ok:S=>S.fr>=1,dl:.6,say:()=>'花瓣、雄蕊、花柱都枯萎掉落。<b>子房</b>長大變成<b>果實</b>，<b>胚珠</b>變成<b>種子</b>，受精卵變成種子裡的<b>胚</b>。'+(CF.ov>1?'子房裡有很多個胚珠，所以果實裡有<b>很多顆種子</b>。':'子房裡只有 1 個胚珠，所以果實裡只有 <b>1 顆種子</b>。'),eq:'子房 → 果實　　胚珠 → 種子　　受精卵 → 胚'}];
const DF_='一朵花怎麼變成果實？按「下一步」，一步一步看。可以用手指放大、拖動畫面。',LGF=[['#ffe14d','花粉'],['#58b6ff','精細胞'],['#ffd36b','卵細胞'],['#ff7f50','受精卵']];
const SF2=new Flo();let SF3,RF3;const RF2=new Runner(SF2,STF,KEYF,()=>sync());
/* 目前該標哪些名稱：回傳 [字, 世界座標 x, y, 左右, 顏色] */
function floLab(S){const R=OVR(),OV=OVU(),fr=S.fr,ko=1+1.3*sm(.2,1,fr),o=OV[OV.length-1],oy=y=>.05+(y-.05)*ko,e=EGG(OV.length-1),fz=S.fer>.62;
  if(fr>.55)return[['果實（子房長成的）',.86*ko,oy(1.5),1,GOLD],['種子（胚珠變成的）',o[0]*ko+R*ko*.7,oy(o[1]),1,INK],['胚（受精卵變成的）',e[0]*ko,oy(e[1]),0,'#ffb08a']];
  if(fr>.02)return[['子房',.86*ko,oy(1.45),1,FEM],['胚珠',o[0]*ko+R*ko*.7,oy(o[1]),1,INK]];
  if(S.zm>.5){const L=[['子房',-.9,1.25,0,FEM],['胚珠',OV[0][0]-R*.8,OV[0][1]+R*.2,0,INK],[fz?'受精卵':'卵細胞',e[0],e[1],1,fz?'#ff9a70':'#ffd98a'],['花粉管',TUBE()[OV.length-1].pts[30].x,TUBE()[OV.length-1].pts[30].y,1,'#ffe14d']];if(!fz)L.push(['精細胞',...SPM(S,OV.length-1),1,'#8fd0ff']);return L;}
  return[['花藥（雄蕊）',ANT[0][0],ANT[0][1],0,MALE],['花絲（雄蕊）',-1.86,1.8,0,MALE],['花瓣',-3.9,3.3,0,'#ffc0da'],['花萼',-2.1,.32,0,'#a8e08c'],['柱頭（雌蕊）',.22,4.52,1,FEM],['花柱（雌蕊）',.14,3.1,1,FEM],['子房（雌蕊）',.86,1.45,1,FEM],['胚珠',o[0]+R*.75,o[1],1,INK],['卵細胞',e[0],e[1],1,'#ffd98a']];}
/* 精細胞現在在哪裡 */
const SPM=(S,j)=>{const c=TUBE()[j],p=c.pts[Math.min(70,Math.round(70*S.tube))],e=EGG(j),u=sm(0,.6,S.fer);return[lerp(p.x,e[0],u),lerp(p.y,e[1],u)];};
function bee2(g,x,y,z,t,fly){g.save();g.translate(x,y);const w=Math.sin(t*38)*(fly?.9:.15);for(const s of[-1,1]){g.save();g.translate(-z*.05,-z*.22);g.rotate(s*(.5+w*.5)-.2);g.fillStyle='rgba(225,242,255,.62)';g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1;g.beginPath();g.ellipse(0,-z*.42,z*.2,z*.46,0,0,TAU);g.fill();g.stroke();g.restore();}
  g.fillStyle='#ffc928';g.strokeStyle='#3a2a08';g.lineWidth=Math.max(1,z*.05);g.beginPath();g.ellipse(0,0,z*.52,z*.34,0,0,TAU);g.fill();g.stroke();g.save();g.clip();g.fillStyle='#2a1d08';for(const k of[-.12,.2])g.fillRect(z*k,-z*.4,z*.13,z*.8);g.restore();g.fillStyle='#2a1d08';g.beginPath();g.arc(z*.56,-z*.04,z*.2,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(z*.63,-z*.09,z*.06,0,TAU);g.fill();g.restore();}
function flo2(g,a,S,Q,s,n){const zm=sm(0,1,S.zm),fq=sm(.3,1,S.fr),k=1+1.55*zm+.5*fq,yc=lerp(lerp(YC,1.05,zm),1.25,fq),P=(x,y)=>Q(x*k,(y-yc)*k),u=s*k,fr=S.fr,fall=sm(0,.4,fr),R=OVR(),OV=OVU(),dy=-fall*2.4;
  const bz=(p,fill,st,lw)=>{g.beginPath();g.moveTo(...P(p[0],p[1]));for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...P(p[i],p[i+1]),...P(p[i+2],p[i+3]),...P(p[i+4],p[i+5]));if(fill){g.fillStyle=fill;g.fill();}if(st){g.strokeStyle=st;g.lineWidth=lw||u*.035;g.stroke();}};
  const el=(T,x,y,rx,ry,fill,st,rot=0,z=u)=>{const p=T(x,y);g.beginPath();g.ellipse(p[0],p[1],rx*z,ry*z,rot,0,TAU);if(fill){g.fillStyle=fill;g.fill();}if(st){g.strokeStyle=st;g.lineWidth=z*.035;g.stroke();}};
  const lg=(x0,y0,x1,y1,c0,c1)=>{const q=g.createLinearGradient(...P(x0,y0),...P(x1,y1));q.addColorStop(0,c0);q.addColorStop(1,c1);return q;};
  g.lineJoin='round';/* 莖 */{const p=P(-.2,.05),q=P(.2,-2.5);g.fillStyle=lg(-.2,0,.2,0,'#3f8f3a','#74c45a');g.fillRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);}
  if(fall<1){g.globalAlpha=1-fall;/* 後面的花瓣 */bz([-2.4,.45+dy,-4.5,4.5+dy,-1.7,6.35+dy,0,5.8+dy,1.7,6.35+dy,4.5,4.5+dy,2.4,.45+dy,1.2,-.05+dy,-1.2,-.05+dy,-2.4,.45+dy],lg(0,.3,0,6,'#d85c98','#f39cc2'),'rgba(110,20,66,.55)');g.globalAlpha=1;}
  /* 花萼 */for(const q of[-1,1])bz([q*.45,.02,q*1.4,-.55,q*2.5,-.25,q*2.75,.78,q*1.9,.5,q*1.0,.55,q*.45,.3],lg(q*.5,0,q*2.7,.6,'#3f8f3a','#7dc864'),'rgba(20,70,24,.6)');
  if(fall<1){g.globalAlpha=1-fall;/* 兩側的花瓣（切面） */for(const q of[-1,1])bz([q*.55,.2+dy,q*2.3,.2+dy,q*4.7,1.7+dy,q*4.75,4.35+dy,q*3.4,4.45+dy,q*1.4,2.7+dy,q*.55,.5+dy],lg(q*.6,.3,q*4.7,4.2,'#ffd2e4','#ff8fbd'),'rgba(110,20,66,.6)');
    /* 雄蕊 */ANT.forEach(([x,y],j)=>{const q=x<0?-1:1,b=[q*(j%3?0.78:1.02),.12+dy];g.strokeStyle='rgba(90,70,10,.7)';g.lineWidth=u*.13;g.lineCap='round';g.beginPath();g.moveTo(...P(...b));g.quadraticCurveTo(...P(q*(Math.abs(x)*.62+.3),1.5+dy),...P(x,y-.3+dy));g.stroke();g.strokeStyle='#f6ecbc';g.lineWidth=u*.085;g.stroke();
      el(P,x,y+dy,.2,.37,'#f0b92a','rgba(90,60,0,.75)',q*.18);if(S.rip>0){g.globalAlpha=(1-fall)*S.rip;for(let i=0;i<9;i++){const an=i*.7+j,rr=.24+.05*h01(i+j*9,3);orb(g,...P(x+Math.cos(an)*rr*.8,y+dy+Math.sin(an)*rr*1.5),u*.065,'#ffe14d','');}g.globalAlpha=1-fall;}});g.globalAlpha=1;}
  /* 花托 */el(P,0,.02,.74,.26,'#4f9c44','rgba(20,70,24,.6)');
  /* 雌蕊 */const ko=1+1.3*sm(.2,1,fr),rp=sm(.3,1,fr),Po=(x,y)=>P(x*ko,.05+(y-.05)*ko),uo=u*ko,wt=sm(.12,.5,fr);
  if(wt<1){g.globalAlpha=1-wt;const c=mix('#a9d56c','#8a6a3a',wt*1.5>1?1:wt*1.5),y0=1.85*ko;bz([-.2,y0,-.16,y0+1,-.12,y0+2,-.12,y0+2.5,0,y0+2.62,.12,y0+2.5,.12,y0+2.5,.16,y0+1,.2,y0,.2,y0],c,'rgba(30,70,20,.6)');el(P,0,y0+2.65,.36,.2,mix('#dcea70','#8a6a3a',Math.min(1,wt*1.5)),'rgba(60,80,10,.7)');g.globalAlpha=1;}
  el(Po,0,1,.95,1,mix('#86c152','#ff9a48',rp),'rgba(30,70,20,.7)',0,uo);el(Po,0,1,.78,.83,mix('#e8f5c6','#ffe2b4',rp),'rgba(60,110,40,.35)',0,uo);
  /* 花粉管 */if(S.tube>0&&fr<.35){g.globalAlpha=1-sm(0,.35,fr);TUBE().forEach(c=>{const m=Math.max(1,Math.round(70*S.tube));g.lineCap='round';for(const[w,col]of[[.1,'rgba(70,56,0,.8)'],[.062,'#ffe14d']]){g.strokeStyle=col;g.lineWidth=u*w;g.beginPath();for(let i=0;i<=m;i++){const p=P(c.pts[i].x,c.pts[i].y);i?g.lineTo(...p):g.moveTo(...p);}g.stroke();}});g.globalAlpha=1;}
  /* 胚珠與卵細胞 */OV.forEach(([x,y],j)=>{el(Po,x,y,R,R,mix('#fff6d8','#9a6a35',sm(.35,1,fr)),'rgba(120,96,30,.8)',0,uo);const e=EGG(j),fz=sm(.6,1,S.fer),p=Po(e[0],e[1]);if(fz>0&&fz<1){const q=g.createRadialGradient(...p,0,...p,uo*e[2]*4);q.addColorStop(0,`rgba(255,240,180,${.8*Math.sin(fz*Math.PI)})`);q.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=q;g.beginPath();g.arc(...p,uo*e[2]*4,0,TAU);g.fill();}orb(g,...p,uo*e[2]*(1+.25*fz),fr>.3?mixC('#ff7f50','#ffeccd',sm(.3,1,fr)):mixC('#ffd36b','#ff7f50',fz),'');});
  /* 精細胞 */if(S.tube>0&&S.fer<.62)OV.forEach((_,j)=>orb(g,...P(...SPM(S,j)),u*.075,'#58b6ff','',{glow:.5}));
  /* 花粉與蜜蜂 */const np=OV.length+2,on=S.pol>=.45;if(S.pol>0&&fr<.3){g.globalAlpha=1-sm(0,.3,fr);const b=BEE(S.pol),bp=P(...b),fly=!(S.pol>.35&&S.pol<.55)&&!(S.pol>.72&&S.pol<.84);for(let j=0;j<np;j++){const lx=j<OV.length?LAND(j):(j-OV.length?-.27:.27);if(on)orb(g,...P(lx,4.69-Math.abs(lx)*.12),u*.07,'#ffe14d','');}
    if(S.pol<1){bee2(g,bp[0],bp[1]-u*.3,u*.62,S.t,fly);const m=S.pol<.45?np:S.pol>.78?4:0;for(let j=0;j<m;j++)orb(g,bp[0]+u*(-.2+j*.13),bp[1]-u*.08,u*.06,'#ffe14d','');}g.globalAlpha=1;}
  if(CF.lab){const[xl,xr]=cols(a,s),f=fs();lab2(g,a,floLab(S).map(([t,x,y,sd,c])=>({t,q:P(x,y),sd,c})),xl,xr,f*(n?7.5:6.6),a.H-hbOf(a)-f*1.6);}}
const ZF=panZ($('cvA'),$('aHome'));
DRAW.f2=()=>{const S=SF2,i=RF2.i,{g,a,cv,hb,n,s,f,Q}=one2('cvA',ZF,15.5,8.9,9.8,9.6,1.6,1.5);flo2(g,a,S,Q,s,n);title(g,'平面版',i>=0?STF()[i].n:'一朵花的構造',{nar:n});if(TXT.on)strip(g,a,cv,hb,STF(),i,i>=0?STF()[i].eq:'雄蕊：製造花粉　　雌蕊：柱頭、花柱、子房',LGF);};
UI.f2=()=>{ZF.reset();sync();};TICK.f2=dt=>RF2.tick(dt);
