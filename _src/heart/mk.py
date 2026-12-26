import numpy as np,json,gzip,struct,sys,trimesh,fast_simplification as fs
from scipy import ndimage as nd
from scipy.ndimage import map_coordinates as mc
from skimage import measure
from skimage.graph import MCP_Geometric
from skimage.segmentation import watershed
n=(340,262,284);O=np.array([-50,-190,1176.]);h=.5
RAW=lambda i:np.fromfile(f'/tmp/hv/{i}.raw',np.uint8).reshape(n)>0
W=np.load('/tmp/hv/W.npy')
C={k:O+h*np.argwhere(W==i).mean(0)[::-1] for i,k in enumerate(['RA','RV','LV','LA'],1)}
c=np.mean(list(C.values()),0);P=np.array(list(C.values()));n4=np.linalg.svd(P-c)[2][2];n4=n4 if n4[1]<0 else -n4
ap=(C['RV']+C['LV'])-(C['RA']+C['LA']);ap/=np.linalg.norm(ap)
T=.55;nr=(1-T)*np.array([0,-1,0.])+T*n4;nr/=np.linalg.norm(nr);up=(1-T)*np.array([0,0,1.])-T*ap;up-=nr*up.dot(nr);up/=np.linalg.norm(up);rt=np.cross(up,nr)
M=np.array([rt,up,nr]);S=1/20.
loc=lambda p:(np.asarray(p)-c)@M.T            # mm，心臟自己的座標：x 右、y 上、z 朝觀眾
ZC=float(sys.argv[1]) if len(sys.argv)>1 else 2.0
hl=1.0;lo=np.array([-72,-78,-62.]);hi=np.array([74,74,62.]);N=np.round((hi-lo)/hl).astype(int)+1
g=np.stack(np.meshgrid(*[lo[i]+hl*np.arange(N[i]) for i in range(3)],indexing='ij'),-1)
q=(g@M+c-O)/h;co=[q[...,2],q[...,1],q[...,0]]
wall=RAW('7274')|RAW('7260')|RAW('7261')|RAW('7262')|RAW('7266')|RAW('9352nsn')
sd=lambda v:(nd.distance_transform_edt(~v)-nd.distance_transform_edt(v)).astype(np.float32)*h
samp=lambda f,cv=30.:mc(f,co,order=1,cval=cv,mode='constant')
phi=samp(nd.gaussian_filter(sd(wall),1.5));phi=nd.gaussian_filter(phi,.45)
F={k:samp(sd(W==i)) for i,k in enumerate(['RA','RV','LV','LA'],1)}
cav=np.minimum.reduce(list(F.values()))
filled=nd.binary_fill_holes(wall|(W>0));filled=nd.binary_closing(filled,iterations=4);out=samp(sd(filled),30.)   # >0 在心臟外
cor=np.zeros(n,bool)
def smp(field,p):  # p：局部座標 mm
    r=(p-lo)/hl;return mc(field,r.T,order=1,mode='nearest')
# ---- 瓣環：兩個腔室的交界
def ann(a,b):
    A=nd.binary_dilation(a,iterations=2)&b;pt=O+h*np.argwhere(A)[:,::-1];l,m=nd.label(A);k=1+np.argmax([ (l==i).sum() for i in range(1,m+1)]) if m else 0;pt=O+h*np.argwhere(l==k)[:,::-1];ce=pt.mean(0);u,s,vt=np.linalg.svd(pt-ce,full_matrices=False);r=np.sqrt(len(pt)*h*h*h/ (2*h)/np.pi) ;return loc(ce),vt@M.T,2*s[:2]/np.sqrt(len(pt))
VA={'tri':ann(W==1,W==2),'mit':ann(W==4,W==3)}
VA['pul']=ann(RAW('66326'),W==2)
def slab(v,z0,z1):
    A=RAW(v)[int((z0-O[2])/h):int((z1-O[2])/h)];p=O+h*(np.argwhere(A)[:,::-1]+np.array([0,0,int((z0-O[2])/h)]));return p.mean(0),np.sqrt(len(p)*h**3/(z1-z0)/np.pi)
_a,_r=slab('3736',1255,1260);_b,_=slab('3736',1266,1271);_n=(_b-_a)/np.linalg.norm(_b-_a);print('aortic root',_a,_r,_n);_u=np.cross(_n,[0,1.,0]);_u/=np.linalg.norm(_u)
VA['aov']=(loc(_b-_n*9.5),np.array([_u,np.cross(_n,_u),_n])@M.T,np.array([11.2,11.2]))
valves={}
flow={'tri':C['RV']-C['RA'],'mit':C['LV']-C['LA'],'aov':_n,'pul':np.array([.2,.4,1])}
for k,(ce,vt,r) in VA.items():
    nn=vt[2];f=flow[k]@M.T;nn=nn if nn@f>0 else -nn;valves[k]=dict(c=ce.round(2).tolist(),n=nn.round(3).tolist(),u=vt[0].round(3).tolist(),r=r.round(2).tolist());print(k,valves[k])
