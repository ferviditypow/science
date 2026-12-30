/* ============ 無性生殖：六種方式。平面版和 3D 版共用同一份「形狀清單」（axShape） ============ */
CF.ax='fis';
class Asx{constructor(){this.reset();}reset(){Object.assign(this,{a:0,b:0,c:0,go:'',t:0});}step(dt){this.t+=dt;const g=this.go;if(g)this[g]=Math.min(1,this[g]+dt/4.2);}}
const KEYN=['a','b','c','go'],AXN={fis:'分裂生殖',bud:'出芽生殖',frag:'斷裂生殖',spo:'孢子繁殖',veg:'營養器官繁殖',tis:'組織培養'};
const AXT={fis:[['遺傳物質複製','草履蟲、變形蟲、細菌只有一個細胞。先把<b>遺傳物質複製</b>一份。'],['細胞一分為二','細胞從中間凹進去，分成兩個。這就是一次<b>細胞分裂</b>。'],['變成兩個新個體','兩個新個體大小差不多，遺傳物質和原來<b>完全一樣</b>。']],
  bud:[['長出芽體','酵母菌（還有水螅）的身上先鼓出一個小小的<b>芽體</b>，細胞核也複製一份。'],['芽體長大','其中一個細胞核移進芽體。芽體慢慢長大，但還連在親代身上。'],['芽體脫離','芽體夠大就<b>脫離</b>，成為新個體。剛脫離時<b>比親代小</b>，遺傳物質和親代一樣。']],
  frag:[['身體斷成兩段','渦蟲、海星的身體被外力<b>斷成幾段</b>。'],['長出缺少的部分','每一段靠<b>細胞分裂</b>，把缺少的部分長回來。'],['變成兩個新個體','每一段都變成完整的新個體。（壁虎斷掉的尾巴不會變成新壁虎，那只是再生，不算生殖。）']],
  spo:[['孢子囊破裂','黴菌、香菇的<b>孢子囊</b>成熟後破裂，放出很多又小又輕的<b>孢子</b>。'],['孢子飄散','孢子隨風飄散。落在溫暖、潮溼、有養分的地方才能發芽，大部分都到不了。'],['長出新的黴菌','孢子發芽長出<b>菌絲</b>，變成新的黴菌，再長出孢子囊。']],
  veg:[['長出新芽','植物的<b>根、莖、葉</b>是營養器官。番薯的塊根、馬鈴薯塊莖上的<b>芽眼</b>、落地生根的<b>葉緣</b>，都會長出新芽。'],['長出根和葉','新芽靠原來器官裡儲存的養分，長出自己的根和葉。'],['變成新植株','長成獨立的新植株，花色、果實等特徵和親代<b>一樣</b>，好的品種可以這樣保留下來。']],
  tis:[['切下一小塊組織','從親代植物身上切下<b>一小塊組織</b>（例如蘭花的芽）。'],['放進培養基','放進<b>無菌</b>的培養基，裡面有養分和刺激生長的<b>激素</b>。組織靠細胞分裂長成一團細胞。'],['長成許多新植株','把這團細胞分開培養，可以<b>很快得到很多</b>和親代一樣的植株，但<b>不會產生新品種</b>。']]};
