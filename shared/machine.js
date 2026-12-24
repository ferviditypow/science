/* shared/machine.js — 直流／交流「電動機」與「發電機」（ES module，magnet/ 與 induction/ 共用）。
   mountMachine(section, {B, key, role:'motor'|'gen', prefix, level:()=>'jh'|'sh', other:{href,label}})
   座標：從正前方看（剖面圖）x 向右、y 向上、z 朝外（⊙）。磁場由左邊的 N 指向右邊的 S（＋x）。
   線圈繞 z 軸轉；a 邊的角度 φ 從右邊（＋x）逆時針量；θ＝φ 顯示給學生（θ＝0：線圈平面水平、a 邊在右）。
   電動機：a 邊電流（＋z 為正）I_a；受力 F＝I_a·L·B（＋y）；力矩 τ＝2RLB·I_a·cosφ（逆時針為正）。
   發電機：Φ＝BA·sinφ，ε＝−dΦ/dt＝−BAω·cosφ（以 a 邊 ＋z 為正）。 */
import {THREE,makeView,sizeView,clearG,label,arrowObj,setArrow,tube,V} from './em3d.js';
const {$,clamp,TAU,C,fit,segSet,segOn,text,line,arrow,ball,rrect,handle,dragger,nf}=KIT;
const R=2.6,L=6,RC=.75,GAP=6*Math.PI/180;          // 線圈半寬、長度、換向器半徑、電刷跨在縫上的半角
const D2=x=>((x%TAU)+TAU)%TAU, deg=x=>Math.round(D2(x)*180/Math.PI)%360;
const SG=x=>x>1e-9?1:x<-1e-9?-1:0;

