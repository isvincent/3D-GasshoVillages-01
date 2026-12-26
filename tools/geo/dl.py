import math,os,urllib.request,concurrent.futures as cf
from PIL import Image
import numpy as np
B={'ogi':(36.2500,136.8980,36.2660,136.9140),'ain':(36.4215,136.9270,36.4310,136.9420),'sug':(36.4000,136.8820,36.4085,136.8930)}
def tx(lat,lon,z):
    n=2**z;return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def get(a):
    layer,ext,z,x,y=a;p=f'tiles/{layer}_{z}_{x}_{y}.{ext}'
    if os.path.exists(p):return
    try:
        r=urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{x}/{y}.{ext}',headers={'User-Agent':'gassho3d-build/1.0'})
        open(p,'wb').write(urllib.request.urlopen(r,timeout=25).read())
    except Exception as e:pass
os.makedirs('tiles',exist_ok=True);J=[]
R={}
for k,(s,w,n,e) in B.items():
    for layer,ext,z in(('dem5a_png','png',15),('dem_png','png',14),('seamlessphoto','jpg',18)):
        x0,y0=tx(n,w,z);x1,y1=tx(s,e,z);R[k,layer]=(int(x0),int(y0),int(x1),int(y1),z,ext)
        J+=[(layer,ext,z,x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
print(len(J))
with cf.ThreadPoolExecutor(8) as ex:list(ex.map(get,J))
for (k,layer),(x0,y0,x1,y1,z,ext) in R.items():
    im=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256),(128,0,0));m=0
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            p=f'tiles/{layer}_{z}_{x}_{y}.{ext}'
            if os.path.exists(p):im.paste(Image.open(p).convert('RGB'),((x-x0)*256,(y-y0)*256))
            else:m+=1
    im.save(f'{k}_{layer}.png' if ext=='png' else f'{k}_{layer}.jpg');
    s=''
    if 'dem' in layer:
        a=np.asarray(im).astype(int);v=a[...,0]*65536+a[...,1]*256+a[...,2];h=np.where(v<2**23,v,v-2**24)*.01;h=np.where(v==2**23,np.nan,h);s=(np.nanmin(h),np.nanmax(h),np.isnan(h).mean())
    print(k,layer,im.size,'missing',m,s)
