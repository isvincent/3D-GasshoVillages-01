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