const EQN0='無性生殖：不需要配子結合，只靠細胞分裂',STN=()=>AXT[CF.ax].map(([n,say],i)=>({n,go:S=>{S.go='abc'[i];},ok:S=>S['abc'[i]]>=1,dl:.5,say,eq:i<2?EQN0:'子代的遺傳物質和親代一樣 → 特徵也一樣'}));
const DN_='沒有精子和卵，也能產生下一代。先選一種方式，再按「下一步」。',LGN=()=>({fis:[['#4a6fb0','細胞核（遺傳物質）']],bud:[['#4a6fb0','細胞核（遺傳物質）']],frag:[['#d9b78e','新長出來的部分']],spo:[['#3a3f46','孢子']],veg:[['#6fbf55','新芽'],['#e8d8b8','根']],tis:[['#b5dc7a','培養出來的細胞'],['#e7c98a','培養基']]})[CF.ax];
const AXV_={fis:[1.75,0,1.25],bud:[1.5,.1,1.5],frag:[1.55,0,1.15],spo:[1.15,.7,1],veg:[1.15,.35,.92],tis:[1.15,.5,.92]},AXV=n=>{const v=AXV_[CF.ax];return[n?v[2]:v[0],v[1]];};const SN2=new Asx();let SN3,RN3;const RN2=new Runner(SN2,STN,KEYN,()=>sync());
/* 回傳 D：橢圓 {x,y,rx,ry,c,r 旋轉,o 透明度,z 往前,rz 厚度}、線段 {p:[x1,y1,x2,y2],w,c,z}；T：[字,x,y,顏色] */
function axShape(S){const k=CF.ax,a=sm(0,1,S.a),b=sm(0,1,S.b),c=sm(0,1,S.c),D=[],T=[],t=S.t,NU='#4a6fb0',LF='#4f9c44',RT='#e8d8b8',e=(x,y,rx,ry,col,o)=>D.push(Object.assign({x,y,rx,ry,c:col},o)),s=(x1,y1,x2,y2,w,col,z)=>D.push({p:[x1,y1,x2,y2],w,c:col,z});
  if(k==='fis'){const d=1.25*b+1.3*c,rx=lerp(lerp(2.3,1.45,b),1.9,c),ry=lerp(lerp(.95,.8,b),.9,c),no=Math.max(.45*a,d*.95),Q=d>0?[-1,1]:[1];
    for(const q of Q)for(let i=0;i<26;i++){const an=i/26*TAU+(q>0?0:.12),w=Math.sin(t*6+i)*.14,bx=q*d+Math.cos(an)*rx,by=Math.sin(an)*ry;s(bx,by,bx+Math.cos(an+w)*.25,by+Math.sin(an+w)*.25,.03,'#bfeee0');}
    for(const q of Q)e(q*d,0,rx,ry,'#7fcfb8',{o:.55,rz:ry*.8});for(const q of(no>0?[-1,1]:[1]))e(q*no,0,.42,.36,NU);
    T.push(c>.8?['新個體',-d,1.55,GOLD]:['草履蟲（只有一個細胞）',0,1.6]);if(c>.8)T.push(['新個體',d,1.55,GOLD]);if(a>.3&&b<=0)T.push(['遺傳物質複製成兩份',0,-1.6,'#9fc0ff']);}
  if(k==='bud'){const M=[-.9,-.3],dx=Math.cos(.6),dy=Math.sin(.6),rb=lerp(lerp(0,.62,a),1,b)*(1+.22*c),off=1.5+rb*.55+1.3*c,B_=[M[0]+dx*off,M[1]+dy*off];
    if(rb>0)e(B_[0],B_[1],rb,rb*.92,'#f0d9a0',{o:.6});e(M[0],M[1],1.6,1.45,'#f0d9a0',{o:.6});e(M[0]-.2*a,M[1]-.1*a,.42,.38,NU);if(a>0)e(lerp(M[0]+.25*a,B_[0],b),lerp(M[1]+.15*a,B_[1],b),.42*lerp(1,.8,b),.38*lerp(1,.8,b),NU);
    T.push(['酵母菌（親代）',M[0],M[1]-1.95]);if(a>.5)T.push(c>.8?['新個體（比親代小）',B_[0],B_[1]+rb+.45,GOLD]:['芽體',B_[0]+.1,B_[1]+rb+.45]);}
  if(k==='frag'){const BD='#8a6a4a',NW=mixC('#d9b78e',BD,c),sep=1.7*a+.3*c,F={rz:.26},head=(x,sc,col)=>{if(sc<=.02)return;e(x,0,.6*sc,.62*sc,col,F);for(const q of[-1,1]){e(x+.3*sc,q*.52*sc,.3*sc,.11*sc,col,{r:-q*.75,rz:.16*sc});e(x-.08*sc,q*.19*sc,.1*sc,.1*sc,'#ffffff',{z:.27,rz:.03});e(x-.06*sc,q*.15*sc,.05*sc,.05*sc,'#111111',{z:.3,rz:.02});}};
    if(a<=0){e(0,0,2.4,.5,BD,F);head(-2.4,1,BD);T.push(['渦蟲',0,1.35]);}
    else{const xa=-1.2-sep,xb=1.2+sep;if(b>0)e(xa+1.25+.42*b,0,.72*b,.43*b,NW,F);e(xa,0,1.3,.5,BD,F);head(xa-1.2,1,BD);if(b>0)head(xb-1.25-.3*b,b,NW);e(xb,0,1.3,.5,BD,F);if(a<1)s(0,-1.1,0,1.1,.05,'#ff6a5a',.3);
      if(b<=0)T.push(['從這裡斷開',0,1.6,'#ff9a8a']);if(b>.3&&c<.5)T.push(['新長出來的尾',xa+1.9,-1.15,'#e9c9a0'],['新長出來的頭',xb-1.7,1.25,'#e9c9a0']);if(c>.8)T.push(['新個體',xa,1.35,GOLD],['新個體',xb,1.35,GOLD]);}}
  if(k==='spo'){const by=-2.3,ST=[[-4.4,1.9],[-3.6,2.4],[-2.8,2],[-2,1.6]],NS=[[1.7,1.7],[2.7,2.2],[3.6,1.9],[4.6,1.5]],q=a*.3+b*.7;for(const x of[-3.2,3.2])e(x,by-.4,2.8,.5,'#d9a45a',{rz:1.2});
    for(let i=0;i<5;i++)s(-5+i*.8,by+.12,-4.3+i*.8,by+.1+.08*Math.sin(i),.04,'#f2f2ee',.4);ST.forEach(([x,h])=>{s(x,by+.1,x+.1,by+h,.05,'#e9e9e2',.4);e(x+.1,by+h+.2,lerp(.36,.2,a),lerp(.36,.2,a),mixC('#3a3f46','#8a8f96',a),{z:.4});});
    if(a>0)for(let i=0;i<44;i++){const st=ST[i%4],h=h01(i,3),ok=i%5<3,sx=st[0]+.1,sy=by+st[1]+.2,lx=ok?1.1+h01(i,5)*4.2:4+h*5,ly=ok?by+.18:3+h*3,qq=Math.min(1,q*(1+.3*h)),r=.075*(ok?1-c:1-sm(.6,1,qq));if(r>.004)e(lerp(sx,lx,qq),lerp(sy,ly,qq)+(ok?Math.sin(Math.PI*qq)*(1+h*1.6):0),r,r,'#3a3f46',{z:.4+ (h-.5)*.8});}
    if(c>0){for(let i=0;i<5;i++)s(1.4+i*.8,by+.12,2.1+i*.8,by+.1+.08*Math.sin(i),.04*c,'#f2f2ee',.4);NS.forEach(([x,h])=>{s(x,by+.1,x+.1*c,by+h*c,.05,'#e9e9e2',.4);const r=.33*sm(.5,1,c);if(r>.01)e(x+.1,by+h*c+.2,r,r,'#3a3f46',{z:.4});});}
    T.push(['麵包上的黴菌',-3.2,by+3.35]);if(a<=0)T.push(['孢子囊',-1.1,by+2.0]);if(a>.4&&c<.3)T.push(['孢子',.2,by+3.2,SUB]);if(c>.8)T.push(['新的黴菌',3.1,by+3.2,GOLD]);}
  if(k==='veg'){const g1=a*.35+b*.65,SH='#6fbf55',shoot=(x,y,dx,h,z)=>{if(h<=0)return;s(x,y,x+dx,y+h,.07,SH,z);if(b>0)for(const q of[-1,1]){e(x+dx+q*.3*b,y+h+.08,.36*b,.17*b,LF,{r:q*.5,rz:.04,z});if(c>0)e(x+dx*.6+q*.28*c,y+h*.6,.3*c,.14*c,LF,{r:q*.4,rz:.04,z});}};
    for(const x of[-4.6,0,4.6])e(x,-2.6,2.05,.3,'#6b4f33',{rz:1.1});
    for(let i=0;i<4;i++)s(-5.4+i*.5,-1.95,-5.5+i*.55,-1.95-.6*b,.03,RT);e(-4.6,-1.75,1.5*(1-.12*c),.6*(1-.12*c),'#b0506a',{r:.1});[-.7,0,.7].forEach((dx,i)=>shoot(-4.6+dx,-1.3,dx*.25,1.9*g1*(1-.15*i),.3));
    for(let i=0;i<4;i++)s(-.6+i*.4,-2.25,-.7+i*.45,-2.25-.35*b,.03,RT);e(0,-1.6,1.25*(1-.1*c),.85*(1-.1*c),'#c9a56a');[[-.6,-1.1],[.1,-.85],[.7,-1.2],[-.1,-1.7],[.6,-1.8]].forEach(([x,y])=>e(x,y,.09,.06,'#7a5a30',{z:.72,rz:.03}));shoot(-.6,-1.1,-.15,1.7*g1,.6);shoot(.1,-.85,.1,2*g1,.7);
    e(4.6,-1.3,1.75,.72,LF,{rz:.06});s(2.95,-1.3,6.25,-1.3,.04,'#2f6b2c',.08);for(let i=0;i<8;i++){const an=(i+.5)/8*TAU,x=4.6+Math.cos(an)*1.72,y0=-1.3+Math.sin(an)*.7,y=y0+(Math.sin(an)<0?(-2.25-y0)*c:0);if(g1<=0)continue;for(const q of[-1,1])e(x+q*.13*g1,y+.1*g1+.04,.17*g1,.09*g1,'#8fd46a',{r:q*.7,rz:.03,z:.12});if(b>0)for(const q of[-1,1])s(x,y,x+q*.08,y-.22*b,.02,RT,.12);}
    T.push(['根：番薯',-4.6,2.35],['莖：馬鈴薯（從芽眼發芽）',0,2.9],['葉：落地生根（從葉緣發芽）',4.6,2.35]);if(c>.8)T.push(['小芽掉到土裡，長成新植株',4.6,-3.25,GOLD]);}
  if(k==='tis'){const FX=[-1.4,1.7,3.7,5.7],flask=(x,sc)=>{e(x,-1.95,.82*sc,.36*sc,'#e7c98a',{rz:.8*sc});e(x,-1.5,sc,1.1*sc,'#cfe6ff',{o:.28,rz:sc});e(x,-.05*sc-.1,.34*sc,.55*sc,'#cfe6ff',{o:.28,rz:.34*sc});};
    e(-5.2,-2.4,.8,.55,'#a0623a',{rz:.7});s(-5.2,-2,-5.1,1.2,.08,'#5aa84a');for(const[q,y]of[[-1,-1.5],[1,-1.2],[-1,-.7]])e(-5.2+q*.75,y,.8,.2,LF,{r:q*.35,rz:.05});for(let i=0;i<5;i++){const an=i/5*TAU+.3;e(-5.1+Math.cos(an)*.38,1.45+Math.sin(an)*.38,.36,.2,'#e88ac0',{r:an,rz:.05});}e(-5.1,1.45,.14,.14,'#ffd84a',{z:.1});
    flask(-1.4,1.15);if(a>0&&b<.5)e(lerp(-4.5,-1.4,a),lerp(-1.2,-1.7,a)+Math.sin(Math.PI*a)*1.6,.14,.12,'#8fd46a',{z:.2});
    if(b>0)for(let i=0;i<6;i++){const an=i/6*TAU,r=.22*b*(1-c*.6),z=.17*b*(1-.5*c)+.05;e(-1.4+Math.cos(an)*r,-1.62+Math.sin(an)*r*.6,z,z*.9,'#b5dc7a',{z:.2});}
    if(c>0)for(let j=1;j<4;j++){const x=FX[j],h=1.1*c;flask(x,.85);s(x,-1.75,x,-1.75+h,.05,'#6fbf55',.2);for(const q of[-1,1])e(x+q*.25*c,-1.75+h*.75,.3*c,.12*c,LF,{r:q*.6,rz:.04,z:.2});e(x,-1.75+h+.05,.2*c,.1*c,LF,{rz:.04,z:.2});}
    T.push(['親代（蘭花）',-5.2,2.35]);if(a>.2&&b<=0)T.push(['切下一小塊組織',-3,1.1,'#bfe89a']);if(b>.3&&c<=.2)T.push(['無菌的培養基（有養分和激素）',-1.4,-3.05,'#f0dcae']);if(c>.8)T.push(['很多棵一模一樣的新植株',3.7,.75,GOLD]);}
  return{D,T};}