L={k:loc(v) for k,v in C.items()};print({k:v.round(1).tolist() for k,v in L.items()})
yav=(np.array(valves['tri']['c'])[1]+np.array(valves['mit']['c'])[1])/2
q3=loc(O+h*np.argwhere(W==3)[::50,::-1]);lvA=q3[q3[:,1]<np.percentile(q3[:,1],3)].mean(0);q2=loc(O+h*np.argwhere(W==2)[::50,::-1]);rvA=q2[q2[:,1]<np.percentile(q2[:,1],4)].mean(0)
# ---- 收縮時每一點往哪裡移動（mm）
def disp(p):
    axis=lambda a,b:(lambda t:a+t[:,None]*(b-a))(np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1))
    f={k:smp(F[k],p) for k in F};wt=lambda d:np.exp(-(np.maximum(d,0)/6.5)**2)
    vb=np.clip((yav+16-p[:,1])/14,0,1);vb=vb*vb*(3-2*vb)
    dv=((axis(np.array(valves['mit']['c']),lvA)-p)*(.30*wt(f['LV'])*vb)[:,None]+(axis(np.array(valves['tri']['c']),rvA)-p)*(.25*wt(f['RV'])*vb)[:,None])
    s=p[:,1]-yav;b=np.where(s>0,np.exp(-(s/24.)**2),np.clip(1+s/60.,0,1));near=np.exp(-(np.maximum(smp(out,p),0)/14)**2);dv[:,1]-=5.5*b*near   # 房室交界往心尖拉
    ab=np.clip((p[:,1]-yav+4)/12,0,1);ab=ab*ab*(3-2*ab);da=((L['RA']-p)*(.17*wt(f['RA'])*ab)[:,None]+(L['LA']-p)*(.17*wt(f['LA'])*ab)[:,None])
    return dv,da
rng=np.random.default_rng(3);ns=nd.gaussian_filter(rng.random(phi.shape),1.6);ns=(ns-ns.mean())/ns.std();nb=nd.gaussian_filter(rng.random(phi.shape),5);nb=(nb-nb.mean())/nb.std()
# 冠狀動脈附近的脂肪
def load(ids):
    return trimesh.util.concatenate([trimesh.load(f'/tmp/bp3d/stl/FMA{i}.stl') for i in ids])
corA=['3802','3818','3840nsn','3862nsn','3895','4685','71669','71670','76994'];corV=['4706','4707','4713','76751','71567']
mk=np.zeros(phi.shape,bool);t=loc(np.concatenate([load(corA[:6]).triangles_center,load(corV[:3]).triangles_center]));r=np.round((t-lo)/hl).astype(int);ok=((r>=0)&(r<np.array(phi.shape))).all(1);mk[tuple(r[ok].T)]=1;dc=nd.distance_transform_edt(~mk)*hl
def shade(v,cut,cap=None,f=None):
    d=smp(cav,v);o=smp(out,v);nz=smp(ns,v);n2=smp(nb,v);col=np.zeros((len(v),3))
    epi=np.array([.70,.20,.18])*(1+.07*nz[:,None]+.08*n2[:,None]);fat=np.clip(1.25-smp(dc,v)/6.5+.22*n2,0,1)[:,None]*.82;epi=epi*(1-fat)+np.array([.93,.74,.42])*(1+.05*nz[:,None])*fat
    R=np.minimum(smp(F['RA'],v),smp(F['RV'],v))<np.minimum(smp(F['LA'],v),smp(F['LV'],v))
    endo=np.where(R[:,None],[.40,.44,.80],[.86,.27,.27])*(1+.07*nz[:,None])
    inn=np.clip((o-(-d)+0)/1.6*-1+.5,0,1)      # d：到腔室；-o：到外面。離腔室近就是內壁
    inn=np.clip((-o-d)/1.2+.5,0,1)[:,None];col=epi*(1-inn)+endo*inn
    if cut:
        cp=np.arange(len(v))>=cap;d=-np.minimum(0,smp(f,v))+0.;d=np.where(smp(cav,v)<-o,np.abs(d),np.minimum(np.abs(d)+0*d,9));edge=smp(out,v)>-3.2;d=np.where(edge&(smp(cav,v)>2.2),9,d);fib=.5+.5*np.sin((v[:,0]*.35+v[:,1]*.9)*1.15+2.2*n2+.5*np.sin(v[:,1]*.4));m=np.array([.80,.33,.30])*(.93+.10*fib[:,None]+.035*nz[:,None]);rim=np.clip(1-d/1.6,0,1)[:,None];m=m*(1-rim*.75)+np.array([.97,.72,.64])*rim*.75;fr=np.clip(1-(-o)/2.0,0,1)[:,None]*np.clip(1.4-smp(dc,v)/9,0.12,1)[:,None];m=m*(1-fr)+np.array([.96,.79,.50])*fr;col[cp]=m[cp]
    return np.clip(col,0,1)
