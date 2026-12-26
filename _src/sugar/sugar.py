import json,numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem
D={'malt':'OC[C@H]1O[C@H](O[C@H]2[C@H](O)[C@@H](O)[C@@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@@H]1O',
'sucr':'OC[C@H]1O[C@@](CO)(O[C@H]2O[C@H](CO)[C@@H](O)[C@H](O)[C@H]2O)[C@@H](O)[C@@H]1O',
'lact':'OC[C@H]1O[C@@H](O[C@H]2[C@H](O)[C@@H](O)[C@@H](O)O[C@@H]2CO)[C@H](O)[C@@H](O)[C@H]1O'}
M={'aGlc':'OC[C@H]1O[C@H](O)[C@H](O)[C@@H](O)[C@@H]1O','bGlc':'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O','bGal':'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@H]1O','bFru':'OC[C@H]1O[C@](O)(CO)[C@@H](O)[C@@H]1O'}
can=lambda s:Chem.CanonSmiles(s);MC={can(v):k for k,v in M.items()}
for k,v in M.items():
  m=Chem.MolFromSmiles(v);print(k,Chem.FindMolChiralCenters(m,useLegacyImplementation=False))
out={}
def geo(m,seed=7,n=60):
  mh=Chem.AddHs(m);ids=AllChem.EmbedMultipleConfs(mh,n,randomSeed=seed);r=AllChem.MMFFOptimizeMoleculeConfs(mh,maxIters=2000);return mh,ids,[e for _,e in r]
def fr(P,ax,up):  # x=ax, z=法線
  x=ax/np.linalg.norm(ax);z=up-x*(up@x);z/=np.linalg.norm(z);y=np.cross(z,x);return np.array([x,y,z])
for k,s in D.items():
  m=Chem.MolFromSmiles(s);patt=Chem.MolFromSmarts('[C;R]([O;R])[O;!R][C;R]')
  ring=[set(r) for r in m.GetRingInfo().AtomRings()]
  L=[a.GetIdx() for a in m.GetAtoms() if a.GetSymbol()=='O' and not a.IsInRing() and a.GetDegree()==2][0]
  nb=[a.GetIdx() for a in m.GetAtomWithIdx(L).GetNeighbors()]
  ano=lambda i:any(n.GetSymbol()=='O' and n.IsInRing() for n in m.GetAtomWithIdx(i).GetNeighbors())
  # A＝葡萄糖/半乳糖的 C1；B＝另一邊
  if k=='sucr': A=[i for i in nb if m.GetAtomWithIdx(i).GetDegree()==3][0]
  else: A=[i for i in nb if ano(i)][0]
  B=[i for i in nb if i!=A][0]
  em=Chem.RWMol(m);em.RemoveBond(L,A);em.RemoveBond(L,B)
  fs=Chem.GetMolFrags(em);fa=[f for f in fs if A in f][0];fb=[f for f in fs if B in f][0]
  # 立體化學檢查：換成 OH 後對照
  def alone(keep,c):
    e=Chem.RWMol(m);
    e.RemoveBond(L,(B if c==A else A));q=e.GetMol();Chem.SanitizeMol(q);sm=[x for x in Chem.MolToSmiles(q).split('.')]
    return [MC.get(can(x),x) for x in sm]
  print(k,alone(fa,A),alone(fb,B))
  mh,ids,E=geo(m);best=None
  for c in ids:
    P=mh.GetConformer(c).GetPositions();H=[a.GetIdx() for a in mh.GetAtoms()]
    ca=P[list([r for r in ring if A in r][0])].mean(0);cb=P[list([r for r in ring if B in r][0])].mean(0);d=np.linalg.norm(ca-cb)
    def nz(r):
      Q=P[list(r)];u=np.linalg.svd(Q-Q.mean(0))[2][2];return u
    na,nb_=nz([r for r in ring if A in r][0]),nz([r for r in ring if B in r][0]);par=abs(na@nb_)
    sc=E[c]-min(E)-6*par-2*d
    if best is None or sc<best[0]:best=(sc,c,par,d,E[c]-min(E))
  print(' conf',best);P=mh.GetConformer(best[1]).GetPositions()
  ra=[r for r in ring if A in r][0];rb=[r for r in ring if B in r][0];ca,cb=P[list(ra)].mean(0),P[list(rb)].mean(0)
  W=P-P.mean(0);U=np.linalg.svd(W[[a.GetIdx() for a in mh.GetAtoms() if a.GetSymbol()!='H']])[2];ax=cb-ca;R=fr(None,ax,U[2]);Q=(P-P[L])@R.T
  c6=[a.GetIdx() for a in m.GetAtoms() if a.GetSymbol()=='C' and not a.IsInRing()]
  if Q[c6][:,1].mean()<0:Q=Q*np.array([1,-1,-1])
  res={}
  for a in mh.GetAtoms():
    i=a.GetIdx();j=i if a.GetSymbol()!='H' else a.GetNeighbors()[0].GetIdx()
    res[i]=2 if j==L else 0 if j in fa else 1
  # 單獨時的 H 方向：垂直鍵、朝對方
  def hd(c,to):
    v=(Q[c]-Q[L]);v/=np.linalg.norm(v);t=np.array(to,float);t-=v*(t@v);t/=np.linalg.norm(t);return (Q[L]+.97*(-v*.33+t*.944)).tolist()
  at=[[a.GetSymbol(),*[round(float(x),3) for x in Q[a.GetIdx()]],res[a.GetIdx()]] for a in mh.GetAtoms()]
  rg=[1 if a.IsInRing() else 0 for a in mh.GetAtoms()]
  out[k]={'at':at,'bd':[[b.GetBeginAtomIdx(),b.GetEndAtomIdx()] for b in mh.GetBonds()],'L':L,'A':A,'B':B,'hA':[round(x,3) for x in hd(A,[1,.5,.3])],'hB':[round(x,3) for x in hd(B,[-1,.5,.3])],'rg':rg}
  print(' span',Q.min(0).round(1),Q.max(0).round(1))