function ax2(g,a,S,P,u,n){const{D,T}=axShape(S);g.lineCap='round';for(const o of D){g.globalAlpha=o.o??1;if(o.p){g.strokeStyle=o.c;g.lineWidth=Math.max(1,o.w*u);g.beginPath();g.moveTo(...P(o.p[0],o.p[1]));g.lineTo(...P(o.p[2],o.p[3]));g.stroke();}
    else{const p=P(o.x,o.y),rx=Math.max(.3,o.rx*u),ry=Math.max(.3,o.ry*u);g.beginPath();g.ellipse(p[0],p[1],rx,ry,-(o.r||0),0,TAU);const w=g.createRadialGradient(p[0]-rx*.3,p[1]-ry*.35,0,p[0],p[1],Math.max(rx,ry));w.addColorStop(0,mixC(o.c,'#ffffff',.38));w.addColorStop(1,o.c);g.fillStyle=w;g.fill();if(rx>2){g.strokeStyle=mixC(o.c,'#000000',.45);g.lineWidth=Math.max(.6,u*.025);g.stroke();}}}
  g.globalAlpha=1;if(CF.lab)for(const[t,x,y,c]of T){const p=P(x,y);tag(g,t,p[0],p[1],{size:n?.85:1.05,col:c||INK});}}
const ZE=panZ($('cvE'),$('eHome'));
DRAW.n2=()=>{const S=SN2,i=RN2.i,{g,a,cv,hb,n,s,f,Q}=one2('cvE',ZE,15,8.6,12.6,9.4,1.6,1.5);{const[k,yo]=AXV(n);ax2(g,a,S,(x,y)=>Q(x*k,(y+yo)*k),s*k,n);}title(g,'平面版',AXN[CF.ax]+(i>=0?'：'+STN()[i].n:''),{nar:n});if(TXT.on)strip(g,a,cv,hb,STN(),i,i>=0?STN()[i].eq:EQN0,LGN());};
UI.n2=()=>{ZE.reset();sync();};TICK.n2=dt=>RN2.tick(dt);
