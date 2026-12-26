import json,numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem,rdMolTransforms as T
m=Chem.AddHs(Chem.MolFromSmiles('NCC(=O)N[C@@H](C)C(=O)N[C@@H](CO)C(=O)O'));AllChem.EmbedMolecule(m,randomSeed=5);AllChem.MMFFOptimizeMolecule(m)
print(Chem.FindMolChiralCenters(m,useLegacyImplementation=False))
bb=m.GetSubstructMatch(Chem.MolFromSmarts('NCC(=O)NCC(=O)NCC(=O)O'));c=m.GetConformer();N1,A1,C1,O1,N2,A2,C2,O2,N3,A3,C3,O3,O4=bb
P=AllChem.MMFFGetMoleculeProperties(m);ff=AllChem.MMFFGetMoleculeForceField(m,P)
for q,v in(((N1,A1,C1,N2),178),((A1,C1,N2,A2),180),((C1,N2,A2,C2),-155),((N2,A2,C2,N3),155),((A2,C2,N3,A3),180),((C2,N3,A3,C3),-155),((N3,A3,C3,O4),160)):
  T.SetDihedralDeg(c,*q,v);ff.MMFFAddTorsionConstraint(*q,False,v-4,v+4,200.)
ff.Initialize();ff.Minimize(maxIts=4000)
X=c.GetPositions();fr=[0]*m.GetNumAtoms();em=Chem.RWMol(m);em.RemoveBond(C1,N2);em.RemoveBond(C2,N3)
for k,f in enumerate(sorted(Chem.GetMolFrags(em),key=lambda f:0 if N1 in f else 1 if N2 in f else 2)):
  for i in f:fr[i]=k
b=X[list(bb)];o=b.mean(0);U=np.linalg.svd(b-o)[2];x=U[0]*np.sign(U[0]@(X[C3]-X[N1]));z=U[2];y=np.cross(z,x);Q=(X-o)@np.array([x,y,z]).T
J=[]
for C,N in((C1,N2),(C2,N3)):
  u=Q[N]-Q[C];u/=np.linalg.norm(u);oh=Q[C]+u*1.35;t=np.array([.3,.2,.93]);t-=u*(u@t);t/=np.linalg.norm(t);h1=oh+.97*(u*.33+t*.94);v=-u;t2=np.array([0,0,1.]);t2-=v*(v@t2);t2/=np.linalg.norm(t2);h2=Q[N]+1.01*(v*.5+t2*.86)
  J.append({'C':C,'N':N,'oh':oh.round(3).tolist(),'h':h1.round(3).tolist(),'hn':h2.round(3).tolist()})
D={'at':[[a.GetSymbol(),*Q[a.GetIdx()].round(3).tolist(),fr[a.GetIdx()]] for a in m.GetAtoms()],'bd':[[b.GetBeginAtomIdx(),b.GetEndAtomIdx(),int(b.GetBondTypeAsDouble())] for b in m.GetBonds()],'J':J,'N1':N1,'C3':C3,'CA':[A1,A2,A3],'C':[C1,C2,C3],'N':[N1,N2,N3],'O4':O4}
json.dump(D,open('mol/pep.json','w'),separators=(',',':'));print(Q.min(0),Q.max(0),len(json.dumps(D)))