# 單個殘基樣板：C1→C4 沿 x
for nm in('aGlc','bGlc'):
  m=Chem.MolFromSmiles(M[nm]);mh,ids,E=geo(m,3,30);c=ids[int(np.argmin(E))]
  # 椅式：取 C6 赤道面者（能量最低）
  P=mh.GetConformer(c).GetPositions();R=list(m.GetRingInfo().AtomRings()[0]);O5=[i for i in R if m.GetAtomWithIdx(i).GetSymbol()=='O'][0]
  C1=[i for i in R if m.GetAtomWithIdx(i).GetSymbol()=='C' and sum(n.GetSymbol()=='O' for n in m.GetAtomWithIdx(i).GetNeighbors())==2][0]
  C5=[n.GetIdx() for n in m.GetAtomWithIdx(O5).GetNeighbors() if n.GetIdx()!=C1][0];C4=[n.GetIdx() for n in m.GetAtomWithIdx(C5).GetNeighbors() if n.GetIdx()in R and n.GetIdx()!=O5][0]
  ax=P[C1]-P[C4];n=np.linalg.svd(P[R]-P[R].mean(0))[2][2];up=n
  Q=(P-P[R].mean(0))@fr(None,ax,up).T
  if Q[O5][1]<0:Q=Q*np.array([1,-1,-1])
  O1=[n.GetIdx() for n in m.GetAtomWithIdx(C1).GetNeighbors() if n.GetSymbol()=='O' and n.GetIdx()!=O5][0];O4=[n.GetIdx() for n in m.GetAtomWithIdx(C4).GetNeighbors() if n.GetSymbol()=='O'][0]
  out[nm]={'at':[[a.GetSymbol(),*[round(float(x),3) for x in Q[a.GetIdx()]],1 if a.IsInRing() else 0] for a in mh.GetAtoms()],'bd':[[b.GetBeginAtomIdx(),b.GetEndAtomIdx()] for b in mh.GetBonds()],'C1':C1,'C4':C4,'O1':O1,'O4':O4,'O5':O5}
  print(nm,'C1',Q[C1].round(2),'O1',Q[O1].round(2),'C4',Q[C4].round(2),'O4',Q[O4].round(2))
json.dump(out,open('mol/sugar.json','w'),separators=(',',':'));print(len(json.dumps(out)))