export function mountMachine(sec,O){const P=O.prefix,id=s=>P+s,motor=O.role==='motor',B=O.B,kick=B.kick;
  /* ---------------- DOM ---------------- */
  sec.innerHTML=`
  <section class="panel">
    <div class="toolbar">
      <span class="tlabel">種類</span>
      <span class="seg" id="${id('T')}"><button data-v="dc" aria-pressed="true">直流${motor?'電動機（換向器）':'發電機（換向器）'}</button><button data-v="ac" aria-pressed="false">交流${motor?'電動機（集電環）':'發電機（集電環）'}</button></span>
      <span class="tlabel">程度</span>
      <span class="seg" id="${id('Lv')}"><button data-v="jh" aria-pressed="true">國3</button><button data-v="sh" aria-pressed="false">高1（加公式與數值）</button></span>
      ${O.other?`<a class="btn" href="${O.other.href}">${O.other.label}</a>`:''}
      <a class="btn" href="../motor/#${motor?'dcm':'dcg'}-1">新版精細模型（可用手轉）→</a>
    </div>
    <div class="toolbar">
      <button class="btn primary" id="${id('Run')}">▶ ${motor?'通電轉動':'開始搖'}</button>
      <button class="btn" id="${id('Prev')}">◀ 退 15°</button><button class="btn" id="${id('Next')}">進 15° ▶</button>
      <div class="slider" style="min-width:230px;flex:1"><span class="tlabel">線圈角度 θ</span><input type="range" id="${id('Ang')}" min="0" max="360" step="1" value="0"><output id="${id('Ango')}"></output></div>
    </div>
    <div class="toolbar">
      ${motor?`<div class="slider" style="min-width:200px"><span class="tlabel">電流</span><input type="range" id="${id('I')}" min="0.5" max="3" step="0.5" value="1"><output id="${id('Io')}"></output></div>
      <button class="btn" id="${id('Pol')}">⇄ 電源正負對調</button>
      <span class="seg" id="${id('Sync')}" hidden><button data-v="1" aria-pressed="true">已經同步運轉</button><button data-v="0" aria-pressed="false">從靜止直接接交流電</button></span>`
      :`<div class="slider" style="min-width:200px"><span class="tlabel">每秒轉幾圈</span><input type="range" id="${id('W')}" min="0.1" max="1.5" step="0.05" value="0.3"><output id="${id('Wo')}"></output></div>
      <span class="seg" id="${id('Dir')}"><button data-v="1" aria-pressed="true">逆時針搖</button><button data-v="-1" aria-pressed="false">順時針搖</button></span>`}
      <span class="tlabel">匝數</span><span class="seg" id="${id('N')}"><button data-v="1">1</button><button data-v="10">10</button><button data-v="50" aria-pressed="true">50</button></span>
      <span class="tlabel">磁鐵</span><span class="seg" id="${id('Bs')}"><button data-v="1" aria-pressed="true">普通</button><button data-v="2">強</button></span>
    </div>
    <div class="toolbar">
      <span class="tlabel">顯示</span>
      <label class="tog"><input type="checkbox" id="${id('sB')}" checked> 磁力線</label>
      <label class="tog"><input type="checkbox" id="${id('sI')}" checked> 電流</label>
      <label class="tog"><input type="checkbox" id="${id('sF')}" checked> ${motor?'受力':'運動方向與阻力'}</label>
      <div class="slider" style="min-width:200px"><span class="tlabel">拆開零件</span><input type="range" id="${id('Ex')}" min="0" max="1" step="0.05" value="0"><output id="${id('Exo')}"></output></div>
      <button class="btn" id="${id('View')}">⟲ 視角歸位</button><button class="btn" id="${id('Front')}">從正前方看</button>
    </div>
    <div class="toolbar"><span class="tlabel">零件</span><div class="parts" id="${id('Parts')}"></div></div>
  </section>
  <div class="grid2 wide">
    <section class="panel"><p class="ptitle">立體圖 <small>拖曳旋轉・兩指或滾輪縮放</small></p><div class="cbox three3d"><canvas id="${id('cv3')}" aria-label="${motor?'電動機':'發電機'}立體圖"></canvas></div></section>
    <section class="panel"><p class="ptitle">從正前方看 <small>拖曳橘色圓點轉動線圈</small></p><div class="cbox"><canvas class="cv" id="${id('cvS')}" aria-label="剖面圖"></canvas></div>
      <p class="mini" id="${id('PartTxt')}" style="padding:0 4px"></p></section>
  </div>
  <section class="panel box"><h3>這一瞬間發生了什麼 <small style="font-weight:400;color:var(--muted)">點任何一格，立體圖和剖面圖會把它標出來</small></h3>
    <div class="chain" id="${id('Chain')}"></div><p class="chainTxt" id="${id('ChainTxt')}"></p></section>
  <div class="verdict" id="${id('Say')}"></div>
  <section class="panel"><p class="ptitle">一步一步看 <small>點一張卡片，線圈就轉到那個角度</small></p><div class="steps" id="${id('Steps')}"></div></section>
  <section class="panel"><p class="ptitle">轉一圈的變化 <small>橫軸是線圈角度 θ，可以在圖上拖曳</small></p><div class="cbox"><canvas class="cv" id="${id('cvG')}" aria-label="隨角度變化的圖"></canvas></div><p class="hint" id="${id('GHint')}"></p></section>`;

  /* ---------------- 狀態 ---------------- */
  const S={type:'dc',lv:'jh',phi:0,om:0,run:false,I:1,pol:1,sync:1,acT:0,w:.3,dir:1,N:50,Bs:1,sB:true,sI:true,sF:true,ex:0,hl:null,part:null,ph:0,built:-1,view3:null,geo:null,gg:null};
  const Bt=()=>.2*S.Bs,Am=.1*.05;                          // 磁場（T）、線圈面積（m²）：長 10 cm、寬 5 cm
  /* a 邊電流（＋z 為正，電動機時是電源送進來的電流，單位 A） */
  function brushOn(phi){const c=Math.cos(phi);return Math.abs(c)<Math.sin(GAP)?0:c>0?1:-1;}   // 1：a 片碰右電刷；0：電刷在縫上
  function Ia(phi){if(motor){if(S.type==='dc'){const b=brushOn(phi);return b?S.pol*b*S.I:0;}
      return S.sync?S.pol*S.I*Math.cos(phi):S.pol*S.I*Math.cos(TAU*.35*S.acT);}
    const om=S.dir*S.w*TAU;return -Bt()*Am*S.N*om*Math.cos(phi)/epsScale();}           // 發電機：正規化後的感應電流（相對值，最大 1）
  const epsScale=()=>Bt()*Am*S.N*TAU*1.5;                  // 發電機正規化用（最大可能的 ε）
  const eps=phi=>-Bt()*Am*S.N*S.dir*S.w*TAU*Math.cos(phi);  // 伏特
  const phiF=phi=>Bt()*Am*Math.sin(phi);                   // 單匝磁通量 Wb
  const tau=phi=>S.N*Bt()*Am*Ia(phi)*Math.cos(phi);        // 電動機力矩 N·m（逆時針為正）
  function Iext(phi){const ia=Ia(phi);if(motor)return ia;if(S.type==='ac')return ia;const b=brushOn(phi);return b?ia*b:0;}   // 外電路：由右電刷流出為正

  /* ---------------- 描述 ---------------- */
  const pos=phi=>{const d=deg(phi),n=['右','右上','上','左上','左','左下','下','右下'];return n[Math.round(d/45)%8];};
  const plane=phi=>{const c=Math.abs(Math.cos(phi));return c>.985?'線圈平面和磁場<b>平行</b>':c<.17?'線圈平面和磁場<b>垂直</b>':'線圈平面斜斜的';};
  const dot=s=>s>0?'⊙（朝外）':s<0?'⊗（朝裡）':'沒有電流';
  const up=s=>s>0?'向上':s<0?'向下':'沒有';
  function facts(phi){const ia=Ia(phi),c=Math.cos(phi),F=SG(ia),t=motor?tau(phi):0,b=brushOn(phi),d=deg(phi);
    const vx=-Math.sin(phi)*S.dir,vy=Math.cos(phi)*S.dir;
    return{ia,c,F,t,b,d,vx,vy,Ie:Iext(phi),e:motor?0:eps(phi),flux:phiF(phi)};}
  function sayMotor(f,phi){const th=f.d;let s=`<b>θ＝${th}°</b>：a 邊在${pos(phi)}，${plane(phi)}。`;
    if(S.type==='dc'){s+=f.b===0?'電刷剛好在換向器的<b>縫上</b>，線圈短暫沒有電流——這就是<b>換向</b>的瞬間。':
      `${S.pol>0?'左':'右'}電刷是＋極，碰到的是 ${(f.b>0)===(S.pol>0)?'b':'a'} 片，所以電流從 ${(f.b>0)===(S.pol>0)?'b':'a'} 邊流進線圈。`;}
    else s+=S.sync?`交流電源的電流方向也在變：現在 a 邊的電流是最大值的 ${nf(Math.abs(Math.cos(phi))*100,0)}%。`:'電源以固定的頻率來回改變方向，和線圈的轉動沒有配合。';
    if(f.ia){s+=` a 邊電流 ${dot(f.ia)}、b 邊 ${dot(-f.ia)}。右手開掌：a 邊受力<b>${up(f.F)}</b>、b 邊受力<b>${up(-f.F)}</b>，`;
      s+=Math.abs(f.c)<.05?'兩個力都通過轉軸，<b>力矩是 0</b>（死點），靠慣性轉過去。':`產生<b>${f.t>0?'逆時針':'順時針'}</b>的力矩，大小是最大值的 ${nf(Math.abs(f.c)*100,0)}%。`;}
    return s;}
  function sayGen(f,phi){const th=f.d,cut=Math.abs(f.c);let s=`<b>θ＝${th}°</b>：a 邊在${pos(phi)}，正往<b>${Math.abs(f.vy)>Math.abs(f.vx)?(f.vy>0?'上':'下'):(f.vx>0?'右':'左')}</b>移動，${plane(phi)}。`;
    s+=cut>.985?'a、b 兩邊的運動方向和磁力線<b>垂直</b>，切割磁力線最快：穿過線圈的磁力線數目變化最快，<b>感應電流最大</b>。':
      cut<.17?'兩邊沿著磁力線的方向移動，幾乎<b>沒有切割</b>磁力線：穿過線圈的磁力線最多，但這一瞬間幾乎不變，<b>感應電流是 0</b>。':
      `穿過線圈的磁力線正在${(f.flux*Math.cos(phi)*S.dir>0)?'增加':'減少'}，感應電流是最大值的 ${nf(cut*100,0)}%。`;
    if(Math.abs(f.ia)>.01){s+=` 感應電流：a 邊 ${dot(f.ia)}、b 邊 ${dot(-f.ia)}。`;
      s+=S.type==='dc'?`經過換向器，外電路的電流<b>永遠同一個方向</b>（由${f.Ie>0?'右':'左'}電刷流出）。`:`經過集電環，外電路的電流現在由<b>${f.Ie>0?'右':'左'}電刷</b>流出；半圈後會反過來。`;
      s+=` 冷次定律：感應電流讓線圈受到<b>${S.dir>0?'順時針':'逆時針'}</b>的力矩，阻止你轉它——所以發電要花力氣。`;}
    return s;}
  const say=phi=>motor?sayMotor(facts(phi),phi):sayGen(facts(phi),phi);

  /* 因果鏈 */
  function chain(){const f=facts(S.phi),sh=S.lv==='sh';let L=[];
    if(motor)L=[['src','電源',S.type==='dc'?`直流，${S.pol>0?'左':'右'}電刷是＋`:'交流，方向一直在變'],
      ['brush',S.type==='dc'?'換向器與電刷':'集電環與電刷',S.type==='dc'?(f.b===0?'電刷在縫上（換向）':`${f.b>0?'a 片碰右、b 片碰左':'a 片碰左、b 片碰右'}`):'兩個環各自接一個電刷'],
      ['I','線圈電流',f.ia?`a 邊 ${f.ia>0?'⊙':'⊗'}、b 邊 ${f.ia>0?'⊗':'⊙'}`+(sh?`，${nf(Math.abs(f.ia),2)} A`:''):'沒有電流'],
      ['F','受力（右手開掌）',f.ia?`a 邊${up(f.F)}、b 邊${up(-f.F)}`+(sh?`，F＝NILB＝${nf(S.N*Math.abs(f.ia)*.1*Bt(),2)} N`:''):'沒有受力'],
      ['tau','力矩',Math.abs(f.t)<1e-6?'0（死點）':`${f.t>0?'逆時針':'順時針'} ${nf(Math.abs(f.c)*100,0)}%`+(sh?`，${nf(Math.abs(f.t)*1000,1)} mN·m`:'')],
      ['rot','線圈轉動',S.run?'轉動中':'按「通電轉動」看它轉']];
    else L=[['rot','你搖動線圈',`${S.dir>0?'逆':'順'}時針，每秒 ${nf(S.w,2)} 圈`],
      ['v','兩邊切割磁力線',`a 邊往${Math.abs(f.vy)>Math.abs(f.vx)?(f.vy>0?'上':'下'):(f.vx>0?'右':'左')}，切割 ${nf(Math.abs(f.c)*100,0)}%`],
      ['flux','穿過線圈的磁力線',`${nf(Math.abs(Math.sin(S.phi))*100,0)}%，正在${Math.abs(Math.cos(S.phi))<.05?'轉折':(Math.sin(S.phi)*Math.cos(S.phi)*S.dir>0?'增加':'減少')}`+(sh?`，Φ＝${nf(Math.abs(f.flux)*1000,2)} mWb`:'')],
      ['I','感應電流（冷次）',Math.abs(f.ia)>.01?`a 邊 ${f.ia>0?'⊙':'⊗'}、b 邊 ${f.ia>0?'⊗':'⊙'}`+(sh?`，ε＝${nf(Math.abs(f.e),2)} V`:''):'0'],
      ['brush',S.type==='dc'?'換向器':'集電環',S.type==='dc'?'把方向整理成同一邊':'方向照原樣送出去'],
      ['out','外電路（燈泡）',Math.abs(f.Ie)>.01?`由${f.Ie>0?'右':'左'}電刷流出，亮度 ${nf(Math.abs(f.Ie)*100,0)}%`:'燈不亮'],
      ['lenz','阻力（冷次）',Math.abs(f.ia)>.01?`感應電流受力，${S.dir>0?'順':'逆'}時針擋住你`:'這一瞬間沒有阻力']];
    const link=motor?['','','右手開掌','力臂','',''][0]:'';
    $(id('Chain')).innerHTML=L.map((c,i)=>(i?`<span class="lk">${motor?['','','','右手開掌','',''][i]:['','切割','','冷次','','',''][i]}</span>`:'')+`<button data-k="${c[0]}" aria-pressed="${S.hl===c[0]}"><small>${c[1]}</small><b>${c[2]}</b></button>`).join('');
    const T={src:S.type==='dc'?'直流電源（電池）讓電流固定從＋極流出。':'交流電源的電流方向每秒來回改變好幾次。',
      brush:S.type==='dc'?'換向器是一個切成兩半的銅環，各接線圈的一端，跟著線圈一起轉；兩個電刷固定不動。線圈每轉半圈，兩片和電刷的接觸就對調一次，所以線圈裡的電流方向每半圈反轉一次。':'集電環是兩個完整的銅環，各接線圈的一端；每個電刷永遠只碰同一個環，所以不會換向。',
      I:motor?'電流在線圈裡繞一圈：從一邊流進、另一邊流出，所以 a、b 兩邊的電流方向一定相反。':'感應電流的方向用冷次定律判斷：它要產生阻止「磁通量改變」的磁場。也可以用右手開掌：四指是磁場、拇指是運動方向，掌心就是感應電流的方向。',
      F:'右手開掌：四指指向磁場（N→S），拇指指向電流，掌心推出去的方向就是受力。a、b 兩邊電流相反，所以受力一上一下。',
      tau:'兩個力一上一下但不在同一條線上，形成力偶，讓線圈轉。力臂是兩邊到轉軸的水平距離，線圈越接近水平，力臂越大；垂直時力臂是 0。',
      rot:motor?'線圈轉動，帶著換向器一起轉，下一瞬間電刷碰到的位置就不一樣了。':'外力（你的手、水力、風力、蒸汽）讓線圈在磁場中轉動，這就是發電機的能量來源。',
      v:'導線在磁場裡運動、切割磁力線時，導線兩端會產生電壓。運動方向和磁力線垂直時切割最快，平行時不切割。',
      flux:'穿過線圈的磁力線數目（磁通量）一直在變：線圈和磁場垂直時最多、平行時是 0。變得越快，感應電流越大。',
      out:S.type==='dc'?'直流發電機：換向器讓外電路的電流一直同一個方向，但大小一下大一下小（脈動直流）。':'交流發電機：外電路的電流每半圈反向一次，就是交流電。',
      lenz:'感應電流在磁場中也會受力（就像電動機），這個力的方向剛好阻礙線圈轉動。燈越亮、電流越大，搖起來越吃力——能量守恆。'};
    $(id('ChainTxt')).innerHTML=S.hl?'<b>'+(L.find(c=>c[0]===S.hl)||['',''])[1]+'</b>：'+T[S.hl]:'點上面任何一格，看那一步的說明。';}
  /* 步驟卡片 */
  const STEPS=[0,45,90,135,180,225,270,315];
  function stepTitle(d){if(motor){if(S.type==='dc'&&(d===90||d===270))return'換向（電刷在縫上）';if(d%180===0)return'力矩最大';if(d===90||d===270)return'力矩 0';return'力矩變小／變大';}
    if(d%180===0)return'感應電流最大';if(d===90||d===270)return S.type==='dc'?'電流 0（換向）':'電流 0（準備反向）';return'切割變慢／變快';}
  function steps(){$(id('Steps')).innerHTML=STEPS.map(d=>{const p=d*Math.PI/180,txt=say(p).replace(/<[^>]+>/g,'').replace(/^θ＝\d+°：/,'');
    return`<button data-d="${d}"><b>θ＝${d}°　${stepTitle(d)}</b><span>${txt.length>92?txt.slice(0,90)+'…':txt}</span></button>`;}).join('');markStep();}
  function markStep(){const d=deg(S.phi);$(id('Steps')).querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',String(+b.dataset.d===d)));}
  /* 零件說明 */
  const PARTS=()=>[['mag','磁鐵',`左邊是 N 極、右邊是 S 極，中間的磁力線由 N 指向 S。磁鐵越強，${motor?'受力':'感應電流'}越大。`],
    ['coil','線圈',`漆包線繞成的方框（這裡是 ${S.N} 匝），兩條長邊 a、b 在磁場中，是真正${motor?'受力':'產生感應電流'}的部分。匝數越多，效果越強。`],
    ['comm',S.type==='dc'?'換向器':'集電環',S.type==='dc'?'切成兩半的銅環，固定在轉軸上和線圈一起轉，兩片中間有絕緣的縫。每轉半圈就把線圈的兩端和外電路對調一次。':'兩個完整的銅環，各接線圈的一端，跟著線圈轉。電流的方向照原樣送出去。'],
    ['brush','電刷','固定不動的碳塊，用彈簧壓在'+(S.type==='dc'?'換向器':'集電環')+'上，讓會轉動的線圈也能和外面的導線接通。'],
    ['ext',motor?'電源':'燈泡（外電路）',motor?(S.type==='dc'?'直流電源（電池）。':'交流電源。'):'發電機送出來的電流讓燈泡發亮。'],
    ['axle','轉軸','線圈和'+(S.type==='dc'?'換向器':'集電環')+'都固定在轉軸上一起轉。'+(motor?'電動機的轉軸可以帶動風扇、車輪。':'發電機的轉軸由水車、風車、渦輪帶動。')]];
  function partsUI(){$(id('Parts')).innerHTML=PARTS().map(p=>`<button class="chip" data-p="${p[0]}" aria-pressed="${S.part===p[0]}">${p[1]}</button>`).join('');
    const p=PARTS().find(x=>x[0]===S.part);$(id('PartTxt')).innerHTML=p?'<b>'+p[1]+'</b>：'+p[2]:'點「零件」的按鈕看每個零件在做什麼；把「拆開零件」往右拉可以分解開來看。';}

  /* ---------------- 3D ---------------- */
  let V3=null;const O3={};
  const mat=(col,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.5,metalness:.15},o));
  function build3(){if(!V3)return;const g=V3.root;clearG(g);V3.labels=[];const e=S.ex,blue=C.blue,red='#e03131';
    /* 磁鐵 */
    const mg=new THREE.Group(),mx=R+1.1+e*3.5;O3.mag=mg;
    [[-1,'N','#e03131'],[1,'S','#1c7ed6']].forEach(([sx,nm,col])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(1.8,5.4,L+1.2),mat(col,{roughness:.6}));m.position.set(sx*(mx+.9),0,0);mg.add(m);
      mg.add(label(V3,nm,'#fff',V(sx*(mx+.9),3.4,0),{h:.06,bg:false}));const l=label(V3,nm,col,V(sx*(mx+.9),3.4,0),{h:.06});mg.add(l);});
    g.add(mg);
    /* 磁力線 */
    const fl=new THREE.Group();O3.field=fl;for(const y of[-1.8,0,1.8])for(const z of[-2.2,0,2.2]){const t=tube([V(-mx,y,z),V(mx,y,z)],blue,.035,{op:.55});fl.add(t);
      const cn=new THREE.Mesh(new THREE.ConeGeometry(.16,.45,12),mat(blue));cn.rotation.z=-Math.PI/2;cn.position.set(mx*.55,y,z);fl.add(cn);}
    g.add(fl);
    /* 轉子 */
    const rot=new THREE.Group();O3.rot=rot;g.add(rot);const zc=L/2+1.6+e*3.2,cu=0xb87333;
    const coilCol=0xd9822b;rot.add(tube([V(R,0,L/2),V(R,0,-L/2),V(-R,0,-L/2),V(-R,0,L/2)],coilCol,.12,{seg:3}));
    const ax=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,L+zc+3.5,16),mat(0x868e96,{metalness:.6}));ax.rotation.x=Math.PI/2;ax.position.z=(zc+1.5-L/2-2)/2;rot.add(ax);O3.axle=ax;
    O3.sides=[];
    if(S.type==='dc'){O3.seg=[];[0,Math.PI].forEach((a0,i)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(RC,RC,1.2,32,1,true,0,Math.PI-2*GAP),mat(cu,{metalness:.5,side:THREE.DoubleSide,emissive:0x000000}));
        /* CylinderGeometry 的角度從 +z 量起、繞 y 軸；轉到 xy 平面：先讓圓柱軸沿 z */
        m.rotation.x=Math.PI/2;m.rotation.y=0;const holder=new THREE.Group();holder.add(m);m.rotation.set(Math.PI/2,0,0);
        holder.rotation.z=a0+Math.PI/2+GAP;   // 讓 a 片（i=0）以 φ 方向為中心
        holder.position.z=zc;rot.add(holder);O3.seg.push(m);});
      rot.add(tube([V(R,0,L/2),V(R*.6,0,L/2+.6),V(RC,0,zc-.6),V(RC,0,zc)],coilCol,.07));
      rot.add(tube([V(-R,0,L/2),V(-R*.6,0,L/2+.6),V(-RC,0,zc-.6),V(-RC,0,zc)],coilCol,.07));}
    else{O3.seg=[];[0,1].forEach(i=>{const z=zc-.6+i*1.4,m=new THREE.Mesh(new THREE.TorusGeometry(RC,.2,12,40),mat(cu,{metalness:.5}));m.position.z=z;rot.add(m);O3.seg.push(m);
        const sx=i?-1:1;rot.add(tube([V(sx*R,0,L/2),V(sx*R*.6,0,L/2+.6),V(sx*RC*.3,0,z-.3),V(sx*RC,0,z)],coilCol,.06));});}
    /* 電刷與外電路 */
    const bz=S.type==='dc'?[zc,zc]:[zc-.6,zc+.8],bx=RC+.35,br=new THREE.Group();O3.brush=br;
    [[1,bz[0]],[-1,bz[1]]].forEach(([sx,z])=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.6,.5,.5),mat(0x343a40,{roughness:.9}));b.position.set(sx*bx,0,z);br.add(b);});
    g.add(br);
    const ey=-5.2-e*1.5,ez=zc+3+e*2,ext=new THREE.Group();O3.ext=ext;
    [[1,bz[0]],[-1,bz[1]]].forEach(([sx,z])=>ext.add(tube([V(sx*(bx+.3),0,z),V(sx*3.2,0,z),V(sx*3.2,ey,z),V(sx*3.2,ey,ez),V(sx*1.1,ey,ez)],0x495057,.05)));
    if(motor){const bt=new THREE.Mesh(S.type==='dc'?new THREE.CylinderGeometry(.55,.55,2.2,24):new THREE.BoxGeometry(2.2,1.2,1.2),mat(S.type==='dc'?0x2f9e44:0x7048e8));if(S.type==='dc')bt.rotation.z=Math.PI/2;bt.position.set(0,ey,ez);ext.add(bt);
      ext.add(label(V3,S.type==='dc'?'電池':'交流電源','#212529',V(0,ey-1,ez),{h:.04}));
      if(S.type==='dc'){O3.plus=label(V3,'＋','#e03131',V(-S.pol*1.4,ey+.8,ez),{h:.05});ext.add(O3.plus);}}
    else{const bulb=new THREE.Mesh(new THREE.SphereGeometry(.85,24,16),new THREE.MeshStandardMaterial({color:0xfff3bf,emissive:0xffd43b,emissiveIntensity:0,transparent:true,opacity:.9}));bulb.position.set(0,ey+.4,ez);ext.add(bulb);O3.bulb=bulb;
      const gl=new THREE.PointLight(0xffd43b,0,12);gl.position.copy(bulb.position);ext.add(gl);O3.glow=gl;ext.add(label(V3,'燈泡','#212529',V(0,ey-1,ez),{h:.04}));}
    g.add(ext);
    /* 箭頭：電流（每邊）、受力、速度 */
    O3.ia=[arrowObj(0xf08c00,.09),arrowObj(0xf08c00,.09)];O3.f=[arrowObj(0xe03131,.11),arrowObj(0xe03131,.11)];O3.v=[arrowObj(0x2f9e44,.09),arrowObj(0x2f9e44,.09)];O3.ie=arrowObj(0xf08c00,.08);
    [...O3.ia,...O3.f,...O3.v,O3.ie].forEach(a=>g.add(a));
    O3.dots=[];for(let i=0;i<28;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),mat(0xffd43b,{emissive:0xf08c00,emissiveIntensity:.6}));rot.add(d);O3.dots.push(d);}
    O3.la=label(V3,'a','#c92a2a',V(0,0,0),{h:.05});O3.lb=label(V3,'b','#1864ab',V(0,0,0),{h:.05});g.add(O3.la,O3.lb);
    O3.lc=label(V3,S.type==='dc'?'換向器':'集電環','#495057',V(0,1.6,zc),{h:.036});g.add(O3.lc);O3.lbr=label(V3,'電刷','#495057',V(bx+1.2,.9,bz[0]),{h:.036});g.add(O3.lbr);
    O3.zc=zc;O3.mx=mx;S.built=S.ex+S.type+S.pol;}
  const _v=new THREE.Vector3();
  function update3(){if(!V3)return;const key=S.ex+S.type+S.pol;if(S.built!==key)build3();
    const p=S.phi,f=facts(p),hl=S.hl,big=k=>hl===k?1.6:1;O3.rot.rotation.z=p;
    O3.field.visible=S.sB;const ca=Math.cos(p),sa=Math.sin(p),pa=V(R*ca,R*sa,0),pb=V(-R*ca,-R*sa,0);
    O3.la.position.set(pa.x*1.28,pa.y*1.28,L/2+.4);O3.lb.position.set(pb.x*1.28,pb.y*1.28,L/2+.4);
    /* 電流箭頭（沿 z） */
    const im=motor?Math.abs(f.ia)/3:Math.abs(f.ia),show=S.sI&&im>.02;
    [[pa,f.ia],[pb,-f.ia]].forEach(([q,s],i)=>{const len=(1.4+2.6*im)*big('I');if(show){const o=q.clone();o.z=-SG(s)*len/2;setArrow(O3.ia[i],o,V(0,0,SG(s)),len);}else O3.ia[i].visible=false;});
    /* 受力（電動機）或 阻力（發電機） */
    const fm=motor?Math.abs(f.ia)/3:Math.abs(f.ia);
    [[pa,f.ia],[pb,-f.ia]].forEach(([q,s],i)=>{const sgn=SG(s)*(motor?1:1),len=(1+2.4*fm)*big(motor?'F':'lenz');
      if(S.sF&&fm>.02){setArrow(O3.f[i],V(q.x,q.y,0),V(0,sgn,0),len);}else O3.f[i].visible=false;});
    [[pa,1],[pb,-1]].forEach(([q,s],i)=>{if(!motor&&S.sF){const d=V(-Math.sin(p)*S.dir*s,Math.cos(p)*S.dir*s,0);setArrow(O3.v[i],V(q.x,q.y,-1.2),d,1.6*big('v'));}else O3.v[i].visible=false;});
    O3.f.forEach(a=>a.userData.m.opacity=1);
    /* 電流的小點：沿線圈跑（a 邊 ＋z 為正） */
    const path=[V(R,0,L/2),V(R,0,-L/2),V(-R,0,-L/2),V(-R,0,L/2)],segs=[L,2*R,L],tot=2*L+2*R,on=S.sI&&Math.abs(f.ia)>.02;
    O3.dots.forEach((d,i)=>{d.visible=on;if(!on)return;let s=((i/O3.dots.length)*tot-S.ph*SG(f.ia))%tot;if(s<0)s+=tot;
      /* 正向（ia>0）：電流在 a 邊朝 +z，也就是沿 path 反方向走 */
      let k=0;while(k<2&&s>segs[k]){s-=segs[k];k++;}const A=path[k],Bp=path[k+1],u=s/segs[k];d.position.set(A.x+(Bp.x-A.x)*u,A.y+(Bp.y-A.y)*u,A.z+(Bp.z-A.z)*u);
      d.scale.setScalar(big('I'));});
    /* 換向器片的接觸發光 */
    if(S.type==='dc'){const b=f.b;O3.seg.forEach((m,i)=>{const touching=b!==0;m.material.emissive.set(touching?(hl==='brush'?0xffa94d:0x5c2b00):0x000000);m.material.emissiveIntensity=touching?.6:0;});}
    else O3.seg.forEach(m=>{m.material.emissive.set(hl==='brush'?0xffa94d:0x000000);m.material.emissiveIntensity=hl==='brush'?.6:0;});
    if(O3.bulb){const a=clamp(Math.abs(f.Ie),0,1);O3.bulb.material.emissiveIntensity=a*1.4;O3.glow.intensity=a*30;}
    /* 外電路電流箭頭 */
    if(S.sI&&Math.abs(f.Ie)>.02){const ey=-5.2-S.ex*1.5,ez=O3.zc+3+S.ex*2,s=SG(f.Ie)*(motor?-1:1);setArrow(O3.ie,V(-s*2.2,ey+.05,ez),V(s,0,0),1.6);}else O3.ie.visible=false;
    /* 零件高亮 */
    const pk=S.part;[[O3.mag,'mag'],[O3.brush,'brush'],[O3.ext,'ext']].forEach(([o,k])=>o.traverse(x=>{if(x.material&&x.material.emissive&&!x.isSprite){if(pk===k){x.material.emissive.set(0xffa94d);x.material.emissiveIntensity=.45;}else if(x!==O3.bulb){x.material.emissiveIntensity=0;}}}));
    O3.axle.material.emissive.set(pk==='axle'?0xffa94d:0x000000);O3.axle.material.emissiveIntensity=pk==='axle'?.5:0;
    if(pk==='comm')O3.seg.forEach(m=>{m.material.emissive.set(0xffa94d);m.material.emissiveIntensity=.6;});
    O3.rot.children[0].material.emissive.set(pk==='coil'?0xffa94d:0x000000);O3.rot.children[0].material.emissiveIntensity=pk==='coil'?.5:0;}
  const view0=()=>V3.ctl.setView([.75,.5,1],[0,1,0],28);
  function init3(){if(V3)return;V3=makeView($(id('cv3')),kick);V3.root.position.set(0,1.4,-2.6);sizeView(V3,.72,300,640);build3();view0();}

  /* ---------------- 剖面圖 ---------------- */
  function drawS(){const {g,W,H}=fit($(id('cvS')),.9,300,560),cx=W/2,cy=H*.46,r=Math.min(W,H)*.25,f=facts(S.phi),p=S.phi,hl=S.hl,sh=S.lv==='sh';
    /* 磁鐵 */
    const mw=Math.min(W*.1,48),mh=r*2.3;rrect(g,cx-r*1.55-mw,cy-mh/2,mw,mh,6,'#e03131',null);rrect(g,cx+r*1.55,cy-mh/2,mw,mh,6,'#1c7ed6',null);
    text(g,'N',cx-r*1.55-mw/2,cy+8,{size:24,bold:true,col:'#fff',align:'center'});text(g,'S',cx+r*1.55+mw/2,cy+8,{size:24,bold:true,col:'#fff',align:'center'});
    if(S.sB)for(let k=-2;k<=2;k++){const y=cy+k*r*.42;g.globalAlpha=hl==='flux'?.9:.4;arrow(g,cx-r*1.5,y,cx+r*1.5,y,C.blue,hl==='flux'?2.4:1.6);g.globalAlpha=1;}
    /* 轉動軌跡 */
    g.setLineDash([4,5]);ball(g,cx,cy,r,null,C.muted,1.2);g.setLineDash([]);
    /* 線圈（側面看是一條線） */
    const ax=cx+r*Math.cos(p),ay=cy-r*Math.sin(p),bx=cx-r*Math.cos(p),by=cy+r*Math.sin(p);line(g,ax,ay,bx,by,'#d9822b',4);
    /* 線圈法線與磁通量（發電機） */
    if(!motor&&hl==='flux'){const nx=-Math.sin(p),ny=Math.cos(p);arrow(g,cx,cy,cx+nx*r*.7,cy-ny*r*.7,C.purple,2.5);text(g,'線圈的法線',cx+nx*r*.8,cy-ny*r*.8,{size:12,col:C.purple,bold:true,bg:C.panel});}
    /* 兩邊：⊙⊗ */
    const sideDraw=(x,y,s,nm)=>{const rr=Math.max(13,r*.13)*(hl==='I'?1.25:1);ball(g,x,y,rr,s?'#fff3bf':C.panel,'#d9822b',3);
      if(S.sI&&s>0)ball(g,x,y,rr*.3,'#c92a2a');if(S.sI&&s<0){line(g,x-rr*.55,y-rr*.55,x+rr*.55,y+rr*.55,'#c92a2a',3);line(g,x-rr*.55,y+rr*.55,x+rr*.55,y-rr*.55,'#c92a2a',3);}
      text(g,nm,x+(x>cx?rr+6:-rr-6),y-rr-2,{size:15,bold:true,align:x>cx?'left':'right',col:nm==='a'?'#c92a2a':'#1864ab',bg:C.panel});};
    const ia=f.ia,ism=Math.abs(ia)>(motor?.01:.02)?SG(ia):0;
    /* 受力或速度箭頭 */
    if(S.sF){const fm=(motor?Math.abs(ia)/3:Math.abs(ia)),L1=(18+r*.55*fm)*((hl==='F'||hl==='lenz')?1.5:1);
      if(ism&&fm>.01){arrow(g,ax,ay,ax,ay-ism*L1,'#e03131',3.5);arrow(g,bx,by,bx,by+ism*L1,'#e03131',3.5);
        text(g,motor?'F':'阻力',ax+10,ay-ism*L1*.6,{size:13,bold:true,col:'#e03131',bg:C.panel});}
      if(!motor){const vx=-Math.sin(p)*S.dir,vy=Math.cos(p)*S.dir,lv=r*.42*(hl==='v'?1.4:1);arrow(g,ax,ay,ax+vx*lv,ay-vy*lv,C.green,3);arrow(g,bx,by,bx-vx*lv,by+vy*lv,C.green,3);
        text(g,'v',ax+vx*lv+6,ay-vy*lv,{size:13,bold:true,col:C.green,bg:C.panel});}}
    sideDraw(ax,ay,ism,'a');sideDraw(bx,by,-ism,'b');ball(g,cx,cy,5,C.ink);
    /* 力矩或轉動方向 */
    const tdir=motor?SG(f.t):S.dir;if(Math.abs(motor?f.t:1)>1e-7&&(motor?ism:1)){const rr=r*.32,a0=tdir>0?-.6:.6;g.strokeStyle=motor?C.accent:C.green;g.lineWidth=(hl==='tau'||hl==='rot')?4:2.5;g.beginPath();g.arc(cx,cy,rr,-a0,-a0-tdir*2.2,tdir>0);g.stroke();
      const ae=-a0-tdir*2.2;KIT.head(g,cx+rr*Math.cos(ae),cy+rr*Math.sin(ae),ae-tdir*Math.PI/2,motor?C.accent:C.green,11);}
    /* 角度標示與手把 */
    text(g,'θ＝'+deg(p)+'°',12,22,{size:16,bold:true,mono:true});text(g,plane(p).replace(/<[^>]+>/g,''),12,42,{size:12.5,col:C.muted});
    handle(g,ax+(ax-cx)*.0,ay,0);
    /* 換向器／集電環放大圖 */
    const ix=W-Math.min(W*.2,96)-8,iy=H-Math.min(W*.2,96)-26,ir=Math.min(W*.075,36),icx=ix+Math.min(W*.1,48),icy=iy+Math.min(W*.1,48);
    rrect(g,ix-6,iy-22,Math.min(W*.2,96)+12,Math.min(W*.2,96)+40,8,C.panel,hl==='brush'?C.accent:C.line,hl==='brush'?2.5:1.2);
    text(g,S.type==='dc'?'換向器（放大）':'集電環',icx,iy-7,{size:11,col:C.muted,align:'center'});
    if(S.type==='dc'){[[p,'a'],[p+Math.PI,'b']].forEach(([c0,nm])=>{const touch=(nm==='a'?f.b:-f.b)!==0;g.strokeStyle=nm==='a'?'#c92a2a':'#1864ab';g.lineWidth=touch?9:7;g.beginPath();g.arc(icx,icy,ir,-(c0+Math.PI/2-GAP),-(c0-Math.PI/2+GAP),false);g.stroke();
        text(g,nm,icx+Math.cos(c0)*ir*.45,icy-Math.sin(c0)*ir*.45+4,{size:11,bold:true,align:'center',col:nm==='a'?'#c92a2a':'#1864ab'});});}
    else{[[ir,'#c92a2a','a'],[ir*.62,'#1864ab','b']].forEach(([rr,col])=>{g.strokeStyle=col;g.lineWidth=6;g.beginPath();g.arc(icx,icy,rr,0,TAU);g.stroke();});}
    [[1,'右'],[-1,'左']].forEach(([s])=>{const bxx=icx+s*(ir+9);rrect(g,bxx-6,icy-8,12,16,2,'#343a40',null);
      const pl=motor?(S.type==='dc'?(s===-S.pol?'＋':'－'):'～'):(Math.abs(f.Ie)>.02?(SG(f.Ie)*s>0?'＋':'－'):'');text(g,pl,bxx+s*12,icy+5,{size:13,bold:true,align:'center',col:pl==='＋'?'#e03131':C.blue});});
    if(S.type==='dc'&&f.b===0)text(g,'電刷在縫上',icx,iy+Math.min(W*.2,96)+12,{size:11.5,bold:true,col:C.red,align:'center'});
    /* 高1：公式 */
    if(sh){const lines=motor?[`F＝NILB＝${nf(S.N*Math.abs(ia)*.1*Bt(),2)} N`,`τ＝NBIA cosθ＝${nf(Math.abs(f.t)*1000,1)} mN·m`]:[`Φ＝BA sinθ＝${nf(f.flux*1000,2)} mWb`,`ε＝NBAω cosθ＝${nf(Math.abs(f.e),2)} V`];
      lines.forEach((t,i)=>text(g,t,12,H-14-(lines.length-1-i)*18,{size:12.5,mono:true,col:C.ink,bg:C.panel}));}
    /* 電表（發電機） */
    if(!motor){const gx=12,gy=sh?H-74:H-28,gw=Math.min(110,W*.28);rrect(g,gx,gy-40,gw,44,6,C.panel,C.ink,1.5);const a=-Math.PI/2+clamp(f.Ie,-1,1)*1.1;line(g,gx+gw/2,gy,gx+gw/2+Math.cos(a)*34,gy+Math.sin(a)*34,C.red,2.5);
      text(g,'0',gx+gw/2,gy-28,{size:10,col:C.muted,align:'center'});text(g,'外電路電流',gx+gw/2,gy+14,{size:11,col:C.muted,align:'center'});}
    S.geo={cx,cy,r};}
  dragger($(id('cvS')),()=>{const G=S.geo;if(!G)return[];const ax=G.cx+G.r*Math.cos(S.phi),ay=G.cy-G.r*Math.sin(S.phi);return[{x:ax,y:ay,r:34,free:true,
    start(){S.run=false;runBtn();},move(x,y){setPhi(Math.atan2(G.cy-y,x-G.cx));}}];},kick);

  /* ---------------- 圖 ---------------- */
  function drawG(){const {g,W,H}=fit($(id('cvG')),.24,200,280),x0=40,x1=W-14,y0=26,y1=H-30,ym=(y0+y1)/2,X=d=>x0+(x1-x0)*d/360,Y=v=>ym-(y1-y0)/2*.92*v;
    line(g,x0,y0,x0,y1,C.ink,1.5);line(g,x0,ym,x1,ym,C.ink,1.2);for(let d=0;d<=360;d+=45){line(g,X(d),y1-4,X(d),y1,C.muted,1);text(g,d+'°',X(d),y1+14,{size:10.5,col:C.muted,align:'center',mono:true});
      if(d%90===0&&d%360)line(g,X(d),y0,X(d),y1,C.line,1,[3,4]);}
    const curves=motor?[[ph=>Ia(ph)/S.I,'#f08c00','a 邊的電流',null],[ph=>tau(ph)/(S.N*Bt()*Am*S.I),'#e03131','力矩',null]]
      :[[ph=>Math.sin(ph),'#7048e8','穿過線圈的磁力線（磁通量）',[6,4]],[ph=>Ia(ph)*1.5/S.w,'#f08c00','線圈裡的感應電流',[2,3]],[ph=>Iext(ph)*1.5/S.w,'#e03131','外電路電流（燈泡）',null]];
    if(motor&&S.type==='ac'&&!S.sync){text(g,'沒有同步時電流和角度沒有固定關係，不畫圖。',(x0+x1)/2,ym-10,{size:13,col:C.muted,align:'center'});}
    else curves.forEach(([fn,col,nm,dash],k)=>{g.strokeStyle=col;g.lineWidth=k===curves.length-1?3:2.2;g.setLineDash(dash||[]);g.beginPath();for(let i=0;i<=360;i++){const v=clamp(fn(i*Math.PI/180),-1.2,1.2);i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v));}g.stroke();g.setLineDash([]);
      text(g,'━ '+nm,x0+8+k*Math.min(190,(x1-x0)/curves.length),y0+10,{size:12,bold:true,col,bg:C.panel});ball(g,X(deg(S.phi)),Y(clamp(fn(S.phi),-1.2,1.2)),5,col,C.panel,2);});
    line(g,X(deg(S.phi)),y0,X(deg(S.phi)),y1,C.accent,1.5);text(g,'＋',x0-8,y0+12,{size:12,col:C.muted,align:'right'});text(g,'－',x0-8,y1-4,{size:12,col:C.muted,align:'right'});
    S.gg={X,x0,x1};}
  dragger($(id('cvG')),()=>{const G=S.gg;if(!G)return[];return[{x:G.X(deg(S.phi)),y:0,hit:(x)=>Math.abs(x-G.X(deg(S.phi)))<40?0:99,r:40,free:true,start(){S.run=false;runBtn();},
    move(x){setPhi(clamp((x-G.x0)/(G.x1-G.x0),0,1)*TAU);}}];},kick);

  /* ---------------- 控制 ---------------- */
  const setAng=KIT.slider(id('Ang'),v=>{S.run=false;runBtn();S.phi=v*Math.PI/180;refresh();},v=>v+'°');
  function setPhi(p){S.phi=D2(p);setAng(deg(S.phi));refresh();}
  function runBtn(){$(id('Run')).textContent=S.run?'⏸ 暫停':(motor?'▶ 通電轉動':'▶ 開始搖');$(id('Run')).classList.toggle('primary',!S.run);}
  $(id('Run')).onclick=()=>{S.run=!S.run;if(S.run&&motor){S.om=S.type==='ac'&&S.sync?S.pol*TAU*.35:S.om;S.acT=0;}runBtn();kick();};
  $(id('Prev')).onclick=()=>{S.run=false;runBtn();setPhi(Math.round(deg(S.phi)/15)*15*Math.PI/180-Math.PI/12);};
  $(id('Next')).onclick=()=>{S.run=false;runBtn();setPhi(Math.round(deg(S.phi)/15)*15*Math.PI/180+Math.PI/12);};
  segOn($(id('T')),v=>{S.type=v;segSet($(id('T')),v);if($(id('Sync')))$(id('Sync')).hidden=v!=='ac';S.om=0;refresh(true);});
  segOn($(id('Lv')),v=>{S.lv=v;segSet($(id('Lv')),v);refresh();});
  segOn($(id('N')),v=>{S.N=+v;segSet($(id('N')),v);refresh(true);});segOn($(id('Bs')),v=>{S.Bs=+v;segSet($(id('Bs')),v);refresh(true);});
  if(motor){KIT.slider(id('I'),v=>{S.I=v;refresh(true);},v=>v.toFixed(1)+' A');$(id('Pol')).onclick=()=>{S.pol*=-1;S.om=0;refresh(true);};
    segOn($(id('Sync')),v=>{S.sync=+v;segSet($(id('Sync')),v);S.om=0;S.acT=0;refresh(true);});}
  else{KIT.slider(id('W'),v=>{S.w=v;refresh(true);},v=>v.toFixed(2)+' 圈');segOn($(id('Dir')),v=>{S.dir=+v;segSet($(id('Dir')),v);refresh(true);});}
  ['sB','sI','sF'].forEach(k=>KIT.tog(id(k),v=>{S[k]=v;}));
  KIT.slider(id('Ex'),v=>{S.ex=v;},v=>v<.05?'組合好':v>.95?'完全拆開':nf(v*100,0)+'%');
  $(id('View')).onclick=()=>{if(V3)view0();};$(id('Front')).onclick=()=>{if(V3)V3.ctl.setView([0,0,1],[0,1,0],30);};
  $(id('Chain')).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.hl=S.hl===b.dataset.k?null:b.dataset.k;chain();kick();});
  $(id('Steps')).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.run=false;runBtn();setPhi(+b.dataset.d*Math.PI/180);});
  $(id('Parts')).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.part=S.part===b.dataset.p?null:b.dataset.p;partsUI();kick();});
  let lastD=-1;
  function refresh(all){if(all)steps();markStep();chain();partsUI();$(id('Say')).innerHTML=say(S.phi);
    $(id('GHint')).innerHTML=motor?(S.type==='dc'?'直流電動機：換向器在 90°、270° 讓電流反向，所以力矩<b>永遠是正的</b>（同一個轉向），但一下大一下小。':'交流電動機（同步）：電源的電流方向自己會變，剛好在線圈轉到 90°、270° 時反向，所以力矩也一直是正的。')
      :(S.type==='dc'?'直流發電機：線圈裡的感應電流其實是交流（虛線），換向器把它整理成外電路<b>同一個方向</b>的脈動直流（實線）。':'交流發電機：外電路電流和線圈裡一樣，像正弦曲線一樣正負交替。磁通量（紫色）最大的時候，感應電流反而是 0。');kick();}

  /* ---------------- 迴圈 ---------------- */
  B.TICK[O.key]=dt=>{if(!S.run)return false;
    if(motor){if(S.type==='ac'&&S.sync){S.phi=D2(S.phi+S.pol*TAU*.35*dt);}
      else{if(S.type==='ac')S.acT+=dt;const tn=tau(S.phi)/(S.N*Bt()*Am);S.om+=(6*tn-1.6*S.om)*dt;if(Math.abs(S.om)<.03&&Math.abs(tn)<.03)S.om=0;S.phi=D2(S.phi+S.om*dt);}}
    else S.phi=D2(S.phi+S.dir*S.w*TAU*dt);
    S.ph+=dt*(motor?Math.abs(Ia(S.phi))*2.2:Math.abs(Ia(S.phi))*5);
    setAng(deg(S.phi));const d=deg(S.phi);if(d!==lastD){lastD=d;markStep();$(id('Say')).innerHTML=say(S.phi);chain();}
    return true;};
  B.DRAW[O.key]=()=>{if(V3){sizeView(V3,.72,300,640);update3();V3.render(C.panel);}drawS();drawG();};
  const ui0=B.UI[O.key];B.UI[O.key]=()=>{init3();if(V3)S.built=-1;refresh(true);ui0&&ui0();};
  addEventListener('resize',()=>{if(V3){V3.w=0;}kick();});
  return S;}
