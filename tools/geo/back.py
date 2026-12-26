import math,os,urllib.request,concurrent.futures as cf
import numpy as np
from PIL import Image
from dl_c import tx
C={'ogi':(36.2578,136.9060),'ain':(36.4262,136.9355),'sug':(36.4040,136.8868)}
def get(a):
    z,x,y=a;p=f'tiles/b_{z}_{x}_{y}.png'
    if not os.path.exists(p):
        try:open(p,'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png',headers={'User-Agent':'gassho3d-build/1.0'}),timeout=25).read())
        except Exception as e:print(a,e)
J=set()
for z,la0,lo0,la1,lo1,n in [(12,36.18,136.80,36.50,137.03,0)]:
    a=tx(la1,lo0,z);b=tx(la0,lo1,z);x0,y0,x1,y1=int(a[0]),int(a[1]),int(b[0]),int(b[1])
    J=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
print(len(J))
with cf.ThreadPoolExecutor(8) as e:list(e.map(get,J))
im=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256),(128,0,0))
for z,x,y in J:
    p=f'tiles/b_{z}_{x}_{y}.png'
    if os.path.exists(p):im.paste(Image.open(p).convert('RGB'),((x-x0)*256,(y-y0)*256))
a=np.asarray(im).astype(int);v=a[...,0]*65536+a[...,1]*256+a[...,2];h=np.where(v<2**23,v,v-2**24)*.01;h=np.where(v==2**23,np.nan,h)
np.savez('back.npz',h=h,x0=x0,y0=y0,z=12);print(h.shape,np.nanmin(h),np.nanmax(h),np.isnan(h).mean())
