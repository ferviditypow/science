import * as A from '../shared/anatomy.js';
import * as U from '../shared/studio.js';
const {THREE,V,lerp,clamp,Stage}=A,{INK,SUB,GOLD,GOOD,BAD,fs,setF,tx,std,msh,card,title,Swarm,glassM,lathe}=U,{$,segOn,segSet,FONT}=KIT,TAU=Math.PI*2;
const B=KIT.benches(['flat'],[]);const {DRAW,TICK,UI,kick}=B;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},hh=U.h01;
const TXT={on:true};try{TXT.on=localStorage.getItem('bbd-txt')!=='0';}catch(e){}
const dockL=(cv,a,hb)=>{const r0=cv.getBoundingClientRect(),k=a.W/(r0.width||a.W);let x=a.W;document.querySelectorAll('.fsfix,.touchbtn,.stepbar,.fabtog,.fsMoreBtn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width<4||r.bottom<r0.bottom-hb/k||r.top>r0.bottom||r.left<r0.left+r0.width*.6)return;x=Math.min(x,(r.left-r0.left)*k);});return x;};
/* ============ 物理 ============ */
const C2=1.4388e7,WB=2.8978e6;/* nm·K */
/* 普朗克曲線（相對值）：λ 以 nm */
const plk=(l,T)=>l<20?0:1e15/Math.pow(l,5)/(Math.exp(Math.min(700,C2/(l*T)))-1),pkL=T=>WB/T,pkI=T=>plk(pkL(T),T);
/* 古典理論（瑞立–京士）：長波長時和普朗克一樣 */
const rj=(l,T)=>1e15/Math.pow(l,4)*T/C2;
const rgbN=l=>{let r=0,g=0,b=0;if(l<440){r=-(l-440)/60;b=1;}else if(l<490){g=(l-440)/50;b=1;}else if(l<510){g=1;b=-(l-510)/20;}else if(l<580){r=(l-510)/70;g=1;}else if(l<645){r=1;g=-(l-645)/65;}else r=1;return[r,g,b].map(v=>Math.round(255*Math.pow(clamp(v,0,1),.8)));};
/* 看不見的用假想的顏色：紅外線暗紅、紫外線淡紫 */
const colL=l=>l<385?[158,120,255]:l<400?[140,70,255]:l<700?rgbN(l):l<780?[225,30,25]:[Math.round(lerp(200,140,clamp((l-780)/3000,0,1))),58,52];
const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`,hot=c=>c.map(v=>Math.round(lerp(v,255,.4)));
const bandN=l=>l<400?'紫外線':l<=700?'可見光':'紅外線';
/* 高溫物體看起來的顏色與亮度（0～1） */
const KF=[[700,60,6,2],[950,150,20,6],[1150,225,52,12],[1350,255,120,24],[1550,255,190,78],[1750,255,228,150],[3000,255,238,196],[4000,255,246,226],[5000,250,248,246],[6000,232,240,255],[9000,200,220,255]];
const inc=T=>{T=clamp(T,700,9000);let k=0;while(T>KF[k+1][0]&&k<KF.length-2)k++;const a=KF[k],b=KF[k+1],u=(T-a[0])/(b[0]-a[0]);return[1,2,3].map(m=>lerp(a[m],b[m],u));},incA=T=>sm(680,1250,T);
/* ============ 設定 ============ */
const MAT=[['鎢',[150,162,178],0xa9b4c2],['陶瓷',[222,214,200],0xe6ded0],['石墨',[82,88,98],0x565c66]],SHP=['圓筒','圓球','方盒'],MK=['c','t','s'];
const TSET={book:[3000,4000,5000],real:[1100,1350,1600]};
const CF={act:0,sp:1,ab:.3,hole:0,keepOn:false,set:'book',mat:0,shp:0,T:5000,lam:null,rj:false,keep:[],ax:'fix'};
/* 自己動手的縱軸：fix＝示意（矮的拉高才看得到；溫度高的整條還是在上面，最高點的波長不變），real＝真實比例，auto＝每條都撐滿 */
const refT=()=>CF.set==='book'?6000:2000,isX=()=>CF.act===5&&CF.ax!=='auto',isSk=()=>CF.act===5&&CF.ax==='fix',pc1=v=>{v*=100;return v>=9.95?String(Math.round(v)):v>=.095?v.toFixed(1):v>=.0095?v.toFixed(2):'不到 0.01';};
const TS=()=>TSET[CF.set],LMs=()=>CF.set==='book'?3000:8000,LM3=()=>Math.round(1.6e7/TS()[1]/500)*500;
/* 示意刻度：最高點的高度和溫度成正比（真的是五次方，低溫會矮到看不見）。山形照普朗克曲線，右邊尾巴改緩一點（u 的 −0.8 次方），
   這樣每一種波長都還是溫度高的在上面，曲線不會交叉。u＝波長÷峰值波長 */
const TE=.8,U0=(()=>{const f=u=>Math.log(plk(pkL(5000)*u,5000));let u=1;while(u<4&&(f(u*1.001)-f(u/1.001))/(2*Math.log(1.001))>-TE)u+=.001;return u;})(),S0=plk(pkL(5000)*U0,5000)/pkI(5000);
const dP=T=>isSk()?pkI(refT())*T/refT():pkI(T),dI=(l,T)=>{if(!isSk())return plk(l,T);const u=l/pkL(T);return dP(T)*(u<=U0?plk(l,T)/pkI(T):S0*Math.pow(U0/u,TE));},dR=(l,T)=>{if(!isSk())return rj(l,T);return 1.08*dI(lm(),T)*Math.pow(lm()/l,2);/* 示意：最右邊幾乎重合，往短波長一路衝上去 */};
/* ============ 場景座標：x 往右、y 往下；空腔在左、小洞朝右 ============ */
const HR=[6.2,25,68].map(d=>d*Math.PI/180),HN=['小','中','大'];/* 洞的半張角 */
const CV={x:6.2,y:3.8,r:2.55,w:.42},HO=[CV.x+CV.r,CV.y],AL=16*Math.PI/180,LMP=[15.2,CV.y-(15.2-HO[0])*Math.tan(AL)],DET0=[15.2,CV.y+(15.2-HO[0])*Math.tan(AL)],FC=[7.5,CV.y];
/* 外面的光用藍色、自己發的光用橘色 */
const OUT=[86,178,255],MY=[255,158,66];
/* 量測裝置 */
const FU={x0:1.7,x1:5.9,y:3.7,h:1.3,w:.36},SL=7.35,LE=8.5,PR=[10.2,3.7],RR=4.6,AN=[-22,22].map(d=>d*Math.PI/180),HW=.24;
const LN0=200,NP=29;
const lm=()=>CF.act===4?LM3():CF.act===5?isX()?LMs():(CF.T>=2500&&CF.keep.every(t=>t>=2500)?3000:CF.T>=1500&&CF.keep.every(t=>t>=1500)?6000:10000):LMs(),lam0=()=>lm()/15,lamI=i=>lam0()+(lm()-lam0())*i/(NP-1);
const angL=l=>lerp(AN[1],AN[0],clamp((l-lam0())/(lm()-lam0()),-.03,1.03)),onR=(l,r=RR)=>{const a=angL(l);return[PR[0]+Math.cos(a)*r,PR[1]+Math.sin(a)*r];};
const lamAt=(x,y)=>{const a=Math.atan2(y-PR[1],x-PR[0]);return lam0()+(lm()-lam0())*clamp((AN[1]-a)/(AN[1]-AN[0]),0,1);};
/* 量到的點：有一點點誤差，換材料誤差不一樣 */
const meas=(i,T,m=0,)=>plk(lamI(i),T)*(1+(hh(i*3+m*71+T*.013,2.3)-.5)*.045)+pkI(T)*(hh(i*5+m*31,4.1)-.5)*.012;
/* 光在圓形空腔裡反彈：每次撞的位置照反射定律算；撞到洞的位置就跑出去 */
const BN=[0,1,2].map(h=>{const L=[[LMP[0]-.75*Math.cos(AL),LMP[1]+.75*Math.sin(AL)],HO.slice()];let out=-1;/* 圓裡面每次反射，位置都轉同樣的角度，直接算才不會累積誤差 */const al=Math.asin(Math.sin(AL)),st=Math.PI-2*al,at=k=>[CV.x+CV.r*Math.cos(k*st),CV.y+CV.r*Math.sin(k*st)];for(let k=1;k<=24;k++){const a=Math.atan2(Math.sin(k*st),Math.cos(k*st)),q=at(k);L.push(q);if(Math.abs(a)<HR[h]){const o=at(k-1),m=Math.hypot(q[0]-o[0],q[1]-o[1]);L.push([q[0]+(q[0]-o[0])/m*5,q[1]+(q[1]-o[1])/m*5]);out=k-1;break;}}
  const T=[0,2.0];for(let k=2;k<L.length;k++)T.push(T.at(-1)+(out>0&&k===L.length-1?1.3:Math.max(.3,1.2*Math.pow(.82,k-2))));return{L,T,n:out};});
const left=k=>Math.pow(1-CF.ab,k),pc=v=>v>=.0995?Math.round(v*100)+'%':v>=.00095?(v*100).toFixed(1)+'%':'不到 0.1%';
/* ============ 步驟 ============ */
const ACT=['燙的東西會發光','實驗裝置：要量什麼','為什麼用小洞','換溫度、換盒子','普朗克','自己動手'];
const K_=T=>`${T} K`,nmS=l=>`${Math.round(l)} nm`;
const STEPS=[[
  {n:'鐵塊加熱：暗紅 → 橙黃 → 白',D:9,say:()=>'把鐵塊一直加熱，它會<b>自己發光</b>：先是<b>暗紅</b>，再變<b>橙黃</b>，最後接近<b>白色</b>。溫度不一樣，發出來的光就不一樣。',eq:'溫度變高 → 光的顏色改變'},
  {n:'為什麼會發光？',D:8,say:()=>'放大來看，物體裡的<b>帶電粒子</b>不停地振動。振動也是加速度運動，所以會放出<b>電磁波</b>。溫度越高，振動越劇烈，放出的電磁波越強。',eq:'帶電粒子振動 → 放出電磁波（熱輻射）'},
  {n:'人也在發光，只是看不見',D:7,say:()=>'所有有溫度的東西都會放出電磁波。人的體溫大約 310 K，發出的主要是<b>紅外線</b>，眼睛看不到，要用<b>熱像儀</b>才看得到。你平常看到別人的臉，是他<b>反射</b>的光。',eq:'人發出的是紅外線（約 9300 nm）'}],[
  {n:'空腔：挖空的盒子，開一個小洞',p:0,D:3.4,say:()=>'我們想知道的是：<b>「溫度」和「發出什麼光」有什麼關係？</b>先準備要量的東西：一個中間挖空的盒子，叫做<b>空腔</b>，側面開一個<b>小洞</b>，讓裡面的光跑出來。（為什麼要用小洞，下一段再講。）',eq:'要量的是：從小洞跑出來的光'},
  {n:'電熱線、電源、隔熱層',p:1,D:3.8,say:()=>'外面繞上<b>電熱線</b>，接到<b>電源</b>，通電就會發熱，把整個盒子加熱。最外面包一層<b>隔熱層</b>，讓每一面牆的溫度都一樣。',eq:'電熱線 → 把空腔加熱'},
  {n:'溫度計',p:2,D:3,say:()=>'插進一支耐高溫的<b>溫度計</b>（熱電偶），隨時讀出空腔的溫度。電源會自動調整，讓溫度<b>固定不變</b>。',eq:'溫度計 → 知道現在幾 K'},
  {n:'狹縫和透鏡',p:3,D:3.6,say:()=>'從小洞出來的光會往四面八方散開。<b>狹縫</b>只留下細細一道，<b>透鏡</b>再把它變成平行的光。',eq:'狹縫、透鏡 → 細細一束平行光'},
  {n:'三稜鏡：把波長分開',p:4,D:3.6,say:()=>'<b>三稜鏡</b>讓不同波長的光偏向不同的角度。這裡要用<b>紅外線也能通過</b>的材料（例如螢石），因為普通玻璃會把比較長的紅外線吸收掉。',eq:'三稜鏡 → 一種波長一個方向'},
  {n:'偵測器和電表',p:5,D:4.6,say:()=>'<b>偵測器</b>是一小片塗黑的金屬，光照到它會變熱，<b>電表</b>的指針就會偏轉：光越強，指針偏得越多。它可以沿著軌道移動，停在哪裡，就量哪一種波長。',eq:'偵測器停的位置 ＝ 波長；電表 ＝ 強度'},
  {n:()=>`通電，加熱到 ${K_(TS()[0])}`,D:6,say:()=>`裝置都準備好了，開始加熱。空腔從室溫升到 <b>${K_(TS()[0])}</b>，小洞也慢慢亮起來。等溫度不再改變才開始量。`,eq:()=>`溫度固定在 ${K_(TS()[0])}`},
  {n:'光從小洞出來，依波長分開',D:8,say:()=>'光從小洞出來，經過狹縫、透鏡、三稜鏡，不同波長散開到不同的位置。眼睛只看得到其中一小段，紅光的外側還有很強的<b>紅外線</b>。',eq:'小洞出來的光 → 分成各種波長'},
  {n:'一種波長一種波長地量',D:14,say:()=>'偵測器從短波長開始，<b>移動一格、停下來、讀電表</b>，就在圖上點一個點。橫軸是波長，縱軸是強度。',eq:'停一格 → 讀電表 → 點一個點'},
  {n:'連起來：黑體輻射曲線',D:5,say:()=>`把點連起來，就是 <b>${K_(TS()[0])} 的黑體輻射曲線</b>。它是<b>連續</b>的：每一種波長都有；而且有一個最強的地方，叫做<b>峰值</b>，在 <b>${nmS(pkL(TS()[0]))}</b>（${bandN(pkL(TS()[0]))}）。`,eq:()=>`連續，而且有峰值：${nmS(pkL(TS()[0]))}`}],[
  {n:'直接量鐵塊：燈光也反射進來',D:8.6,say:()=>'如果不用盒子，直接拿偵測器對著燒熱的鐵塊量：<b style="color:#d9730d">鐵塊自己發的光</b>和<b style="color:#1f7fd1">外面照過來、被反射的光</b>會混在一起，分不出哪些才是它自己發的。',eq:'收到的 ＝ 自己發的 ＋ 反射的'},
  {n:'塗成黑色也不行',D:7.6,say:()=>'塗黑只是把<b>可見光</b>吸收掉，<b>紅外線</b>照到它，一樣可能反射進偵測器。所以<b>黑體不是「黑色的東西」</b>。',eq:'黑色的東西 ≠ 黑體'},
  {n:'一道光照進小洞',D:()=>BN[CF.hole].T.at(-1)+.5,say:()=>{const b=BN[CF.hole];return `外面的光照進小洞，<b>裡面還是會反射</b>。可是每撞一次牆，就被吃掉 ${Math.round(CF.ab*100)}%：撞 1 次剩 ${pc(left(1))}、5 次剩 ${pc(left(5))}、10 次剩 ${pc(left(10))}。這道光撞了 <b>${b.n} 次</b>才碰到洞口，出來時只剩 <b>${pc(left(b.n))}</b>。`;},eq:()=>`反射 ${BN[CF.hole].n} 次才回到洞口 → 只剩 ${pc(left(BN[CF.hole].n))}`},
  {n:'一直照，也一直被吃掉',D:9,say:()=>`洞一直開著，光當然<b>一直進去</b>，也<b>一直被牆吃掉</b>，變成熱。重點不是有沒有進去，而是<b>出不出得來</b>：跑出來的只有 ${pc(left(BN[CF.hole].n))}。盒子的溫度由電源控制，燈光帶來的一點點熱可以不管。`,eq:()=>`一直進去、一直被吃掉，跑出來的只有 ${pc(left(BN[CF.hole].n))}`},
  {n:'加熱：內壁自己會發光',D:8.5,say:()=>'把盒子加熱，內壁自己也會發光，一部分從洞口跑出來。所以在洞口量到的，<b>幾乎都是內壁自己發的光</b>，只跟溫度有關。夠燙的時候，洞口看起來是<b>亮的</b>。',eq:'洞口量到的 ＝ 內壁自己發的光'},
  {n:'黑體 ＝ 那個洞口',D:5,say:()=>'<b>黑體</b>：把照到它的電磁波完全吸收、完全不反射。符合這個條件的不是盒子，是<b>那個洞口</b>。白天看遠方大樓沒開燈的窗戶是黑的，也是一樣的道理。可以把「洞的大小」調大看看：光彈一兩次就跑出來，就不像黑體了。',eq:'光進得去、出不來 → 洞口就是黑體'}],[
  {n:()=>`升到 ${K_(TS()[1])}，再量一次`,D:7.5,say:()=>`${K_(TS()[0])} 的曲線留在圖上。升到 <b>${K_(TS()[1])}</b> 再從頭量一次：<b>整條曲線變高</b>，峰值往<b>短波長</b>移到 ${nmS(pkL(TS()[1]))}。`,eq:'溫度高 → 整條曲線變高'},
  {n:()=>`升到 ${K_(TS()[2])}，再量一次`,D:7.5,say:()=>`升到 <b>${K_(TS()[2])}</b>：更高，峰值又往短波長移到 ${nmS(pkL(TS()[2]))}。每一種波長的強度都變大，放出的總能量也變多。`,eq:'溫度高 → 峰值波長變短（頻率變高）'},
  {n:'峰值波長 × 溫度',D:6,say:()=>'三個峰值波長各自乘上絕對溫度，答案都大約是 <b>2.9×10⁶ nm·K</b>，所以峰值波長和絕對溫度成<b>反比</b>。耳溫槍、由星星的顏色推溫度，都是用這個關係。',eq:'峰值波長 × 絕對溫度 ＝ 定值 → 成反比'},
  {n:'換材料、換形狀：還是同一條',D:12,say:()=>`溫度維持 ${K_(TS()[2])}，換成<b>陶瓷圓球</b>，再換成<b>石墨方盒</b>，量到的點都落在<b>同一條曲線</b>上。黑體輻射只和<b>溫度</b>有關，和材料、形狀無關。`,eq:'只和溫度有關，和材料、形狀無關'}],[
  {n:'古典理論：短波長衝到無限大',D:7.5,say:()=>'用古典的電磁學和熱學去算，只有<b>長波長</b>那一端和實驗接近；波長越短，算出來越強，衝向<b>無限大</b>，後來被稱為「<b>紫外災變</b>」。',eq:'只有長波長吻合 → 一定有什麼想錯了'},
  {n:'普朗克：能量只能一份一份',D:8,say:()=>'1900 年，<b>普朗克</b>假設：物體放出、吸收能量時，只能是 <b>hf 的整數倍</b>。古典的想法像<b>斜坡</b>，停在任何高度都可以；普朗克說是<b>樓梯</b>，而且波長越短（頻率越高），一階就越高。',eq:'E ＝ nhf：1 份、2 份、3 份，不能半份'},
  {n:'短波長一階太高，跳不上去',D:10,say:()=>'熱能給帶電粒子的能量大約就這麼多（橘色線）。<b>長波長</b>一階很矮，容易跳上去；<b>短波長</b>一階太高，幾乎都停在最下面，就放不出短波長的光，所以曲線在短波長會<b>降下來</b>。',eq:'一階 hf 太高 → 跳不上去 → 短波長的光很少'},
  {n:'算出來和實驗完全吻合',D:6,say:()=>'用「一份一份」算出來的曲線，通過<b>每一個</b>實驗點。能量<b>量子化</b>從這裡開始，開啟了近代物理。',eq:'能量量子化 → 和實驗完全吻合'}],[]];
const SY_=q=>typeof q==='function'?q():q,FL=()=>STEPS[CF.act];
/* ============ 進度：畫面只由（第幾段、第幾步、第幾秒）決定 ============ */
const S={i:-1,s:0,t:0,run:false,auto:false,w:0,q:0,vb:null,lam:null,drag:false};
const DUR=i=>{const s=FL()[i];return s?SY_(s.D):1;};
const isF=()=>CF.act===5,cur=()=>S.i,ended=()=>!isF()&&S.i>=FL().length-1&&!S.run,pr=()=>S.i<0?0:clamp(S.s/DUR(S.i),0,1);
function goStep(i){S.i=i;S.s=0;S.run=i>=0;S.w=0;}
function next(){if(isF())return;if(S.run){S.s=DUR(S.i);S.run=false;return;}if(ended())return;goStep(S.i+1);}
const backS=()=>{if(isF()||S.i<0)return;S.auto=false;S.i--;S.run=false;if(S.i>=0)S.s=DUR(S.i);else S.s=0;};
const goAct=a=>{CF.act=a;S.i=-1;S.s=0;S.run=S.auto=false;S.w=0;S.t=0;if(a===5){S.run=true;}};
function adv(dt){S.t+=dt;if(isF())return;if(S.run){S.s+=dt;if(S.s>=DUR(S.i)){S.s=DUR(S.i);S.run=false;S.w=0;sync();}}else if(S.auto){S.w+=dt;if(S.w>1.4){if(ended())S.auto=false;else goStep(S.i+1);sync();}}}
/* 圖佔多少（0＝沒有、1＝全部）；鏡頭看哪裡 [x0,x1,y0,y1] */
const shareT=()=>{const a=CF.act,i=S.i;return a===0||a===2?0:a===1?(i>=8?.4:0):a===3?.44:a===4?(i===1||i===2?.36:1):.4;};
const VBA=[1.9,16.6,.3,7.3],VBF=[-1.0,16.6,-.1,7.7],VBG=[-.6,16.4,.2,7.6];
const viewT=()=>{const a=CF.act,i=S.i;if(S.nar&&a===1&&i<7)return i<=2||i===6?[-1,8.6,.6,7.7]:[4.4,16.3,.4,7.7];return a===0||a===2?VBA:a===1&&i<8?VBF:VBG;};
/* 目前溫度 */
const Tn=()=>{const a=CF.act,i=S.i,q=TS();if(a===5)return CF.T;if(a===0)return i===0?lerp(300,1750,sm(.06,.9,pr())):i===1?1500:300;if(a===2)return i===4?lerp(300,2600,sm(.05,.45,pr())):i===5?2600:i===1?860:i<1?1150:300;if(a===1)return i<6?300:i===6?lerp(300,q[0],Math.pow(sm(.03,.85,pr()),1.1)):q[0];if(a===3)return i<0?q[0]:i===0?lerp(q[0],q[1],sm(0,1.5,S.s)):i===1?lerp(q[1],q[2],sm(0,1.5,S.s)):q[2];return q[1];};
/* 裝置的零件（0 空腔、1 加熱、2 溫度計、3 狹縫透鏡、4 三稜鏡、5 偵測器）出現了多少 */
const part=k=>CF.act!==1?1:S.i<k?0:S.i===k?sm(0,.8,S.s):1,isNew=k=>CF.act===1&&S.i===k;
const matN=()=>CF.act===5?CF.mat:CF.act===3&&S.i===3?(S.s<1.2?0:S.s<6.6?1:2):0,shpN=()=>CF.act===5?CF.shp:matN();
/* 量測進度：回傳 [量到第幾個點（小數）] */
const swp=(s,t0,t1)=>clamp((s-t0)/(t1-t0),0,1)*NP;
const scan=()=>{const a=CF.act,i=S.i;if(a===1)return i<8?0:i===8?swp(S.s,.6,13.4):NP;if(a===3)return i<0?NP:i<=1?swp(S.s,1.7,5.6):i===3?(S.s<1.2?NP:S.s<6.6?swp(S.s,2.2,6.0):swp(S.s,7.6,11.4)):NP;return NP;};
/* 偵測器停在哪個波長：走一下、停一下 */
const detL=()=>{if(CF.act===5)return CF.lam!=null?clamp(CF.lam,lam0(),lm()):Math.min(lm()*.95,pkL(CF.T)*1.7);const a=CF.act,i=S.i,n=scan();if(a===1&&i===5)return lerp(lam0(),lm(),.5-.5*Math.cos(sm(.25,1,pr())*TAU));if(a===1&&i<8)return lamI(0);if(a===3&&i===2)return pkL(TS()[2]);if(n>=NP)return a===1&&i===9?lerp(lamI(NP-1),pkL(TS()[0]),sm(.55,.9,pr())):lamI(NP-1);const k=Math.floor(n),f=n-k;return lamI(clamp(k-1+sm(0,.42,f),0,NP-1));};
/* 圖上要畫什麼 */
function gState(){const a=CF.act,i=S.i,q=TS(),p=pr(),G={LM:lm(),L:[],P:[],pk:[],rj:0,pl:0,top:0};
  if(a===1){G.top=pkI(q[0])*1.18;if(i>=8)G.P.push({T:q[0],m:0,n:Math.floor(scan()+ .55)});if(i===9){G.L.push({T:q[0],u:sm(0,.5,p)});G.pk.push({T:q[0],a:sm(.55,.8,p)});}}
  if(a===3){const e=sm(1.5,3.2,S.s),t=i<0?pkI(q[0]):i===0?lerp(pkI(q[0]),pkI(q[1]),e):i===1?lerp(pkI(q[1]),pkI(q[2]),e):pkI(q[2]);G.top=t*1.17;G.L.push({T:q[0],u:1});G.pk.push({T:q[0],a:1});for(const k of[1,2]){if(i>k-1||i===k-1){const now=i===k-1,n=now?scan():NP;G.P.push({T:q[k],m:0,n:Math.floor(n+.55),a:now?1:.55});G.L.push({T:q[k],u:now?sm(5.5,6.6,S.s):1});G.pk.push({T:q[k],a:now?sm(6.5,7.2,S.s):1});}}
    if(i===3){if(S.s>=1.2)G.P.push({T:q[2],m:1,n:Math.floor((S.s<6.6?scan():NP)+.55),big:1});if(S.s>=6.6)G.P.push({T:q[2],m:2,n:Math.floor(scan()+.55),big:1});}G.tab=i===2?sm(0,.8,p):0;}
  if(a===4){G.top=pkI(q[1])*1.5;G.P.push({T:q[1],m:0,n:NP});G.T=q[1];G.rj=i<0?0:i===0?sm(.05,.8,p):1;G.rjA=i===3?.35:1;G.pl=i===3?sm(.05,.75,p):0;G.dis=i===0?sm(.7,.9,p):i>0&&i<3?1:0;G.fit=i===3?sm(.75,.95,p):0;G.one=1;}
  if(a===5){G.L=CF.keep.map(T=>({T,u:1,k:1})).concat([{T:CF.T,u:1}]);G.pk=[{T:CF.T,a:1}];G.fix=isX();G.top=(G.fix?pkI(refT()):Math.max(...G.L.map(l=>pkI(l.T))))*1.17;G.rj=CF.rj?1:0;G.rjA=1;G.T=CF.T;G.one=0;G.now=1;}
  return G;}
/* ============ 飛行中的光子 ============ */
/* 從 s0 秒開始，每 gap 秒一顆，速度 v，走 A→B */
const strm=(O,A_,B_,o)=>{const L=Math.hypot(B_[0]-A_[0],B_[1]-A_[1]),d=[(B_[0]-A_[0])/L,(B_[1]-A_[1])/L],s=o.s??S.s;const k1=Math.floor((s-o.s0)/o.gap);for(let k=Math.max(o.k0??0,k1-Math.ceil(L/o.v/o.gap)-1);k<=k1;k++){const t=s-o.s0-k*o.gap,x=t*o.v;if(x<0||x>L)continue;const nm=o.nm(k);if(nm==null)continue;const j=(hh(k*7.3+(o.w||0)*9+A_[0],1.7)-.5)*(o.w||0);O.push({p:[A_[0]+d[0]*x-d[1]*j,A_[1]+d[1]*x+d[0]*j],d,nm,a:clamp(Math.min(x/.35,(L-x)/.25),0,1),z:(hh(k*3.1,5.7)-.5)*(o.w||0),sz:o.sz||1,tag:o.tag});}};
/* 光子的顏色：第 1、3 段用「外面的光／自己發的光」兩種顏色，其他照波長 */
const phC=q=>q.tag==='out'?OUT:q.tag==='own'?MY:q.tag==='ir'?[255,96,70]:colL(q.nm);
const lampF=[LMP[0]-.8*Math.cos(AL),LMP[1]+.8*Math.sin(AL)],detF=[DET0[0]-.6*Math.cos(AL),DET0[1]-.6*Math.sin(AL)];
function phot(){const O=[],a=CF.act,i=S.i,s=S.s;
  if(a===0&&i===2)strm(O,[7.0,3.5],[12.0,3.5],{s0:.8,gap:.5,v:2.1,nm:()=>9300,w:2.2,tag:'ir',sz:1.05});
  if(a===2){if(i===0||i===1){const v=2.7,fl=[FC[0],FC[1]],L1=Math.hypot(lampF[0]-fl[0],lampF[1]-fl[1])/v,on=i?.2:2.8;strm(O,fl,detF,{s0:i?-6:.3,gap:.62,v,nm:()=>1200,k0:-99,w:.6,tag:'own'});strm(O,lampF,fl,{s0:on,gap:.46,v,nm:k=>i&&k%2===0?1000:560,w:.5,tag:'out'});strm(O,fl,detF,{s0:on+L1,gap:.46,v,nm:k=>i?(k%2===0?1000:null):560,w:.5,tag:'out'});}
    if(i>=4){const v=2.4,s0=i===4?3.0:-9;strm(O,[HO[0]-.5,HO[1]],[15.4,HO[1]],{s0,gap:.42,v,nm:()=>1100,k0:-99,w:.36,tag:'own'});/* 內壁互相照 */for(let k=0;k<16;k++){const t=(s-(i===4?1.6:-9))/1.5+hh(k,4.4);if(t<0)continue;const n=Math.floor(t),f=t-n,g=hh(k*9.1+n*3.7,1.3)*TAU,h=g+Math.PI+(hh(k*5+n,7.7)-.5)*1.5,A_=[CV.x+Math.cos(g)*(CV.r-.1),CV.y+Math.sin(g)*(CV.r-.1)],B_=[CV.x+Math.cos(h)*(CV.r-.1),CV.y+Math.sin(h)*(CV.r-.1)],L=Math.hypot(B_[0]-A_[0],B_[1]-A_[1]),d=[(B_[0]-A_[0])/L,(B_[1]-A_[1])/L];O.push({p:[lerp(A_[0],B_[0],f),lerp(A_[1],B_[1],f)],d,nm:1100,a:clamp(Math.min(f,1-f)*7,0,1),z:(hh(k,2.2)-.5)*2,sz:.72,tag:'own'});}}}
  if(a===3||a===5||a===1&&i>=7){/* 小洞 → 狹縫 → 三稜鏡 → 分開 */const T=Tn(),v=3,h=[FU.x1+.1,FU.y],P=[PR[0]-.2,PR[1]],st=a===1&&i===7?s:S.t,s0=a===1&&i===7?.3:-20,L=lm(),pick=k=>{/* 依曲線抽波長 */const r=hh(((k%997)+997)%997*1.37,3.3),z=CDF(T,L);let t=z.length-1;for(let j=0;j<z.length;j++)if(z[j]>=r){t=j;break;}return lam0()+(L-lam0())*(t+.5)/z.length;};
    strm(O,h,P,{s:st,s0,gap:.36,v,nm:pick,k0:s0>0?0:-99,w:.14,sz:.8});const L1=Math.hypot(P[0]-h[0],P[1]-h[1])/v,k1=Math.floor((st-s0-L1)/.36);for(let k=Math.max(s0>0?0:-99,k1-6);k<=k1;k++){const nm=pick(k),x=(st-s0-L1-k*.36)*v;if(x<0||x>RR-.35)continue;const g=angL(nm),d=[Math.cos(g),Math.sin(g)];O.push({p:[PR[0]+d[0]*x,PR[1]+d[1]*x],d,nm,a:clamp(Math.min(x/.4,(RR-.35-x)/.3),0,1),z:(hh(k,8.1)-.5)*.3,sz:.72});}}
  return O;}
const cdf={};function CDF(T,L){const k=Math.round(T/20)+'_'+L;if(cdf[k])return cdf[k];const n=60,z=[];let t=0;for(let j=0;j<n;j++){t+=Math.pow(plk(lam0()+(L-lam0())*(j+.5)/n,T),.7);z.push(t);}return cdf[k]=z.map(v=>v/t);}
/* 分開後的光有多亮（畫扇形用） */
const fanA=()=>{const a=CF.act,i=S.i;return a===1?(i<7?0:i===7?sm(3.2,6.2,S.s):1):a===3||a===5?1:0;};
/* ============ 能量階梯：四欄，第 0 欄是古典的斜坡 ============ */
const LAD=()=>[4000,1000,300].map(l=>l*4000/TS()[1]),hfe=l=>1240/l,kT=()=>TS()[1]/11604,EMX=()=>13.6*kT();
/* 第 c 欄第 b 顆球現在在第幾階（依溫度的分布抽，隔一段時間換一次） */
const ballN=(c,b,t)=>{const x=hfe(LAD()[c])/kT(),per=1.3,ph=hh(b*3.7+c,6.1)*per,k=Math.floor((t+ph)/per),f=(t+ph)/per-k,n=j=>j<=0?0:Math.min(9,Math.floor(-Math.log(Math.max(1e-6,hh(j*13.1+b*7.7+c*3.3,2.9)))/x));return[n(k),n(k+1),sm(.55,1,f)];};
/* ============ 控制 ============ */
function sync(){for(const p of['f','s']){if(!$(p+'Nx'))continue;const F=isF();$(p+'Nx').textContent=F?'拖偵測器、調溫度':S.run?'直接看結果 ▸▸':ended()?'播完了':'下一步：'+SY_(FL()[S.i+1].n);$(p+'Nx').disabled=F||ended();$(p+'Bk').disabled=F||S.i<0;$(p+'Rp').disabled=F||S.i<0;$(p+'Go').textContent=(F?S.run:S.auto)?'❚❚ 停':F?'▶ 動':'▶ 一直跑';segSet($(p+'V'),String(CF.sp));segSet($(p+'A'),String(CF.act));segSet($(p+'Ts'),CF.set);
    $(p+'G0').hidden=CF.act!==2;$(p+'G4').hidden=!F;$(p+'B').value=CF.ab*100;$(p+'Bo').textContent=Math.round(CF.ab*100)+'%';segSet($(p+'Hs'),String(CF.hole));$(p+'T').max=refT();$(p+'T').value=CF.T;segSet($(p+'Ax'),CF.ax);$(p+'To').textContent=CF.T+' K';segSet($(p+'M'),String(CF.mat));segSet($(p+'H'),String(CF.shp));$(p+'Rj').checked=CF.rj;$(p+'Kc').disabled=!CF.keep.length;
    $(p+'Say').innerHTML=F?`${K_(CF.T)}：峰值波長 <b>${nmS(pkL(CF.T))}</b>（${bandN(pkL(CF.T))}），最高點真正的高度是 ${K_(refT())} 的 <b>${pc1(pkI(CF.T)/pkI(refT()))}%</b>${CF.ax==='fix'&&CF.T<refT()?'（圖上把矮的拉高了，才看得清楚）':''}；總能量是 ${K_(TS()[0])} 的 <b>${(()=>{const r=Math.pow(CF.T/TS()[0],4);return r>=10?Math.round(r):r.toFixed(r<.1?3:1);})()}</b> 倍。拖曳偵測器，可以量任何一種波長的強度。`:S.i>=0?SY_(FL()[S.i].say):['鐵、燈泡、太陽、人……燙的東西會自己發光。先看溫度和光有什麼關係。','<b>要回答的問題：「溫度」和「發出什麼光」有什麼關係？</b>按「下一步」，把實驗裝置一件一件裝起來。','剛才為什麼不直接量一塊燒紅的鐵，要用開了小洞的盒子？',`剛才量好了 ${K_(TS()[0])}。溫度升高，曲線會怎麼變？`,`實驗量得很準，可是理論算得出來嗎？圖上是 ${K_(TS()[1])} 的實驗點。`][CF.act];}}
document.querySelectorAll('.txtTog').forEach(c=>{c.checked=TXT.on;c.onchange=e=>{TXT.on=e.target.checked;try{localStorage.setItem('bbd-txt',TXT.on?'1':'0');}catch(_){}document.querySelectorAll('.txtTog').forEach(q=>q.checked=TXT.on);kick();};});
for(const p of['f','s']){if(!$(p+'Nx'))continue;const on=(id,f)=>$(p+id).onclick=()=>{f();sync();kick();};on('Nx',next);on('Bk',backS);on('Rp',()=>{if(S.i>=0)goStep(S.i);});on('Re',()=>{if(isF()){Object.assign(CF,{T:TS()[2],lam:null,keep:[],rj:false,mat:0,shp:0,ax:'fix'});}else goAct(CF.act);});on('Go',()=>{if(isF())S.run=!S.run;else{S.auto=!S.auto;if(S.auto&&!S.run){if(ended())goAct(CF.act);S.auto=true;goStep(S.i+1);}}});on('Kp',()=>{if(!CF.keep.includes(CF.T))CF.keep=[...CF.keep,CF.T].slice(-4);});on('Kc',()=>{CF.keep=[];});
  segOn($(p+'V'),v=>{CF.sp=+v;sync();});segOn($(p+'A'),v=>{goAct(+v);sync();kick();});segOn($(p+'Ts'),v=>{CF.set=v;CF.T=TS()[2];CF.keep=[];CF.lam=null;if(!isF())goAct(CF.act);sync();kick();});segOn($(p+'M'),v=>{CF.mat=+v;sync();kick();});segOn($(p+'H'),v=>{CF.shp=+v;sync();kick();});
  segOn($(p+'Ax'),v=>{CF.ax=v;sync();kick();});
  segOn($(p+'Hs'),v=>{CF.hole=+v;if(CF.act===2&&S.i>=2&&S.i<=3)goStep(S.i);else if(CF.act===2&&S.i===5)goStep(2);sync();kick();});$(p+'B').oninput=e=>{CF.ab=+e.target.value/100;sync();kick();};$(p+'T').oninput=e=>{CF.T=+e.target.value;sync();kick();};$(p+'Rj').onchange=e=>{CF.rj=e.target.checked;kick();};}
/* 鏡頭與圖的大小慢慢變過去 */
const ease_=dt=>{const k=1-Math.exp(-dt*4.2),q=shareT(),v=viewT();let mv=false;if(!S.vb){S.vb=v.slice();S.q=q;}if(Math.abs(q-S.q)>.002){S.q+=(q-S.q)*k;mv=true;}else S.q=q;S.vb=S.vb.map((x,j)=>{if(Math.abs(v[j]-x)>.005){mv=true;return x+(v[j]-x)*k;}return v[j];});return mv;};
const tick=dt=>{dt=Math.min(.05,dt);const go=S.run||S.auto;if(go)adv(dt*CF.sp);return ease_(dt)||go;};
