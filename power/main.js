(()=>{
const {$,clamp,TAU,C,fit,segSet,segOn,text,line,arrow,ball,rrect,nf}=KIT;
const B=KIT.benches(['pw','bulb','bill','home','grid'],['wire','hot','glow','water','ec']);
const {DRAW,TICK,UI,kick}=B,slider=KIT.slider;
const mix=(a,b,t)=>{const p=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)],x=p(a),y=p(b);return`rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*t)).join(',')})`;};
const hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#888888';
const fmt=(x,d=2)=>String(+(+x).toFixed(d));
/* 沿折線走的電子 */
function dotsOn(g,pts,phase,gap,col,r=3){let L=0;const seg=[];for(let i=0;i<pts.length-1;i++){const d=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);seg.push(d);L+=d;}
  for(let s=((phase%gap)+gap)%gap;s<L;s+=gap){let a=s,i=0;while(i<seg.length-1&&a>seg[i]){a-=seg[i];i++;}const t=seg[i]?a/seg[i]:0;
    ball(g,pts[i][0]+(pts[i+1][0]-pts[i][0])*t,pts[i][1]+(pts[i+1][1]-pts[i][1])*t,r,col);}}
function zig(g,x1,y1,x2,y2,n,amp,col,w){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.beginPath();g.moveTo(x1,y1);
  for(let i=0;i<n;i++){const t=(i+.5)/n,s=i%2?1:-1;g.lineTo(x1+dx*t-uy*amp*s,y1+dy*t+ux*amp*s);}g.lineTo(x2,y2);g.stroke();}