def surf(f,face=None):
    v,fa,_,_=measure.marching_cubes(np.pad(f,1,constant_values=30.),0.);v=(v-1)*hl+lo;m=trimesh.Trimesh(v,fa[:,::-1],process=False)
    cc=trimesh.graph.connected_component_labels(m.face_adjacency,node_count=len(m.faces));bc=np.bincount(cc);m.update_faces(np.isin(cc,np.where(bc>400)[0]));m.remove_unreferenced_vertices()
    if m.volume<0:m.invert()
    return m
import triangle as tri_
def cutmesh(f):
    '''先做完整的平滑表面，再用平面切開；切口照輪廓線重新鋪滿小三角形，邊緣才是平順的'''
    m=surf(f);m.merge_vertices();z0=ZC+1e-4
    s=m.slice_plane([0,0,z0],[0,0,-1],cap=False);s.merge_vertices(digits_vertex=5);v=np.asarray(s.vertices).copy()
    e=s.edges_sorted;u,ct=np.unique(e,axis=0,return_counts=True);b=u[ct==1];on=np.abs(v[:,2]-z0)<1e-3;b=b[on[b].all(1)];ids=np.unique(b);mp=-np.ones(len(v),int);mp[ids]=np.arange(len(ids))
    # 輪廓線先磨順
    nb=[[] for _ in ids]
    for a_,b_ in mp[b]:nb[a_].append(b_);nb[b_].append(a_)
    p=v[ids,:2].copy();two=np.array([len(q)==2 for q in nb]);N2=np.array([q if len(q)==2 else [i,i] for i,q in enumerate(nb)])
    for k in range(10):
        w=.5 if k%2==0 else -.52;p2=p+w*((p[N2[:,0]]+p[N2[:,1]])/2-p);p=np.where(two[:,None],p2,p)
    v[ids,:2]=p;t=tri_.triangulate(dict(vertices=p,segments=mp[b]),'pYYq20a0.7Q');tv,tf=np.asarray(t['vertices']),np.asarray(t['triangles'])
    ce=tv[tf].mean(1);ph=smp(f,np.c_[ce,np.full(len(ce),ZC)]);tf=tf[ph<.05]
    a=tv[tf[:,1]]-tv[tf[:,0]];c_=tv[tf[:,2]]-tv[tf[:,0]];fl=(a[:,0]*c_[:,1]-a[:,1]*c_[:,0])<0;tf[fl]=tf[fl][:,::-1]
    # 切面自己一份頂點：表面和切面交界才會是俐落的邊
    V_=np.r_[v,np.c_[tv,np.full(len(tv),ZC)]];Fc=np.r_[np.asarray(s.faces),tf+len(v)];q=trimesh.Trimesh(V_,Fc,process=False);q.metadata['cap']=len(v);print('cap tris',len(tf));return q
parts=[];blob=bytearray()
QL=np.array([-140,-140,-140.]);QS=300/65535
def add(name,m,col=None,dis=True):
    v=np.asarray(m.vertices);f=np.asarray(m.faces);p=dict(n=name,v=len(v),f=len(f));def_=len(blob)
    def put(a):
        while len(blob)%4:blob.append(0)
        o=len(blob);blob.extend(a.tobytes());return o
    q=np.clip(np.round((v-QL)/QS),0,65535).astype(np.uint16);p['p']=put(q.T);p['b']=1 if len(v)>65535 else 0;p['i']=put(f.astype(np.uint32 if p['b'] else np.uint16))
    if col is not None:p['c']=put((col*255).round().astype(np.uint8).T)
    if dis:
        dv,da=disp(v);p['d']=put(np.clip(np.round(np.concatenate([dv,da],1)*8),-127,127).astype(np.int8).T)
    parts.append(p);print(name,p['v'],p['f'])
