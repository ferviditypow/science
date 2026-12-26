// vox in.stl out.raw x0 y0 z0 nx ny nz h : 奇偶掃描，z 方向射線
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
int main(int c,char**a){FILE*f=fopen(a[1],"rb");char hd[80];unsigned n;fread(hd,1,80,f);fread(&n,4,1,f);double x0=atof(a[3]),y0=atof(a[4]),z0=atof(a[5]);int nx=atoi(a[6]),ny=atoi(a[7]),nz=atoi(a[8]);double h=atof(a[9]);
int*d=calloc((size_t)nx*ny*(nz+1),4);for(unsigned i=0;i<n;i++){float t[12];unsigned short q;fread(t,4,12,f);fread(&q,2,1,f);float*p=t+3;double ax=p[0],ay=p[1],az=p[2],bx=p[3],by=p[4],bz=p[5],cx=p[6],cy=p[7],cz=p[8];double D=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(fabs(D)<1e-12)continue;int s=D>0?1:-1;
double mnx=fmin(ax,fmin(bx,cx)),mxx=fmax(ax,fmax(bx,cx)),mny=fmin(ay,fmin(by,cy)),mxy=fmax(ay,fmax(by,cy));int i0=ceil((mnx-x0)/h),i1=floor((mxx-x0)/h),j0=ceil((mny-y0)/h),j1=floor((mxy-y0)/h);if(i0<0)i0=0;if(j0<0)j0=0;if(i1>=nx)i1=nx-1;if(j1>=ny)j1=ny-1;
for(int j=j0;j<=j1;j++)for(int k=i0;k<=i1;k++){double X=x0+k*h+1.234e-5,Y=y0+j*h+2.71e-5;double u=((X-ax)*(cy-ay)-(Y-ay)*(cx-ax))/D,v=((bx-ax)*(Y-ay)-(by-ay)*(X-ax))/D;if(u<0||v<0||u+v>1)continue;double Z=az+u*(bz-az)+v*(cz-az);int z=ceil((Z-z0)/h);if(z<0)z=0;if(z>nz)z=nz;d[(size_t)z*nx*ny+j*nx+k]+=s;}}
unsigned char*o=calloc((size_t)nx*ny*nz,1);for(int j=0;j<ny;j++)for(int k=0;k<nx;k++){int w=0;for(int z=0;z<nz;z++){w+=d[(size_t)z*nx*ny+j*nx+k];o[(size_t)z*nx*ny+j*nx+k]=w!=0;}}f=fopen(a[2],"wb");fwrite(o,1,(size_t)nx*ny*nz,f);fclose(f);return 0;}