function glow(g,x,y,r,a){if(a<=.01)return;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(255,212,59,${.85*a})`);gr.addColorStop(1,'rgba(255,212,59,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();}

/* ============ 1 電功率與熱效應 ============ */
const A={V:6,R:3,m:100,run:false,sp:10,t:0,E:0,ph:0};
const aI=()=>A.V/A.R,aP=()=>A.V*A.V/A.R,aTemp=()=>Math.min(100,25+A.E/(4.2*A.m));
slider('aV',v=>{A.V=v;aUI();},v=>v.toFixed(1)+' V');slider('aR',v=>{A.R=v;aUI();},v=>v.toFixed(1)+' Ω');
segOn($('aM'),v=>{A.m=+v;segSet($('aM'),v);aUI();kick();});segOn($('aSp'),v=>{A.sp=+v;segSet($('aSp'),v);});
$('aRun').onclick=()=>{A.run=!A.run;$('aRun').textContent=A.run?'⏸ 斷電':'▶ 通電';$('aRun').classList.toggle('primary',!A.run);kick();};
$('aReset').onclick=()=>{A.t=0;A.E=0;aUI();kick();};
function aUI(){const I=aI(),P=aP(),T=aTemp();
  $('aP1').textContent=fmt(I)+'×'+fmt(A.V,1)+'＝'+fmt(P,1);$('aP2').textContent=fmt(I)+'²×'+fmt(A.R,1)+'＝'+fmt(P,1);$('aP3').textContent=fmt(A.V,1)+'²÷'+fmt(A.R,1)+'＝'+fmt(P,1);
  $('aI').textContent=fmt(I)+' A';$('aP').textContent=fmt(P,1)+' W';$('aT').textContent=nf(A.t,0)+' 秒';$('aE').textContent=nf(A.E,0)+' J';$('aH').textContent=nf(A.E/4.2,0)+' 卡';$('aTemp').textContent=nf(T,1)+' ℃';
  $('aSay').innerHTML=A.V===0?'電壓是 0，沒有電流，也沒有功率。':
    `電壓 ${fmt(A.V,1)} V、電阻 ${fmt(A.R,1)} Ω → 電流 ${fmt(I)} A，電功率 <b>${fmt(P,1)} W</b>：每秒有 ${fmt(P,1)} 焦耳的電能變成熱。`
    +(A.t>0?`通電 ${nf(A.t,0)} 秒共 ${nf(A.E,0)} J＝${nf(A.E/4.2,0)} 卡，讓 ${A.m} 公克的水升高 <b>${nf(T-25,1)} ℃</b>（${nf(A.E/4.2,0)} ÷ ${A.m}）。`:'按「通電」開始加熱。')
    +(T>=100?'　水已經沸騰，溫度停在 100 ℃。':'')
    +'　三個公式是同一件事（把 V＝IR 代進去就能互換），題目給什麼就用哪一個。';}
TICK.pw=dt=>{if(A.run&&A.V>0){A.t+=dt*A.sp;A.E+=aP()*dt*A.sp;A.ph+=dt*aI()*26;aUI();if(aTemp()>=100){A.run=false;$('aRun').textContent='▶ 通電';$('aRun').classList.add('primary');}}return A.run;};
DRAW.pw=()=>{const {g,W,H}=fit($('cvA'),.66,300,560),s=Math.min(W/560,H/370);
  const bx=W*.14,rx=W*.66,ty=H*.14,by=H*.9,cx=rx,bw=W*.3,bt=H*.36,bb=H*.86,I=aI(),P=aP(),T=aTemp(),on=A.run&&A.V>0;
  /* 燒杯與水 */
  g.fillStyle=mix(hex(C.water),hex(C.hot),clamp((T-25)/150,0,.5));g.fillRect(cx-bw/2+3,bt+18*s,bw-6,bb-bt-18*s-3);
  g.strokeStyle=C.ink;g.lineWidth=2.5;g.beginPath();g.moveTo(cx-bw/2,bt);g.lineTo(cx-bw/2,bb);g.lineTo(cx+bw/2,bb);g.lineTo(cx+bw/2,bt);g.stroke();
  text(g,A.m+' 公克的水',cx,bb+18,{col:C.muted,size:12,align:'center'});
  /* 電熱線 */
  const cy1=bt+(bb-bt)*.42,cy2=bb-14*s,x1=cx-bw*.22,x2=cx+bw*.1,heat=clamp(P/40,0,1)*(on?1:.0);
  if(on)glow(g,(x1+x2)/2,(cy1+cy2)/2,60*s*(.5+heat),.5*heat+.15);
  zig(g,x1,cy1,x1,cy2,9,9*s,on?mix(hex(C.wire),hex(C.hot),.3+.7*heat):C.wire,3.2);
  line(g,x1,cy2,x2,cy2,C.wire,2.5);line(g,x2,cy2,x2,ty,C.wire,2.5);line(g,x1,cy1,x1,ty,C.wire,2.5);
  text(g,'電熱線 '+fmt(A.R,1)+' Ω',x1-14*s,(cy1+cy2)/2,{size:12.5,bold:true,align:'right',bg:C.panel});
  if(on&&T>60){const t=performance.now()/700;for(let i=0;i<5;i++){const u=(t+i*.2)%1;ball(g,cx-bw*.3+bw*.6*((i*37)%10)/10,bb-10-(bb-bt-40*s)*u,2+2*u,null,C.panel,1.2);}}
  /* 溫度計 */
  const tx=cx+bw*.3,tt=bt-34*s,tb=bb-20*s;rrect(g,tx-5,tt,10,tb-tt,5,C.panel,C.ink,1.5);const lv=tb-(tb-tt-8)*clamp(T/110,0,1);g.fillStyle=C.red;g.fillRect(tx-2.5,lv,5,tb-lv-2);ball(g,tx,tb,7,C.red,C.ink,1.5);
  text(g,nf(T,1)+' ℃',tx+12,tt+10,{size:15,bold:true,col:C.red});
  /* 電路 */
  line(g,bx,ty,x1,ty,C.wire,2.5);line(g,x2,ty,x2+bw*.5,ty,C.wire,2.5);line(g,x2+bw*.5,ty,x2+bw*.5,by,C.wire,2.5);line(g,x2+bw*.5,by,bx,by,C.wire,2.5);line(g,bx,ty,bx,by,C.wire,2.5);
  /* 電池 */
  const my=(ty+by)/2;g.clearRect(bx-12,my-9*s,24,18*s);line(g,bx-16*s,my-6*s,bx+16*s,my-6*s,C.ink,2.5);line(g,bx-8*s,my+6*s,bx+8*s,my+6*s,C.ink,5);
  text(g,'＋',bx+22*s,my-6*s,{size:13,col:C.red});text(g,fmt(A.V,1)+' V',bx-22*s,my+4,{size:14,bold:true,align:'right'});
  /* 安培計 */
  const ax=(bx+x1)/2;ball(g,ax,ty,17*s,C.panel,C.ink,2);text(g,'A',ax,ty+5*s,{size:14*s,bold:true,align:'center'});text(g,fmt(I)+' A',ax,ty-24*s,{size:13,bold:true,align:'center',col:C.accent});
  if(on)dotsOn(g,[[bx,my+12*s],[bx,by],[x2+bw*.5,by],[x2+bw*.5,ty],[x2,ty]],A.ph,26,C.ec,3),dotsOn(g,[[x1,ty],[ax+17*s,ty]],A.ph,26,C.ec,3),dotsOn(g,[[ax-17*s,ty],[bx,ty],[bx,my-12*s]],A.ph,26,C.ec,3);
  text(g,on?'通電中　每秒 '+fmt(P,1)+' J 變成熱':'沒有通電',W*.5,H*.06,{size:13,col:on?C.accent:C.muted,align:'center',bold:on});
  /* P–R 圖 */
  const gg=fit($('cvAG'),.5,170,280),h=gg.g,x0=40,x1g=gg.W-12,y0=14,y1=gg.H-28,PM=Math.max(12,Math.min(150,P*2.4)),X=r=>x0+(x1g-x0)*(r-1)/11,Y=p=>y1-(y1-y0)*Math.min(p/PM,1.2);
  line(h,x0,y0,x0,y1,C.ink,1.5);line(h,x0,y1,x1g,y1,C.ink,1.5);text(h,'P（W）',x0+4,y0+8,{size:11,col:C.muted});text(h,'R（Ω）',x1g,y1+22,{size:11,col:C.muted,align:'right'});
  for(let r=2;r<=12;r+=2)text(h,String(r),X(r),y1+13,{size:10.5,col:C.muted,align:'center',mono:true});text(h,nf(PM,0),x0-4,Y(PM)+4,{size:10.5,col:C.muted,align:'right',mono:true});
  h.save();h.beginPath();h.rect(x0,y0-4,x1g-x0,y1-y0+4);h.clip();
  [[r=>A.V*A.V/r,C.red],[r=>I*I*r,C.blue]].forEach(([f,col])=>{h.strokeStyle=col;h.lineWidth=2.4;h.beginPath();for(let r=1;r<=12;r+=.1){r===1?h.moveTo(X(r),Y(f(r))):h.lineTo(X(r),Y(f(r)));}h.stroke();});h.restore();
  ball(h,X(A.R),Y(P),6,C.accent,C.panel,2);
  text(h,'電壓不變：R 越大，P 越小',x1g-4,y0+10,{size:11.5,col:C.red,align:'right',bg:C.panel});text(h,'電流不變：R 越大，P 越大',x1g-4,y0+27,{size:11.5,col:C.blue,align:'right',bg:C.panel});
};
UI.pw=aUI;

/* ============ 2 燈泡亮度 ============ */
const SPEC=[[110,100],[110,60],[110,40],[110,25],[220,100],[220,60]];
const L={conn:'p',src:110,sel:[0,1,-1],burn:[false,false,false],over:[0,0,0],res:[]};
['bA','bB','bC'].forEach((id,i)=>{$(id).innerHTML=(i===2?'<option value="-1">（不接）</option>':'')+SPEC.map((s,k)=>`<option value="${k}">${s[0]} V　${s[1]} W</option>`).join('');$(id).value=L.sel[i];
  $(id).onchange=()=>{L.sel[i]=+$(id).value;L.burn[i]=false;lUI();kick();};});
segOn($('bConn'),v=>{L.conn=v;segSet($('bConn'),v);L.burn=[false,false,false];lUI();kick();});
segOn($('bSrc'),v=>{L.src=+v;segSet($('bSrc'),v);L.burn=[false,false,false];lUI();kick();});
$('bFix').onclick=()=>{L.burn=[false,false,false];lUI();kick();};
const NM=['甲','乙','丙'];
function lCalc(){const act=[0,1,2].filter(i=>L.sel[i]>=0),R=i=>SPEC[L.sel[i]][0]**2/SPEC[L.sel[i]][1];
  let Is=0;if(L.conn==='s'&&act.length&&!act.some(i=>L.burn[i]))Is=L.src/act.reduce((a,i)=>a+R(i),0);
  L.res=[0,1,2].map(i=>{if(L.sel[i]<0)return null;const r=R(i),sp=SPEC[L.sel[i]];let V=0,I=0;
    if(L.conn==='p'){if(!L.burn[i]){V=L.src;I=V/r;}}else{I=Is;V=I*r;}
    return{i,r,sp,V,I,P:V*I,burn:L.burn[i],hot:V>sp[0]*1.2};});return act;}
function lUI(){const act=lCalc(),rs=L.res.filter(Boolean),ord=rs.filter(r=>r.P>0).sort((a,b)=>b.P-a.P);
  $('bTab').innerHTML='<tr><th></th><th>額定</th><th>電阻</th><th>實際電壓</th><th>電流</th><th>實際功率</th></tr>'+rs.map(r=>
    `<tr class="${ord[0]&&ord[0].i===r.i&&ord.length>1?'on':''}"><td>${NM[r.i]}燈</td><td>${r.sp[0]} V ${r.sp[1]} W</td><td>${nf(r.r,0)} Ω</td><td>${r.burn?'—':nf(r.V,1)+' V'}</td><td>${r.burn?'—':fmt(r.I)+' A'}</td><td><b>${r.burn?'燒斷了':nf(r.P,1)+' W'}</b></td></tr>`).join('');
  let s;const burnt=rs.filter(r=>r.burn),hot=rs.filter(r=>r.hot&&!r.burn);
  if(hot.length)s=`${hot.map(r=>NM[r.i]+'燈').join('、')}的電壓（${nf(hot[0].V,0)} V）遠超過額定的 ${hot[0].sp[0]} V，實際功率 ${nf(hot[0].P,0)} W 是額定的 ${nf(hot[0].P/hot[0].sp[1],1)} 倍，燈絲馬上就會<b>燒斷</b>。`;
  else if(burnt.length&&!ord.length)s=`${burnt.map(r=>NM[r.i]+'燈').join('、')}燒斷了。${L.conn==='s'?'串聯電路只有一條路，一顆斷了，整串都不亮。':''}按「換新燈泡」重來。`;
  else if(ord.length<2)s=ord.length?`只有${NM[ord[0].i]}燈在亮，實際功率 ${nf(ord[0].P,1)} W。${burnt.length?'並聯時其中一顆壞了，其他的不受影響。':''}`:'沒有燈泡在亮。';
  else{const a=ord[0],b=ord[ord.length-1],same=Math.abs(a.P-b.P)<.01;
    s=same?'這幾顆燈泡規格相同，實際功率一樣，一樣亮。':L.conn==='p'
      ?`並聯：每顆的電壓都是 ${L.src} V。<b>${NM[a.i]}燈最亮</b>（${nf(a.P,1)} W），因為它的電阻最小（${nf(a.r,0)} Ω），P＝V²／R 最大。亮度順序：${ord.map(r=>NM[r.i]).join(' ＞ ')}。`
      :`串聯：通過每顆的電流都是 ${fmt(a.I)} A。<b>${NM[a.i]}燈最亮</b>（${nf(a.P,1)} W），因為它的電阻最大（${nf(a.r,0)} Ω），P＝I²R 最大。亮度順序：${ord.map(r=>NM[r.i]).join(' ＞ ')}。`
        +`　每顆分到的電壓都不到額定值，所以全部都比正常時暗；總功率只有 ${nf(ord.reduce((x,r)=>x+r.P,0),1)} W。`;}
  $('bSay').innerHTML=s;}
TICK.bulb=dt=>{let more=false;L.res.forEach(r=>{if(!r)return;if(r.hot&&!r.burn){L.over[r.i]+=dt;more=true;if(L.over[r.i]>.9){L.burn[r.i]=true;L.over[r.i]=0;lUI();}}else L.over[r.i]=0;});return more;};
function bulbDraw(g,x,y,r,res,s){const a=res.burn?0:clamp(Math.sqrt(res.P/100),0,1.5);glow(g,x,y,r*(1.2+2.2*a),Math.min(1,a*1.1));
  ball(g,x,y,r,res.burn?C.panel:`rgba(255,${res.hot?150:224},${res.hot?80:102},${.12+.75*Math.min(1,a)})`,C.ink,2);
  if(res.burn){line(g,x-r*.5,y+r*.2,x-r*.1,y-r*.2,C.muted,1.8);line(g,x+r*.15,y,x+r*.5,y+r*.2,C.muted,1.8);text(g,'✕',x,y-r-6,{col:C.red,size:14,bold:true,align:'center'});}
  else zig(g,x-r*.5,y,x+r*.5,y,5,r*.22,a>.05?C.accent:C.muted,1.8);
  text(g,NM[res.i]+'　'+res.sp[0]+'V '+res.sp[1]+'W',x,y+r+18*s,{size:12.5,bold:true,align:'center',bg:C.panel});
  text(g,res.burn?'燒斷':'實際 '+nf(res.P,1)+' W',x,y+r+34*s,{size:12.5,align:'center',col:res.burn?C.red:C.accent,bold:true,bg:C.panel});}
DRAW.bulb=()=>{const {g,W,H}=fit($('cvL'),.62,300,540),s=Math.min(W/560,H/350),rs=L.res.filter(Boolean),n=rs.length,sx=W*.1,ty=H*.2,by=H*.8,r=24*s;
  g.lineJoin='round';
  /* 電源 */
  const my=(ty+by)/2;line(g,sx,ty,sx,my-22*s,C.wire,2.5);line(g,sx,my+22*s,sx,by,C.wire,2.5);ball(g,sx,my,22*s,C.panel,C.ink,2);text(g,'～',sx,my+6*s,{size:18*s,align:'center'});text(g,L.src+' V',sx,my+42*s,{size:14,bold:true,align:'center'});
  const ph=performance.now()/1000*40;
  if(L.conn==='p'){const x1=W*.92;line(g,sx,ty,x1,ty,C.wire,2.5);line(g,sx,by,x1,by,C.wire,2.5);
    rs.forEach((res,k)=>{const x=W*.3+(W*.6)*(n===1?.5:k/(n-1));line(g,x,ty,x,my-r,C.wire,2.5);line(g,x,my+r,x,by,C.wire,2.5);bulbDraw(g,x,my,r,res,s);
      if(res.I>0){dotsOn(g,[[x,ty],[x,my-r]],ph*res.I,22,C.ec,2.8);text(g,fmt(res.I)+' A',x+8,ty+18*s,{size:12,col:C.ec,bold:true});}});
    const It=rs.reduce((a,r)=>a+r.I,0);text(g,'總電流 '+fmt(It)+' A',sx+10,ty-10,{size:12.5,col:C.ec,bold:true});}
  else{const x1=W*.9;line(g,sx,by,x1,by,C.wire,2.5);line(g,x1,ty,x1,by,C.wire,2.5);let px=sx;
    rs.forEach((res,k)=>{const x=W*.28+(W*.5)*(n===1?.5:k/(n-1));line(g,px,ty,x-r,ty,C.wire,2.5);bulbDraw(g,x,ty,r,res,s);px=x+r;
      if(res.I>0)text(g,nf(res.V,1)+' V',x,ty-r-10,{size:12.5,col:C.blue,bold:true,align:'center'});});
    line(g,px,ty,x1,ty,C.wire,2.5);const I=rs[0]?rs[0].I:0;
    if(I>0){dotsOn(g,[[x1,ty],[x1,by],[sx,by]],ph*I,22,C.ec,2.8);text(g,'電流 '+fmt(I)+' A（每顆都一樣）',(sx+x1)/2,by-10,{size:12.5,col:C.ec,bold:true,align:'center'});}}
};
UI.bulb=lUI;

/* ============ 3 電能與電費 ============ */
const AP=[['LED 燈泡',10,6,1],['電風扇',60,8,1],['電視',150,4,1],['電冰箱（壓縮機平均）',130,24,1],['電腦',300,5,0],['電鍋',800,1,1],['吹風機',1200,.2,0],['電暖器',1500,4,0],['冷氣機',2000,8,0],['電熱水器',4000,.5,0]]
  .map(a=>({n:a[0],w:a[1],h:a[2],on:!!a[3]}));
const Bl={price:3,days:30};
slider('cPrice',v=>{Bl.price=v;cUI();},v=>v.toFixed(1)+' 元');slider('cDays',v=>{Bl.days=v;cUI();},v=>v+' 天');
slider('cW',v=>{cOne(v);},v=>v+' W');
function cOne(w){const h=1000/w;$('cOne').innerHTML=`${w} W＝${fmt(w/1000,3)} 千瓦。1 度 ÷ ${fmt(w/1000,3)} 千瓦＝<b>${h>=1?fmt(h,1)+' 小時':fmt(h*60,0)+' 分鐘'}</b>。`;}
const kwh=a=>a.on?a.w/1000*a.h*Bl.days:0;
function cTab(){$('cTab').innerHTML='<tr><th>用</th><th style="text-align:left">電器</th><th>功率（W）</th><th style="min-width:130px">每天用幾小時</th><th>度數</th><th>電費</th></tr>'+AP.map((a,i)=>
  `<tr data-i="${i}" class="${a.on?'':'off'}"><td><input type="checkbox" ${a.on?'checked':''} aria-label="${a.n}"></td><td>${a.n}</td><td><input type="number" min="1" max="9999" value="${a.w}" style="width:5.2em;min-height:36px;font:inherit;text-align:right"></td>`
  +`<td><div style="display:flex;gap:6px;align-items:center"><input type="range" min="0" max="24" step="0.1" value="${a.h}"><span class="n" style="font-family:var(--f-mono);min-width:3.2em">${fmt(a.h,1)}</span></div></td><td class="n k"></td><td class="n m"></td></tr>`).join('');}
function cUI(){let tot=0,top=null;AP.forEach((a,i)=>{const k=kwh(a),tr=$('cTab').querySelector(`tr[data-i="${i}"]`);if(!tr)return;tr.className=a.on?'':'off';
    tr.querySelector('.k').textContent=a.on?nf(k,1):'—';tr.querySelector('.m').textContent=a.on?nf(k*Bl.price,0)+' 元':'—';tot+=k;if(a.on&&(!top||k>kwh(top)))top=a;});
  $('cK').textContent=nf(tot,1)+' 度';$('cJ').textContent=KIT.sci(tot*3.6e6,2)+' J';$('cM').textContent=nf(tot*Bl.price,0)+' 元';$('cTop').textContent=top?top.n:'—';
  $('cSay').innerHTML=top?`算法（以${top.n}為例）：${top.w} W＝${fmt(top.w/1000,3)} 千瓦；${fmt(top.w/1000,3)} 千瓦 × 每天 ${fmt(top.h,1)} 小時 × ${Bl.days} 天＝<b>${nf(kwh(top),1)} 度</b>；${nf(kwh(top),1)} 度 × ${fmt(Bl.price,1)} 元＝<b>${nf(kwh(top)*Bl.price,0)} 元</b>。度數＝千瓦 × 小時，和電壓、電流沒有直接關係。`:'把要算的電器打勾。';kick();}
$('cTab').addEventListener('input',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;const a=AP[+tr.dataset.i];
  if(e.target.type==='checkbox')a.on=e.target.checked;else if(e.target.type==='number')a.w=clamp(+e.target.value||1,1,9999);else{a.h=+e.target.value;tr.querySelector('span.n').textContent=fmt(a.h,1);}cUI();});
DRAW.bill=()=>{const {g,W,H}=fit($('cvC'),.6,280,520),on=AP.filter(a=>a.on),x0=Math.min(170,W*.36),x1=W-70,mx=Math.max(1,...on.map(kwh)),rh=Math.min(40,(H-30)/Math.max(1,on.length));
  text(g,Bl.days+' 天的用電度數',x0,16,{size:12,col:C.muted});
  on.forEach((a,i)=>{const y=28+i*rh,k=kwh(a),w=(x1-x0)*k/mx;text(g,a.n.replace(/（.*）/,''),x0-8,y+rh*.5+4,{size:12.5,align:'right'});
    rrect(g,x0,y+rh*.18,Math.max(2,w),rh*.64,4,C.accent,null);text(g,nf(k,1)+' 度',x0+Math.max(2,w)+6,y+rh*.5+4,{size:12.5,bold:true,mono:true});});
  if(!on.length)text(g,'把電器打勾',W/2,H/2,{size:14,col:C.muted,align:'center'});};
UI.bill=()=>{if(!$('cTab').innerHTML)cTab();cUI();cOne(+$('cW').value);};

/* ============ 4 保險絲與短路 ============ */
const HA=[['電燈',110],['電視',220],['電腦',330],['電鍋',770],['冷氣',990],['微波爐',1100],['吹風機',1210],['電暖器',1320]];
const D={fuse:15,on:new Set([0,1]),blown:false,short:false,heat:0,ph:0};
$('dAp').innerHTML=HA.map((a,i)=>`<button class="chip" data-i="${i}" aria-pressed="${D.on.has(i)}">${a[0]} ${a[1]} W</button>`).join('');
$('dAp').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const i=+b.dataset.i;D.on.has(i)?D.on.delete(i):D.on.add(i);b.setAttribute('aria-pressed',String(D.on.has(i)));dUI();kick();});
segOn($('dFuse'),v=>{D.fuse=+v;segSet($('dFuse'),v);dUI();kick();});
$('dShort').onclick=()=>{D.short=!D.short;$('dShort').classList.toggle('primary',D.short);$('dShort').textContent=D.short?'⚡ 短路中（再按一次拿掉）':'⚡ 讓電線短路';dUI();kick();};
$('dFix').onclick=()=>{D.blown=false;D.heat=0;if(D.short){D.short=false;$('dShort').classList.remove('primary');$('dShort').textContent='⚡ 讓電線短路';}dUI();kick();};
const dP=()=>[...D.on].reduce((a,i)=>a+HA[i][1],0),dI=()=>D.blown?0:(D.short?550:dP()/110);
function dUI(){const P=dP(),I=dP()/110,over=!D.blown&&(D.short||I>D.fuse);
  $('dN').textContent=D.on.size+' 個';$('dP').textContent=P+' W';$('dI').textContent=D.blown?'0 A':D.short?'非常大':fmt(I,1)+' A';$('dR').textContent=D.fuse+' A';
  $('dS').innerHTML=D.blown?'<span class="no">保險絲熔斷，斷路</span>':over?'<span class="no">電流太大！</span>':'<span class="ok">正常</span>';
  $('dSay').innerHTML=D.blown?`保險絲熔斷了，整個電路變成<b>斷路</b>，所有電器都沒電——這正是它的功用：它先斷，電線就不會燒起來。${D.short?'先把短路的地方修好':'先關掉幾個電器'}，再按「換新保險絲」。`
    :D.short?'火線和中性線直接碰在一起，中間沒有電器（電阻幾乎是 0），電流瞬間變得<b>非常大</b>，保險絲立刻熔斷。'
    :I>D.fuse?`總電流 ${[...D.on].map(i=>fmt(HA[i][1]/110,0)).join('＋')}＝<b>${fmt(I,1)} A</b>，超過保險絲的 ${D.fuse} A（<b>過載</b>），保險絲正在發熱，很快就會熔斷。`
    :`總功率 ${P} W，總電流＝${P} ÷ 110＝<b>${fmt(I,1)} A</b>，沒有超過 ${D.fuse} A，可以安全使用。這條線路最多還能再多 ${fmt(D.fuse-I,1)} A（約 ${Math.floor((D.fuse-I)*110)} W）。`;}
TICK.home=dt=>{const I=dI();D.ph+=dt*30;if(!D.blown&&(D.short||I>D.fuse)){D.heat+=dt*(D.short?8:.35+.5*(I/D.fuse-1));if(D.heat>=1){D.blown=true;dUI();}}else if(!D.blown)D.heat=Math.max(0,D.heat-dt);return true;};
DRAW.home=()=>{const {g,W,H}=fit($('cvD'),.5,300,520),s=Math.min(W/700,H/350),sx=W*.07,ty=H*.2,by=H*.84,x0=W*.27,x1=W*.95,I=dI(),n=HA.length;
  const wc=D.blown?C.wire:mix(hex(C.wire),hex(C.hot),clamp((D.short?1:I/D.fuse-.6)/.8,0,1));
  line(g,sx,ty,sx,by,C.wire,0);ball(g,sx,(ty+by)/2,20*s,C.panel,C.ink,2);text(g,'～',sx,(ty+by)/2+6*s,{size:17*s,align:'center'});text(g,'110 V',sx,(ty+by)/2+38*s,{size:13,bold:true,align:'center'});
  line(g,sx,(ty+by)/2-20*s,sx,ty,wc,3);line(g,sx,(ty+by)/2+20*s,sx,by,wc,3);
  /* 保險絲 */
  const fx0=W*.13,fx1=W*.22;line(g,sx,ty,fx0,ty,wc,3);line(g,fx1,ty,x1,ty,wc,3);line(g,sx,by,x1,by,wc,3);
  rrect(g,fx0,ty-11*s,fx1-fx0,22*s,5,C.panel,C.ink,1.8);
  if(D.blown){line(g,fx0+4,ty,fx0+(fx1-fx0)*.36,ty,C.muted,2);line(g,fx0+(fx1-fx0)*.64,ty,fx1-4,ty,C.muted,2);text(g,'熔斷',(fx0+fx1)/2,ty-18*s,{size:13,bold:true,col:C.red,align:'center'});}
  else{if(D.heat>0)glow(g,(fx0+fx1)/2,ty,34*s,D.heat);line(g,fx0+4,ty,fx1-4,ty,mix(hex(C.wire),hex(C.hot),clamp(D.heat*1.3,0,1)),2.4);}
  text(g,'保險絲 '+D.fuse+' A',(fx0+fx1)/2,ty+28*s,{size:12,col:C.muted,align:'center'});
  text(g,'火線',x1,ty-8,{size:11.5,col:C.muted,align:'right'});text(g,'中性線',x1,by+16,{size:11.5,col:C.muted,align:'right'});
  text(g,'總電流 '+(D.blown?'0':D.short?'非常大':fmt(I,1))+' A',fx1+10,ty-10,{size:13.5,bold:true,col:I>D.fuse||D.short?C.red:C.ec});
  HA.forEach((a,i)=>{const x=x0+(x1-x0-20)*(i+.5)/n,on=D.on.has(i),live=on&&!D.blown&&!D.short,my=(ty+by)/2,bh=30*s;g.globalAlpha=on?1:.32;
    line(g,x,ty,x,my-bh,C.wire,2);line(g,x,my+bh,x,by,C.wire,2);
    if(!on){g.clearRect(x-3,ty+10*s,6,14*s);line(g,x,ty+24*s,x+9*s,ty+11*s,C.wire,2);}
    rrect(g,x-17*s,my-bh,34*s,bh*2,6,live?C.accent:C.panel,C.ink,1.6);
    g.save();g.translate(x,my);g.rotate(-Math.PI/2);text(g,a[0],0,5,{size:12.5*Math.max(.85,s),bold:true,align:'center',col:live?'#fff':C.ink});g.restore();
    if(on)text(g,fmt(a[1]/110,0)+' A',x,by-8*s,{size:12,col:live?C.ec:C.muted,bold:true,align:'center',bg:C.panel});
    if(live)dotsOn(g,[[x,ty],[x,my-bh]],D.ph*a[1]/330,16,C.ec,2.6);g.globalAlpha=1;});
  if(D.short){const x=x0-14*s;line(g,x,ty,x,by,C.hot,4);text(g,'短路',x-6,(ty+by)/2,{size:13,bold:true,col:C.red,align:'right'});if(!D.blown){const t=performance.now()/90;for(let k=0;k<6;k++){const a=k*1.05+t;line(g,x,by-4,x+Math.cos(a)*14*s,by-4+Math.sin(a)*14*s,C.glow,2);}}}
};
UI.home=dUI;

/* ============ 5 高壓輸電 ============ */
const Gd={V:1100,R:.5,P:11000},VS=[110,220,1100,11000,110000];
segOn($('gV'),v=>{Gd.V=+v;segSet($('gV'),v);gUI();kick();});slider('gR',v=>{Gd.R=v;gUI();},v=>v.toFixed(1)+' Ω');
const gCalc=V=>{const I=Gd.P/V,loss=Math.min(Gd.P,I*I*Gd.R);return{I,loss,pc:loss/Gd.P*100};};
const wv=x=>x>=1000?fmt(x/1000,2)+' 千瓦':x>=1?fmt(x,1)+' 瓦':fmt(x,3)+' 瓦';
function gUI(){const r=gCalc(Gd.V);$('gVV').textContent=Gd.V.toLocaleString()+' V';$('gI').textContent=fmt(r.I,2)+' A';$('gL').textContent=wv(r.loss);$('gPc').textContent=(r.pc<.01?'不到 0.01':fmt(r.pc,2))+' %';$('gGet').textContent=wv(Gd.P-r.loss);
  $('gTab').innerHTML='<tr><th>輸送電壓</th><th>電流</th><th>線路損耗</th><th>比例</th></tr>'+VS.map(v=>{const q=gCalc(v);return`<tr class="${v===Gd.V?'on':''}"><td>${v.toLocaleString()} V</td><td>${fmt(q.I,2)} A</td><td>${wv(q.loss)}</td><td>${q.pc<.01?'≈0':fmt(q.pc,2)} %</td></tr>`;}).join('');
  $('gSay').innerHTML=`用 ${Gd.V.toLocaleString()} V 送 11 千瓦：電流 I＝11000 ÷ ${Gd.V}＝<b>${fmt(r.I,2)} A</b>，線路發熱 I²R＝${fmt(r.I,2)}² × ${fmt(Gd.R,1)}＝<b>${wv(r.loss)}</b>（${r.pc<.01?'幾乎是 0':fmt(r.pc,2)+' %'}）。`
    +(r.pc>20?'損耗非常大，大部分的電都變成熱散掉了——所以不能用低電壓長距離送電。':r.pc>1?'把電壓再調高看看：電壓每升高 10 倍，損耗就降為 1/100。':'損耗很小。電力公司就是這樣用幾萬到幾十萬伏特的高壓送電，到住家附近再用變壓器降成 110 V／220 V。');}
DRAW.grid=()=>{const {g,W,H}=fit($('cvG'),.5,280,500),s=Math.min(W/700,H/350),r=gCalc(Gd.V),y=H*.34,gy=H*.6,hot=clamp(r.pc/45,0,1),wc=mix(hex(C.wire),hex(C.hot),hot);
  const px=W*.1,t1=W*.24,t2=W*.76,hx=W*.9;
  /* 發電廠 */
  rrect(g,px-34*s,gy-56*s,68*s,56*s,4,C.panel,C.ink,2);g.fillStyle=C.muted;g.fillRect(px-22*s,gy-84*s,12*s,28*s);g.fillRect(px+4*s,gy-76*s,12*s,20*s);text(g,'發電廠',px,gy+18,{size:12.5,align:'center'});
  /* 變壓器 */
  [[t1,'升壓'],[t2,'降壓']].forEach(([x,nm])=>{rrect(g,x-16*s,gy-40*s,32*s,40*s,4,C.panel,C.ink,2);zig(g,x-8*s,gy-34*s,x-8*s,gy-6*s,5,4*s,C.ink,1.5);zig(g,x+8*s,gy-34*s,x+8*s,gy-6*s,5,4*s,C.ink,1.5);text(g,nm+'變壓器',x,gy+18,{size:12,align:'center',col:C.muted});});
  /* 房子 */
  g.strokeStyle=C.ink;g.lineWidth=2;g.fillStyle=C.panel;g.beginPath();g.moveTo(hx-30*s,gy-30*s);g.lineTo(hx,gy-58*s);g.lineTo(hx+30*s,gy-30*s);g.closePath();g.fill();g.stroke();rrect(g,hx-24*s,gy-30*s,48*s,30*s,2,C.panel,C.ink,2);text(g,'用戶 110 V',hx,gy+18,{size:12.5,align:'center'});
  line(g,W*.03,gy,W*.97,gy,C.line,2);
  line(g,px+34*s,gy-28*s,t1-16*s,gy-28*s,C.wire,2.5);line(g,t2+16*s,gy-28*s,hx-24*s,gy-18*s,C.wire,2.5);
  /* 鐵塔與輸電線 */
  const tw=[t1+ (t2-t1)*.22,t1+(t2-t1)*.5,t1+(t2-t1)*.78];tw.forEach(x=>{line(g,x-12*s,gy,x,y-10*s,C.muted,2);line(g,x+12*s,gy,x,y-10*s,C.muted,2);line(g,x-16*s,y,x+16*s,y,C.muted,2.5);});
  if(hot>.02){g.save();g.globalAlpha=.25+.5*hot;g.strokeStyle=C.hot;g.lineWidth=10*s;g.beginPath();g.moveTo(t1,gy-40*s);g.quadraticCurveTo((t1+tw[0])/2,y+14*s,tw[0],y);g.stroke();g.restore();}
  const pts=[[t1,gy-40*s],...tw.map(x=>[x,y]),[t2,gy-40*s]];for(let i=0;i<pts.length-1;i++){const [a,b]=[pts[i],pts[i+1]];g.strokeStyle=wc;g.lineWidth=2.5+3*hot;g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1],b[1])+16*s,b[0],b[1]);g.stroke();}
  dotsOn(g,pts,performance.now()/1000*(20+Math.min(160,r.I*3)),Math.max(9,60-Math.min(50,r.I)),C.ec,2.6);
  text(g,Gd.V.toLocaleString()+' V　'+fmt(r.I,2)+' A',(t1+t2)/2,y-22*s,{size:15,bold:true,align:'center',col:hot>.3?C.red:C.ink});
  if(hot>.05)text(g,'電線發熱：損耗 '+wv(r.loss),(t1+t2)/2,y+40*s,{size:13,bold:true,col:C.red,align:'center',bg:C.panel});
  /* 長條 */
  const bx0=W*.1,bx1=W*.9,byy=H*.82,bh=22*s,gw=(bx1-bx0)*(1-r.pc/100);rrect(g,bx0,byy,Math.max(0,gw),bh,4,C.green,null);if(r.pc>.2)rrect(g,bx0+gw,byy,bx1-bx0-gw,bh,4,C.hot,null);
  text(g,'送到用戶 '+fmt(100-r.pc,2)+' %',bx0,byy-7,{size:12.5,col:C.green,bold:true});if(r.pc>.2)text(g,'變成熱 '+fmt(r.pc,2)+' %',bx1,byy-7,{size:12.5,col:C.red,bold:true,align:'right'});
};
TICK.grid=()=>true;
UI.grid=gUI;
B.start();
})();
