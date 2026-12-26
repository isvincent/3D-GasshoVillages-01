import json,math,sys,numpy as np
from scipy import ndimage as nd
from dl_c import tx
OUT=sys.argv[1];b=np.load('back.npz');h=b['h']
la0,la1,lo0,lo1=36.205,36.475,136.815,137.005
nx,nz=171,301
la=np.linspace(la1,la0,nz);lo=np.linspace(lo0,lo1,nx);LO,LA=np.meshgrid(lo,la);t=2**12
xx=((LO+180)/360*t-int(b['x0']))*256;yy=((1-np.arcsinh(np.tan(np.radians(LA)))/math.pi)/2*t-int(b['y0']))*256
H=nd.map_coordinates(nd.gaussian_filter(h,1),[yy,xx],order=1)
R=[]
for e in json.load(open('riv.json',encoding='utf-8'))['elements']:
    if e['type']=='way':R.append([[round(g['lon'],5),round(g['lat'],5)] for g in e['geometry']][::3]+[[round(e['geometry'][-1]['lon'],5),round(e['geometry'][-1]['lat'],5)]])
H16=np.round(H*10).astype('<u2');open(OUT+'/valley.bin','wb').write(H16.tobytes())
json.dump(dict(nx=nx,nz=nz,la0=la0,la1=la1,lo0=lo0,lo1=lo1,river=R),open(OUT+'/valley.json','w'),separators=(',',':'))
print(H.min(),H.max(),len(R),sum(map(len,R)))
for k in('ogi','ain','sug'):
    d=json.load(open(OUT+f'/{k}.json',encoding='utf-8'));y=[b['y'] for b in d['b'] if b['g']];print(k,len(y),min(y),sum(y)/len(y),max(y))
