import numpy as np
from scipy import ndimage as nd
from skimage.segmentation import watershed
n=(340,262,284);L=lambda i:np.fromfile(f'/tmp/hv/{i}.raw',np.uint8).reshape(n)>0
O=np.array([-50,-190,1176.]);h=.5
w=L('7274');val=L('7234')|L('7235')|L('7246');art=L('3736');pap=L('7260')|L('7261')|L('7262')|L('7266')|L('9352nsn')
ivc=L('10951')
ves=L('66326')|L('66643')|L('3736')|L('3768')|L('4720')|L('10951')
solid=w
# 封住瓣膜口與血管口：把壁膨脹後填洞
def idx(p):q=((np.array(p)-O)/h).round().astype(int);return q[2],q[1],q[0]
D=nd.distance_transform_edt(~(solid|val))*h
seeds={'RA':(-17,-130,1244),'RV':(25,-165,1226),'LV':(62,-125,1226),'LA':(20,-88,1240)}
for k,p in seeds.items():print(k,D[idx(p)])
np.save('D.npy',D.astype(np.float32))
closed=nd.binary_closing(solid|val,iterations=1)
# 心臟外面：由角落灌水
out,_=nd.label(~nd.binary_dilation(solid|ves,iterations=5));lab=out[0,0,0]
outer=nd.binary_dilation(out==lab,iterations=5)
inner=~outer&~solid&~(ves&~nd.binary_erosion(ves,iterations=60))
print('inner mm3',inner.sum()/8)
mk=np.zeros(n,np.int32)
for i,(k,p) in enumerate(seeds.items(),1):
    z,y,x=idx(p);mk[z-6:z+7,y-6:y+7,x-6:x+7]=i
W=watershed(-D,mk,mask=inner)
np.save('W.npy',W.astype(np.uint8))
for i,k in enumerate(seeds,1):
    q=np.argwhere(W==i);c=q.mean(0);print(k,q.shape[0]/8,'mm3',O+h*c[::-1],'r',D[W==i].max())
