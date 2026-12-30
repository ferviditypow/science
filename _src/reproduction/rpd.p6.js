/* ---- 無性生殖 3D 版：把同一份形狀清單變成立體的橢球和圓柱 ---- */
const VF=new View3('F');
class Inst{constructor(geo,mat,n){this.m=new THREE.InstancedMesh(geo,mat,n);this.m.frustumCulled=false;this.M=new THREE.Matrix4();this.c=new THREE.Color();this.n=n;this.i=0;this.m.setColorAt(0,this.c.set('#ffffff'));}
  begin(){this.i=0;return this;}add(pos,q,scl,col){if(this.i>=this.n)return;this.M.compose(pos,q,scl);this.m.setMatrixAt(this.i,this.M);this.m.setColorAt(this.i,this.c.set(col));this.i++;}end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;}}
function mkN(){const g=new THREE.Group(),G={g},sp=new THREE.SphereGeometry(1,28,20);G.op=new Inst(sp,std({color:0xffffff,roughness:.55}),460);G.tr=new Inst(sp,std({color:0xffffff,roughness:.25,transparent:true,opacity:.42,depthWrite:false}),40);G.tr.m.renderOrder=5;G.sg=new Inst(new THREE.CylinderGeometry(1,1,1,10),std({color:0xffffff,roughness:.6}),460);g.add(G.op.m,G.tr.m,G.sg.m);return G;}
function ax3(S,G){const{D}=axShape(S),op=G.op.begin(),tr=G.tr.begin(),sg=G.sg.begin(),Y=V(0,1,0),QI=new THREE.Quaternion();let k=0;for(const o of D){k++;const z=(o.z||0)+k*.0015;
    if(o.p){const p=V(o.p[0],o.p[1],z),q=V(o.p[2],o.p[3],z),d=q.clone().sub(p),len=d.length();if(len<1e-4||o.w<.002)continue;sg.add(p.add(q).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(Y,d.normalize()),V(o.w/2,len,o.w/2),o.c);}
    else{if(o.rx<.004||o.ry<.004)continue;((o.o??1)<1?tr:op).add(V(o.x,o.y,z),o.r?QZ(o.r):QI,V(o.rx,o.ry,Math.max(.01,o.rz??Math.min(o.rx,o.ry))),o.c);}}op.end();tr.end();sg.end();}
UI.n3=()=>{if(!SN3){SN3=new Asx();RN3=new Runner(SN3,STN,KEYN,()=>sync());RN3.bind(['f']);}VF.init();sync();kick();};TICK.n3=dt=>{RN3.tick(dt);VF.st.tick(dt);return true;};
DRAW.n3=()=>{if(!SN3||!VF.ready())return;const S=SN3,i=RN3.i;VF.set('n',mkN);const st=VF.st;{const[k,yo]=AXV(st.A&&st.A.nar);VF.cam([15/k,-4.2/k-yo,4.2/k-yo,12.6/k,3.4],[.1,.22,1],false);}ax3(S,VF.G);const g=st.draw();if(!g)return;const a=st.A,f=(setF(a),fs()),hb=hbOf(a),n=a.nar;DP=Math.min(3,a.d);
  if(CF.lab)for(const[t,x,y,c]of axShape(S).T){const p=st.pj(V(x,y,.3));tag(g,t,p[0],p[1],{size:n?.85:1.05,col:c||INK});}
  title(g,'3D 版',AXN[CF.ax]+(i>=0?'：'+STN()[i].n:''),{nar:n});if(TXT.on)strip(g,a,st.cv,hb,STN(),i,i>=0?STN()[i].eq:EQN0,LGN());};