def save(fn,extra):
    H=json.dumps(dict(parts=parts,lo=QL.tolist(),s=QS,**extra),separators=(',',':')).encode();H+=b' '*(-(4+len(H))%4)
    b=gzip.compress(struct.pack('<I',len(H))+H+bytes(blob),9);open(fn,'wb').write(b);print(fn,len(b)//1024,'KB');parts.clear();blob.clear()
cutf=lambda f:np.maximum(f,g[...,2]-ZC)
if __name__=='__main__':
    m=cutmesh(phi);add('cut',m,shade(np.asarray(m.vertices),True,m.metadata['cap'],phi))
    m=surf(phi);m=trimesh.Trimesh(*fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces),target_count=90000),process=False);add('full',m,shade(np.asarray(m.vertices),False))
    def tub(ids,k,box=None,sm=8):
        m=load(ids);m.merge_vertices();m.vertices=loc(m.vertices)
        if box is not None:
            for o_,n_ in box:m=m.slice_plane(loc(o_),np.array(n_,float)@M.T,cap=False)
        v,f=fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces),target_count=int(k));m=trimesh.Trimesh(v,f);trimesh.smoothing.filter_taubin(m,iterations=sm);return m
    add('corA',tub(corA,9000));add('corV',tub(corV,7000))
    zl=lambda a,b:[((0,0,a),(0,0,1)),((0,0,b),(0,0,-1))]
    import subprocess,os
    def vtub(ids,k):   # 好幾段血管先合成一整塊再取表面，接縫才會消失
        nn=(180,190,290);A=np.zeros(nn[::-1],bool)
        for i in ids:
            subprocess.run(['/tmp/hv/vox',f'/tmp/bp3d/stl/FMA{i}.stl','/tmp/hv/t.raw','-90','-190','1115',*map(str,nn),'1']);A|=np.fromfile('/tmp/hv/t.raw',np.uint8).reshape(nn[::-1])>0
        A=nd.binary_closing(A,iterations=2);f=(nd.distance_transform_edt(~A)-nd.distance_transform_edt(A));f=nd.gaussian_filter(f,1.0);v,fa,_,_=measure.marching_cubes(np.pad(f,1,constant_values=9),0.15);v=v[:,::-1]-1+np.array([-90,-190,1115.]);m=trimesh.Trimesh(loc(v),fa)
        if m.volume<0:m.invert()
        v,f=fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces),target_count=int(k));m=trimesh.Trimesh(v,f);trimesh.smoothing.filter_taubin(m,iterations=6);return m
    add('aorta',vtub(['3736','3768','3784','3932nsn','3941','4058','4694','3953'],16000))
    add('cava',vtub(['4720','10951','4751','4761'],9000));add('pa',tub(['66326'],24000,None,4));add('pv',tub(['66643'],18000,None,4))
    # ---- 血流路線
    B=np.array([-126,-186,1126.]);bn=(246,166,254)
    import subprocess,os
    def rv(i):
        fo=f'/tmp/hv/b{i}.raw'
        if not os.path.exists(fo):subprocess.run(['/tmp/hv/vox',f'/tmp/bp3d/stl/FMA{i}.stl',fo,*map(str,B),str(bn[1]*0+254),'166','246','1'])
        return np.fromfile(fo,np.uint8).reshape(246,166,254)>0
    def route(mask,a,b):
        d=nd.distance_transform_edt(mask);cost=np.where(mask,1/(d+.15)**2,1e4);ia=np.round(np.asarray(a)-B).astype(int)[::-1];ib=np.round(np.asarray(b)-B).astype(int)[::-1];m_=MCP_Geometric(cost);m_.find_costs([tuple(ia)],[tuple(ib)]);p=np.array(m_.traceback(tuple(ib)))[:,::-1]+B;return p
    def thin(p,k,s=3):
        p=nd.gaussian_filter1d(p.astype(float),s,axis=0,mode='nearest');d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.linspace(0,d[-1],k);return np.stack([np.interp(t,d,p[:,i]) for i in range(3)],1)
    glob=lambda p:np.asarray(p)@M+c
    PA=rv('66326');PV=rv('66643');AO=rv('3736')|rv('3768')|rv('3784');SV=rv('4720')|rv('4751');IV=rv('10951')
    pt=B+np.argwhere(PA)[:,::-1];dA=nd.distance_transform_edt(PA);dV=nd.distance_transform_edt(PV)
    pul=glob(valves['pul']['c']);aov=glob(valves['aov']['c']);snap=lambda mask,p:(lambda q:q[np.argmin(((q-p)**2).sum(1))])(B+np.argwhere(mask)[:,::-1])
    paths={}
    for k,(sx,z) in {'ru':(-1,1305),'rl':(-1,1215),'lu':(1,1312),'ll':(1,1210)}.items():
        tgt=np.array([sx*78 if sx<0 else 88,-95,z]);e=snap(dA>=1.6,tgt);paths['pa_'+k]=thin(route(PA,snap(dA>4,pul),e),14);e2=snap(dV>=1.4,e);e3=snap(dV>=3,C['LA']);paths['pv_'+k]=thin(route(PV,e2,e3),12)
    paths['ao']=thin(route(AO,snap(AO,aov),snap(AO,[0,-60,1132])),22);paths['svc']=thin(route(SV,snap(SV,[-30,-125,1345]),snap(SV,C['RA'])),7);paths['ivc']=thin(route(IV,snap(IV,[-14,-115,1130]),snap(IV,C['RA'])),7)
    qr=O+h*np.argwhere((W==2))[::20,::-1];con=qr[qr[:,2]>1253].mean(0)
    X=lambda p:np.asarray(loc(p)).round(2).tolist();pd={}
    pd['tri']=[L['RA'],np.array(valves['tri']['c']),rvA*.72+L['RV']*.28];pd['mit']=[L['LA'],np.array(valves['mit']['c']),lvA*.72+L['LV']*.28]
    pd['rvo']=[pd['tri'][-1],L['RV'],loc(con),np.array(valves['pul']['c'])];pd['lvo']=[pd['mit'][-1],L['LV']+np.array([-6,6,2]),np.array(valves['aov']['c'])]
    P2={k:X(v) for k,v in paths.items()};P2.update({k:np.array(v).round(2).tolist() for k,v in pd.items()});P2['svc'].append(L['RA'].round(2).tolist());P2['ivc'].append(L['RA'].round(2).tolist())
    for k in list(P2):
        if k.startswith('pv_'):P2[k].append(L['LA'].round(2).tolist())
    # 乳突肌尖端（腱索接的地方）
    pp={}
    for k,ids in {'tri':['7260','7261','7262'],'mit':['7266','9352nsn']}.items():
        Lk=[]
        for i in ids:
            mm=trimesh.load(f'/tmp/bp3d/stl/FMA{i}.stl')
            for b in ([mm] if i!='9352nsn' else mm.split()):
                vv=loc(b.vertices);dd=np.linalg.norm(vv-np.array(valves[k]['c']),axis=1);Lk.append(vv[dd<np.percentile(dd,6)].mean(0).round(2).tolist())
        pp[k]=Lk
    allp=np.array([p for v in P2.values() for p in v]+[p for v in pp.values() for p in v]);dv,da=disp(allp);
    pack=lambda a:np.round(a,2).tolist()
    i=0;PD={}
    for k,v in list(P2.items()):PD[k]=dict(p=v,v=pack(dv[i:i+len(v)]),a=pack(da[i:i+len(v)]));i+=len(v)
    PPD={}
    for k,v in pp.items():PPD[k]=dict(p=v,v=pack(dv[i:i+len(v)]));i+=len(v)
    for k,v in valves.items():a,b=disp(np.array([v['c']]));v['v']=pack(a[0]);v['a']=pack(b[0])
    save('/home/claude/science/shared/body/heart.bin.gz',dict(paths=PD,valves=valves,pap=PPD,cen={k:v.round(2).tolist() for k,v in L.items()},lva=lvA.round(2).tolist(),rva=rvA.round(2).tolist(),zc=ZC,M=M.round(6).tolist(),org=c.round(3).tolist()))
    # 心室中隔缺損：在切面的中隔上挖一個洞
    sep=(L['RV']+L['LV'])/2;best=None
    zz=np.argmin(abs(lo[2]+hl*np.arange(N[2])-(ZC-1)));yy=int(round((yav-16-lo[1])/hl));row=phi[:,yy,zz];xs=lo[0]+hl*np.arange(N[0]);a=(F['RV'][:,yy,zz]<0);b=(F['LV'][:,yy,zz]<0);x0=xs[a].max();x1=xs[b][xs[b]>x0].min();hc=np.array([(x0+x1)/2,yav-16,ZC-3]);print('vsd',hc,x0,x1)
    cyl=np.maximum(np.hypot(g[...,1]-hc[1]-.25*(g[...,0]-hc[0]),g[...,2]-hc[2])-5.2,np.abs(g[...,0]-hc[0])-(x1-x0)/2-4)
    ff=np.maximum(phi,-cyl);m=cutmesh(ff);add('cut',m,shade(np.asarray(m.vertices),True,m.metadata['cap'],ff));save('/home/claude/science/shared/body/heart_vsd.bin.gz',dict(hole=hc.round(2).tolist()))
