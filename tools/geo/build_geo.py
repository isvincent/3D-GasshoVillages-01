# 由 OSM（ODbL）與國土地理院高程／航照判讀，產生 assets/geo/*
import json,math,sys,os
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from dl_c import tx,B
sys.stdout.reconfigure(encoding='utf-8')
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
CFG={'ogi':dict(px=(1640,2000),hx=520,hz=680,g=5,ts=8.0),'ain':dict(px=(1640,1240),hx=320,hz=300,g=4,ts=7.0),'sug':dict(px=(960,1090),hx=320,hz=300,g=4,ts=7.0)}
GA={'ain':[2,4,6,7,9,10,12,13,14,22,27,33,34,38,39,48,51,1,53,16],'sug':[13,8,17,5,3,6,14,19,9]}
FORCE=[0,8,52,69,82]
def nl(x,y,z):
    n=2**z;return math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n)))),x/n*360-180
back=np.load('back.npz')
for k,c in CFG.items():
    s,w,n,e=B[k];x0,y0=tx(n,w,18);x0=int(x0);y0=int(y0)
    lat0,lon0=nl(x0+c['px'][0]/256,y0+c['px'][1]/256,18)
    mx=111320*math.cos(math.radians(lat0));mz=110960
    L=lambda la,lo:((lo-lon0)*mx,-(la-lat0)*mz)
    def ll(X,Z):return lat0-Z/mz,lon0+X/mx
    def samp(arr,ox,oy,z,X,Z,order=1):
        la,lo=ll(X,Z);t=2**z;xx=((lo+180)/360*t-ox)*256-.5;yy=((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*t-oy)*256-.5
        return nd.map_coordinates(arr,[yy,xx],order=order,mode='nearest')
    def dem(f,z):
        a=np.asarray(Image.open(f)).astype(int);v=a[...,0]*65536+a[...,1]*256+a[...,2];h=np.where(v<2**23,v,v-2**24)*.01;h[v==2**23]=np.nan;return h
    h5=dem(f'{k}_dem5a_png.png',15);h10=dem(f'{k}_dem_png.png',14)
    a=tx(n,w,15);b=tx(n,w,14)
    # fine 2m work grid
    q=2;nx=2*c['hx']//q+1;nz=2*c['hz']//q+1
    X,Z=np.meshgrid(np.linspace(-c['hx'],c['hx'],nx),np.linspace(-c['hz'],c['hz'],nz))
    H10=samp(h10,int(b[0]),int(b[1]),14,X,Z);nanm=np.isnan(h5);h5f=np.where(nanm,0,h5)
    H=samp(h5f,int(a[0]),int(a[1]),15,X,Z);M=samp(nanm.astype(float),int(a[0]),int(a[1]),15,X,Z)
    H=np.where(M>.01,H10,H);H=nd.gaussian_filter(H,1.2)
    d=json.load(open(k+'.json',encoding='utf-8'))['elements']
    R=.8;W=int(2*c['hx']/R);HH=int(2*c['hz']/R);SS=2
    def P(g):return [((x+c['hx'])/R*SS,(z+c['hz'])/R*SS) for x,z in (L(p['lat'],p['lon']) for p in g if p)]
    def layer():
        i=Image.new('L',(W*SS,HH*SS),0);return i,ImageDraw.Draw(i)
    road,Dr=layer();pad,Dp=layer();grav,Dg=layer();wat,Dw=layer();wood,Dd=layer();dirt,Dt=layer()
    rng=np.random.default_rng(7)
    WID={'trunk':8,'motorway':10,'tertiary':6,'motorway_link':6,'residential':4,'unclassified':4.5,'service':4,'track':3,'path':1.8,'footway':2,'steps':1.8,'planned':0}
    roads=[];blds=[];bi=-1;riv=[];brg=[]
    for el in d:
        t=el.get('tags',{})
        if el['type']=='relation':
            if t.get('natural')=='water' or 'water' in t:
                for role,col in(('outer',255),('inner',0)):
                    segs=[[(p['lat'],p['lon']) for p in m['geometry'] if p] for m in el['members'] if m.get('role')==role and m.get('geometry')]
                    while segs:   # stitch rings
                        r=segs.pop(0);go=True
                        while go and r[0]!=r[-1]:
                            go=False
                            for i,sg in enumerate(segs):
                                if sg[0]==r[-1]:r+=sg[1:]
                                elif sg[-1]==r[-1]:r+=sg[::-1][1:]
                                else:continue
                                segs.pop(i);go=True;break
                        Dw.polygon(P([{'lat':u,'lon':v} for u,v in r]),fill=col)
            continue
        if el['type']!='way':continue
        g=el.get('geometry')
        if not g:continue
        pts=[L(p['lat'],p['lon']) for p in g if p]
        if 'building' in t:
            bi+=1;pp=np.array(pts[:-1])
            # min-area rect by edge directions
            best=None
            for i in range(len(pp)):
                v=pp[(i+1)%len(pp)]-pp[i];l=np.hypot(*v)
                if l<1:continue
                v/=l;u=np.array([-v[1],v[0]]);A=pp@v;Bv=pp@u;ar=np.ptp(A)*np.ptp(Bv)
                if best is None or ar<best[0]:best=(ar,v,A,Bv,u)
            if not best:continue
            ar,v,A,Bv,u=best;ce=v*(A.max()+A.min())/2+u*(Bv.max()+Bv.min())/2;lw,ld=np.ptp(A),np.ptp(Bv)
            if ld>lw:lw,ld,v=ld,lw,u
            yaw=math.atan2(-v[1],v[0]);yaw=(yaw+math.pi/2)%math.pi-math.pi/2
            if abs(ce[0])<c['hx']-12 and abs(ce[1])<c['hz']-12:blds.append(dict(i=bi,x=float(ce[0]),z=float(ce[1]),w=float(lw),d=float(ld),r=float(yaw),n=t.get('name',''),t=t.get('building')))
            continue
        if t.get('natural')=='water':Dw.polygon(P(g),fill=255)
        elif t.get('landuse')=='farmland':
            Dp.polygon(P(g),fill=int(rng.integers(110,250)));q2=P(g);Dp.line(q2+q2[:2],fill=0,width=int(1.1/R*SS)+1)
        elif t.get('natural')=='wood' or t.get('landuse')=='forest':Dd.polygon(P(g),fill=255)
        elif t.get('amenity')=='parking' or t.get('leisure')=='park' and False:Dg.polygon(P(g),fill=255)
        if 'highway' in t and t.get('tunnel')!='yes':
            wd=WID.get(t['highway'],3)
            if not wd:continue
            if t.get('bridge')=='yes':
                brg.append(dict(p=[[round(x,1),round(z,1)] for x,z in pts],w=wd,n=t.get('name',''),h=t['highway']));continue
            D=Dt if t['highway'] in('path','track','footway','steps') else Dr
            D.line(P(g),fill=255,width=int(wd/R*SS),joint='curve')
            roads.append(dict(p=[[round(x,1),round(z,1)] for x,z in pts],w=wd,h=t['highway'],n=t.get('name','')))
        if 'waterway' in t:riv.append(dict(p=[[round(x,1),round(z,1)] for x,z in pts],h=t['waterway'],n=t.get('name','')))
        if t.get('waterway')=='stream':Dw.line(P(g),fill=255,width=int(2.0/R*SS))
    rs=lambda im:np.asarray(im.resize((nx,nz),Image.LANCZOS)).astype(float)/255
    mR,mP,mW,mD=map(rs,(road,pad,wat,wood))
    # water
    mw=mW>.5
    big=nd.binary_opening(mw,iterations=2)
    if big.any():
        wh=np.where(big,H,0);sg=14
        num=nd.gaussian_filter(np.where(big,H,0),sg);den=nd.gaussian_filter(big.astype(float),sg)
        # nearest-fill
        base=np.where(den>.02,num/np.maximum(den,1e-6),np.nan)
        ix=nd.distance_transform_edt(~big,return_distances=False,return_indices=True);base=np.where(np.isnan(base),base[tuple(ix)],base);base=base[tuple(ix)]*0+np.where(big,base,base[tuple(ix)])
        base=nd.gaussian_filter(base,8)
        # minimum-ish: keep the surface close to low bank
        dist=nd.distance_transform_edt(big)*q;H=np.where(big,base-np.clip(dist*.35,.25,3.0),H)
        near=nd.distance_transform_edt(~big)*q
        H=np.where((near>0)&(near<4)&(H<base+.35),base+.35,H)
        water=np.where(near<5,base-.05,-1)
    else:water=np.full(H.shape,-1.)
    # flatten beneath buildings
    for b_ in blds:
        co,si=math.cos(b_['r']),math.sin(b_['r']);dx=X-b_['x'];dz=Z-b_['z'];u=dx*co-dz*si;v=dx*si+dz*co
        o=np.maximum(np.abs(u)-b_['w']/2-1.2,np.abs(v)-b_['d']/2-1.2);ins=o<0
        if not ins.any():b_['y']=0;continue
        y=float(np.median(H[ins]));k_=np.clip(1-np.maximum(o,0)/5,0,1);k_=k_*k_*(3-2*k_);H=H*(1-k_)+y*k_;b_['y']=y
    # aerial
    im=np.asarray(Image.open(f'{k}_seamlessphoto.jpg')).astype(float);lum=im.mean(2)
    A=lambda ar:samp(nd.gaussian_filter(ar,5),x0,y0,18,X,Z)
    l=A(lum);r_,g_,bl=A(im[...,0]),A(im[...,1]),A(im[...,2]);sd=np.sqrt(np.maximum(A(lum*lum)-l*l,0))
    gz,gx=np.gradient(H,q);slope=np.degrees(np.arctan(np.hypot(gx,gz)))
    occ=np.zeros(H.shape,bool)
    for b_ in blds:occ|=(np.abs(X-b_['x'])<b_['w']/2+5)&(np.abs(Z-b_['z'])<b_['w']/2+5)
    openm=(mP>.05)|(mR>.1)|(rs(dirt)>.15)|(rs(grav)>.2)|occ
    od=nd.distance_transform_edt(~openm)*q
    med=np.median(l)
    forest=(~openm)&(od>5)&(near>5 if big.any() else True)&((mD>.5)|((slope>9)&(l<med*1.25))|((l<med*1.02)&(sd>9)))
    fdens=nd.gaussian_filter(forest.astype(float),2)
    con=(l<np.median(l[forest])*(.97 if k=='ogi' else .9))&(r_<g_*1.0) if forest.any() else forest
    # trees
    T=[];sp=c['ts'];
    for zz in np.arange(-c['hz']+4,c['hz']-4,sp):
        for xx in np.arange(-c['hx']+4,c['hx']-4,sp):
            x=xx+rng.uniform(-.42,.42)*sp;z=zz+rng.uniform(-.42,.42)*sp;i=int((z+c['hz'])/q);j=int((x+c['hx'])/q)
            if 0<=i<nz and 0<=j<nx and forest[i,j] and fdens[i,j]>.35:T.append((x,z,1 if con[i,j] else 0,rng.uniform(.7,1.25)))
    # lone garden trees near houses come from runtime
    ga=GA.get(k)
    if k=='ogi':
        cand=[]
        for b_ in blds:
            br=math.degrees(math.atan2(math.cos(b_['r']),-math.sin(b_['r'])));br=abs(((90-math.degrees(b_['r'])+90)%180)-90) # long axis vs N-S
            br=min(abs(math.degrees(b_['r'])-90),abs(math.degrees(b_['r'])+90))
            core=-190<b_['z']+0<430 and -240<b_['x']<230
            if (core or b_['i'] in FORCE) and br<38 and 95<b_['w']*b_['d']<440 and b_['i'] not in(63,86,44,29,133,260,189,78,222,158,143,166,80,180):
                cand.append((b_['i'] in FORCE or bool(b_['n']),b_['w']*b_['d'],b_['i']))
        cand.sort(reverse=True);ga=[c_[2] for c_ in cand[:60]];print('cand',len(cand))
    for b_ in blds:b_['g']=1 if b_['i'] in ga else 0
    nodes=[dict(n=el['tags']['name'],x=round(L(el['lat'],el['lon'])[0],1),z=round(L(el['lat'],el['lon'])[1],1)) for el in d if el['type']=='node' and 'name' in el.get('tags',{})]
    nodes=[o for o in nodes if abs(o['x'])<c['hx'] and abs(o['z'])<c['hz']]
    # outputs
    st=c['g']//q if c['g']%q==0 else None
    gx_=np.arange(-c['hx'],c['hx']+.1,c['g']);gz_=np.arange(-c['hz'],c['hz']+.1,c['g']);GX,GZ=np.meshgrid(gx_,gz_)
    at=lambda ar,o=1:nd.map_coordinates(ar,[(GZ+c['hz'])/q,(GX+c['hx'])/q],order=o,mode='nearest')
    base0=float(np.floor(H.min()));hg=at(H);wg=at(np.where(water<0,base0-50,water),0)
    BG=np.linspace(-6000,6000,81);BX,BZ=np.meshgrid(BG,BG);bh=samp(back['h'],int(back['x0']),int(back['y0']),12,BX,BZ)
    enc=lambda ar:np.clip(np.round((ar-base0+60)*20),0,65535).astype('<u2').tobytes()
    tr=np.array([(round(x*10),round(z*10),t,round(sc*100)) for x,z,t,sc in T],dtype='<i2')
    open(f'{OUT}/{k}.bin','wb').write(enc(hg)+enc(wg)+np.clip(np.round(bh-base0+400),0,65535).astype('<u2').tobytes()+tr.tobytes())
    for b_ in blds:
        for q_ in 'xzwdy':b_[q_]=round(b_[q_],2)
        b_['r']=round(b_['r'],4)
    json.dump(dict(k=k,lat=round(lat0,6),lon=round(lon0,6),hx=c['hx'],hz=c['hz'],g=c['g'],nx=len(gx_),nz=len(gz_),base=base0,nb=81,bs=150,nt=len(T),b=blds,roads=roads,rivers=riv,bridges=brg,nodes=nodes),open(f'{OUT}/{k}.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    fz=lambda i:i.resize((W,HH),Image.LANCZOS)
    fo=Image.fromarray((np.clip(fdens,0,1)*255).astype('uint8')).resize((W,HH),Image.BILINEAR)
    rd=np.maximum(np.asarray(fz(road)).astype(int),0);di=np.asarray(fz(dirt));gr=np.asarray(fz(grav));wn=Image.fromarray(((near<9)*255 if big.any() else near*0).astype('uint8')).resize((W,HH),Image.BILINEAR)
    # R 柏油路 G 田 B 碎石/泥路  A→另存森林
    Bc=np.maximum(np.maximum(di*.9,gr),np.asarray(wn)*.8).astype('uint8')
    Image.merge('RGB',[Image.fromarray(rd.astype('uint8')),fz(pad),Image.fromarray(Bc)]).save(f'{OUT}/{k}_mask.png',optimize=True)
    fo.resize((W//4,HH//4)).save(f'{OUT}/{k}_forest.png',optimize=True)
    print(k,lat0,lon0,'b',len(blds),'g',sum(b_['g'] for b_ in blds),'trees',len(T),'h',H.min(),H.max(),'base',base0,'water',[round(v,1) for v in (water[water>0].min(),water[water>0].max())] if big.any() else None,(W,HH))
    # preview
    pv=np.stack([np.clip((H-H.min())/(H.max()-H.min())*160+40,0,255)]*3,-1);pv[...,1]+=forest*50;pv[...,2]+=(water>0)*90;pv[...,0]+=mP*60
    im2=Image.fromarray(np.clip(pv,0,255).astype('uint8'));D=ImageDraw.Draw(im2)
    for b_ in blds:
        co,si=math.cos(b_['r']),math.sin(b_['r']);qd=[((b_['x']+u*b_['w']/2*co+v*b_['d']/2*si+c['hx'])/q,(b_['z']-u*b_['w']/2*si+v*b_['d']/2*co+c['hz'])/q) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]
        D.polygon(qd,fill=(255,60,40) if b_['g'] else (250,250,250))
    im2.save(f'pv_{k}.png')
